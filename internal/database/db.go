package database

import (
	"app/internal/models"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func Connect(dsn string) error {
	if dsn == "" {
		return nil
	}

	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return err
	}
	DB = db

	// Auto migrate models
	return DB.AutoMigrate(&models.User{}, &models.Section{}, &models.Module{}, &models.SystemConfig{}, &models.Banner{}, &models.StatItem{}, &models.Product{}, &models.Menu{}, &models.AppToolCategory{}, &models.AppTool{}, &models.Template{}, &models.Announcement{})
}
