# 模板代码

本文件包含创建全栈项目所需的所有模板代码。按顺序创建即可。

---

## 后端模板

### go.mod

```
module app

go 1.22

require (
	github.com/gin-contrib/cors v1.7.2
	github.com/gin-contrib/static v1.1.0
	github.com/gin-gonic/gin v1.9.1
	github.com/golang-jwt/jwt/v5 v5.3.0
	github.com/google/uuid v1.6.0
	github.com/spf13/viper v1.18.2
	golang.org/x/crypto v0.19.0
	gorm.io/driver/postgres v1.5.6
	gorm.io/gorm v1.25.7
)
```

### main.go

```go
package main

import (
	"embed"
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"app/config"
	"app/internal/database"
	"app/internal/handlers"
	"app/internal/middleware"

	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"
)

//go:embed frontend/dist/*
var embeddedFrontend embed.FS

//go:embed frontend/dist/index.html
var embeddedIndexHtml []byte

// EmbedFileSystem implements static.ServeFileSystem interface
type EmbedFileSystem struct {
	http.FileSystem
}

func (e EmbedFileSystem) Exists(prefix string, path string) bool {
	_, err := e.Open(path)
	return err == nil
}

func main() {
	// 1. Parse Command Line Flags
	staticDir := flag.String("static-dir", "", "Path to external frontend static directory")
	port := flag.String("port", "", "Server port")
	flag.Parse()

	// 2. Load Config
	cfg := config.Load()
	if *staticDir != "" {
		cfg.StaticDir = *staticDir
	}
	if *port != "" {
		cfg.Port = *port
	}

	// 3. Initialize Database
	if err := database.Connect(cfg.DatabaseURL); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// 4. Setup Router
	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(middleware.Logger())
	r.Use(middleware.CORS())

	// API Routes
	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(200, gin.H{"status": "ok"})
		})
		handlers.SetupRoutes(api)
	}

	// Static Files
	os.MkdirAll("public/uploads", 0755)
	r.Static("/uploads", "public/uploads")

	// Frontend
	if cfg.StaticDir != "" {
		log.Printf("Serving frontend from: %s", cfg.StaticDir)
		r.Use(static.Serve("/", static.LocalFile(cfg.StaticDir, true)))
		r.NoRoute(func(c *gin.Context) {
			if !strings.HasPrefix(c.Request.URL.Path, "/api") {
				c.File(filepath.Join(cfg.StaticDir, "index.html"))
			}
		})
	} else {
		log.Println("Serving frontend from embedded filesystem")
		distFS, err := fs.Sub(embeddedFrontend, "frontend/dist")
		if err != nil {
			log.Fatalf("Failed to get dist sub filesystem: %v", err)
		}
		r.Use(static.Serve("/", EmbedFileSystem{FileSystem: http.FS(distFS)}))
		r.NoRoute(func(c *gin.Context) {
			if !strings.HasPrefix(c.Request.URL.Path, "/api") {
				c.Data(200, "text/html", embeddedIndexHtml)
			}
		})
	}

	// Start Server
	log.Printf("Server starting on port %s", cfg.Port)
	r.Run(":" + cfg.Port)
}
```

### config/config.go

```go
package config

import (
	"log"
	"os"
	"strconv"

	"github.com/spf13/viper"
)

type Config struct {
	Port        string
	StaticDir   string
	DatabaseURL string
	JWTSecret   string
	JWTExpireHours int
}

func Load() *Config {
	viper.SetConfigFile(".env")
	viper.AutomaticEnv()
	
	if err := viper.ReadInConfig(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	cfg := &Config{
		Port:        getEnvOrDefault("PORT", "8080"),
		StaticDir:   os.Getenv("STATIC_DIR"),
		DatabaseURL: getEnvOrDefault("DATABASE_URL", ""),
		JWTSecret:   getEnvOrDefault("JWT_SECRET", "change-me-in-production"),
		JWTExpireHours: 24,
	}

	if hours := os.Getenv("JWT_EXPIRE_HOURS"); hours != "" {
		if h, err := strconv.Atoi(hours); err == nil {
			cfg.JWTExpireHours = h
		}
	}

	return cfg
}

func getEnvOrDefault(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	if value := viper.GetString(key); value != "" {
		return value
	}
	return defaultValue
}
```

