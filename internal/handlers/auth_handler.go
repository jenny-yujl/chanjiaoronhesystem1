package handlers

import (
	"app/internal/auth"
	"net/http"

	"github.com/gin-gonic/gin"
)

// AuthInfoHandler 公开接口：返回 UC 登录/登出/rmtoken 地址，供前端未登录时跳转（§4 认证流程）
func AuthInfoHandler(ucBaseURL, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		loginURL := ucBaseURL + "/login"
		// 文档 §4.3 和 §10.1 明确要求：返回不带参数的 {UC_BASE_URL}/login
		// 所有的参数拼接（如 redirect_url）都由前端完成
		c.JSON(http.StatusOK, gin.H{
			"uc_login_url":   loginURL,
			"uc_logout_url":  ucBaseURL + "/logout",
			"uc_rmtoken_url": ucBaseURL + "/api/Oauth2/rmtoken", // §3.7：彻底销毁 Token
		})
	}
}

// LogoutHandler 退出登录：清除服务端 Session，返回 UC 登出地址供前端跳转（§4.4）
func LogoutHandler(a *auth.Authenticator, ucBaseURL string) gin.HandlerFunc {
	return func(c *gin.Context) {
		a.ClearSession(c)
		c.JSON(http.StatusOK, gin.H{
			"uc_logout_url":  ucBaseURL + "/logout",
			"uc_rmtoken_url": ucBaseURL + "/api/Oauth2/rmtoken", // 前端可选择跳转此 URL 彻底销毁 Token
		})
	}
}
