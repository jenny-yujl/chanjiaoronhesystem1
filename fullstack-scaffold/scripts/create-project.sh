#!/bin/bash
# 全栈项目创建脚本
# 用法: ./create-project.sh <project-name>

set -e

PROJECT_NAME=${1:-myapp}

echo "🚀 创建项目: $PROJECT_NAME"

# 创建目录结构
mkdir -p "$PROJECT_NAME"/{config,internal/{handlers,middleware,models,database,auth},frontend/src/{components/ui,pages,layouts,lib,hooks,contexts,types},public/{uploads,temp},logs,scripts}

cd "$PROJECT_NAME"

echo "📁 目录结构已创建"

# 创建 go.mod
cat > go.mod << 'EOF'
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
EOF

echo "✅ go.mod"

# 创建 .env
cat > .env << 'EOF'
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
EOF

echo "✅ .env"

# 创建 .gitignore
cat > .gitignore << 'EOF'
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
EOF

echo "✅ .gitignore"

# 创建 .air.toml
cat > .air.toml << 'EOF'
root = "."
tmp_dir = "tmp"

[build]
  cmd = "go build -o ./tmp/main ."
  bin = "./tmp/main"
  args_bin = ["-static-dir=frontend/dist"]
  include_ext = ["go", "tpl", "tmpl", "html"]
  exclude_dir = ["assets", "tmp", "vendor", "frontend", "node_modules", "public", "logs", "dist"]
  exclude_file = []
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
EOF

echo "✅ .air.toml"

# 创建 dev.sh
cat > dev.sh << 'DEVSH'
#!/bin/bash
set -e

echo "🚀 启动开发环境..."

GOBIN="${GOPATH:-$HOME/go}/bin"
AIR="$GOBIN/air"

if [ ! -f "$AIR" ]; then
    echo "❌ air 未安装，正在安装..."
    go install github.com/air-verse/air@latest
fi

echo "📦 构建前端..."
cd frontend
pnpm install
pnpm build
cd ..

echo "👀 启动前端 watch..."
cd frontend
pnpm build --watch &
FRONTEND_PID=$!
cd ..

