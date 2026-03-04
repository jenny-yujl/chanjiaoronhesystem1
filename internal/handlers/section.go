package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// ListSections 返回当前组织的所有 Section（含 Modules）
func ListSections(c *gin.Context) {
	scope := c.Query("scope")
	pageType := c.DefaultQuery("page_type", "home")
	user, exists := auth.GetCurrentUser(c)

	query := database.DB.Order("sort_order asc").Where("page_type = ?", pageType)

	// Debug Log
	println("ListSections: pageType=", pageType, " scope=", scope, " userExists=", exists)
	if exists && user != nil {
		println("User:", user.Username, " PGroupID:", user.PGroupID, " IsSuperAdmin:", user.IsSuperAdmin())
	} else {
		println("User: nil (Unauthenticated or Public)")
	}

	if !exists || user == nil {
		// 未登录用户只能查看已发布的内容
		query = query.Where("status = ?", "published")
	} else {
		// 已登录用户
		// 组织隔离：超级管理员查全部，普通用户只查本组织
		if !user.IsSuperAdmin() {
			query = query.Where("pgroup_id = ?", user.PGroupID)
		}
		if scope != "admin" {
			query = query.Where("status = ?", "published")
		}
	}

	var sections []models.Section
	if err := query.Preload("Modules", func(db *gorm.DB) *gorm.DB {
		modQuery := db.Order("sort_order asc")
		
		if !exists || user == nil {
			modQuery = modQuery.Where("status = ?", "published")
		} else {
			if scope != "admin" {
				modQuery = modQuery.Where("status = ?", "published")
			}
			if !user.IsSuperAdmin() {
				modQuery = modQuery.Where("pgroup_id = ?", user.PGroupID)
			}
		}
		return modQuery
	}).Find(&sections).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	
	println("ListSections: Found", len(sections), "sections")
	c.JSON(http.StatusOK, sections)
}

// CreateSection 在当前组织下创建 Section
func CreateSection(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)

	var section models.Section
	if err := c.ShouldBindJSON(&section); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	section.PGroupID = user.PGroupID
	if section.Status == "" {
		section.Status = "draft"
	}
	if section.PageType == "" {
		section.PageType = "home"
	}

	if err := database.DB.Create(&section).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, section)
}

// UpdateSection 更新 Section，校验必须属于当前组织
func UpdateSection(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	var section models.Section
	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if err := query.First(&section).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Section not found"})
		return
	}

	if err := c.ShouldBindJSON(&section); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// 防止前端覆盖 pgroup_id
	section.PGroupID = user.PGroupID

	if err := database.DB.Save(&section).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, section)
}

// DeleteSection 删除 Section，校验必须属于当前组织
func DeleteSection(c *gin.Context) {
	id := c.Param("id")
	user, _ := auth.GetCurrentUser(c)

	query := database.DB.Where("id = ?", id)
	if !user.IsSuperAdmin() {
		query = query.Where("pgroup_id = ?", user.PGroupID)
	}
	if err := query.Delete(&models.Section{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Section deleted"})
}
