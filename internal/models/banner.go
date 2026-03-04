package models

import (
	"time"
)

type Banner struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	PGroupID  string    `json:"pgroup_id" gorm:"index;size:128"` // 组织隔离：VIP父组织ID
	Title     string    `json:"title"`        // e.g. "首页Banner"
	ImageURL  string    `json:"image_url"`    // e.g. "/uploads/banner.png"
	LinkURL   string    `json:"link_url"`     // e.g. "https://example.com"
	Position  string    `json:"position"`     // e.g. "home_top", "admin_login", etc.
	SortOrder int       `json:"sort_order"`   // Display order
	Status     string    `json:"status"`       // "active" or "inactive"
	ButtonText string    `json:"button_text"`  // CTA 按钮文字，如"了解更多"（可选）
}