cleanup() {
    echo ""
    echo "🛑 停止开发环境..."
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM

echo "🔥 启动 Go 热重载..."
echo "📍 访问: http://localhost:8080"
"$AIR"

cleanup
DEVSH

chmod +x dev.sh
echo "✅ dev.sh"

# 创建 build.sh
cat > build.sh << 'BUILDSH'
#!/bin/bash
set -e

echo "🏗️  开始生产构建..."

mkdir -p dist

echo "📦 构建前端..."
cd frontend
pnpm install
pnpm build
cd ..

echo "🔧 构建后端..."
CGO_ENABLED=0 go build -ldflags="-s -w" -o dist/app .

echo "✅ 构建完成!"
echo "📁 输出: dist/app"
BUILDSH

chmod +x build.sh
echo "✅ build.sh"

# 创建 config/config.go
cat > config/config.go << 'EOF'
package config

import (
	"log"
	"os"
	"strconv"

	"github.com/spf13/viper"
)

type Config struct {
	Port           string
	StaticDir      string
	DatabaseURL    string
	JWTSecret      string
	JWTExpireHours int
}

func Load() *Config {
	viper.SetConfigFile(".env")
	viper.AutomaticEnv()

	if err := viper.ReadInConfig(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	cfg := &Config{
		Port:           getEnvOrDefault("PORT", "8080"),
		StaticDir:      os.Getenv("STATIC_DIR"),
		DatabaseURL:    getEnvOrDefault("DATABASE_URL", ""),
		JWTSecret:      getEnvOrDefault("JWT_SECRET", "change-me-in-production"),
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
EOF

echo "✅ config/config.go"

# 创建 internal/database/db.go
cat > internal/database/db.go << 'EOF'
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
		return nil
	}

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return err
	}
	DB = db

	return DB.AutoMigrate(&models.User{})
}
EOF

echo "✅ internal/database/db.go"

# 创建 internal/models/models.go
cat > internal/models/models.go << 'EOF'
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
EOF

echo "✅ internal/models/models.go"

# 创建 internal/handlers/routes.go
cat > internal/handlers/routes.go << 'EOF'
package handlers

import (
	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.RouterGroup) {
	// Add your routes here
}
EOF

echo "✅ internal/handlers/routes.go"

# 创建 internal/middleware/cors.go
cat > internal/middleware/cors.go << 'EOF'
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
EOF

echo "✅ internal/middleware/cors.go"

# 创建 internal/middleware/logger.go
cat > internal/middleware/logger.go << 'EOF'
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
EOF

echo "✅ internal/middleware/logger.go"

# 创建 internal/middleware/auth.go
cat > internal/middleware/auth.go << 'EOF'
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
EOF

echo "✅ internal/middleware/auth.go"

# 创建 internal/auth/jwt.go
cat > internal/auth/jwt.go << 'EOF'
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
EOF

echo "✅ internal/auth/jwt.go"

# 创建 main.go
cat > main.go << 'EOF'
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

type EmbedFileSystem struct {
	http.FileSystem
}

func (e EmbedFileSystem) Exists(prefix string, path string) bool {
	_, err := e.Open(path)
	return err == nil
}

func main() {
	staticDir := flag.String("static-dir", "", "Path to external frontend static directory")
	port := flag.String("port", "", "Server port")
	flag.Parse()

	cfg := config.Load()
	if *staticDir != "" {
		cfg.StaticDir = *staticDir
	}
	if *port != "" {
		cfg.Port = *port
	}

	if err := database.Connect(cfg.DatabaseURL); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(middleware.Logger())
	r.Use(middleware.CORS())

	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(200, gin.H{"status": "ok"})
		})
		handlers.SetupRoutes(api)
	}

	os.MkdirAll("public/uploads", 0755)
	r.Static("/uploads", "public/uploads")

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

	log.Printf("Server starting on port %s", cfg.Port)
	r.Run(":" + cfg.Port)
}
EOF

echo "✅ main.go"

# ==================== 前端文件 ====================

# 创建 frontend/package.json
cat > frontend/package.json << 'EOF'
{
  "name": "frontend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "rsbuild dev --open",
    "build": "rsbuild build",
    "preview": "rsbuild preview"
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
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "postcss": "^8.5.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.6.0"
  }
}
EOF

echo "✅ frontend/package.json"

# 创建 frontend/tsconfig.json
cat > frontend/tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "lib": ["DOM", "ES2020"],
    "jsx": "react-jsx",
    "target": "ES2020",
    "noEmit": true,
    "skipLibCheck": true,
    "useDefineForClassFields": true,
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] },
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
EOF

echo "✅ frontend/tsconfig.json"

# 创建 frontend/rsbuild.config.ts
cat > frontend/rsbuild.config.ts << 'EOF'
import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

export default defineConfig({
  plugins: [pluginReact()],
  html: { title: 'My App' },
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
    distPath: { root: 'dist' },
  },
});
EOF

echo "✅ frontend/rsbuild.config.ts"

# 创建 frontend/postcss.config.js
cat > frontend/postcss.config.js << 'EOF'
module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
EOF

echo "✅ frontend/postcss.config.js"

# 创建 frontend/.gitignore
cat > frontend/.gitignore << 'EOF'
node_modules/
dist/
*.local
EOF

echo "✅ frontend/.gitignore"

# 创建 frontend/src/index.tsx
cat > frontend/src/index.tsx << 'EOF'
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
EOF

echo "✅ frontend/src/index.tsx"

# 创建 frontend/src/index.css
cat > frontend/src/index.css << 'EOF'
@import 'tailwindcss';

:root {
  --background: #ffffff;
  --foreground: #171717;
  --muted: #f5f5f5;
  --muted-foreground: #737373;
  --border: #e5e5e5;
  --primary: #171717;
  --primary-foreground: #ffffff;
  --accent: #3b82f6;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
  min-height: 100vh;
}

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
EOF

