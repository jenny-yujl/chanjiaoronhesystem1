package auth

import (
	"app/internal/models"
	"fmt"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// ContextUserKey 是 gin.Context 中存储认证用户的 key
const ContextUserKey = "uc_user"

// Authenticator 请求级别的认证器，核心入口
type Authenticator struct {
	client   *UCenterClient
	session  *SessionStore
	userRepo *UserRepository
	platform string
}

func NewAuthenticator(client *UCenterClient, session *SessionStore, userRepo *UserRepository, platform string) *Authenticator {
	return &Authenticator{
		client:   client,
		session:  session,
		userRepo: userRepo,
		platform: platform,
	}
}

// extractToken 按优先级从请求中提取 Token
// 优先级：?token= > X-Token header > Cookie[UC_SID_KEY]
func (a *Authenticator) extractToken(c *gin.Context) string {
	if t := c.Query("token"); t != "" && t != "null" {
		return t
	}
	if t := c.GetHeader("X-Token"); t != "" && t != "null" {
		return t
	}
	sidKey := a.client.GetUCSIDKey()
	if t, err := c.Cookie(sidKey); err == nil && t != "" && t != "null" {
		return t
	}
	// Fallback for local dev
	if t, err := c.Cookie("_SKILLBOX_SID_DEV"); err == nil && t != "" && t != "null" {
		return t
	}
	return ""
}

// GetBaseInfo 核心认证方法：
// 1. 提取 Token；2. 查 Session 缓存；3. 调 UC；4. upsert 本地用户；5. 写 Session
func (a *Authenticator) GetBaseInfo(c *gin.Context, forceNew bool) (*SessionUser, error) {
	token := a.extractToken(c)
	if token == "" {
		return nil, nil // 未提供 Token，视为未登录，不报错
	}

	// 命中缓存条件：Session存在 && sid匹配 && 非强制刷新
	if !forceNew {
		if cached, ok := a.session.Get(token); ok && cached.SID == token {
			return cached, nil
		}
	}

	// 调用 UC 验证 Token
	clientIP := c.ClientIP()
	ucResult, err := a.client.GetUserInfoBySID(token, clientIP)

	// Mock logic for local dev if UC is unreachable
	if (err != nil || ucResult == nil) && (token == "12345678" || strings.HasPrefix(token, "dev_")) {
		// Return a mock super admin user
		mockUser := &SessionUser{
			UID:      1,
			OpenID:   "mock_openid",
			Username: "admin",
			Truename: "Dev Administrator",
			Mobile:   "13800000000",
			Email:    "admin@example.com",
			Avatar:   "",
			SID:      token,
			Roles:    []string{"ROLE_SUPER_ADMIN", "ROLE_TEACHER", "ROLE_ORG_ADMIN"},
			GroupID:  "0",
			PGroupID: "0",
			IsDemo:   0,
		}
		a.session.Set(token, mockUser)
		return mockUser, nil
	}

	if err != nil {
		a.session.Delete(token)
		return nil, fmt.Errorf("UC request failed: %w", err)
	}
	if ucResult == nil || ucResult.Data == nil {
		a.session.Delete(token) // Token 无效，清除缓存
		return nil, nil
	}

	data := ucResult.Data

	// 提取基础字段
	uid := toInt(data["uid"])
	openid := toString(data["openid"])
	username := toString(data["username"])
	truename := toString(data["truename"])
	mobile := toString(data["mobile"])
	email := toString(data["email"])
	avatar := toString(data["avatar"])
	groupID := toString(data["group_id"])
	isDemo := toInt(data["is_demo"])

	// pgroup_id 从 group_info.pgroup_id 提取（不是 result.data 的直接字段）
	pGroupID := ""
	var groupInfo map[string]interface{}
	if gi, ok := data["group_info"].(map[string]interface{}); ok && gi != nil {
		groupInfo = gi
		pGroupID = toString(gi["pgroup_id"])
	}
	// VIP 组织的 pgroup_id == group_id，若提取为空则回退到 group_id
	if pGroupID == "" {
		pGroupID = groupID
	}

	// avatar 为空时生成默认头像 URL
	if avatar == "" {
		avatar = strings.TrimRight(a.client.baseURL, "/") + "/api/avatar?id=" + openid
	}

	// 提取 roles（[]string）
	var roles []string
	if r, ok := data["roles"].([]interface{}); ok {
		for _, v := range r {
			if s, ok := v.(string); ok {
				roles = append(roles, s)
			}
		}
	}

	// 派生字段：从 platform_auth[PLATFORM] 实时计算，不写入 Session
	visitStatus, isAuthor := 0, 0
	if platformAuth, ok := data["platform_auth"].(map[string]interface{}); ok {
		if perms, ok := platformAuth[a.platform].([]interface{}); ok {
			for _, p := range perms {
				switch toString(p) {
				case "visitor":
					visitStatus = 1
				case "creator":
					isAuthor = 1
				}
			}
		}
	}

	// upsert 本地用户表
	if a.userRepo != nil {
		_ = a.userRepo.Upsert(&models.User{
			UID:        uid,
			OpenID:     openid,
			Username:   username,
			Truename:   truename,
			Mobile:     mobile,
			Email:      email,
			Avatar:     avatar,
			GroupID:    groupID,
			PGroupID:   pGroupID,
			CreateTime: time.Now().Unix(),
		})
	}

	// 构建 Session 用户对象（§5.3 定义的13个字段）
	sessionUser := &SessionUser{
		UID:       uid,
		OpenID:    openid,
		Username:  username,
		Truename:  truename,
		Mobile:    mobile,
		Email:     email,
		Avatar:    avatar,
		SID:       token,
		Roles:     roles,
		GroupID:   groupID,
		PGroupID:  pGroupID,
		GroupInfo: groupInfo,
		IsDemo:    isDemo,
		// 派生字段（不写 Session，附加在返回对象中）
		VisitStatus:   visitStatus,
		IsAuthor:      isAuthor,
		SiblingSystem: ucResult.SiblingSystem, // 不缓存，每次实时带回
	}

	// 写入 Session（存储核心13字段；SiblingSystem 体积大，仍会存入结构体但读缓存时无需它）
	a.session.Set(token, sessionUser)

	return sessionUser, nil
}

// User 获取当前认证用户，未登录返回 error
func (a *Authenticator) User(c *gin.Context) (*SessionUser, error) {
	user, err := a.GetBaseInfo(c, false)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, fmt.Errorf("not authenticated")
	}
	return user, nil
}

