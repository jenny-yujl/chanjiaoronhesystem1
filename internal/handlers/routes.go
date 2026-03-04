package handlers

import (
	"app/internal/auth"
	"app/internal/middleware"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.RouterGroup, a *auth.Authenticator, ucClient *auth.UCenterClient, ucBaseURL, platform, clientID string) {
	// Debug log
	println("Setting up routes...")

	// 公开路由：无需登录即可访问
	r.GET("/auth/info", AuthInfoHandler(ucBaseURL, platform))

	// 公开内容路由 (支持未登录访问)
	r.GET("/sections", middleware.OptionalAuth(a), ListSections)
	r.GET("/modules", middleware.OptionalAuth(a), ListModules)
	r.GET("/menus", middleware.OptionalAuth(a), ListMenus) // 菜单路由
	// Passport 公开路由（§9.5）：用于未登录场景下获取 UC 各动作跳转 URL
	r.GET("/passport/doLogin", PassportDoLoginHandler(ucBaseURL, clientID, platform))
	r.GET("/passport/doReg", PassportDoRegHandler(ucBaseURL, clientID, platform))
	r.GET("/passport/doJoinBranch", PassportDoJoinBranchHandler(ucBaseURL, clientID, platform))
	r.GET("/passport/regBranch", PassportRegBranchHandler(ucBaseURL, clientID, platform))
	r.GET("/passport/createOrg", PassportCreateOrgHandler(ucBaseURL, clientID, platform))
	r.GET("/passport/toPersonal", PassportToPersonalHandler(ucBaseURL))

	// 需要登录的路由
	authed := r.Group("")
	authed.Use(middleware.RequireAuth(a))
	{
		// 退出登录（两种方式，logout=全局退出，rmToken=彻底销毁Token）
		authed.POST("/auth/logout", LogoutHandler(a, ucBaseURL))

		// Passport 需登录路由（§9.5）
		authed.GET("/passport/doLogout", PassportDoLogoutHandler(a, ucBaseURL, clientID, platform))
		authed.GET("/passport/doRmToken", PassportDoRmTokenHandler(a, ucBaseURL))
		authed.GET("/passport/changeOrg", PassportChangeOrgHandler(ucBaseURL, clientID, platform))
		authed.GET("/passport/getUserInfo", PassportGetUserInfoHandler(a))

		// 当前用户信息 & 组织列表（对接 UC）
		authed.GET("/me", GetMe)
		authed.GET("/organizations", ListOrganizationsHandler(ucClient))

		// Section routes
		authed.POST("/sections", CreateSection)
		authed.PUT("/sections/:id", UpdateSection)
		authed.DELETE("/sections/:id", DeleteSection)

		// Module routes
		authed.POST("/modules", CreateModule)
		authed.PUT("/modules/:id", UpdateModule)
		authed.DELETE("/modules/:id", DeleteModule)

		// System Config routes
		authed.GET("/config", GetSystemConfig)
		authed.PUT("/config", UpdateSystemConfig)

		// Banner routes
		authed.GET("/banners", ListBanners)
		authed.POST("/banners", CreateBanner)
		authed.PUT("/banners/:id", UpdateBanner)
		authed.DELETE("/banners/:id", DeleteBanner)

		// StatItem routes（大平台统计项，CRUD 仅 superadmin）
		authed.GET("/stat-items", ListStatItems)
		authed.POST("/stat-items", CreateStatItem)
		authed.PUT("/stat-items/:id", UpdateStatItem)
		authed.DELETE("/stat-items/:id", DeleteStatItem)

		// Product routes（大平台产品，CRUD 仅 superadmin）
		authed.GET("/products", ListProducts)
		authed.POST("/products", CreateProduct)
		authed.PUT("/products/:id", UpdateProduct)
		authed.DELETE("/products/:id", DeleteProduct)

		// Template routes（模板管理，CRUD 仅 superadmin）
		authed.GET("/templates", ListTemplates)
		authed.GET("/templates/:id", GetTemplate)
		authed.POST("/templates", CreateTemplate)
		authed.PUT("/templates/:id", UpdateTemplate)
		authed.DELETE("/templates/:id", DeleteTemplate)

		// AppToolCategory routes（分类 CRUD 仅 superadmin，列表所有登录用户可见）
		authed.GET("/app-tool-categories", ListAppToolCategories)
		authed.POST("/app-tool-categories", CreateAppToolCategory)
		authed.PUT("/app-tool-categories/:id", UpdateAppToolCategory)
		authed.DELETE("/app-tool-categories/:id", DeleteAppToolCategory)

		// AppTool routes（工具 CRUD 仅 superadmin，列表所有登录用户可见）
		authed.GET("/app-tools", ListAppTools)
		authed.POST("/app-tools", CreateAppTool)
		authed.PUT("/app-tools/:id", UpdateAppTool)
		authed.DELETE("/app-tools/:id", DeleteAppTool)

		// Upload route
		authed.POST("/upload", UploadFile)

		// Announcement routes（公告，CRUD 仅 superadmin，列表所有登录用户可见）
		authed.GET("/announcements", ListAnnouncements)
		authed.POST("/announcements", CreateAnnouncement)
		authed.PUT("/announcements/:id", UpdateAnnouncement)
		authed.DELETE("/announcements/:id", DeleteAnnouncement)

		// Overview stats（总控台统计）
		authed.GET("/overview/stats", GetOverviewStats)
	}
}
