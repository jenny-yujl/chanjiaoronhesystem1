package main

import (
	"encoding/json"
	"fmt"
	"os"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

type Template struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `json:"name"`
	Type      string    `json:"type" gorm:"column:template_type"`
	Status    string    `json:"status" gorm:"default:active"`
}

func main() {
	dsn := "user_chanjiaoro_45267b72:7289bf1aa17465760b20c4be5e66ac0b@tcp(120.24.115.136:53186)/chanjiaoronhesystem1_trae_mysql_1772091044078_14861c84?charset=utf8mb4&parseTime=True&loc=Local"
	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		fmt.Printf("failed to connect database: %v\n", err)
		os.Exit(1)
	}

	var templates []Template
	db.Find(&templates)
	output, _ := json.MarshalIndent(templates, "", "  ")
	fmt.Println(string(output))
}
