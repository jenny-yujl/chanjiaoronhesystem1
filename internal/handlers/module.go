package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListModules 返回当前组织的所有 Module
func ListModules(c *gin.Context) {
	scope := c.Query("scope")
	user, exists := auth.GetCurrentUser(c)

	query := database.DB.Order("sort_order asc")

	// Debug Log
	println("ListModules: scope=", scope, " userExists=", exists)

	if !exists || user == nil {
		// 未登录用户只能查看已发布的内容
		query = query.Where("status = ?", "published")
	} else {
		// 已登录用户
		// 组织隔离
		if !user.IsSuperAdmin() {
			query = query.Where("pgroup_id = ?", user.PGroupID)
		}
		if scope != "admin" {
			query = query.Where("status = ?", "published")
		}
	}

	var modules []models.Module
	if err := query.Find(&modules).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	println("ListModules: Found", len(modules), "modules")
	c.JSON(http.StatusOK, modules)
}

// CreateModule 在当前组织下创建 Module
func CreateModule(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)

	var module models.Module
	if err := c.ShouldBindJSON(&module); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	module.PGroupID = user.PGroupID
	if module.Status == "" {
		module.Status = "draft"
	}

	if err := database.DB.Create(&module).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, module)
}

// UpdateModule 更新 Module，校验必须属于当前组织
func UpdateModule(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	var module models.Module
	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if err := query.First(&module).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Module not found"})
		return
	}

	if err := c.ShouldBindJSON(&module); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	module.PGroupID = user.PGroupID

	if err := database.DB.Save(&module).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, module)
}

// DeleteModule 删除 Module，校验必须属于当前组织
func DeleteModule(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if err := query.Delete(&models.Module{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Module deleted"})
}
