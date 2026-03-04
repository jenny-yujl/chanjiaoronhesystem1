package models

import "time"

// Product 大平台主产品模块列表
type Product struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	PGroupID    string    `json:"pgroup_id" gorm:"index;size:128"`   // 组织隔离
	Title       string    `json:"title"`                             // 产品名称
	Subtitle    string    `json:"subtitle"`                          // 副标题
	Description string    `json:"description"`                       // 详细描述
	IconURL     string    `json:"icon_url"`                          // 图标 URL
	CoverURL    string    `json:"cover_url"`                         // 封面图 URL
	TargetURL    string   `json:"target_url"`                        // 项目内跳转路径，如 /dashboard/operation
	Features     []string `json:"features" gorm:"serializer:json"`   // 特性标签（最多4个）
	TargetOrgIDs []string `json:"target_org_ids" gorm:"serializer:json"` // 归属组织ID列表 (JSON array)
	SortOrder    int      `json:"sort_order"`                        // 排序权重
	Status       string   `json:"status" gorm:"default:draft"`       // draft | published
	TemplateID  *uint     `json:"template_id"`                       // 关联的模板ID
	TemplateConfig string `json:"template_config" gorm:"type:text"`  // 关联模板时的配置快照 (JSON string)
}
