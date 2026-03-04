---
name: fullstack-scaffold
description: 基于 Go+Gin 后端和 React+Rsbuild+TypeScript+TailwindCSS 前端的全栈项目脚手架。当用户需要创建新项目、初始化前后端框架时使用。支持本地开发和生产环境一键部署。
---

# Fullstack Scaffold Skill

> **给 AI 的说明**：这是一个全栈项目脚手架 skill。当用户要求创建新的全栈项目、初始化前后端框架、或创建 Go+React 项目时，请按照本文档的指引操作。

---

## 🤖 AI 执行指南

当用户请求创建全栈项目时，请按以下步骤执行：

### 第一步：创建目录结构

```bash
mkdir -p <项目名>/{config,internal/{handlers,middleware,models,database,auth},frontend/src/{components/ui,pages,layouts,lib,hooks,contexts,types},public/{uploads,temp},logs}
```

### 第二步：按顺序创建文件

请参考 `references/templates.md` 文件中的模板代码，按以下顺序创建文件：

**后端文件（按此顺序）：**
1. `go.mod` - Go 模块定义
2. `main.go` - 程序入口
3. `config/config.go` - 配置加载
4. `internal/database/db.go` - 数据库连接
5. `internal/models/models.go` - 数据模型
6. `internal/handlers/routes.go` - 路由注册
7. `internal/middleware/cors.go` - CORS 中间件
8. `internal/middleware/logger.go` - 日志中间件
9. `internal/middleware/auth.go` - 认证中间件
10. `internal/auth/jwt.go` - JWT 工具
11. `.env` - 环境变量（提醒用户修改数据库配置）
12. `.air.toml` - 热重载配置
13. `.gitignore` - Git 忽略规则
14. `dev.sh` - 开发启动脚本（记得 chmod +x）
15. `build.sh` - 生产构建脚本（记得 chmod +x）

**前端文件（按此顺序）：**
1. `frontend/package.json`
2. `frontend/tsconfig.json`
3. `frontend/rsbuild.config.ts`
4. `frontend/postcss.config.js`
5. `frontend/.gitignore`
6. `frontend/src/index.tsx`
7. `frontend/src/index.css`
8. `frontend/src/App.tsx`
9. `frontend/src/App.css`
10. `frontend/src/env.d.ts`
11. `frontend/src/pages/HomePage.tsx`
12. `frontend/src/layouts/MainLayout.tsx`
13. `frontend/src/lib/api-client.ts`
14. `frontend/src/lib/utils.ts`
15. `frontend/src/types/index.ts`
16. `frontend/src/components/ui/Button.tsx`
17. `frontend/src/components/ui/Input.tsx`

### 第三步：安装依赖并启动

```bash
# 后端依赖
go mod tidy

# 前端依赖
cd frontend && pnpm install && cd ..

# 添加执行权限
chmod +x dev.sh build.sh

# 启动开发环境
./dev.sh
```

### 第四步：告知用户

创建完成后，告知用户：
1. 访问 http://localhost:8080 查看应用
2. 需要配置 `.env` 中的 `DATABASE_URL` 连接真实数据库
3. 修改 `JWT_SECRET` 为安全的密钥

---

## 📋 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 后端框架 | Go + Gin | Go 1.22, Gin 1.9 |
| ORM | GORM | 1.25 |
| 数据库 | PostgreSQL | - |
| 认证 | JWT | golang-jwt/v5 |
| 配置 | Viper | 1.18 |
| 前端框架 | React | 19 |
| 类型系统 | TypeScript | 5.6 |
| 构建工具 | Rsbuild | 1.0 |
| CSS 框架 | TailwindCSS | 4.0 |
| 路由 | React Router | 7.0 |
| HTTP 客户端 | Axios | 1.7 |

---

## 📁 项目结构

