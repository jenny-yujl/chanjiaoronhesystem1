package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ─────────────────────────────────────────
// AppToolCategory Handlers
// ─────────────────────────────────────────

// ListAppToolCategories 返回所有启用分类，并嵌套已发布工具
// GET /api/app-tool-categories
// 普通用户：只返回 active 分类下 published 工具
// superadmin + scope=admin：返回全部
func ListAppToolCategories(c *gin.Context) {
	scope := c.Query("scope")
	user, exists := auth.GetCurrentUser(c)
	isAdmin := exists && user != nil && user.IsSuperAdmin() && scope == "admin"

	query := database.DB.Order("sort_order asc, id asc")
	if !isAdmin {
		query = query.Where("status = ?", "active")
	}

	var categories []models.AppToolCategory
	query.Find(&categories)

	// 嵌套工具
	for i := range categories {
		toolQuery := database.DB.Where("category_id = ?", categories[i].ID).Order("sort_order asc, id asc")
		if !isAdmin {
			toolQuery = toolQuery.Where("status = ?", "published")
		}
		toolQuery.Find(&categories[i].Tools)
		if categories[i].Tools == nil {
			categories[i].Tools = []models.AppTool{}
		}
	}

	c.JSON(http.StatusOK, categories)
}

// CreateAppToolCategory 创建分类（仅 superadmin）
// POST /api/app-tool-categories
func CreateAppToolCategory(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var cat models.AppToolCategory
	if err := c.ShouldBindJSON(&cat); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if cat.Status == "" {
		cat.Status = "active"
	}
	if err := database.DB.Create(&cat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, cat)
}

// UpdateAppToolCategory 更新分类（仅 superadmin）
// PUT /api/app-tool-categories/:id
func UpdateAppToolCategory(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var cat models.AppToolCategory
	if err := database.DB.Where("id = ?", id).First(&cat).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "分类不存在"})
		return
	}

	var input models.AppToolCategory
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	cat.Name = input.Name
	cat.Description = input.Description
	cat.IconURL = input.IconURL
	cat.SortOrder = input.SortOrder
	cat.Status = input.Status

	if err := database.DB.Save(&cat).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cat)
}

// DeleteAppToolCategory 删除分类（仅 superadmin）
// DELETE /api/app-tool-categories/:id
func DeleteAppToolCategory(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	// 同时删除该分类下所有工具
	database.DB.Where("category_id = ?", id).Delete(&models.AppTool{})
	if err := database.DB.Where("id = ?", id).Delete(&models.AppToolCategory{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}

// ─────────────────────────────────────────
// AppTool Handlers
// ─────────────────────────────────────────

// ListAppTools 返回工具列表
// GET /api/app-tools?category_id=&scope=admin
func ListAppTools(c *gin.Context) {
	scope := c.Query("scope")
	categoryID := c.Query("category_id")
	user, exists := auth.GetCurrentUser(c)
	isAdmin := exists && user != nil && user.IsSuperAdmin() && scope == "admin"

	query := database.DB.Order("sort_order asc, id asc")
	if !isAdmin {
		query = query.Where("status = ?", "published")
	}
	if categoryID != "" {
		query = query.Where("category_id = ?", categoryID)
	}

	var tools []models.AppTool
	query.Find(&tools)
	c.JSON(http.StatusOK, tools)
}

// CreateAppTool 创建工具（仅 superadmin）
// POST /api/app-tools
func CreateAppTool(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var tool models.AppTool
	if err := c.ShouldBindJSON(&tool); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if tool.Status == "" {
		tool.Status = "published"
	}
	if err := database.DB.Create(&tool).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, tool)
}

// UpdateAppTool 更新工具（仅 superadmin）
// PUT /api/app-tools/:id
func UpdateAppTool(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var tool models.AppTool
	if err := database.DB.Where("id = ?", id).First(&tool).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "工具不存在"})
		return
	}

	var input models.AppTool
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tool.CategoryID = input.CategoryID
	tool.Name = input.Name
	tool.Description = input.Description
	tool.LinkURL = input.LinkURL
	tool.IconURL = input.IconURL
	tool.SortOrder = input.SortOrder
	tool.Status = input.Status

	if err := database.DB.Save(&tool).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tool)
}

// DeleteAppTool 删除工具（仅 superadmin）
// DELETE /api/app-tools/:id
func DeleteAppTool(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.AppTool{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}
