package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// GetTemplate 返回单个模板详情（公开访问，供前端共同体模板页使用）
func GetTemplate(c *gin.Context) {
	id := c.Param("id")
	var tmpl models.Template
	if err := database.DB.Where("id = ?", id).First(&tmpl).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "模板不存在"})
		return
	}
	c.JSON(http.StatusOK, tmpl)
}

// ListTemplates 返回模板列表
func ListTemplates(c *gin.Context) {
	// 所有人可见，或者仅管理员可见？
	// 考虑到创建产品入口时需要选择模板，可能需要根据权限判断。
	// 但目前只有管理员后台会用到模板管理和产品入口管理，所以先假设是后台接口。
	
	// 允许根据 type 筛选
	tmplType := c.Query("type")

	query := database.DB.Order("id desc")
	if tmplType != "" {
		query = query.Where("template_type = ?", tmplType)
	}

	var templates []models.Template
	if err := query.Find(&templates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, templates)
}

// CreateTemplate 创建模板（仅 superadmin）
func CreateTemplate(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var tmpl models.Template
	if err := c.ShouldBindJSON(&tmpl); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.DB.Create(&tmpl).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, tmpl)
}

// UpdateTemplate 更新模板（仅 superadmin）
func UpdateTemplate(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	var tmpl models.Template
	if err := database.DB.Where("id = ?", id).First(&tmpl).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "模板不存在"})
		return
	}

	var input models.Template
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tmpl.Name = input.Name
	tmpl.Type = input.Type
	tmpl.Config = input.Config
	tmpl.Status = input.Status

	if err := database.DB.Save(&tmpl).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tmpl)
}

// DeleteTemplate 删除模板（仅 superadmin）
func DeleteTemplate(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)
	if !user.IsSuperAdmin() {
		c.JSON(http.StatusForbidden, gin.H{"error": "只有超级管理员可以操作"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&models.Template{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "删除成功"})
}
