package models

import (
	"time"
)

type Module struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	PGroupID    string    `json:"pgroup_id" gorm:"index;size:128"` // 组织隔离：VIP父组织ID
	Title       string    `json:"title"`
	Subtitle    string    `json:"subtitle"`
	IconURL     string    `json:"icon_url"`     // URL to the icon image
	TargetURL   string    `json:"target_url"`   // URL to redirect to
	SortOrder   int       `json:"sort_order"`   // Display order
	SectionID   uint      `json:"section_id"`   // Foreign key to Section
	Status      string    `json:"status" gorm:"default:draft"` // draft or published
	Tags        []string  `json:"tags" gorm:"serializer:json"` // List of tags (max 5)
}
