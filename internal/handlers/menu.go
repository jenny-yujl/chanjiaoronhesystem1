package handlers

import (
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// ListMenus 获取菜单列表
func ListMenus(c *gin.Context) {
	var menus []models.Menu
	// 按分组和排序获取
	if err := database.DB.Order("group_name desc, sort_order asc").Find(&menus).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, menus)
}

// SeedMenus 初始化菜单数据
func SeedMenus() error {
	// var count int64
	// if err := database.DB.Model(&models.Menu{}).Count(&count).Error; err != nil {
	// 	return err
	// }
	// if count > 0 {
	// 	return nil
	// }

	menus := []models.Menu{
		{Title: "专业群", Route: "operation", GroupName: "业务中心", IconURL: "/icons/major-group.svg", SortOrder: 1},
		{Title: "AI+职业教育", Route: "management", GroupName: "业务中心", IconURL: "/icons/ai-edu.svg", SortOrder: 2},
		{Title: "资源管理", Route: "intelligence", GroupName: "业务中心", IconURL: "/icons/resource-mgmt.svg", SortOrder: 3},
		{Title: "产教管理平台", Route: "major", GroupName: "管理中心", IconURL: "/icons/integration-platform.svg", SortOrder: 1},
		{Title: "产教数据大屏", Route: "career", GroupName: "管理中心", IconURL: "/icons/data-screen.svg", SortOrder: 2},
		{Title: "应用工具", Route: "app_tools", GroupName: "渠道中心", IconURL: "/icons/app-tools.svg", SortOrder: 1},
		{Title: "客户管理", Route: "customer_mgmt", GroupName: "渠道中心", IconURL: "/icons/customer-mgmt.svg", SortOrder: 2},
	}

	// 使用 Updates 进行更新或插入 (Upsert-like logic for simple case, or just delete all and re-insert for dev)
	// 这里为了简单，我们先清空表再插入 (Development mode only)
	if err := database.DB.Exec("DELETE FROM menus").Error; err != nil {
		return err
	}
	return database.DB.Create(&menus).Error
}
