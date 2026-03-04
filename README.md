# 产教融合系统

## 开发环境启动

### 1. 启动后端 (Go)
本项目已配置 `air` 实现热重载。当您修改 `.go` 文件时，服务会自动重启。

确保已安装 air:
```bash
go install github.com/air-verse/air@latest
```

启动命令：
```bash
air
```

或者使用普通模式：
```bash
go run main.go
```

### 2. 启动前端 (React)
前端使用 `rsbuild`，内置支持热模块替换 (HMR)。

```bash
cd frontend
npm install
npm run dev
```

### 配置说明
- 后端配置文件：`.env`
- 前端代理配置：`frontend/rsbuild.config.ts`
