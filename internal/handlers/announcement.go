package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListAnnouncements 获取公告列表（登录用户可见，按组织隔离）
func ListAnnouncements(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	query := database.DB.Order("sort_order asc, created_at desc")

	if user != nil && user.IsSuperAdmin() {
		// 超级管理员：全量可见（不过滤 pgroup_id），但可以用 scope 区分
		if c.Query("scope") != "admin" {
			query = query.Where("status = ?", "active")
		}
	} else if user != nil {
		query = query.Where("pgroup_id = ? AND status = ?", user.PGroupID, "active")
	} else {
		query = query.Where("status = ?", "active")
	}

	var items []models.Announcement
	if err := query.Find(&items).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": items})
}

// CreateAnnouncement 创建公告（仅 superadmin）
func CreateAnnouncement(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var item models.Announcement
	if err := c.ShouldBindJSON(&item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	item.PGroupID = user.PGroupID
	if item.Status == "" {
		item.Status = "active"
	}
	if item.Type == "" {
		item.Type = "notice"
	}
	if err := database.DB.Create(&item).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"data": item})
}

// UpdateAnnouncement 更新公告（仅 superadmin）
func UpdateAnnouncement(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var item models.Announcement
	if err := database.DB.Where("id = ?", id).First(&item).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "公告不存在"})
		return
	}

	var input models.Announcement
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item.Title = input.Title
	item.Content = input.Content
	item.Type = input.Type
	item.Status = input.Status
	item.SortOrder = input.SortOrder

	if err := database.DB.Save(&item).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": item})
}

// DeleteAnnouncement 删除公告（仅 superadmin）
func DeleteAnnouncement(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.Announcement{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}
