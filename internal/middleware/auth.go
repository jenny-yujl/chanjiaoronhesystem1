package middleware

import (
	"app/internal/auth"
	"net/http"

	"github.com/gin-gonic/gin"
)

// RequireAuth 强制认证中间件：Token 无效或未提供则返回 401
func RequireAuth(a *auth.Authenticator) gin.HandlerFunc {
	return func(c *gin.Context) {
		user, err := a.GetBaseInfo(c, false)
		if err != nil || user == nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}
		c.Set(auth.ContextUserKey, user)
		c.Next()
	}
}

// OptionalAuth 可选认证中间件：有 Token 则注入用户，无 Token 也放行
func OptionalAuth(a *auth.Authenticator) gin.HandlerFunc {
	return func(c *gin.Context) {
		user, _ := a.GetBaseInfo(c, false)
		if user != nil {
			c.Set(auth.ContextUserKey, user)
		}
		c.Next()
	}
}