echo "✅ frontend/src/index.css"

# 创建 frontend/src/App.tsx
cat > frontend/src/App.tsx << 'EOF'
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
EOF

echo "✅ frontend/src/App.tsx"

# 创建 frontend/src/App.css
cat > frontend/src/App.css << 'EOF'
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}

.page {
  min-height: calc(100vh - 60px);
  padding: 2rem 0;
}
EOF

echo "✅ frontend/src/App.css"

# 创建 frontend/src/env.d.ts
cat > frontend/src/env.d.ts << 'EOF'
/// <reference types="@rsbuild/core/types" />

declare module '*.svg' {
  const content: string;
  export default content;
}
EOF

echo "✅ frontend/src/env.d.ts"

# 创建 frontend/src/pages/HomePage.tsx
cat > frontend/src/pages/HomePage.tsx << 'EOF'
import { useState, useEffect } from 'react';
import api from '../lib/api-client';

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
        <p className="text-gray-600 mb-8">
          A fullstack application built with Go + React
        </p>
        <p className="text-sm text-gray-500">
          API Status: <span className={health === 'ok' ? 'text-green-600' : 'text-red-600'}>
            {health || 'checking...'}
          </span>
        </p>
      </div>
    </div>
  );
}
EOF

echo "✅ frontend/src/pages/HomePage.tsx"

# 创建 frontend/src/layouts/MainLayout.tsx
cat > frontend/src/layouts/MainLayout.tsx << 'EOF'
import { Outlet, Link } from 'react-router-dom';

export default function MainLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="container flex items-center justify-between h-14">
          <Link to="/" className="font-semibold text-lg">My App</Link>
          <nav className="flex items-center gap-6">
            <Link to="/" className="text-sm text-gray-600 hover:text-gray-900">Home</Link>
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="border-t py-6 mt-auto">
        <div className="container text-center text-sm text-gray-500">
          © 2024 My App. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
EOF

echo "✅ frontend/src/layouts/MainLayout.tsx"

# 创建 frontend/src/lib/api-client.ts
cat > frontend/src/lib/api-client.ts << 'EOF'
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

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
EOF

echo "✅ frontend/src/lib/api-client.ts"

# 创建 frontend/src/lib/utils.ts
cat > frontend/src/lib/utils.ts << 'EOF'
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
EOF

echo "✅ frontend/src/lib/utils.ts"

# 创建 frontend/src/types/index.ts
cat > frontend/src/types/index.ts << 'EOF'
export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
}
EOF

echo "✅ frontend/src/types/index.ts"

# 创建 UI 组件
cat > frontend/src/components/ui/Button.tsx << 'EOF'
import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-md font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
          'disabled:pointer-events-none disabled:opacity-50',
          {
            'bg-gray-900 text-white hover:bg-gray-800': variant === 'default',
            'border border-gray-300 bg-transparent hover:bg-gray-100': variant === 'outline',
            'bg-transparent hover:bg-gray-100': variant === 'ghost',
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
EOF

echo "✅ frontend/src/components/ui/Button.tsx"

cat > frontend/src/components/ui/Input.tsx << 'EOF'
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
        {label && <label className="block text-sm font-medium mb-1.5">{label}</label>}
        <input
          ref={ref}
          className={cn(
            'flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2',
            'text-sm placeholder:text-gray-400',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-red-500 focus-visible:ring-red-500',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1.5 text-sm text-red-500">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };
EOF

echo "✅ frontend/src/components/ui/Input.tsx"

# 安装依赖
echo ""
echo "📦 安装后端依赖..."
go mod tidy

echo ""
echo "📦 安装前端依赖..."
cd frontend
pnpm install
cd ..

echo ""
echo "🎉 项目创建完成!"
echo ""
echo "📍 下一步:"
echo "   cd $PROJECT_NAME"
echo "   ./dev.sh"
echo ""
echo "📌 访问: http://localhost:8080"
