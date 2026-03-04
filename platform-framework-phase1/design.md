# 产教融合平台第一期框架设计文档

## 1. 技术架构

### 1.1 整体架构
采用前后端分离架构:
- 前端: React 19 + TypeScript + Tailwind CSS + Rsbuild
- 后端: Go 1.22 + Gin Framework + GORM
- 数据库: MySQL 8.0 / SQLite (开发环境)

### 1.2 项目结构

#### 前端项目结构
```
frontend/
├── src/
│   ├── api/           # API接口定义
│   ├── components/    # 公共组件 (UI, Layouts)
│   ├── lib/           # 工具库 (utils, hooks)
│   ├── pages/         # 页面组件
│   ├── types/         # 类型定义
│   ├── App.tsx        # 应用入口
│   └── index.css      # 全局样式 (Tailwind)
├── rsbuild.config.ts  # 构建配置
├── package.json
└── tsconfig.json
```

#### 后端项目结构
```
backend/
├── cmd/
│   └── server/        # 程序入口 (main.go)
├── internal/
│   ├── config/        # 配置加载
│   ├── handlers/      # HTTP处理函数 (Controller)
│   ├── middleware/    # 中间件 (Auth, CORS, Logger)
│   ├── models/        # 数据模型 (GORM struct)
│   ├── repository/    # 数据访问层 (DAO)
│   ├── service/       # 业务逻辑层
│   └── utils/         # 工具函数
├── pkg/               # 公共包
├── go.mod             # 依赖管理
└── config.yaml        # 配置文件
```

## 2. 数据库设计

### 2.1 核心表结构

#### 系统配置表 (sys_config)
```sql
CREATE TABLE sys_config (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) NOT NULL UNIQUE COMMENT '配置键',
    config_value TEXT COMMENT '配置值',
    config_type VARCHAR(50) COMMENT '配置类型',
    description VARCHAR(200) COMMENT '配置描述',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 数据字典表 (sys_dict)
```sql
CREATE TABLE sys_dict (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    dict_type VARCHAR(50) NOT NULL COMMENT '字典类型',
    dict_code VARCHAR(50) NOT NULL COMMENT '字典编码',
    dict_name VARCHAR(100) NOT NULL COMMENT '字典名称',
    dict_value VARCHAR(200) COMMENT '字典值',
    sort_order INT DEFAULT 0 COMMENT '排序',
    status TINYINT DEFAULT 1 COMMENT '状态:0-禁用,1-启用',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_type_code (dict_type, dict_code)
);
```

#### 操作日志表 (sys_log)
```sql
CREATE TABLE sys_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    module VARCHAR(50) COMMENT '操作模块',
    operation VARCHAR(100) COMMENT '操作类型',
    description VARCHAR(500) COMMENT '操作描述',
    request_url VARCHAR(200) COMMENT '请求URL',
    request_method VARCHAR(10) COMMENT '请求方法',
    request_params TEXT COMMENT '请求参数',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 3. 核心功能设计

### 3.1 菜单导航设计

#### 菜单数据结构
```go
type MenuItem struct {
    ID       string      `json:"id"`
    Name     string      `json:"name"`
    Path     string      `json:"path"`
    Icon     string      `json:"icon"`
    Children []MenuItem  `json:"children,omitempty"`
}
```

#### 菜单配置
菜单配置存储在前端代码中或通过后端API动态获取，包含所有模块的导航结构。

### 3.2 前端路由设计

#### 路由配置
```typescript
const router = createBrowserRouter([
    {
        path: '/',
        element: <MainLayout />,
        children: [
            { path: 'home', element: <HomePage /> },
            { path: 'resource/school', element: <PlaceholderPage /> },
            { path: 'resource/enterprise', element: <PlaceholderPage /> },
            { path: 'decision/industry', element: <PlaceholderPage /> },
            // ... 其他占位路由
            {
                path: 'system',
                children: [
                    { path: 'config', element: <SystemConfig /> },
                    { path: 'dict', element: <DataDict /> }
                ]
            }
        ]
    }
]);
```

### 3.3 主布局设计

#### 布局组件结构
```
MainLayout
├── Header (顶部导航栏)
│   ├── Logo
│   └── SystemInfo
├── Sidebar (侧边菜单)
│   └── Menu (动态/静态菜单)
└── Content (内容区域)
    └── Outlet (React Router)
```

## 4. API接口设计

### 4.1 系统配置接口

#### 获取配置列表
```
GET /api/v1/system/config
Response: {
    code: number,
    data: Config[],
    msg: string
}
```

#### 更新配置
```
PUT /api/v1/system/config/:key
Request: {
    value: string
}
```

### 4.2 数据字典接口

#### 字典列表
```
GET /api/v1/system/dict?type=
Response: {
    code: number,
    data: Dict[],
    msg: string
}
```

#### 创建字典
```
POST /api/v1/system/dict
Request: {
    dict_type: string,
    dict_code: string,
    dict_name: string,
    dict_value: string
}
```

## 5. 安全设计

### 5.1 数据安全
- 敏感数据加密存储 (如密码使用Bcrypt)
- 数据传输使用HTTPS

### 5.2 操作安全
- 敏感操作需要二次确认
- JWT Token认证机制
- 记录操作日志

## 6. 前端状态管理

使用React Context + Hooks或轻量级状态库(如Zustand)实现:

```typescript
interface AppState {
    systemConfig: Record<string, any>;
    menuCollapsed: boolean;
    user: User | null;
}
```

## 7. 错误处理

### 7.1 前端错误处理
- 统一的axios拦截器处理HTTP错误
- Error Boundary捕获渲染错误
- Toast/Notification提示用户

### 7.2 后端错误处理
- Gin Middleware统一恢复Panic
- 返回标准JSON错误响应格式
- 记录错误日志到文件或收集系统

## 8. 测试策略

### 8.1 单元测试
- 后端Handler/Service层核心业务逻辑测试 (Go Test)
- 前端工具函数测试 (Vitest)

### 8.2 集成测试
- API接口功能测试
- 数据库交互测试

## 9. 部署方案

### 9.1 开发环境
- 前端: rsbuild dev (端口3000)
- 后端: go run main.go (端口8080)
- 数据库: 本地MySQL/SQLite

### 9.2 生产环境
- 前端: 构建静态资源，Nginx托管
- 后端: 编译Go二进制文件，Docker容器部署
- 数据库: MySQL主从架构/云数据库
