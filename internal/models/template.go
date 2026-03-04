package models

import "time"

// Template 项目模板管理
type Template struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	Name      string    `json:"name"`                        // 模板名称
	Type      string    `json:"type" gorm:"column:template_type"` // 模板类型，e.g. "major_platform"
	Config    string    `json:"config" gorm:"type:text"`     // 模板配置 (JSON string)
	Status    string    `json:"status" gorm:"default:active"` // active | inactive
}
