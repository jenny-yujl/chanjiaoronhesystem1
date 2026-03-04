package models

import (
	"time"
)

type Section struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	PGroupID  string    `json:"pgroup_id" gorm:"index;size:128"` // 组织隔离：VIP父组织ID，空字符串表示全局默认
	PageType  string    `json:"page_type" gorm:"default:'home';index"` // 页面类型：home=首页, ai_education=AI+职业教育
	Title     string    `json:"title"`
	Subtitle  string    `json:"subtitle"`
	SortOrder int       `json:"sort_order"` // Display order
	Status    string    `json:"status" gorm:"default:draft"` // draft or published
	Modules   []Module  `json:"modules" gorm:"foreignKey:SectionID;constraint:OnDelete:CASCADE;"`
}
