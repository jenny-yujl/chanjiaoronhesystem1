package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListProducts 返回产品列表（superadmin 可 scope=admin 查全部，普通用户查本组织已发布）
func ListProducts(c *gin.Context) {
	scope := c.Query("scope")
	user, exists := auth.GetCurrentUser(c)

	// 1. Admin Scope: 管理端查询
	if scope == "admin" {
		if !exists || user == nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
			return
		}

		var entries []models.Product
		query := database.DB.Order("sort_order asc")

		if user.IsSuperAdmin() {
			// 超级管理员查看所有
			query.Find(&entries)
		} else {
			// 组织管理员查看自己创建的（或者本组织相关的，这里假设是自己创建的）
			query.Where("pgroup_id = ?", user.PGroupID).Find(&entries)
		}
		c.JSON(http.StatusOK, entries)
		return
	}

	// 2. Dashboard Scope: 客户端查询
	// 逻辑：必须是已发布 + TargetOrgIDs 包含当前用户的 PGroupID
	// 如果未登录，返回空（或者根据需求返回公开的，但根据 "没有关联的产品不呈现在这个菜单下" 且 "关联组织列表" 的语境，暗示必须匹配）
	if !exists || user == nil {
		c.JSON(http.StatusOK, []models.Product{})
		return
	}

	var allPublished []models.Product
	database.DB.Where("status = ?", "published").Order("sort_order asc").Find(&allPublished)

	var filtered []models.Product
	for _, e := range allPublished {
		// 检查 user.PGroupID 是否在 TargetOrgIDs 中
		// 如果 TargetOrgIDs 为空，则不显示（根据需求 "没有关联的产品不呈现"）
		for _, targetID := range e.TargetOrgIDs {
			if targetID == user.PGroupID {
				filtered = append(filtered, e)
				break
			}
		}
	}

	c.JSON(http.StatusOK, filtered)
}

// CreateProduct 创建产品（仅 superadmin）
func CreateProduct(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var entry models.Product
	if err := c.ShouldBindJSON(&entry); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	entry.PGroupID = user.PGroupID
	if entry.Status == "" {
		entry.Status = "draft"
	}

	if entry.TemplateID == nil || *entry.TemplateID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "必须选择关联模板"})
		return
	}

	// Validate template type
	var tmpl models.Template
	if err := database.DB.First(&tmpl, *entry.TemplateID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "所选模板不存在"})
		return
	}
	// Allow all active templates
	if tmpl.Status != "active" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "所选模板未启用"})
		return
	}

	// Save template config snapshot
	entry.TemplateConfig = tmpl.Config

	if err := database.DB.Create(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, entry)
}

// UpdateProduct 更新产品（仅 superadmin）
func UpdateProduct(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var entry models.Product
	if err := database.DB.Where("id = ?", id).First(&entry).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "产品不存在"})
		return
	}

	var input models.Product
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.TemplateID == nil || *input.TemplateID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "必须选择关联模板"})
		return
	}

	// Validate template type
	var tmpl models.Template
	if err := database.DB.First(&tmpl, *input.TemplateID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "所选模板不存在"})
		return
	}
	// Allow all active templates
	if tmpl.Status != "active" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "所选模板未启用"})
		return
	}

	entry.Title = input.Title
	entry.Subtitle = input.Subtitle
	entry.Description = input.Description
	entry.IconURL = input.IconURL
	entry.CoverURL = input.CoverURL
	entry.TargetURL = input.TargetURL
	entry.Features = input.Features
	entry.TargetOrgIDs = input.TargetOrgIDs
	entry.SortOrder = input.SortOrder
	entry.Status = input.Status
	entry.TemplateID = input.TemplateID
	// Save template config snapshot
	entry.TemplateConfig = tmpl.Config

	if err := database.DB.Save(&entry).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, entry)
}

// DeleteProduct 删除产品（仅 superadmin）
func DeleteProduct(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.Product{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}
