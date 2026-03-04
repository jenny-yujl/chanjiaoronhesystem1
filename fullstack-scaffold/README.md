# Fullstack Scaffold Skill

这是一个全栈项目脚手架 skill，可以帮助 AI 快速创建一个可运行的 Go + React 全栈项目。

## 如何让其他 AI 使用这个 Skill

### 方法一：直接提供 Skill 内容

将以下两个文件的内容发送给 AI：
1. `SKILL.md` - 包含执行指南和项目结构说明
2. `references/templates.md` - 包含所有模板代码

### 方法二：使用 Prompt 模板

复制以下 prompt 发送给任何 AI：

---

**Prompt 模板：**

```
我需要你帮我创建一个全栈项目，技术栈如下：

后端：
- Go 1.22 + Gin 框架
- GORM + PostgreSQL
- JWT 认证
- Viper 配置管理

前端：
- React 19 + TypeScript
- Rsbuild 构建
- TailwindCSS 4
- React Router 7
- Axios

要求：
1. 后端可以将前端 dist 嵌入到二进制中，实现单一文件部署
2. 开发时支持热重载（后端用 Air，前端用 Rsbuild watch）
3. 前端 /api 请求自动代理到后端
4. 包含基础的用户模型和 JWT 认证中间件
5. 包含 dev.sh 一键启动脚本和 build.sh 生产构建脚本

请在以下目录创建完整的项目结构：<你的项目目录>
```

---

### 方法三：一键脚本

如果环境支持 bash，可以直接运行：

```bash
cd /path/to/skills/fullstack-scaffold
./scripts/create-project.sh myapp
```

## 文件清单

```
fullstack-scaffold/
├── SKILL.md                    # 主说明文档，包含 AI 执行指南
├── README.md                   # 本文件
├── references/
│   └── templates.md            # 完整的模板代码
└── scripts/
    └── create-project.sh       # 一键创建项目脚本
```

## 适用场景

- 创建新的全栈 Web 应用
- 初始化 Go + React 项目
- 需要单一二进制部署的项目
- 需要快速原型开发的项目

## 注意事项

1. **数据库**：默认使用 PostgreSQL，需要先创建数据库
2. **Node.js**：需要安装 Node.js 和 pnpm
3. **Go**：需要 Go 1.22 或更高版本
