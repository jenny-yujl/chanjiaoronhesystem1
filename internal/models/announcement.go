package models

import "time"

// Announcement 总控台公告/动态
type Announcement struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	PGroupID  string    `json:"pgroup_id" gorm:"index;size:128"` // 组织隔离
	Title     string    `json:"title"`
	Content   string    `json:"content" gorm:"type:text"`
	Type      string    `json:"type" gorm:"default:notice"` // notice | event | update
	Status    string    `json:"status" gorm:"default:active"` // active | inactive
	SortOrder int       `json:"sort_order"`
}