### internal/database/db.go

```go
package database

import (
	"app/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func Connect(dsn string) error {
	if dsn == "" {
		return nil // Skip database connection if no DSN
	}

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return err
	}
	DB = db

	// Auto migrate models
	return DB.AutoMigrate(&models.User{})
}
```

### internal/models/models.go

```go
package models

import (
	"time"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type User struct {
	ID        uuid.UUID `json:"id" gorm:"type:uuid;primaryKey"`
	Email     string    `json:"email" gorm:"unique;not null"`
	Password  string    `json:"-"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func (u *User) BeforeCreate(tx *gorm.DB) error {
	u.ID = uuid.New()
	return nil
}

func (u *User) SetPassword(password string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	u.Password = string(hash)
	return nil
}

func (u *User) CheckPassword(password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(password))
	return err == nil
}
```

### internal/handlers/routes.go

```go
package handlers

import (
	"net/http"

	"app/internal/database"
	"app/internal/models"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.RouterGroup) {
	// Auth routes
	r.POST("/auth/register", Register)
	r.POST("/auth/login", Login)
	
	// Protected routes example
	// protected := r.Group("")
	// protected.Use(middleware.Auth())
	// protected.GET("/me", GetMe)
}

type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	Name     string `json:"name"`
}

func Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user := &models.User{
		Email: req.Email,
		Name:  req.Name,
	}
	if err := user.SetPassword(req.Password); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	if err := database.DB.Create(user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email already exists"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "User created successfully",
		"user":    user,
	})
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

func Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", req.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	if !user.CheckPassword(req.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	// TODO: Generate JWT token
	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"user":    user,
	})
}
```

### internal/middleware/auth.go

```go
package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func Auth(secret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		auth := c.GetHeader("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Missing token"})
			return
		}

		tokenStr := strings.TrimPrefix(auth, "Bearer ")
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
			return []byte(secret), nil
		})
		
		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid claims"})
			return
		}

		c.Set("user_id", claims["sub"])
		c.Next()
	}
}
```

### internal/middleware/cors.go

```go
package middleware

import (
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func CORS() gin.HandlerFunc {
	return cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:8080"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	})
}
```

### internal/middleware/logger.go

```go
package middleware

import (
	"log"
	"time"

	"github.com/gin-gonic/gin"
)

func Logger() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path

		c.Next()

		latency := time.Since(start)
		status := c.Writer.Status()
		method := c.Request.Method

		log.Printf("%s %s %d %v", method, path, status, latency)
	}
}
```

### internal/auth/jwt.go

```go
package auth

