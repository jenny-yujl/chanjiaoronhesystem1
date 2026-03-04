package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"
)

// UCenterClient 负责与 UCenter 的所有 HTTP 通信
type UCenterClient struct {
	baseURL    string // 已强制替换为 http://
	platform   string
	settings   map[string]string
	settingsMu sync.RWMutex
	httpClient *http.Client
}

// NewUCenterClient 创建 UC 客户端，内部通信强制使用 HTTP
func NewUCenterClient(baseURL, platform string) *UCenterClient {
	return &UCenterClient{
		baseURL:  strings.Replace(baseURL, "https://", "http://", 1),
		platform: platform,
		settings: make(map[string]string),
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// GetUCSIDKey 返回 Cookie 中 Token 的键名（从 /api/config 获取并缓存）
func (c *UCenterClient) GetUCSIDKey() string {
	c.settingsMu.RLock()
	key := c.settings["UC_SID_KEY"]
	c.settingsMu.RUnlock()
	if key != "" {
		return key
	}
	if err := c.fetchSettings(); err != nil {
		// Fetch failed, cache default to prevent repeated timeouts
		c.settingsMu.Lock()
		c.settings["UC_SID_KEY"] = "uc_sid"
		c.settingsMu.Unlock()
		fmt.Printf("Warning: Failed to fetch UC settings, using default UC_SID_KEY: %v\n", err)
		return "uc_sid"
	}
	c.settingsMu.RLock()
	key = c.settings["UC_SID_KEY"]
	c.settingsMu.RUnlock()
	if key == "" {
		c.settingsMu.Lock()
		c.settings["UC_SID_KEY"] = "uc_sid"
		c.settingsMu.Unlock()
		return "uc_sid"
	}
	return key
}

// fetchSettings 调用 GET /api/config 获取 UC 全局配置并写入缓存
func (c *UCenterClient) fetchSettings() error {
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, "GET", c.baseURL+"/api/config", nil)
	if err != nil {
		return err
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}

	var result struct {
		Data map[string]string `json:"data"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return err
	}

	c.settingsMu.Lock()
	for k, v := range result.Data {
		c.settings[k] = v
	}
	c.settingsMu.Unlock()
	return nil
}

// UCUserResult 封装 /api/Oauth2/getuserinfobysid 的响应
type UCUserResult struct {
	Data          map[string]interface{} // result.data
	SiblingSystem []interface{}          // result.sibling_system（顶层，不在data内）
	UserGroups    interface{}            // result.user_groups（顶层组织详情对象）
}

// BaseURL 返回 UC 根地址（用于前端登录/登出跳转）
func (c *UCenterClient) BaseURL() string {
	return c.baseURL
}

// GetOrgInfo 通过 orgID 从 UC 获取组织详细信息（§3.4）
func (c *UCenterClient) GetOrgInfo(orgID string) (map[string]interface{}, error) {
	payload := map[string]interface{}{"org_id": orgID}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequest("POST", c.baseURL+"/api/Organizations/lists", bytes.NewBuffer(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	var result map[string]interface{}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return nil, err
	}
	return result, nil
}

// GetAllOrgs 获取所有组织列表
func (c *UCenterClient) GetAllOrgs(token string) ([]map[string]interface{}, error) {
	// 构造空 payload 获取列表
	payload := map[string]interface{}{}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequest("POST", c.baseURL+"/api/Organizations/lists", bytes.NewBuffer(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("x-token", token)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	// DEBUG: 打印 UC 响应内容
	fmt.Printf("[GetAllOrgs] Response Body: %s\n", string(respBody))

	// 尝试多种解析方式

	// 1. 尝试解析为标准结构 {"data": [...]}
	var wrapper struct {
		Data []map[string]interface{} `json:"data"`
	}
	if err := json.Unmarshal(respBody, &wrapper); err == nil && wrapper.Data != nil {
		return wrapper.Data, nil
	}

	// 2. 尝试直接解析为数组 [...]
	var list []map[string]interface{}
	if err := json.Unmarshal(respBody, &list); err == nil {
		return list, nil
	}

	// 3. 尝试通用 map 解析 (兜底)
	var rawResult interface{}
	if err := json.Unmarshal(respBody, &rawResult); err == nil {
		if m, ok := rawResult.(map[string]interface{}); ok {
			if data, ok := m["data"]; ok {
				// data 可能是数组
				if list, ok := data.([]interface{}); ok {
					orgs := make([]map[string]interface{}, 0, len(list))
					for _, item := range list {
						if org, ok := item.(map[string]interface{}); ok {
							orgs = append(orgs, org)
						}
					}
					return orgs, nil
				}
			}
		}
	}

	return nil, fmt.Errorf("failed to parse UC response: %s", string(respBody))
}

// GetUserInfoBySID 调用 UC 核心接口，通过 Token 获取用户完整信息
func (c *UCenterClient) GetUserInfoBySID(sid, clientIP string) (*UCUserResult, error) {
	payload := map[string]interface{}{
		"sid":      sid,
		"platform": c.platform,
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequest("POST", c.baseURL+"/api/Oauth2/getuserinfobysid", bytes.NewBuffer(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-token", sid)
	if clientIP != "" {
		req.Header.Set("x-addr", clientIP)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	// 响应结构：{ "result": { "data": {...}, "sibling_system": [...], "user_groups": {...} } }
	var wrapper struct {
		Result struct {
			Data          map[string]interface{} `json:"data"`
			SiblingSystem []interface{}          `json:"sibling_system"`
			UserGroups    interface{}            `json:"user_groups"`
		} `json:"result"`
	}
	if err := json.Unmarshal(respBody, &wrapper); err != nil {
		return nil, fmt.Errorf("parse UC response: %w", err)
	}

	if wrapper.Result.Data == nil {
		return nil, nil // data 为空 = token 无效
	}

	return &UCUserResult{
		Data:          wrapper.Result.Data,
		SiblingSystem: wrapper.Result.SiblingSystem,
		UserGroups:    wrapper.Result.UserGroups,
	}, nil
}