```
project/
├── main.go                 # 程序入口（支持嵌入式静态文件）
├── go.mod                  # Go 模块定义
├── go.sum                  # 依赖锁定（go mod tidy 自动生成）
├── .env                    # 环境变量配置
├── .air.toml               # Air 热重载配置
├── .gitignore              # Git 忽略规则
├── dev.sh                  # 一键启动开发环境
├── build.sh                # 生产构建脚本
│
├── config/
│   └── config.go           # 配置加载
│
├── internal/
│   ├── handlers/
│   │   └── routes.go       # 路由注册 + 处理器
│   ├── middleware/
│   │   ├── auth.go         # JWT 认证中间件
│   │   ├── cors.go         # CORS 跨域中间件
│   │   └── logger.go       # 请求日志中间件
│   ├── models/
│   │   └── models.go       # 数据模型（User 等）
│   ├── database/
│   │   └── db.go           # 数据库连接
│   └── auth/
│       └── jwt.go          # JWT 生成和解析
│
├── frontend/
│   ├── package.json        # 依赖定义
│   ├── pnpm-lock.yaml      # 依赖锁定（pnpm install 自动生成）
│   ├── tsconfig.json       # TypeScript 配置
│   ├── rsbuild.config.ts   # Rsbuild 构建配置
│   ├── postcss.config.js   # PostCSS 配置
│   ├── .gitignore
│   └── src/
│       ├── index.tsx       # 入口文件
│       ├── index.css       # 全局样式 + TailwindCSS
│       ├── App.tsx         # 根组件
│       ├── App.css         # 应用样式
│       ├── env.d.ts        # 环境变量类型声明
│       ├── components/
│       │   └── ui/
│       │       ├── Button.tsx
│       │       └── Input.tsx
│       ├── pages/
│       │   └── HomePage.tsx
│       ├── layouts/
│       │   └── MainLayout.tsx
│       ├── lib/
│       │   ├── api-client.ts  # Axios 封装
│       │   └── utils.ts       # 工具函数（cn）
│       ├── hooks/
│       ├── contexts/
│       └── types/
│           └── index.ts
│
├── public/
│   ├── uploads/            # 用户上传文件
│   └── temp/               # 临时文件
│
└── logs/                   # 日志目录
```

---

## 🎯 关键特性

### 1. 单一二进制部署

生产构建后，前端静态文件嵌入到 Go 二进制中：

```go
//go:embed frontend/dist/*
var embeddedFrontend embed.FS
```

部署只需一个文件：`./dist/app`

### 2. 开发热重载

- **后端**：使用 Air 自动重编译
- **前端**：Rsbuild watch 模式，修改即时生效

### 3. API 代理

前端开发时，`/api/*` 自动代理到后端：

```typescript
// rsbuild.config.ts
proxy: {
  '/api': { target: 'http://localhost:8080' }
}
```

### 4. SPA Fallback

非 API 路由自动返回 `index.html`，支持前端路由。

---

## 🚀 启动方式

### 开发环境（推荐）

```bash
./dev.sh
# 访问 http://localhost:8080
```

### 分别启动

```bash
# 终端 1: 后端
air

# 终端 2: 前端
cd frontend && pnpm dev
# 访问 http://localhost:3000（自动代理 /api）
```

### 生产构建

```bash
./build.sh
# 生成 dist/app

# 运行
PORT=80 DATABASE_URL="..." JWT_SECRET="..." ./dist/app
```

---

## ⚙️ 环境变量

| 变量 | 说明 | 默认值 | 必填 |
|------|------|--------|------|
| `PORT` | 服务端口 | 8080 | 否 |
| `DATABASE_URL` | PostgreSQL 连接字符串 | - | 是 |
| `JWT_SECRET` | JWT 签名密钥 | - | 是（生产） |
| `JWT_EXPIRE_HOURS` | Token 过期时间（小时） | 24 | 否 |
| `STATIC_DIR` | 外部静态文件目录 | - | 否 |

---

## 📖 模板代码

所有模板代码存放在 [references/templates.md](references/templates.md)。

创建项目时，直接复制对应文件的模板代码即可。

---

## ✅ 创建后检查清单

- [ ] `go mod tidy` 执行成功
- [ ] `pnpm install` 执行成功
- [ ] `.env` 文件已配置 DATABASE_URL
- [ ] PostgreSQL 数据库已创建
- [ ] `./dev.sh` 可正常启动
- [ ] http://localhost:8080 可访问
- [ ] http://localhost:8080/api/health 返回 `{"status":"ok"}`

---

## ❓ 常见问题

### Q: 没有 PostgreSQL 怎么办？

可以先不配置 DATABASE_URL，项目仍能启动，但数据库相关功能不可用。

### Q: 没有 pnpm 怎么办？

```bash
npm install -g pnpm
```

### Q: Air 热重载不工作？

```bash
go install github.com/air-verse/air@latest
```

### Q: 端口被占用？

修改 `.env` 中的 `PORT` 变量。
