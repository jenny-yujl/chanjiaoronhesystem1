package models

import "time"

// AppToolCategory 应用工具分类（全局，不做组织隔离，由超级管理员统一管理）
type AppToolCategory struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	Name        string    `json:"name"`                              // 分类名称
	Description string    `json:"description"`                       // 分类描述
	IconURL     string    `json:"icon_url"`                          // 分类图标
	SortOrder   int       `json:"sort_order"`                        // 排序权重
	Status      string    `json:"status" gorm:"default:active"`      // active | inactive
	Tools       []AppTool `json:"tools,omitempty" gorm:"foreignKey:CategoryID;references:ID"`
}

// AppTool 应用工具（全局共享，不做组织隔离）
type AppTool struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	CategoryID  uint      `json:"category_id" gorm:"index"`          // 所属分类
	Name        string    `json:"name"`                              // 工具名称
	Description string    `json:"description"`                       // 工具描述
	LinkURL     string    `json:"link_url"`                          // 跳转链接
	IconURL     string    `json:"icon_url"`                          // 工具图标
	SortOrder   int       `json:"sort_order"`                        // 排序权重
	Status      string    `json:"status" gorm:"default:published"`   // draft | published
}
