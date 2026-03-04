package config

import (
	"log"
	"os"

	"github.com/spf13/viper"
)

type Config struct {
	Port        string
	StaticDir   string
	DatabaseURL string
	UCBaseURL   string
	Platform    string
	ClientID    string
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
		UCBaseURL:   getEnvOrDefault("UC_BASE_URL", "https://uc.v2.dev.skillbox.cn"),
		Platform:    getEnvOrDefault("PLATFORM", ""),
		ClientID:    getEnvOrDefault("CLIENT_ID", "58DC5BAB"),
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
