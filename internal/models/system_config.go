package models

import (
	"time"
)

type SystemConfig struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
	PGroupID     string    `json:"pgroup_id" gorm:"uniqueIndex;size:128"` // 组织隔离：空字符串=""为全局默认
	PlatformName string    `json:"platform_name"` // e.g. "产教融合系统"
	LogoURL      string    `json:"logo_url"`      // e.g. "/uploads/logo.png"
	UserName     string    `json:"user_name"`     // e.g. "管理员"
	UserAvatar   string    `json:"user_avatar"`   // e.g. "/uploads/avatar.png"
	BannerURL    string    `json:"banner_url"`    // New field for Banner
}
