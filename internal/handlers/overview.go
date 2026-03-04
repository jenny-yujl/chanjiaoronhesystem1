package handlers

import (
	"app/internal/auth"
	"app/internal/database"
	"app/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

type MonthlyTrend struct {
	Month   string `json:"month"`
	Sections int64 `json:"sections"`
	Modules  int64 `json:"modules"`
}

type OverviewCounts struct {
	Sections       int64 `json:"sections"`
	Modules        int64 `json:"modules"`
	Tools          int64 `json:"tools"`
	Banners        int64 `json:"banners"`
	DraftSections  int64 `json:"draft_sections"`
	DraftModules   int64 `json:"draft_modules"`
}

// GetOverviewStats 总控台统计数据
func GetOverviewStats(c *gin.Context) {
	user, _ := auth.GetCurrentUser(c)
	isSuperAdmin := user != nil && user.IsSuperAdmin()
	pGroupID := ""
	if user != nil {
		pGroupID = user.PGroupID
	}

	// ── 计数 ──────────────────────────────────────────────
	var counts OverviewCounts

	sectionQ := database.DB.Model(&models.Section{})
	moduleQ := database.DB.Model(&models.Module{})
	toolQ := database.DB.Model(&models.AppTool{})
	bannerQ := database.DB.Model(&models.Banner{})

	if !isSuperAdmin && pGroupID != "" {
		sectionQ = sectionQ.Where("pgroup_id = ?", pGroupID)
		moduleQ = moduleQ.Where("pgroup_id = ?", pGroupID)
		toolQ = toolQ.Where("1=1") // 工具全局可见
		bannerQ = bannerQ.Where("pgroup_id = ?", pGroupID)
	}

	sectionQ.Where("status = ?", "published").Count(&counts.Sections)
	moduleQ.Where("status = ?", "published").Count(&counts.Modules)
	toolQ.Where("status = ?", "published").Count(&counts.Tools)
	bannerQ.Where("status = ?", "active").Count(&counts.Banners)

	// 待处理（草稿）
	draftSQ := database.DB.Model(&models.Section{}).Where("status = ?", "draft")
	draftMQ := database.DB.Model(&models.Module{}).Where("status = ?", "draft")
	if !isSuperAdmin && pGroupID != "" {
		draftSQ = draftSQ.Where("pgroup_id = ?", pGroupID)
		draftMQ = draftMQ.Where("pgroup_id = ?", pGroupID)
	}
	draftSQ.Count(&counts.DraftSections)
	draftMQ.Count(&counts.DraftModules)

	// ── 近6个月趋势 ────────────────────────────────────────
	type rawMonth struct {
		Month string
		Count int64
	}

	var sectionMonths []rawMonth
	var moduleMonths []rawMonth

	sectionTrendQ := database.DB.Raw(`
		SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
		FROM sections
		WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
		`+trendFilter(isSuperAdmin, pGroupID, "sections")+`
		GROUP BY month ORDER BY month`, trendArgs(isSuperAdmin, pGroupID)...,
	).Scan(&sectionMonths)
	_ = sectionTrendQ

	moduleTrendQ := database.DB.Raw(`
		SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
		FROM modules
		WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
		`+trendFilter(isSuperAdmin, pGroupID, "modules")+`
		GROUP BY month ORDER BY month`, trendArgs(isSuperAdmin, pGroupID)...,
	).Scan(&moduleMonths)
	_ = moduleTrendQ

	// 合并为按月对齐的趋势数组（补全空月）
	sectionMap := map[string]int64{}
	for _, r := range sectionMonths {
		sectionMap[r.Month] = r.Count
	}
	moduleMap := map[string]int64{}
	for _, r := range moduleMonths {
		moduleMap[r.Month] = r.Count
	}

	// 收集所有出现的月份
	monthSet := map[string]struct{}{}
	for _, r := range sectionMonths {
		monthSet[r.Month] = struct{}{}
	}
	for _, r := range moduleMonths {
		monthSet[r.Month] = struct{}{}
	}
	months := make([]string, 0, len(monthSet))
	for m := range monthSet {
		months = append(months, m)
	}
	// 简单排序（字符串 YYYY-MM 可直接比较）
	for i := 0; i < len(months); i++ {
		for j := i + 1; j < len(months); j++ {
			if months[i] > months[j] {
				months[i], months[j] = months[j], months[i]
			}
		}
	}

	trends := make([]MonthlyTrend, 0, len(months))
	for _, m := range months {
		trends = append(trends, MonthlyTrend{
			Month:    m,
			Sections: sectionMap[m],
			Modules:  moduleMap[m],
		})
	}

	// ── StatItems ─────────────────────────────────────────
	statQ := database.DB.Model(&models.StatItem{}).Where("status = ?", "active")
	if !isSuperAdmin && pGroupID != "" {
		statQ = statQ.Where("pgroup_id = ?", pGroupID)
	}
	var statItems []models.StatItem
	statQ.Order("sort_order asc").Find(&statItems)

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"stat_items":     statItems,
			"counts":         counts,
			"monthly_trend":  trends,
		},
	})
}

func trendFilter(isSuperAdmin bool, pGroupID, _ string) string {
	if isSuperAdmin || pGroupID == "" {
		return ""
	}
	return "AND pgroup_id = ?"
}

func trendArgs(isSuperAdmin bool, pGroupID string) []interface{} {
	if isSuperAdmin || pGroupID == "" {
		return nil
	}
	return []interface{}{pGroupID}
}
