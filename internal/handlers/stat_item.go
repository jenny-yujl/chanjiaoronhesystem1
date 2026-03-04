package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListStatItems 返回统计项列表（superadmin 可 scope=admin 查全部，普通用户查本组织已发布）
func ListStatItems(c *gin.Context) {
	scope := c.Query("scope")
	user, exists := auth.GetCurrentUser(c)

	query := database.DB.Order("sort_order asc")

	if !exists || user == nil {
		query = query.Where("status = ?", "active")
	} else if user.IsSuperAdmin() {
		if scope != "admin" {
			query = query.Where("status = ?", "active")
		}
	} else {
		query = query.Where("pgroup_id = ?", user.PGroupID).Where("status = ?", "active")
	}

	var items []models.StatItem
	query.Find(&items)
	c.JSON(http.StatusOK, items)
}

// CreateStatItem 创建统计项（仅 superadmin）
func CreateStatItem(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var item models.StatItem
	if err := c.ShouldBindJSON(&item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item.PGroupID = user.PGroupID
	if item.Status == "" {
		item.Status = "active"
	}
	if err := database.DB.Create(&item).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

// UpdateStatItem 更新统计项（仅 superadmin）
func UpdateStatItem(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var item models.StatItem
	if err := database.DB.Where("id = ?", id).First(&item).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "统计项不存在"})
		return
	}

	var input models.StatItem
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item.Label = input.Label
	item.Value = input.Value
	item.Unit = input.Unit
	item.Icon = input.Icon
	item.SortOrder = input.SortOrder
	item.Status = input.Status

	if err := database.DB.Save(&item).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, item)
}

// DeleteStatItem 删除统计项（仅 superadmin）
func DeleteStatItem(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.StatItem{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}
