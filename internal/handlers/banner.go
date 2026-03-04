package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListBanners 返回当前组织的 Banner 列表
func ListBanners(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	position := c.Query("position")

	query := database.DB.Order("sort_order asc")

	// 组织隔离
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if position != "" {
		query = query.Where("position = ?", position)
	}

	var banners []models.Banner
	query.Find(&banners)
	c.JSON(http.StatusOK, banners)
}

// CreateBanner 在当前组织下创建 Banner
func CreateBanner(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)

	var banner models.Banner
	if err := c.ShouldBindJSON(&banner); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	banner.PGroupID = user.PGroupID
	if banner.Status == "" {
		banner.Status = "active"
	}
	database.DB.Create(&banner)
	c.JSON(http.StatusCreated, banner)
}

// UpdateBanner 更新 Banner，校验必须属于当前组织
func UpdateBanner(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	var banner models.Banner
	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if err := query.First(&banner).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Banner not found"})
		return
	}

	var input models.Banner
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	banner.Title = input.Title
	banner.ImageURL = input.ImageURL
	banner.LinkURL = input.LinkURL
	banner.Position = input.Position
	banner.SortOrder = input.SortOrder
	banner.Status = input.Status
	banner.ButtonText = input.ButtonText

	database.DB.Save(&banner)
	c.JSON(http.StatusOK, banner)
}

// DeleteBanner 删除 Banner，校验必须属于当前组织
func DeleteBanner(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	query.Delete(&models.Banner{})
	c.JSON(http.StatusOK, gin.H{"message": "Banner deleted"})
}
