package handlers

// Passport 控制器（§9.5）
// 对应 PHP 子系统 Passport 控制器，前端通过调用这些接口获取 UCenter 各动作的跳转 URL。
// 所有接口均返回 { "url": "..." }，前端收到后执行 window.location.href = url 跳转。

import (
	"app/internal/auth"
	"fmt"
	"net/http"
	"net/url"

	"github.com/gin-gonic/gin"
)

// getRedirectParam 从请求中提取回调地址（优先 redirect_uri，兼容 redirect_url）
func getRedirectParam(c *gin.Context) string {
	if r := c.Query("redirect_uri"); r != "" {
		return r
	}
	return c.Query("redirect_url")
}

// getUcUrl 构造带 OAuth2 参数的 UCenter 跳转 URL
// 对应 PHP 中的 getUcUrl 方法
func getUcUrl(ucBaseURL, clientID, platform, action string, params map[string]string) string {
	if params == nil {
		params = make(map[string]string)
	}

	redirectURI := params["redirect_uri"]
	if redirectURI == "" {
		redirectURI = params["redirect_url"]
	}
	if redirectURI == "" {
		redirectURI = "*" // 对应 PHP 中的默认值
	}

	q := url.Values{}
	q.Set("client_id", clientID)
	q.Set("response_type", "code")
	q.Set("redirect_uri", redirectURI)
	q.Set("scope", "basic")
	q.Set("state", platform)
	q.Set("platform", platform)

	// PHP: $data['to'] = in_array($action, ['select_org_type', 'login_branch_common']) ? 'space' : 'original';
	to := "original"
	if action == "select_org_type" || action == "login_branch_common" {
		to = "space"
	}
	q.Set("to", to)

	for k, v := range params {
		if k != "redirect_uri" && k != "redirect_url" {
			q.Set(k, v)
		}
	}

	return fmt.Sprintf("%s/api/Oauth2/%s?%s", ucBaseURL, action, q.Encode())
}

// buildUcUrl 从 Context 中提取参数并构造 URL
func buildUcUrl(c *gin.Context, ucBaseURL, clientID, platform, action string) string {
	params := make(map[string]string)
	for k, v := range c.Request.URL.Query() {
		if len(v) > 0 {
			params[k] = v[0]
		}
	}
	// PHP 中 redirect_uri 优先从参数获取，如果没传则从 Referer 获取
	redirectURI := params["redirect_uri"]
	if redirectURI == "" {
		redirectURI = params["redirect_url"]
	}
	if redirectURI == "" {
		redirectURI = c.GetHeader("Referer")
	}
	if redirectURI == "" {
		redirectURI = "*"
	}
	params["redirect_uri"] = redirectURI

	return getUcUrl(ucBaseURL, clientID, platform, action, params)
}

// PassportDoLoginHandler 生成 UC 登录跳转 URL
// GET /api/passport/doLogin?redirect_uri={回调地址}
func PassportDoLoginHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "login")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportDoRegHandler 生成 UC 注册跳转 URL
// GET /api/passport/doReg?redirect_uri={回调地址}
func PassportDoRegHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "reg")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportDoJoinBranchHandler 生成加入机构跳转 URL（join_branch）
// GET /api/passport/doJoinBranch?redirect_uri={回调地址}
func PassportDoJoinBranchHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "join_branch")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportRegBranchHandler 生成注册/加入机构 URL（reg_branch_common）
// GET /api/passport/regBranch?redirect_uri={回调地址}
func PassportRegBranchHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "reg_branch_common")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportCreateOrgHandler 生成创建机构 URL（reg_branch_common 入口）
// GET /api/passport/createOrg?redirect_uri={回调地址}
func PassportCreateOrgHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// createOrg 其实也是 reg_branch_common，但在 PHP 中是直接映射的
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "reg_branch_common")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportToPersonalHandler 返回 UC 个人中心 URL
// GET /api/passport/toPersonal
func PassportToPersonalHandler(ucBaseURL string) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"url": ucBaseURL + "/personal/home"})
	}
}

// PassportDoLogoutHandler 清除本地 Session，返回 UC 退出登录 URL（logout）
// GET /api/passport/doLogout
func PassportDoLogoutHandler(a *auth.Authenticator, ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		a.ClearSession(c)
		// logout 接口也支持 OAuth2 参数，虽然通常只需要 redirect_uri
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "logout")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportDoRmTokenHandler 清除本地 Session，返回 UC rmtoken URL（彻底销毁 Token）
// GET /api/passport/doRmToken
func PassportDoRmTokenHandler(a *auth.Authenticator, ucBaseURL string) gin.HandlerFunc {
	return func(c *gin.Context) {
		a.ClearSession(c)
		// rmtoken 不需要复杂的 OAuth2 参数，只需要 token（UC 会从 header 取）
		// 但返回给前端的是直接的 URL
		c.JSON(http.StatusOK, gin.H{"url": ucBaseURL + "/api/Oauth2/rmtoken"})
	}
}

// PassportChangeOrgHandler 生成机构切换跳转 URL（login_branch_common，to=space）
// GET /api/passport/changeOrg?redirect_uri={回调地址}
func PassportChangeOrgHandler(ucBaseURL, clientID, platform string) gin.HandlerFunc {
	return func(c *gin.Context) {
		url := buildUcUrl(c, ucBaseURL, clientID, platform, "login_branch_common")
		c.JSON(http.StatusOK, gin.H{"url": url})
	}
}

// PassportGetUserInfoHandler 强制刷新并返回当前用户完整信息（forceNew=true）
// GET /api/passport/getUserInfo
func PassportGetUserInfoHandler(a *auth.Authenticator) gin.HandlerFunc {
	return func(c *gin.Context) {
		// forceNew=true：跳过缓存，重新从 UC 获取最新用户信息
		user, err := a.GetBaseInfo(c, true)
		if err != nil || user == nil {
			// 虽然未登录，但 PHP 实现返回空对象，而不是 401
			// 为了兼容前端，我们返回空 JSON 对象
			c.JSON(http.StatusOK, gin.H{})
			return
		}

		// 复制 group_info，附加 ignoreVipUpgrade 标记（§5.8）
		result := *user // 浅拷贝
		if result.GroupInfo != nil {
			gi := make(map[string]interface{}, len(result.GroupInfo)+1)
			for k, v := range result.GroupInfo {
				gi[k] = v
			}
			gi["ignoreVipUpgrade"] = a.GetIgnoreVipUpgrade(c)
			result.GroupInfo = gi
		}

		c.JSON(http.StatusOK, result)
	}
}
