package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// defaultConfig 是全局默认配置的初始值
var defaultConfig = models.SystemConfig{
	PGroupID:     "",
	PlatformName: "产教融合系统",
	LogoURL:      "",
	UserName:     "管理员",
	UserAvatar:   "",
	BannerURL:    "",
}

// getOrCreateConfig 按优先级获取配置：先查组织专属，没有则查全局默认
// 全局默认（pgroup_id=""）不存在时自动创建
func getOrCreateConfig(pGroupID string) models.SystemConfig {
	// 超级管理员（pgroup_id=""）或查组织专属配置
	if pGroupID != "" {
		var orgConfig models.SystemConfig
		if err := database.DB.Where("pgroup_id = ?", pGroupID).First(&orgConfig).Error; err == nil {
			return orgConfig
		}
	}
	// 回退到全局默认配置
	var globalConfig models.SystemConfig
	if err := database.DB.Where("pgroup_id = ?", "").First(&globalConfig).Error; err != nil {
		// 全局默认不存在则初始化
		database.DB.Create(&defaultConfig)
		return defaultConfig
	}
	return globalConfig
}

// GetSystemConfig 获取配置：组织专属优先，否则返回全局默认
func GetSystemConfig(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)

	var pGroupID string
	if !user.IsSuperAdmin() {
		pGroupID = user.PGroupID
	}

	config := getOrCreateConfig(pGroupID)
	c.JSON(http.StatusOK, config)
}

// UpdateSystemConfig 更新配置：操作各自的组织配置，超级管理员操作全局默认
func UpdateSystemConfig(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)

	var pGroupID string
	if !user.IsSuperAdmin() {
		pGroupID = user.PGroupID
	}

	// 找到或创建该组织的配置记录
	var config models.SystemConfig
	if err := database.DB.Where("pgroup_id = ?", pGroupID).First(&config).Error; err != nil {
		// 该组织尚无专属配置，基于全局默认创建一份
		global := getOrCreateConfig("")
		config = global
		config.ID = 0 // 重置 ID，让 GORM 当作新记录
		config.PGroupID = pGroupID
		database.DB.Create(&config)
	}

	var input models.SystemConfig
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	config.PlatformName = input.PlatformName
	config.LogoURL = input.LogoURL
	config.UserName = input.UserName
	config.UserAvatar = input.UserAvatar
	config.BannerURL = input.BannerURL

	if err := database.DB.Save(&config).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, config)
}