import (
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type Claims struct {
	UserID uuid.UUID `json:"user_id"`
	Email  string    `json:"email"`
	jwt.RegisteredClaims
}

func GenerateToken(userID uuid.UUID, email string, secret string, expireHours int) (string, error) {
	claims := Claims{
		UserID: userID,
		Email:  email,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   userID.String(),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Duration(expireHours) * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}

func ParseToken(tokenStr string, secret string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(tokenStr, &Claims{}, func(t *jwt.Token) (interface{}, error) {
		return []byte(secret), nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, jwt.ErrTokenInvalidClaims
	}

	return claims, nil
}
```

### .env

```env
# Server
PORT=8080

# Database
DATABASE_URL=postgres://user:password@localhost:5432/myapp?sslmode=disable

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRE_HOURS=24

# Logging
LOG_LEVEL=info
LOG_TO_FILE=false
LOG_DIR=logs
```

### .env.example

```env
# Server
PORT=8080

# Database (PostgreSQL)
DATABASE_URL=postgres://user:password@localhost:5432/myapp?sslmode=disable

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRE_HOURS=24

# Logging
LOG_LEVEL=info
LOG_TO_FILE=false
LOG_DIR=logs
```

### .air.toml

```toml
# Air 热重载配置
# 安装: go install github.com/air-verse/air@latest

root = "."
tmp_dir = "tmp"

[build]
  # 编译命令
  cmd = "go build -o ./tmp/main ."
  # 运行的二进制文件
  bin = "./tmp/main"
  # 运行参数
  args_bin = ["-static-dir=frontend/dist"]
  # 监听文件变化
  include_ext = ["go", "tpl", "tmpl", "html"]
  # 排除目录
  exclude_dir = ["assets", "tmp", "vendor", "frontend", "node_modules", "public", "logs", "dist"]
  # 排除文件
  exclude_file = []
  # 延迟重启 (毫秒)
  delay = 1000

[log]
  time = false

[color]
  main = "magenta"
  watcher = "cyan"
  build = "yellow"
  runner = "green"

[misc]
  clean_on_exit = true
```

### .gitignore

```gitignore
# Environment
.env
.env.local

# Go binary
tmp/
dist/

# Logs
logs/
*.log

# Runtime directories
public/temp/
public/uploads/

# IDE
.idea/
.vscode/
*.swp

# OS
.DS_Store
Thumbs.db
```

### dev.sh

```bash
#!/bin/bash
set -e

echo "🚀 启动开发环境..."

# Go bin 路径
GOBIN="${GOPATH:-$HOME/go}/bin"
AIR="$GOBIN/air"

# 检查 air 是否安装
if [ ! -f "$AIR" ]; then
    echo "❌ air 未安装，正在安装..."
    go install github.com/air-verse/air@latest
fi

# 先构建一次前端
echo "📦 构建前端..."
cd frontend
pnpm install
pnpm build
cd ..

# 启动前端 watch (后台)
echo "👀 启动前端 watch..."
cd frontend
pnpm build --watch &
FRONTEND_PID=$!
cd ..

# 捕获退出信号，清理后台进程
cleanup() {
    echo ""
    echo "🛑 停止开发环境..."
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM

# 启动 air (前台)
echo "🔥 启动 Go 热重载..."
echo "📍 访问: http://localhost:8080"
"$AIR"

# 清理
cleanup
```

### build.sh

```bash
#!/bin/bash
set -e

echo "🏗️  开始生产构建..."

# 创建 dist 目录
mkdir -p dist

# 构建前端
echo "📦 构建前端..."
cd frontend
pnpm install
pnpm build
cd ..

# 构建后端 (嵌入前端静态资源)
echo "🔧 构建后端..."
CGO_ENABLED=0 go build -ldflags="-s -w" -o dist/app .

echo "✅ 构建完成!"
echo "📁 输出: dist/app"
echo ""
echo "🚀 运行方式:"
echo "   ./dist/app"
echo ""
echo "⚙️  环境变量:"
echo "   PORT=8080 DATABASE_URL=\"...\" JWT_SECRET=\"...\" ./dist/app"
```

---

## 前端模板

### frontend/package.json

```json
{
  "name": "frontend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "rsbuild dev --open",
    "build": "rsbuild build",
    "preview": "rsbuild preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "axios": "^1.7.0",
    "clsx": "^2.1.1",
    "lucide-react": "^0.450.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.0.0",
    "tailwind-merge": "^2.5.0"
  },
  "devDependencies": {
    "@rsbuild/core": "^1.0.0",
    "@rsbuild/plugin-react": "^1.0.0",
    "@tailwindcss/postcss": "^4.0.0",
    "@testing-library/react": "^16.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "jsdom": "^25.0.0",
    "postcss": "^8.5.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

### frontend/rsbuild.config.ts

```typescript
import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

export default defineConfig({
  plugins: [pluginReact()],
  html: {
    title: 'My App',
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  output: {
    distPath: {
      root: 'dist',
    },
  },
});
```

### frontend/tsconfig.json

```json
{
  "compilerOptions": {
    "lib": ["DOM", "ES2020"],
    "jsx": "react-jsx",
    "target": "ES2020",
    "noEmit": true,
    "skipLibCheck": true,
    "useDefineForClassFields": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "module": "ESNext",
    "moduleDetection": "force",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "resolveJsonModule": true,
    "allowImportingTsExtensions": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "include": ["src"]
}
```

### frontend/postcss.config.js

```javascript
module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

### frontend/.gitignore

```gitignore
node_modules/
dist/
*.local
```

### frontend/src/index.tsx

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
```

### frontend/src/index.css

```css
@import 'tailwindcss';

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-sans);
}

:root {
  --background: #ffffff;
  --foreground: #171717;
  --muted: #f5f5f5;
  --muted-foreground: #737373;
  --border: #e5e5e5;
  --primary: #171717;
  --primary-foreground: #ffffff;
  --accent: #3b82f6;
  --accent-light: #e8f0fe;
  --font-sans: 'Inter', system-ui, sans-serif;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
  margin: 0;
  min-height: 100vh;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #d4d4d4;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a3a3a3;
}
```

### frontend/src/App.tsx

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import HomePage from './pages/HomePage';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

### frontend/src/App.css

```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}

.page {
  min-height: calc(100vh - 60px);
  padding: 2rem 0;
}
```

### frontend/src/env.d.ts

```typescript
/// <reference types="@rsbuild/core/types" />

declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}
```

### frontend/src/pages/HomePage.tsx

```tsx
import { useState, useEffect } from 'react';
import api from '../lib/api-client';
import { Button } from '../components/ui/Button';

export default function HomePage() {
  const [health, setHealth] = useState<string>('');

  useEffect(() => {
    api.get('/health')
      .then(res => setHealth(res.data.status))
      .catch(() => setHealth('error'));
  }, []);

  return (
    <div className="container">
      <div className="text-center py-20">
        <h1 className="text-4xl font-bold mb-4">Welcome to My App</h1>
        <p className="text-muted-foreground mb-8">
          A fullstack application built with Go + React
        </p>
        
        <div className="flex justify-center gap-4 mb-8">
          <Button>Get Started</Button>
          <Button variant="outline">Learn More</Button>
        </div>

        <p className="text-sm text-muted-foreground">
          API Status: <span className={health === 'ok' ? 'text-green-600' : 'text-red-600'}>
            {health || 'checking...'}
          </span>
        </p>
      </div>
    </div>
  );
}
```

### frontend/src/layouts/MainLayout.tsx

```tsx
import { Outlet, Link } from 'react-router-dom';

export default function MainLayout() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container flex items-center justify-between h-14">
          <Link to="/" className="font-semibold text-lg">
            My App
          </Link>
          <nav className="flex items-center gap-6">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
              Home
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 mt-auto">
        <div className="container text-center text-sm text-muted-foreground">
          © 2024 My App. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
```

### frontend/src/lib/api-client.ts

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### frontend/src/lib/utils.ts

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
}
```

### frontend/src/types/index.ts

```typescript
export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
```

### frontend/src/components/ui/Button.tsx

```tsx
import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-md font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          'disabled:pointer-events-none disabled:opacity-50',
          {
            'bg-primary text-primary-foreground hover:bg-primary/90': variant === 'default',
            'border border-border bg-transparent hover:bg-muted': variant === 'outline',
            'bg-transparent hover:bg-muted': variant === 'ghost',
            'bg-red-600 text-white hover:bg-red-700': variant === 'destructive',
          },
          {
            'h-8 px-3 text-sm': size === 'sm',
            'h-10 px-4': size === 'md',
            'h-12 px-6 text-lg': size === 'lg',
          },
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

export { Button };
```

### frontend/src/components/ui/Input.tsx

```tsx
import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium mb-1.5">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2',
            'text-sm placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-red-500 focus-visible:ring-red-500',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1.5 text-sm text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };
```

### frontend/src/hooks/useAuth.ts

```typescript
import { useState, useEffect } from 'react';
import api from '../lib/api-client';
import type { User } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me')
        .then(res => setUser(res.data.user))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return { user, loading, login, logout, isAuthenticated: !!user };
}
```

### frontend/src/contexts/AuthContext.tsx

```tsx
import { createContext, useContext, type ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<any>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}
```

---

## 快速检查清单

创建项目后，确保：

- [ ] `go mod tidy` 已执行，无依赖错误
- [ ] `cd frontend && pnpm install` 已执行
- [ ] `.env` 文件已创建并配置 DATABASE_URL
- [ ] PostgreSQL 数据库已创建
- [ ] `chmod +x dev.sh build.sh` 已执行
- [ ] `./dev.sh` 可正常启动
- [ ] 访问 http://localhost:8080 可看到页面
- [ ] 访问 http://localhost:8080/api/health 返回 `{"status":"ok"}`