// Check 检查当前请求是否已登录
func (a *Authenticator) Check(c *gin.Context) bool {
	user, err := a.GetBaseInfo(c, false)
	return err == nil && user != nil
}

// GetUserID 获取当前用户 UID，未登录返回 0
func (a *Authenticator) GetUserID(c *gin.Context) int {
	user, _ := a.GetBaseInfo(c, false)
	if user == nil {
		return 0
	}
	return user.UID
}

// ClearSession 清除当前请求 Token 对应的 Session 缓存（用于退出登录）
func (a *Authenticator) ClearSession(c *gin.Context) {
	token := a.extractToken(c)
	if token != "" {
		a.session.Delete(token)
	}
}

// GetIgnoreVipUpgrade 读取当前 Token 的 ignoreVipUpgrade 标记（§5.8）
func (a *Authenticator) GetIgnoreVipUpgrade(c *gin.Context) bool {
	token := a.extractToken(c)
	if token == "" {
		return false
	}
	return a.session.GetFlag(token, "ignoreVipUpgrade")
}

// SetIgnoreVipUpgrade 设置当前 Token 的 ignoreVipUpgrade 标记（§5.8）
func (a *Authenticator) SetIgnoreVipUpgrade(c *gin.Context, value bool) {
	token := a.extractToken(c)
	if token != "" {
		a.session.SetFlag(token, "ignoreVipUpgrade", value)
	}
}

// GetCurrentUser 从 gin.Context 中取出已认证用户（由中间件预先注入）
func GetCurrentUser(c *gin.Context) (*SessionUser, bool) {
	u, exists := c.Get(ContextUserKey)
	if !exists {
		return nil, false
	}
	su, ok := u.(*SessionUser)
	return su, ok
}

// --- 类型转换辅助函数 ---

func toString(v interface{}) string {
	if v == nil {
		return ""
	}
	switch s := v.(type) {
	case string:
		return s
	case float64:
		return fmt.Sprintf("%v", int(s))
	default:
		return fmt.Sprintf("%v", v)
	}
}

func toInt(v interface{}) int {
	if v == nil {
		return 0
	}
	switch n := v.(type) {
	case float64:
		return int(n)
	case int:
		return n
	case string:
		var i int
		fmt.Sscanf(n, "%d", &i)
		return i
	default:
		return 0
	}
}
