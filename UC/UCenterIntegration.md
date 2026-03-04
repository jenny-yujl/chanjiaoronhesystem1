# UCenter 用户中心对接文档

> 版本：v1.3 | 适用场景：所有接入 UCenter SSO 的子系统

---

## 目录

1. [系统架构概述](#1-系统架构概述)
2. [配置与初始化](#2-配置与初始化)
3. [UCenter API 接口](#3-ucenter-api-接口)
4. [认证流程](#4-认证流程)
5. [用户数据结构](#5-用户数据结构)
6. [本地用户同步策略](#6-本地用户同步策略)
7. [Session 管理](#7-session-管理)
8. [Token 提取优先级](#8-token-提取优先级)
9. [各语言实现要点](#9-各语言实现要点)
10. [子系统必须暴露的接口](#10-子系统必须暴露的接口)
11. [前端 SPA 对接要点](#11-前端-spa-对接要点)
12. [数据隔离策略](#12-数据隔离策略)
13. [常见问题](#13-常见问题)
14. [典型错误总结（血泪教训）](#14-典型错误总结血泪教训)

> **v1.3 整合说明：** 合并两份文档，补全 §3.7 rmtoken / §3.8 getUserGroupList / §4.3 登录跳转 / §4.4 退出登录 / §5.7 group_info 完整字段 / §5.8 ignoreVipUpgrade / §6.1 group_id+pgroup_id 必须字段 / §9.5 PHP Passport 控制器 / §9.6 前端 user.js / §10 子系统必须暴露的接口 / §11 前端 SPA 对接 / §12 数据隔离策略 / §13 FAQ Q7-Q10 / §14 典型错误清单。

---

## 1. 系统架构概述

UCenter（用户中心）是整个系统群的 **统一认证中心（SSO）**，所有子系统均通过 UCenter 验证用户身份，不独立管理密码和登录态。

```
用户浏览器
    │
    │ 携带 Token (x-token / Cookie / ?token=)
    ▼
┌─────────────┐       /api/Oauth2/getuserinfobysid        ┌──────────────┐
│   子系统    │  ─────────────────────────────────────►  │   UCenter    │
│ (新开发系统) │  ◄─────────────────────────────────────  │  (用户中心)  │
└─────────────┘           返回用户完整信息                 └──────────────┘
    │
    │ 本地 upsert（不存在则创建，存在则更新基础信息）
    ▼
┌─────────────┐
│  子系统 DB  │  仅存储业务所需字段，以 openid 为唯一标识
└─────────────┘
```

**核心原则：**
- 子系统**不存储密码**，身份验证完全依赖 UCenter
- 子系统本地 DB 以 `openid` 为唯一标识同步用户基础信息
- 用户权限（角色、平台权限）**实时从 UCenter 获取**，不在子系统中维护
- Session 仅用于缓存，不作为权限依据的唯一来源

---

## 2. 配置与初始化

### 2.1 必须配置项

| 配置项 | 说明 | 示例值 |
|--------|------|--------|
| `UC_BASE_URL` | UCenter 根地址 | `http://uc.example.com` |
| `PLATFORM` | 当前子系统在 UCenter 中的平台标识 | `maker` / `sale` / `work` |

### 2.2 UC_BASE_URL 推断规则（按优先级）

**HTTP 请求环境（优先级由高到低）：**

```
优先级 1：代码中硬编码常量 UC_BASE_URL（最高优先级）
优先级 2：URL 参数 $_GET['__UC_BASE']（从该参数提取 host 后按规则构造）
优先级 3：$_SERVER['HTTP_REFERER']（从 Referer 提取 host 后按规则构造）
优先级 4：从 HTTP_HOST 或 HTTP_X_FORWARDED_HOST 自动推断
  - 存在 HTTP_X_SUB_MODULE 时：http://{baseDomain}/module/uc
  - 其他情况：http://uc.{baseDomain}
```

**CLI 环境（优先级由高到低）：**

```
优先级 1：代码中硬编码常量 UC_BASE_URL
优先级 2：环境变量 UC_BASE_URL
优先级 3：兜底使用环境变量 base_host / uc_host，默认 skillbox.local
```

> **建议：** 生产环境务必通过环境变量或启动参数显式设置 `UC_BASE_URL`，避免依赖自动推断；开发环境默认设置为 https://uc.v2.dev.skillbox.cn

### 2.3 Base Domain 提取规则

```
输入 host          → baseDomain
uc.example.com    → example.com
sub.uc.foo.com    → foo.com
192.168.1.1       → 192.168.1.1  (IP 直接返回)
```

### 2.4 内部服务通信强制使用 HTTP

UCenter 请求统一将 `https://` 替换为 `http://`，避免内网 SSL 证书问题：

```
https://uc.example.com/api/xxx  →  http://uc.example.com/api/xxx
```

> **注意：** 内部 HTTP 通信仅用于后端服务间调用；前端浏览器跳转的 URL（登录、登出等）仍使用原始的 `UC_BASE_URL`（可含 HTTPS）。

---

## 3. UCenter API 接口

### 3.1 获取系统配置

```
GET {UC_BASE_URL}/api/config
```

**无需认证**，返回 UCenter 全局配置。

**响应结构：**
```json
{
  "data": {
    "UC_SID_KEY": "uc_sid",
    "UC_BASE_URL": "http://uc.example.com",
    "其他配置key": "value"
  }
}
```

**关键字段说明：**

| 字段 | 说明 |
|------|------|
| `UC_SID_KEY` | Cookie 中存储 Token 的**键名**，用于从 Cookie 中提取 Token |
| `UC_BASE_URL` | UCenter 公开访问地址，可用于拼接跳转 URL（如 OAuth2 登录跳转、个人中心地址等） |

> 建议在系统启动时调用一次并缓存，不要每次请求都重新获取。

---

### 3.2 通过 SID 获取用户信息（核心接口）

```
POST {UC_BASE_URL}/api/Oauth2/getuserinfobysid
Content-Type: application/json
x-token: {token}

{
  "sid": "{token}",
  "platform": "{PLATFORM}"
}
```

**请求头：**

| Header | 必填 | 说明 |
|--------|------|------|
| `Content-Type` | 是 | `application/json` |
| `x-token` | 是 | 用户 Token（与 body 中 sid 相同） |
| `x-addr` | 建议 | 客户端真实 IP，透传给 UCenter 用于日志审计 |

**响应结构：**
```json
{
  "result": {
    "data": { /* 完整用户信息，见第 5 节 */ },
    "token": null,
    "user_groups": { /* 当前组织详细信息对象，结构与 data.group_info 相同 */ },
    "sibling_system": [ /* 兄弟系统列表，见 5.6 节 */ ]
  }
}
```

> **注意：** `sibling_system` 位于 `result` 顶层，**不在** `result.data` 内部。PHP 中通过 `$result['sibling_system']` 读取。

---

### 3.3 通用请求规范

所有对 UCenter 的 HTTP 请求遵循以下规范：

```
- 超时时间：10 秒
- POST body：JSON 格式
- Content-Type：application/json
- 不跟随 HTTPS 重定向（内网通信直接用 HTTP）
- 不校验 SSL 证书（内网环境）
```

**x-token 传递优先级（request() 方法内部）：**

```
1. 请求头 x-token（从前端请求透传）
2. 参数中的 xtoken 字段（$params['xtoken']，适用于手动指定 token 的场景）
3. Cookie 中的 UC_SID_KEY 对应值
```

**x-addr：** 固定从 `$_SERVER['REMOTE_ADDR']` 获取客户端 IP，每次请求均强制附加，用于 UCenter 日志审计。

---

### 3.4 获取组织信息

```
POST {UC_BASE_URL}/api/Organizations/lists
Content-Type: application/json

{ "org_id": "{group_id}" }
```

通过 `group_id` 查询指定组织的详细信息。

> **最佳实践：** 当前用户所属组织的信息已存在于 Session 的 `group_info` 字段中，无需重复调用此接口。仅在需要查询**其他组织**详情时调用。

---

### 3.5 检查组织权限

```
POST {UC_BASE_URL}/api/Passport/checkOrgPermission
Content-Type: application/json

{ /* 自定义参数 */ }
```

检查用户是否具有指定组织的权限，**包含二级组织权限的继承检查**。

---

### 3.6 查询机构的二级组织

```
POST {UC_BASE_URL}/api/Organizations/getOrgChildrenData
Content-Type: application/json

{ /* 自定义参数 */ }
```

查询指定机构下所有的二级组织数据。

---

### 3.7 删除 Token（rmtoken）

子系统退出登录时，可调用此接口让 UCenter 撤销当前 Token：

```
GET {UC_BASE_URL}/api/Oauth2/rmtoken
x-token: {token}
```

子系统处理退出登录的典型流程：
1. 清除本地 Session（`session("user", null)`）
2. 返回此接口 URL，由前端跳转，UCenter 清除服务端 Token 后重定向到登录页

> **与 `/logout` 的区别：** `/logout` 是全局退出登录页；`/api/Oauth2/rmtoken` 是仅销毁当前 Token（无全局登出 UI）。推荐在需要彻底失效 Token 时使用 rmtoken。

---

### 3.8 获取用户机构列表

```
GET {UC_BASE_URL}/api/Users/getUserGroupList
```

返回当前用户所在的所有机构列表。此接口可由前端**直接调用 UCenter**（无需经过子系统后端），需在请求中携带有效 Token（x-token 或 Cookie）。

---

## 4. 认证流程

### 4.1 完整请求认证时序图

```
客户端请求                 子系统                    UCenter
    │                        │                          │
    │── 携带 Token ─────────►│                          │
    │                        │                          │
    │                   提取 Token                      │
    │                  (query/header/cookie)            │
    │                        │                          │
    │                   检查 Session 缓存               │
    │                  Token 匹配且未过期？              │
    │                        │                          │
    │                   ┌────┴────┐                     │
    │                   │  命中   │  未命中              │
    │                   │        │                      │
    │                   ▼        │──POST /getuserinfobysid►│
    │               返回缓存用户  │                      │
    │                   │        │◄── 用户数据 ─────────│
    │                   │        │                      │
    │                   │   本地 DB upsert              │
    │                   │   (以 openid 为 key)          │
    │                   │        │                      │
    │                   │   写入 Session 缓存            │
    │                   │        │                      │
    │◄──────────────────┴────────┘                      │
    │           用户信息 / 权限判断结果                   │
```

### 4.2 认证失败处理

| 场景 | 处理方式 |
|------|----------|
| Token 为空 | 返回未登录，不抛错 |
| Token 值为字符串 `"null"` | 同上，视为空 |
| UCenter 接口调用异常 | 清除 Session 缓存，返回未登录 |
| UCenter 返回 data 为空 | 清除 Session 缓存，返回未登录 |
| CLI 环境（PHP_SAPI == 'cli'） | `check()` 方法直接返回 false，不尝试认证 |

---

### 4.3 未登录跳转流程

子系统**不实现登录页面**，当检测到未登录时：

```
子系统后端返回 HTTP 401
    │
    ▼
前端检测到 401
    │
    ▼
跳转到子系统登录引导页（/login）
    │
    ▼
登录引导页调用 GET /api/auth/info 获取 UC 登录 URL
    │
    ▼
拼接登录 URL：{UC_LOGIN_URL}?redirect_url={当前系统回调地址}
    │
    ▼
用户点击跳转至 UCenter 登录页完成登录
    │
    ▼
UC 登录成功 → 回调子系统地址（携带 ?token=xxx）
    │
    ▼
子系统前端提取 URL 中的 token，存储后发起后续请求
```

**UC 登录 URL 格式：**
```
{UC_BASE_URL}/login?redirect_url={urlencode(子系统回调地址)}
```

### 4.4 退出登录流程

```
用户点击退出
    │
    ▼
前端调用 POST /api/auth/logout（携带 Token）
    │
    ▼
子系统后端：清除该 Token 对应的 Session 缓存
    │
    ▼
返回 { "uc_logout_url": "...", "uc_rmtoken_url": "..." }
    │
    ▼
前端清除本地存储的 Token（sessionStorage / localStorage）
    │
    ▼
前端跳转至 UC 登出 URL 或 rmtoken URL，完成全局登出
```

> **说明：** uc_logout_url（`{UC_BASE_URL}/logout`）展示全局退出界面；uc_rmtoken_url（`{UC_BASE_URL}/api/Oauth2/rmtoken`）直接销毁 Token 后跳转登录页，无额外 UI。

---

## 5. 用户数据结构

### 5.1 核心用户字段（`result.data`）

| 字段 | 类型 | 说明 |
|------|------|------|
| `uid` | int | 用户在 UCenter 的数字 ID |
| `openid` | string | **全局唯一标识**，子系统以此字段关联本地用户 |
| `username` | string | 用户名（登录名） |
| `truename` | string | 真实姓名 |
| `mobile` | string | 手机号 |
| `email` | string | 邮箱 |
| `avatar` | string | 头像 URL（可能为空，见下方说明） |
| `status` | int | 用户状态（1=正常） |
| `sex` | int | 性别（1=男，2=女） |
| `is_certificated` | int | 是否实名认证（1=是，0=否） |
| `origin` | int | 注册来源 |
| `mobile_verified` | int | 手机是否已验证（1=是，0=否） |
| `email_verified` | int | 邮箱是否已验证（1=是，0=否） |
| `public_content_auth` | int | 公开内容发布权限（1=有，0=无） |
| `is_demo` | int | 是否演示账号（1=是，0=否） |
| `self_intro` | string | 个人简介 |
| `balance` | string | 账户余额（字符串形式数字） |
| `balance_status` | int | 余额状态 |
| `level` | int | 用户等级 |
| `exp` | int | 当前经验值 |
| `level_title` | string | 当前等级称号 |
| `next_exp` | int | 升级所需总经验值 |
| `next_title` | string | 下一等级称号 |
| `next_title_exp` | int | 达到下一称号所需的总经验值 |
| `level_progress` | float | 当前等级进度（0~1） |
| `title_progress` | float | 当前称号进度（0~1） |
| `credits` | int | 积分 |
| `coin` | string | 金币数量（字符串形式数字） |
| `last_active_time` | int | 最后活跃时间戳 |
| `roles` | []string | 全局角色列表 |
| `group_id` | string | 当前组织 ID |
| `group_info` | map | 当前组织信息（含 `pgroup_id`、`is_vip`、`is_sub_group` 等） |
| `rgroup_id` | string | 当前组织所归属的 vip 组织 ID（若当前组织 `group_info.is_vip=1`，该字段等于 `group_id`） |
| `groups` | []string | 用户所属所有组织 ID 列表 |
| `user_groups` | []string | 当前组内该用户的角色 ID 数组（注意：与 `result.user_groups` 不同，这是角色 ID 列表） |
| `pgroups` | []string | 用户所在所有 vip 父组织 ID 列表 |
| `vip_groups` | []string | 用户所在 vip 组织 ID 列表 |
| `groups_roles` | map | 各组织内的角色映射（key=group_id，value=角色数组），**不写入 Session** |
| `platform_auth` | map | 各平台权限标识，见 5.5 节，**不写入 Session** |
| `organizations` | null | 组织扩展信息（目前为 null） |

> **重要：**
  - `rgroup_id` 与 `group_info.pgroup_id` 相同，在子系统中需要使用 `pgroup_id`；
  - 子系统中隔离数据需要用到 `uid`、`group_id`、`pgroup_id` 3 个字段；
  - `group_id = "0"` 表示**超级组织**（对应常量 `SUPER_ORG_ID = "0"`），归属超级组织的用户通常拥有全平台管理权限；
  - `groups_roles` 和 `platform_auth` 在 PHP 实现中会被 `unset`，**不进入最终用户对象和 Session**；
  - `pgroups` 和 `vip_groups` 同样被 `unset`，不进入最终用户对象；
  - `result.user_groups`（result 顶层）是组织详情对象，与 `result.data.group_info` 内容相同；`result.data.user_groups`（data 内）是该用户在当前组的角色 ID 数组，二者含义不同，注意区分。

### 5.2 Avatar 为空时的处理

若 UCenter 返回的 `avatar` 字段为空，**子系统须自动生成默认头像 URL**：

```
{UC_BASE_URL}/api/avatar?id={openid}
```

### 5.3 响应中需存入 Session 的字段，如下：

```json
{
  "uid": "{uid}",
  "openid": "{openid}",
  "username": "{username}",
  "truename": "{truename}",
  "mobile": "{mobile}",
  "email": "{email}",
  "avatar": "{avatar}",
  "sid": "{token}",
  "roles": "{roles}",
  "group_id": "{group_id}",
  "pgroup_id": "{pgroup_id}",
  "group_info": "{group_info}",
  "is_demo": "{is_demo}"
}
```

> **注意：** 以下字段**不写入 Session**，仅附加在函数返回值中（每次认证时实时计算）：
> - `sibling_system`：兄弟系统列表，体积较大，不缓存
> - `visit_status`：由 `platform_auth[PLATFORM]` 中是否包含 `visitor` 计算得出（1=是，0=否）
> - `is_author`：由 `platform_auth[PLATFORM]` 中是否包含 `creator` 计算得出（1=是，0=否）
> - `groups_roles`、`platform_auth`、`pgroups`、`vip_groups`：从返回对象中移除

### 5.4 全局角色（roles）

`roles` 字段为全局角色，不区分平台：

| 角色 | 说明 |
|------|------|
| `ROLE_USER` | 普通用户（几乎所有人都有） |
| `ROLE_SUPER_ADMIN` | 超级管理员 |
| `ROLE_ORG_ADMIN` | 组织管理员 |
| `ROLE_TEACHER` | 组织教师 |

---

### 5.5 平台权限（platform_auth）与派生字段

`platform_auth` 字段描述用户在**每个平台**的具体权限标识，结构为：

```json
"platform_auth": {
    "sale":  ["visitor", "creator"],
    "maker": ["creator", "visitor"],
    "work":  ["creator", "visitor", "mark_task_auth"]
}
```

**已知权限值：**

| 权限值 | 说明 |
|--------|------|
| `visitor` | 该平台访客权限（可浏览） |
| `creator` | 该平台创作者/内容管理权限 |
| `mark_task_auth` | 工单标注权限（work 平台专用） |

**派生字段计算逻辑（以 `maker` 平台为例）：**

```php
$platform_auth = $user_data['platform_auth']['maker'] ?? [];
$user['visit_status'] = in_array('visitor', $platform_auth) ? 1 : 0;
$user['is_author']    = in_array('creator', $platform_auth) ? 1 : 0;
```

- `visit_status = 1`：用户在当前平台拥有 `visitor` 权限
- `is_author = 1`：用户在当前平台拥有 `creator` 权限
- 这两个派生字段**不写入 Session**，每次从 UCenter 重新计算后附加到返回对象

---

### 5.6 兄弟系统（sibling_system）

`sibling_system` 位于 **`result` 顶层**（不在 `result.data` 内），描述当前用户可访问的所有子系统列表。

每个系统对象结构如下：

| 字段 | 类型 | 说明 |
|------|------|------|
| `value` | string | 系统标识（如 `maker`、`sale`、`work`） |
| `label` | string | 系统显示名称 |
| `host_key` | string | 对应环境变量名（如 `MAKER_BASE_URL`） |
| `path` | string | 系统访问地址 |
| `icon` | string | 系统图标 URL |
| `auth` | string | 当前用户在该系统的权限列表（逗号分隔，如 `"creator,visitor"`） |
| `show` | bool | 是否在导航中显示 |
| `checked` | bool | 用户是否有访问该系统的权限 |
| `disabled` | bool | 是否禁用（true 表示当前系统不可跳转） |
| `default` | int | 是否为默认系统（0=否，非0=优先级） |
| `auth_path` | string | 认证跳转路径 |
| `extra` | array/null | 子功能模块及其权限列表（每项含 key/value/status） |

> `sibling_system` 体积较大，**不写入 Session**，仅在接口实时响应中返回给前端。

---

### 5.7 group_info 详细字段

`group_info`（以及响应顶层的 `user_groups`，二者结构完全相同）包含以下字段：

#### 基础组织信息

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | int | 组织数据库主键 ID |
| `org_id` | string | 组织唯一标识（同 `group_id`） |
| `name` | string | 组织名称 |
| `short_name` / `shortname` | string | 组织简称 |
| `avatar` | string | 组织头像 URL |
| `logo` | string | 组织 Logo URL |
| `domain` | string | 组织域名标识 |
| `description` | string | 组织描述 |
| `website` | string | 组织官网 |
| `status` | int | 状态（1=正常） |
| `category` | string | 机构类型（如 `education`） |
| `category_str` / `category_n` | string | 机构类型中文名（如 `教育机构`） |
| `verified` | int | 是否已认证（1=是） |
| `verify_str` | string | 认证状态描述（如 `已认证`） |
| `show_public` | int | 是否公开显示（1=是） |
| `show_saas_btn` | int | 是否显示 SaaS 功能按钮 |
| `province` | int | 省份 ID |
| `city` | int | 城市 ID |
| `county` | int/null | 区县 ID |
| `address` | string/null | 详细地址 |
| `member_limit` | int | 成员人数上限（购买合同值） |
| `real_member_limit` | int | 实际生效的成员人数上限 |
| `memberNum` | int | 当前成员数 |
| `departments` | null | 部门信息（目前为 null） |
| `owner` | null | 所有者（暂未启用） |
| `group_id` | string | 组织唯一 ID（冗余字段，同 `org_id`） |
| `group_name` | string | 组织名称（冗余字段） |
| `group_domain` | string | 组织域名（冗余字段） |
| `is_sub_group` | bool | 是否为二级子组织 |
| `rgroup_id` | string | 所属 VIP 顶级组织 ID |
| `pgroup_id` | string/null | 父组织 ID（若为 VIP 顶级组织则为 null） |
| `pgroup_name` | string/null | 父组织名称 |
| `pgroup_logo` | string | 父组织 Logo URL |
| `pgroup_avatar` | string | 父组织头像 URL |
| `pgroup_vip_level` | int/null | 父组织 VIP 等级 |
| `pgroup_real_vip_level` | int/null | 父组织实际 VIP 等级 |
| `pgroup_show_public` | int/null | 父组织是否公开 |
| `belong_id` | null | 所属 ID（暂未启用） |

#### VIP / 有效期相关字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `is_vip` | int | 是否 VIP 组织（1=是，0=否） |
| `vip_level` | int | VIP 等级 |
| `real_vip_level` | int | 实际生效的 VIP 等级 |
| `vip_name` | string | VIP 套餐名称（如 `定制版`） |
| `real_vip_name` | string | 实际生效的 VIP 套餐名称 |
| `expire_type` | int | 到期类型 |
| `expire_start_time` | int | 有效期开始时间戳 |
| `expire_end_time` | int | 有效期结束时间戳 |
| `expire_day` | string | 有效期描述（如 `3年`） |
| `vip_start_time` | int | VIP 开始时间戳 |
| `vip_end_time` | int | VIP 结束时间戳 |
| `vip_create_time` | int | VIP 创建时间戳 |
| `vip_start_time_str` | string | VIP 开始时间可读格式 |
| `vip_end_time_str` | string | VIP 结束时间可读格式 |
| `vip_create_time_str` | string | VIP 创建时间可读格式 |
| `vip_expire` | bool | VIP 是否已到期 |
| `vip_expire_day` | int | VIP 剩余天数（已到期时为 0 或负数） |
| `vip_expire_left` | int | VIP 剩余秒数（已到期时为负数） |
| `test_days` | int | 测试天数 |
| `price` | string | 套餐价格（字符串数字） |
| `buy_way` | int | 购买方式编码 |
| `buy_way_str` | string | 购买方式描述（如 `线下转化`） |
| `useTimeType` | int | 使用时间类型 |
| `useTime` | string | 使用时间 |

#### group_admin（组织管理员信息）

| 字段 | 类型 | 说明 |
|------|------|------|
| `uid` | int | 管理员用户 ID |
| `openid` | string | 管理员 openid |
| `username` | string | 管理员用户名 |
| `truename` | string | 管理员真实姓名 |
| `create_time_str` | string/null | 管理员创建时间（可读格式） |

#### pivot（用户-组织关联记录）

`pivot` 记录当前用户在该组织的成员关系明细：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | int | 关联记录主键 ID |
| `uid` | int | 用户 ID |
| `group_id` | string | 组织 ID |
| `role_id` | string | 用户在该组织的角色 ID |
| `department_id` | string/null | 部门 ID |
| `create_time` | int | 加入组织时间戳 |
| `delete_time` | int | 删除时间戳（0=未删除） |
| `last_login_time` | int | 最后登录时间戳 |
| `last_active_time` | int | 最后活跃时间戳 |
| `pgroup_id` | string/null | 父组织 ID |

---

### 5.8 ignoreVipUpgrade Session 标记

`Passport.getUserInfo` 接口（`GET /api/passport/getUserInfo`）返回用户信息时，会在 `group_info` 中附加一个额外字段：

```json
{
  "group_info": {
    "...(其他字段)",
    "ignoreVipUpgrade": true
  }
}
```

- `ignoreVipUpgrade` 的值从 Session 中单独读取，**不存储在用户信息 Session 中**，以独立 Session key 存储
- 前端用此字段控制是否忽略 VIP 升级提示弹窗
- 该字段**仅在 `getUserInfo` 接口响应中存在**，其他认证接口不会返回此字段

**Go 实现：**
```go
// 写入 ignoreVipUpgrade 标记
authenticator.SetIgnoreVipUpgrade(c, true)

// 读取（在 getUserInfo handler 中附加到 group_info）
flag := authenticator.GetIgnoreVipUpgrade(c)
```

---

## 6. 本地用户同步策略

子系统维护一张本地用户表，**以 `openid` 为唯一键**，每次成功认证时同步更新。

### 6.1 最小必须字段（本地 users 表）

| 字段 | 类型 | 说明 |
|------|------|------|
| `uid` | int | UCenter 数字 ID |
| `openid` | varchar | **唯一键**，来自 UCenter |
| `username` | varchar | 用户名 |
| `truename` | varchar | 真实姓名 |
| `mobile` | varchar | 手机号 |
| `email` | varchar | 邮箱 |
| `avatar` | varchar | 头像 URL |
| `group_id` | varchar | 当前组织 ID（**必须存储，用于组织查询**） |
| `pgroup_id` | varchar | VIP 父组织 ID（**必须存储，用于数据隔离**） |
| `create_time` | int | 首次登录时间戳 |

> ⚠️ `group_id` 和 `pgroup_id` 是必须存储的字段。缺少这两个字段将导致无法按组织查询用户列表、无法实现数据隔离。

### 6.2 Upsert 逻辑

```
通过 openid 查询本地用户
  │
  ├── 记录存在 → 更新: truename / mobile / email / username / avatar / group_id / pgroup_id
  │
  └── 记录不存在 → 创建完整新记录（uid, openid, group_id, pgroup_id, create_time 等）
```

**重要：** 每次用户登录都执行 upsert，确保本地用户的基础信息与 UCenter 保持同步。`group_id` 和 `pgroup_id` 也需要随每次认证更新（用户可能切换组织）。

---

## 7. Session 管理

### 7.1 Session 缓存策略

Session 中存储的用户对象包含 `sid` 字段（当前 Token 值）。

命中缓存的条件：
1. Session 中存在 `user` 对象
2. `user.sid === 当前请求的 Token`
3. `forceNew` 标志为 false

任意条件不满足，则重新请求 UCenter。

### 7.2 Session 写入时机

- **写入：** UCenter 返回有效用户数据、完成本地 upsert 之后
- **清除：** UCenter 返回空数据时、UCenter 请求异常时、用户主动退出登录时

### 7.3 SiblingSystem 不写入 Session

`sibling_system` 位于 `result` 顶层（`result['sibling_system']`，**不在** `result['data']` 内），数据体积较大，**不写入 Session**，仅在实时响应中返回给前端。Session 中的用户对象不包含此字段。

### 7.4 Go 环境 Session 实现建议

Go 无框架原生 Session，建议用内存 Map 实现：

```go
// key = token, value = *sessionEntry（含 SessionUser + flags）
// 建议设置 TTL（30分钟），后台 goroutine 定期清理过期条目，防止内存泄漏
// flags 字段用于存储独立的 Session 标记（如 ignoreVipUpgrade），与用户对象分离
```

---

## 8. Token 提取优先级

子系统从请求中提取 Token 的顺序（优先级由高到低）：

```
1. URL Query 参数：?token=xxx
2. 请求 Header：X-Token: xxx
3. Cookie：Cookie[UC_SID_KEY]=xxx   （UC_SID_KEY 从 /api/config 获取）
4. 静态属性注入：Auth::$sid          （由调用方预设，用于 CLI/脚本等非 HTTP 场景手动注入）
```

> 所有优先级均未找到有效 Token，则视为未登录请求。

---

## 9. 各语言实现要点

### 9.1 需实现的两个核心模块

#### 模块一：UCenter HTTP 客户端

负责与 UCenter 通信，需实现：

- `SetBaseURL(url)` — 设置 UC 根地址
- `GetSettings(key)` — 获取并缓存 `/api/config`（返回 `UC_SID_KEY` 等）
- `Request(path, params, method, token)` — 通用 HTTP 请求（GET/POST JSON）
- `GetUserInfoBySID(sid, extraParams)` — 调用用户信息接口
- `GetOrgInfo(orgID)` — 调用组织信息接口（`POST /api/Organizations/lists`）
- `BaseURL()` — 返回 UC 根地址（供前端构造登录 URL）

并发安全要求：Settings 缓存需加读写锁（Go）/ 使用线程安全机制（Java/Python）。

#### 模块二：认证器（Authenticator / Auth）

负责请求级别的用户认证，需实现：

- `GetBaseInfo(request, forceNew)` — 核心方法，返回当前请求的用户
- `User(request)` — 获取用户，未登录则抛错/返回错误
- `Check(request)` — 检查是否已登录，返回 bool
- `GetUserID(request)` — 获取当前用户 ID
- `ClearSession(request)` — 清除当前 Token 的 Session（退出登录）
- `GetIgnoreVipUpgrade(request)` — 读取 ignoreVipUpgrade 标记（§5.8）
- `SetIgnoreVipUpgrade(request, value)` — 设置 ignoreVipUpgrade 标记（§5.8）

依赖两个可替换的接口：
- `SessionStore` — 会话存储（内存/Redis/JWT/框架原生Session均可）；需支持 `SetFlag`/`GetFlag` 存储独立标记
- `UserRepository` — 本地用户持久化（任意 ORM/DB 均可）

### 9.2 PHP（ThinkPHP 框架）

```php
// Token 提取
$token = Request::get('token')
      ?? Request::header('X-Token')
      ?? cookie(UCenterApi::getUcSettings('UC_SID_KEY'));

// UCenter 请求用 curl，强制 HTTP，Content-Type: application/json
// Session 使用框架原生 session() 函数
```

### 9.3 Go

```go
// 结构体替代静态类，依赖注入替代全局变量
client := auth.NewUCenterClient("http://uc.example.com", "maker")

// 系统启动时预加载 UC_SID_KEY（缓存避免每次请求都调用 /api/config）
_ = client.GetUCSIDKey()

sessionStore := auth.NewSessionStore()   // 内存 Session，含 TTL + 后台清理 + flags 存储
userRepo     := auth.NewUserRepository(db)
authenticator := auth.NewAuthenticator(client, sessionStore, userRepo, "maker")

// 在 HTTP Handler 中使用
user, err := authenticator.GetBaseInfo(c, false)

// 强制刷新（getUserInfo 场景）
user, err := authenticator.GetBaseInfo(c, true)
```

### 9.4 其他语言通用要求

- HTTP 客户端超时设为 **10 秒**
- POST body 序列化为 **JSON**
- 请求头加 `Content-Type: application/json`
- 内部请求将 `https://` 替换为 `http://`
- 不校验 SSL 证书（内网场景）

---

### 9.5 PHP - Passport 控制器（OAuth2 跳转接口）

子系统一般封装一个 `Passport` 控制器，对前端提供统一的跳转地址接口，底层调用 UCenter OAuth2 端点。

#### getUcUrl 公共方法

```php
public function getUcUrl($action, $redirect_uri = '', $params = [])
{
    if (empty($redirect_uri)) {
        $redirect_uri = isset($_SERVER['HTTP_REFERER']) ? $_SERVER['HTTP_REFERER'] : '*';
    }
    $data = [
        'client_id'     => config('setting.OAuth.client_id'),  // OAuth 应用 ID
        'response_type' => 'code',
        'redirect_uri'  => $redirect_uri,
        'scope'         => 'basic',
        'state'         => 'maker',       // 当前子系统标识
        'platform'      => 'maker',
    ];
    // select_org_type、login_branch_common 类 action 跳转到 space，其他跳回原始页
    $data['to'] = in_array($action, ['select_org_type', 'login_branch_common']) ? 'space' : 'original';
    $data = array_merge($data, $params);

    $url = UCenterApi::getUcSettings('UC_BASE_URL') . '/api/Oauth2/' . $action . '?' . http_build_query($data);
    return $url;
}
```

#### 支持的 Action 与对应接口

| Action | 子系统路由（GET） | 说明 |
|--------|-----------------|------|
| `login` | `/api/passport/doLogin` | 生成登录跳转 URL |
| `logout` | `/api/passport/doLogout` | 清除本地 Session 后生成退出跳转 URL |
| `reg` | `/api/passport/doReg` | 生成注册跳转 URL |
| `join_branch` | `/api/passport/doJoinBranch` | 生成加入机构跳转 URL |
| `login_branch_common` | `/api/passport/changeOrg` | 生成机构切换跳转 URL（`to=space`） |
| `reg_branch_common` | `/api/passport/regBranch` | 生成创建/加入机构跳转 URL |
| `reg_branch_common` | `/api/passport/createOrg` | 同上，创建机构入口 |

#### 其他接口

| 子系统路由（GET） | 说明 |
|-----------------|------|
| `/api/passport/toPersonal` | 返回 `{UC_BASE_URL}/personal/home`，跳转个人中心 |
| `/api/passport/getUserInfo` | 强制刷新当前用户信息（调用 `Auth::getBaseInfo(true)`），并附加 `ignoreVipUpgrade` 标记 |
| `/api/passport/doRmToken` | 清除本地 Session，返回 `{UC_BASE_URL}/api/Oauth2/rmtoken` URL |

> **注意：** 所有 `do*` 接口均返回一个 URL 字符串，前端收到后自行执行跳转（`window.location.href = url`）。
>
> **Go 实现说明：** Go 子系统使用简化 URL 格式（无 OAuth2 `client_id`），直接构造 `{UC_BASE_URL}/login?redirect_url=...` 形式，适用于不需要标准 OAuth2 授权码流程的场景。

---

### 9.6 前端 JavaScript 调用（user.js）

前端通过封装的 `request` 工具调用子系统 Passport 接口，由后端构造并返回 UCenter 跳转 URL：

```js
import request from '@/utils/request'

// 跳转登录
export function login(params) {
  return request({ url: '/api/passport/doLogin', method: 'get', params })
}

// 退出登录（全局退出，展示退出 UI）
export function logout(params) {
  return request({ url: '/api/passport/doLogout', method: 'get', params })
}

// 退出并销毁 Token（直接销毁，无退出 UI）
export function rmToken(params) {
  return request({ url: '/api/passport/doRmToken', method: 'get', params })
}

// 跳转注册
export function reg(params) {
  return request({ url: '/api/passport/doReg', method: 'get', params })
}

// 切换机构
export function changeOrg(params) {
  return request({ url: '/api/passport/changeOrg', method: 'get', params })
}

// 获取当前用户信息（强制刷新，含 ignoreVipUpgrade）
export function getUserInfo(params) {
  return request({ url: '/api/passport/getUserInfo', method: 'get', params })
}

// 跳转个人中心
export function toPersonal(params) {
  return request({ url: '/api/passport/toPersonal', method: 'get', params })
}

// 注册/加入机构
export function regBranch(params) {
  return request({ url: '/api/passport/regBranch', method: 'get', params })
}

// 创建机构
export function createOrg(params) {
  return request({ url: '/api/passport/createOrg', method: 'get', params })
}

// 获取用户机构列表（直接请求 UCenter，绕过子系统后端）
export function getUserGroupList(params) {
  return request({
    url: baseUrl.UC_BASE_URL + '/api/Users/getUserGroupList',
    method: 'get',
    params
  })
}
```

> **注意：** `getUserGroupList` 直接调用 UCenter 的 `/api/Users/getUserGroupList` 接口，适用于前端直接与 UCenter 通信的场景，请求时需携带有效 Token（Cookie 中的 `UC_SID_KEY` 对应字段）。

---

## 10. 子系统必须暴露的接口

> ⚠️ **本节为必须实现的部分，是之前对接中最常遗漏的部分。**

子系统除了调用 UC，自身也需要对前端暴露以下接口：

### 10.1 获取认证配置（公开接口，无需登录）

```
GET /api/auth/info
```

**响应：**
```json
{
  "uc_login_url":   "{UC_BASE_URL}/login",
  "uc_logout_url":  "{UC_BASE_URL}/logout",
  "uc_rmtoken_url": "{UC_BASE_URL}/api/Oauth2/rmtoken"
}
```

**用途：** 前端未登录时，从此接口获取 UC 登录跳转地址。该接口**不需要认证**，必须公开。

---

### 10.2 退出登录（需要 Token）

```
POST /api/auth/logout
X-Token: {token}
```

**处理逻辑：**
1. 从请求中提取 Token
2. 清除该 Token 对应的服务端 Session 缓存
3. 返回 UC 登出地址供前端跳转

**响应：**
```json
{
  "uc_logout_url":  "{UC_BASE_URL}/logout",
  "uc_rmtoken_url": "{UC_BASE_URL}/api/Oauth2/rmtoken"
}
```

---

### 10.3 获取当前用户信息（需要 Token）

```
GET /api/me
X-Token: {token}
```

**响应：** 返回认证后的 Session 用户对象（§5.3 中存入 Session 的字段 + visit_status + is_author + sibling_system）。

**用途：** 前端账号管理页面、用户信息展示均从此接口取数据，**不应从 SystemConfig 等业务配置中读取用户身份信息**。

---

### 10.4 组织列表（需要 Token）

```
GET /api/organizations
X-Token: {token}
```

**处理逻辑：**
- 普通用户：仅返回自己所属组织（`pgroup_id`）的信息
- 超级管理员（`group_id = "0"`）：返回所有已接入组织

**重要：** 返回结果中，当前用户所属组织的信息**优先从 Session 的 `group_info` 字段取**（不需要额外调用 UC），其他组织通过 `POST /api/Organizations/lists` 获取。即使本地 DB 尚无数据（系统刚上线），也能正确返回当前用户的组织信息。

**响应示例：**
```json
[
  {
    "pgroup_id": "lkjy",
    "user_count": 5,
    "last_active_at": 1709123456,
    "uc_info": { /* UC 返回的组织详情 */ }
  }
]
```

---

### 10.5 Passport 接口（§9.5 对应的 Go 路由）

以下接口提供与 PHP Passport 控制器对应的功能：

| 方法 | 路由 | 是否需要登录 | 说明 |
|------|------|------------|------|
| GET | `/api/passport/doLogin` | 否 | 返回 UC 登录跳转 URL |
| GET | `/api/passport/doReg` | 否 | 返回 UC 注册跳转 URL |
| GET | `/api/passport/doJoinBranch` | 否 | 返回加入机构跳转 URL |
| GET | `/api/passport/regBranch` | 否 | 返回注册/加入机构 URL |
| GET | `/api/passport/createOrg` | 否 | 返回创建机构 URL |
| GET | `/api/passport/toPersonal` | 否 | 返回 UC 个人中心 URL |
| GET | `/api/passport/doLogout` | 是 | 清除 Session + 返回退出 URL |
| GET | `/api/passport/doRmToken` | 是 | 清除 Session + 返回 rmtoken URL |
| GET | `/api/passport/changeOrg` | 是 | 返回机构切换跳转 URL |
| GET | `/api/passport/getUserInfo` | 是 | 强制刷新用户信息（含 ignoreVipUpgrade） |

所有接口均返回 `{ "url": "..." }` 格式，前端收到后执行跳转。

---

## 11. 前端 SPA 对接要点

> ⚠️ **原文档完全缺失前端视角，是引发大量问题的根本原因。**

### 11.1 Token 生命周期管理

UC 登录成功后，会将 Token 写入 Cookie（`_SKILLBOX_SID_DEV`），前端从cookie中读取Token：

```typescript
// lib/auth.ts

import Cookies from 'js-cookie';

const TOKEN_KEY = '_SKILLBOX_SID_DEV';


/** 获取当前 Token（Cookie 中） */
export function getToken(): string | null {
  return Cookies.get(TOKEN_KEY) || null;
}

/** 清除 Token（退出登录时调用） */
export function clearToken(): void {
  Cookies.remove(TOKEN_KEY);
}

/** 初始化：优先从 URL 提取，再读缓存 */
export function initToken(): string | null {
  return getToken();
}
```

### 11.2 API 客户端拦截器

所有业务请求必须携带 Token，同时处理 401 跳转：

```typescript
// lib/api-client.ts

import axios from 'axios';
import { getToken } from './auth';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,  // ⚠️ 必须！使 Cookie（如 UC 设置的 uc_sid）自动随请求发送
});

// 请求拦截器：自动注入 X-Token header
api.interceptors.request.use(config => {
  const token = getToken();
  if (token) {
    config.headers['X-Token'] = token;
  }
  return config;
});

// 响应拦截器：401 → 跳转到登录引导页
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
```

### 11.3 登录引导页

子系统**不实现登录表单**，只实现一个"引导跳转"页面：

```typescript
// pages/Login.tsx

useEffect(() => {
  // UC 回调后携带 token，优先处理
  const token = initToken();
  if (token) {
    window.location.href = '/admin';  // 有 token，直接进入
    return;
  }
  // 无 token，获取 UC 登录地址
  api.get('/auth/info').then(res => {
    const redirectUrl = encodeURIComponent(window.location.origin + '/login');
    setUcLoginUrl(`${res.data.uc_login_url}?redirect_url=${redirectUrl}`);
  });
}, []);
```

### 11.4 退出登录

```typescript
const handleLogout = async () => {
  const res = await api.post('/auth/logout');     // 清除服务端 Session
  clearToken();                                    // 清除前端 token
  window.location.href = res.data.uc_logout_url;  // 跳转 UC 全局登出
  // 或：window.location.href = res.data.uc_rmtoken_url; // 直接销毁 Token
};
```

### 11.5 应用入口初始化

在应用根组件（App.tsx）的 `useEffect` 中调用 `initToken()`，确保 UC 回调的 token 在任何路由下都能被提取：

```typescript
useEffect(() => {
  initToken();
}, []);
```

### 11.6 CORS 配置要求

服务端必须在 CORS 响应头中允许 `X-Token`，否则浏览器会拦截请求：

```go
// Go / Gin 示例
cors.New(cors.Config{
  AllowHeaders: []string{
    "Origin", "Content-Type", "Accept", "Authorization", "X-Token",  // ⚠️ 必须包含 X-Token
  },
  AllowCredentials: true,  // ⚠️ 必须！Cookie 跨域时需要
})
```

---

## 12. 数据隔离策略

> ⚠️ **原文档仅一行提示，缺少具体实施方案。**

### 12.1 隔离粒度选择

| 粒度 | 字段 | 适用场景 |
|------|------|---------|
| VIP 父组织级（**推荐**） | `pgroup_id` | 同一 VIP 机构下的所有子组织共享数据（如集团与下属学院） |
| 当前组织级 | `group_id` | 每个组织数据完全独立互不可见 |

**推荐使用 `pgroup_id` 作为隔离键**，原因：
- 普通组织（is_vip=0）的 pgroup_id 指向其归属的 VIP 组织
- VIP 组织的 pgroup_id 等于自身 group_id
- 以 pgroup_id 隔离，同机构下的子组织天然可共享数据

### 12.2 超级管理员特判

```
if group_id == "0":
    # 超级管理员，不加任何 WHERE 过滤，可查看所有组织数据
else:
    # 普通用户，WHERE pgroup_id = user.pgroup_id
```

### 12.3 业务数据表必须加字段

所有需要隔离的业务数据表均需添加：

```sql
pgroup_id VARCHAR(128) NOT NULL DEFAULT '' COMMENT 'VIP父组织ID，用于数据隔离',
```

> 建议同时加索引：`INDEX idx_pgroup_id (pgroup_id)`

### 12.4 各操作的隔离实现模式

**查询（List）：**
```go
query := db.Model(&Model{})
if !user.IsSuperAdmin() {
    query = query.Where("pgroup_id = ?", user.PGroupID)
}
query.Find(&results)
```

**创建（Create）：**
```go
record.PGroupID = user.PGroupID  // 自动写入当前用户的组织
db.Create(&record)
```

**更新/删除（Update/Delete）：**
```go
// 防止跨组织操作：WHERE id=? AND pgroup_id=?
query := db.Where("id = ?", id)
if !user.IsSuperAdmin() {
    query = query.Where("pgroup_id = ?", user.PGroupID)
}
if err := query.First(&record).Error; err != nil {
    // 返回 404，不暴露是权限问题还是记录不存在
}
```

### 12.5 含默认值的配置隔离（如 SystemConfig）

某些全局配置需要"有组织专属配置则用专属，否则用全局默认"的策略：

```
pgroup_id = ""（空字符串）→ 全局默认配置
pgroup_id = "lkjy"       → 鹿课教育的专属配置
```

**查询逻辑：**
```
1. 查 WHERE pgroup_id = user.PGroupID
2. 不存在 → 查 WHERE pgroup_id = ""（全局默认）
3. 全局默认不存在 → 自动创建默认记录
```

**更新逻辑：**
```
1. 查找当前组织的专属配置（pgroup_id = user.PGroupID）
2. 不存在 → 基于全局默认复制一份，pgroup_id 设为 user.PGroupID
3. 在专属配置上进行更新
```

---

## 13. 常见问题

### Q1: 子系统是否需要实现登录接口？

**不需要登录表单，但需要实现以下三件事：**
1. 暴露 `GET /api/auth/info` 公开接口，返回 UC 登录 URL
2. 实现前端登录引导页（/login），展示"前往UC登录"按钮
3. 在应用入口处调用 `initToken()` 捕获 UC 回调的 `?token=`

### Q2: Token 失效后如何处理？

UCenter 接口返回 `data` 为空时，说明 Token 无效（过期或非法）。此时：
1. 清除本地 Session 缓存
2. 返回 HTTP 401
3. 前端检测到 401 → 跳转到 /login 页
4. 用户重新登录 UC

### Q3: 用户与组织、组织与组织的之间关系？

1. 用户可以归属于多个组织，每个组织都有对应的角色（roles），权限隔离
2. 组织分为普通组织（is_vip=0）和vip组织（is_vip=1），普通组织归属在vip组织下成为其二级组织，举例如下：
   现有普通组织名称为技师学院，group_id为jsxy；vip组织名称为鹿课教育，group_id为lkjy
   技师学院是鹿课教育下的二级组织，那么它的group_id就是jsxy，pgroup_id是lkjy
   鹿课教育是vip组织，那么它的group_id是lkjy，pgroup_id还是lkjy

### Q4: 多个子系统共享同一个 UCenter，openid 会重复吗？

**不会。** `openid` 是 UCenter 全局唯一标识，同一个自然人在所有子系统中 openid 相同，这正是跨系统 SSO 的基础。

### Q5: 本地 users 表的 uid 和 openid 有什么区别？

| 字段 | 类型 | 唯一性 | 建议用途 |
|------|------|--------|----------|
| `uid` | int | 唯一 | 数字 ID，可用于内部关联 |
| `openid` | string | 唯一 | **推荐作为跨系统关联键**，更稳定 |

建议以 `openid` 作为跨系统关联的唯一键，`uid` 作为辅助。

### Q6: 为什么每次登录都要 upsert 而不只是查询？

UCenter 中用户可能修改了手机号、邮箱、头像等信息，每次认证时同步更新本地记录，确保子系统展示的信息不过时，无需额外的信息同步机制。

### Q7: 账号管理页面的用户信息从哪里取？

**从 `GET /api/me` 接口取，不要从 SystemConfig 等业务配置中读取。**
- `/api/me` 返回当前登录用户的完整 UC 信息（truename、mobile、email、avatar、roles、group_id、pgroup_id 等）
- SystemConfig 中的 user_name、user_avatar 是平台展示配置，不代表当前登录用户的身份

### Q8: 组织列表接口在系统刚上线（本地 DB 无数据）时返回空怎么办？

**不应该返回空。** 实现时必须：
- 无论本地 DB 是否有数据，当前用户所属组织（`user.PGroupID`）**始终出现在返回列表中**
- 当前用户的组织详情从 Session 的 `group_info` 字段直接获取，无需查 DB 或调 UC
- 本地 DB 数据（user_count、last_active_at）是补充信息，为空时填 0 即可

### Q9: pgroup_id 从哪里取？

**从 `result.data.group_info.pgroup_id` 提取，不是 `result.data` 的直接字段。**

```go
// 正确
pGroupID := ""
if groupInfo, ok := data["group_info"].(map[string]interface{}); ok {
    pGroupID = groupInfo["pgroup_id"].(string)
}
// VIP 组织：pgroup_id == group_id，若为空则回退
if pGroupID == "" {
    pGroupID = groupID
}
```

### Q10: sibling_system 从哪里取？

**从 `result` 顶层读取，不在 `result.data` 内。**

```go
// 正确
siblingSystem := wrapper.Result.SiblingSystem  // result.sibling_system

// 错误
siblingSystem := wrapper.Result.Data["sibling_system"]  // ❌ 取不到
```

---

## 14. 典型错误总结（血泪教训）

> **本节记录实际对接中踩过的坑，后续项目对接前务必逐条核查。**

### ❌ 错误 1：前端不传 Token，所有接口返回 401

**原因：** 只实现了后端 token 提取逻辑，没有实现前端的 token 管理。

**必须做的事：**
- [ ] 应用入口调用 `initToken()`（从 URL ?token= 提取并存入 sessionStorage）
- [ ] api-client 请求拦截器注入 `X-Token` header
- [ ] api-client 响应拦截器处理 401 → 跳转 /login
- [ ] CORS 配置允许 `X-Token` header

---

### ❌ 错误 2：没有登录引导页，未登录用户无处跳转

**原因：** 误解"不需要登录接口"的含义。

**必须实现的最小登录流程：**
- [ ] `GET /api/auth/info` 公开接口（返回 uc_login_url）
- [ ] 前端 `/login` 引导页
- [ ] UC 登录回调处理（提取 ?token=，存储后跳转）

---

### ❌ 错误 3：没有退出登录功能

**原因：** 文档原版未描述退出流程。

**必须实现：**
- [ ] `POST /api/auth/logout` 后端接口（清除 Session，返回 uc_logout_url）
- [ ] 前端退出按钮：调接口 → clearToken() → 跳转 uc_logout_url
- [ ] 注意：只清本地 Session 不够，必须跳转 UC 才能完成全局登出

---

### ❌ 错误 4：组织列表 / 账号信息在系统刚上线时为空

**原因：** 组织列表只查本地 DB，但本地 DB 在首个用户登录前无数据。

**正确做法：**
- [ ] 始终将当前用户的 `pgroup_id` 加入组织列表（从 Session 取，不依赖 DB）
- [ ] 当前用户的 `group_info` 已在 Session 中，直接用，不要调 UC

---

### ❌ 错误 5：本地用户表缺少 group_id / pgroup_id

**原因：** 文档原版的最小字段列表中没有这两个字段。

**必须加：**
- [ ] `users` 表增加 `group_id`（索引）和 `pgroup_id`（索引）
- [ ] upsert 时同步更新这两个字段

---

### ❌ 错误 6：业务数据表没有 pgroup_id，导致隔离失效

**原因：** 实现了认证但没有实现数据隔离。

**每张需要隔离的业务表：**
- [ ] 加 `pgroup_id VARCHAR(128)` 字段和索引
- [ ] Create 时写入 `user.PGroupID`
- [ ] List/Update/Delete 查询时加 `WHERE pgroup_id = user.PGroupID`（超管跳过）

---

### ❌ 错误 7：混淆 result.user_groups 和 result.data.user_groups

**两个字段完全不同：**

| 位置 | 含义 |
|------|------|
| `result.user_groups` | 组织详情对象（与 group_info 相同） |
| `result.data.user_groups` | 该用户在当前组的**角色 ID 数组** |

---

### ❌ 错误 8：pgroup_id 从 result.data 直接读取

`result.data` 中没有 `pgroup_id` 直接字段，必须从 `result.data.group_info.pgroup_id` 提取。

---

### ❌ 错误 9：账号管理页面从 SystemConfig 读用户信息

SystemConfig 是平台展示配置（平台名称、Logo等），不代表当前登录用户。账号信息必须从 `GET /api/me` 接口取。

---

### ❌ 错误 10：sibling_system 从 result.data 中读取

`sibling_system` 在 `result` 顶层，**不在** `result.data` 内。

```go
// 正确
siblingSystem := wrapper.Result.SiblingSystem  // result.sibling_system

// 错误
siblingSystem := wrapper.Result.Data["sibling_system"]  // ❌ 取不到
```

### Q11： 子系统如何与ucenter交互
- > 首先需要在后端设置对应的oauth配置，如下配置
    'OAuth' => [
        'client_id' => '58DC5BAB',
    ]
- > user.ts将这个文件放到frontend\src\api，文件中封装了用户登录、注册等前端接口，需要在前端具体页面中调用
- > Passport.php文件封装了用户登录、注册等后端方法，需要在后端模块中转成对应语言的调用方法
- > 调用示例：前端点击登录按钮，会发送http请求到后端login()方法，login()经过验证封装会返回一个完整的url地址给前端，前端跳转到url地址进行登录
---

## 对接前自查清单

新项目对接 UC 前，按此清单逐条确认：

### 后端
- [ ] 配置 `UC_BASE_URL` 和 `PLATFORM`
- [ ] 启动时调用 `/api/config` 缓存 `UC_SID_KEY`
- [ ] 实现 `GET /api/auth/info`（公开，返回 uc_login_url / uc_logout_url / uc_rmtoken_url）
- [ ] 实现 `POST /api/auth/logout`（需 Token，清 Session，返回 uc_logout_url）
- [ ] 实现 `GET /api/me`（需 Token，返回当前用户完整信息）
- [ ] 实现 `GET /api/organizations`（需 Token，始终含当前用户组织）
- [ ] 实现 Passport 路由（§10.5）：doLogin / doReg / doLogout / doRmToken / changeOrg / getUserInfo 等
- [ ] 本地 users 表含 `group_id`、`pgroup_id` 字段，upsert 时同步
- [ ] 业务数据表含 `pgroup_id` 字段，CRUD 操作均加隔离逻辑
- [ ] CORS 允许 `X-Token` header，设置 `AllowCredentials: true`
- [ ] Session 实现支持独立 flag 存储（ignoreVipUpgrade 等）

### 前端
- [ ] 应用入口调用 `initToken()`
- [ ] api-client 请求拦截器注入 `X-Token`
- [ ] api-client 响应拦截器处理 401 → 跳转 /login
- [ ] 实现 `/login` 登录引导页（调 /auth/info 取 URL，展示跳转按钮）
- [ ] 退出登录：调 /auth/logout → clearToken() → 跳 uc_logout_url
- [ ] 账号管理页面数据来自 `GET /api/me`，非 SystemConfig

---

*文档根据 `UcenterApi.php`、`Auth.php`、`Passport.php`、`user.js`、`userInfo.md`（实际接口响应样本）及对应 Go 实现整理。v1.3 合并两份文档，补全 rmtoken 接口、Passport 控制器完整路由、ignoreVipUpgrade Session 标记、group_info 完整字段结构（含 VIP/有效期/pivot），并新增 §10.5 Passport 路由对照表，更新 §9.1 认证器必须方法清单。*
