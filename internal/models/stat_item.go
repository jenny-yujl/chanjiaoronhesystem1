package models

import "time"

// StatItem 大平台统计项（如合作院校数、合作企业数等）
type StatItem struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	PGroupID  string    `json:"pgroup_id" gorm:"index;size:128"` // 组织隔离
	Label     string    `json:"label"`                           // 统计标签，如"合作院校"
	Value     string    `json:"value"`                           // 数值，如"500+"
	Unit      string    `json:"unit"`                            // 单位，如"所"
	Icon      string    `json:"icon"`                            // 图标标识，如"school"
	SortOrder int       `json:"sort_order"`                      // 排序权重
	Status    string    `json:"status" gorm:"default:active"`    // active | inactive
}
