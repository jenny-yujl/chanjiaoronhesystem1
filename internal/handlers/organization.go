package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
)

// OrgDetail 组织详情：本地统计 + UC 返回的原始信息
type OrgDetail struct {
	PGroupID     string                 `json:"pgroup_id"`
	UserCount    int64                  `json:"user_count"`
	LastActiveAt int64                  `json:"last_active_at"`
	UCInfo       map[string]interface{} `json:"uc_info,omitempty"` // 来自 UC /api/Organizations/lists
}

// ListOrganizationsHandler 组织列表：
// - 始终包含当前用户所属组织（从 Session 取，不依赖本地 DB 是否有数据）
// - 超级管理员额外列出本地 DB 中所有 pgroup_id
// - 每个组织尝试从 UC 获取详情（org name 等）
func ListOrganizationsHandler(ucClient *auth.UCenterClient) gin.HandlerFunc {
	return func(c *gin.Context) {
		user, _ := auth.GetCurrentUser(c)

		// 收集需要查询的 pgroup_id 集合
		orgSet := map[string]struct{}{}
		ucOrgMap := map[string]map[string]interface{}{}

		// 当前用户所属组织（始终包含，确保即使本地 DB 为空也有数据）
		if user.PGroupID != "" {
			orgSet[user.PGroupID] = struct{}{}
		}

		// 尝试从 UC 获取所有组织列表
		// 仅超级管理员允许拉取所有组织列表
		if ucClient != nil && user.IsSuperAdmin() {
			if allOrgs, err := ucClient.GetAllOrgs(user.SID); err == nil {
				for _, org := range allOrgs {
					// 尝试获取组织 ID
					var orgID string
					if id, ok := org["id"].(string); ok {
						orgID = id
					} else if id, ok := org["id"].(float64); ok { // JSON number sometimes parses as float64
						orgID = fmt.Sprintf("%.0f", id) // Convert float to string
					} else if id, ok := org["org_id"].(string); ok {
						orgID = id
					}

					if orgID != "" {
						orgSet[orgID] = struct{}{}
						ucOrgMap[orgID] = org
					}
				}
			}
			
			// 额外加载本地 DB 中所有组织 (防止 UC 挂了或者是遗留数据)
			if user.IsSuperAdmin() {
				var pGroupIDs []string
				database.DB.Model(&models.User{}).
					Where("pgroup_id != ''").
					Distinct("pgroup_id").
					Pluck("pgroup_id", &pGroupIDs)
				for _, id := range pGroupIDs {
					orgSet[id] = struct{}{}
				}
			}
		}

		// 从本地 DB 获取每个组织的统计信息
		type statRow struct {
			PGroupID     string
			UserCount    int64
			LastActiveAt int64
		}
		orgIDs := make([]string, 0, len(orgSet))
		for id := range orgSet {
			orgIDs = append(orgIDs, id)
		}

		statMap := map[string]statRow{}
		if len(orgIDs) > 0 {
			var stats []statRow
			database.DB.Model(&models.User{}).
				Select("pgroup_id, COUNT(*) as user_count, MAX(create_time) as last_active_at").
				Where("pgroup_id IN ?", orgIDs).
				Group("pgroup_id").
				Scan(&stats)
			for _, s := range stats {
				statMap[s.PGroupID] = s
			}
		}

		// 构建返回结果，并尝试从 UC 补充组织名称等详情
		result := make([]OrgDetail, 0, len(orgIDs))
		for _, orgID := range orgIDs {
			detail := OrgDetail{PGroupID: orgID}

			if stat, ok := statMap[orgID]; ok {
				detail.UserCount = stat.UserCount
				detail.LastActiveAt = stat.LastActiveAt
			}

			// 优先使用批量获取的 UC 信息
			if info, ok := ucOrgMap[orgID]; ok {
				detail.UCInfo = info
			} else if orgID == user.PGroupID && user.GroupInfo != nil {
				// 其次使用 Session 中已有的 group_info
				detail.UCInfo = user.GroupInfo
			} else if ucClient != nil {
				// 最后尝试单独调 UC 获取详情
				if info, err := ucClient.GetOrgInfo(orgID); err == nil && info != nil {
					detail.UCInfo = info
				}
			}

			result = append(result, detail)
		}

		c.JSON(http.StatusOK, result)
	}
}

// GetMe 返回当前登录用户的完整信息（来自 UC Session）
func GetMe(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	c.JSON(http.StatusOK, user)
}
