package models

import "time"

type Menu struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Title     string    `gorm:"size:100;not null" json:"title"`
	IconURL   string    `gorm:"size:255" json:"icon_url"`
	Route     string    `gorm:"size:100" json:"route"` // 对应前端的 tab/slug
	GroupName string    `gorm:"size:100" json:"group_name"`
	SortOrder int       `gorm:"default:0" json:"sort_order"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
