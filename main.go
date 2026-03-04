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
	"app/internal/auth"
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
	
	// 初始化菜单数据
	if err := handlers.SeedMenus(); err != nil {
		log.Printf("Failed to seed menus: %v", err)
	}

	// 4. Initialize UC Auth chain
	ucClient := auth.NewUCenterClient(cfg.UCBaseURL, cfg.Platform)
	// 预加载 UC_SID_KEY，启动时缓存一次
	// log.Printf("UC SID Key: %s", ucClient.GetUCSIDKey())

	sessionStore := auth.NewSessionStore()
	userRepo := auth.NewUserRepository(database.DB)
	authenticator := auth.NewAuthenticator(ucClient, sessionStore, userRepo, cfg.Platform)

	// 5. Setup Router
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
		handlers.SetupRoutes(api, authenticator, ucClient, cfg.UCBaseURL, cfg.Platform, cfg.ClientID)
	}

	// Static Files
	// Ensure public/uploads exists
	if err := os.MkdirAll("public/uploads", 0755); err != nil {
		log.Printf("Failed to create uploads directory: %v", err)
	}
	
	// Serve static files from public/uploads
	// Use absolute path or relative to working directory
	// Note: gin.Static serves files under the given root directory.
	// If root is "public/uploads", accessing /uploads/file.jpg maps to public/uploads/file.jpg
	r.Static("/uploads", "./public/uploads")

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
			log.Printf("Warning: Failed to get dist sub filesystem (maybe not built yet): %v", err)
			r.NoRoute(func(c *gin.Context) {
				c.JSON(404, gin.H{"error": "Frontend not found"})
			})
		} else {
			r.Use(static.Serve("/", EmbedFileSystem{FileSystem: http.FS(distFS)}))
			r.NoRoute(func(c *gin.Context) {
				if !strings.HasPrefix(c.Request.URL.Path, "/api") {
					if len(embeddedIndexHtml) > 0 {
						c.Data(200, "text/html", embeddedIndexHtml)
					} else {
						c.String(404, "Index HTML not found")
					}
				}
			})
		}
	}

	// Start Server
	log.Printf("Server starting on port %s", cfg.Port)
	r.Run(":" + cfg.Port)
}
