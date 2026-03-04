package main

import (
	"app/config"
	"app/internal/database"
	"fmt"
	"log"
)

func main() {
	cfg := config.Load()
	if err := database.Connect(cfg.DatabaseURL); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	if database.DB.Migrator().HasTable("templates") {
		fmt.Println("Table 'templates' exists.")
	} else {
		fmt.Println("Table 'templates' DOES NOT exist.")
	}
}
