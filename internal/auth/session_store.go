package auth

import (
	"sync"
	"time"
)

const sessionTTL = 30 * time.Minute

// SessionUser 存入 Session 的用户对象（按文档§5.3定义的13个字段）
type SessionUser struct {
	UID       int                    `json:"uid"`
	OpenID    string                 `json:"openid"`
	Username  string                 `json:"username"`
	Truename  string                 `json:"truename"`
	Mobile    string                 `json:"mobile"`
	Email     string                 `json:"email"`
	Avatar    string                 `json:"avatar"`
	SID       string                 `json:"sid"`     // 当前 Token，用于缓存命中校验
	Roles     []string               `json:"roles"`
	GroupID   string                 `json:"group_id"`
	PGroupID  string                 `json:"pgroup_id"` // 来自 group_info.pgroup_id，用于组织隔离
	GroupInfo map[string]interface{} `json:"group_info"`
	IsDemo    int                    `json:"is_demo"`

	// 以下字段不写入 Session，每次认证实时计算后附加到返回对象
	VisitStatus   int         `json:"visit_status"`
	IsAuthor      int         `json:"is_author"`
	SiblingSystem interface{} `json:"sibling_system,omitempty"`
}

// IsSuperAdmin 判断是否为超级管理员（group_id = "0" 表示超级组织）
func (u *SessionUser) IsSuperAdmin() bool {
	return u.GroupID == "0"
}

type sessionEntry struct {
	user      *SessionUser
	expiresAt time.Time
	flags     map[string]bool // 独立 Session 标记，如 ignoreVipUpgrade（§5.8）
}

// SessionStore 基于内存的 Token→User 缓存，并发安全，带 TTL 自动清理
type SessionStore struct {
	mu    sync.RWMutex
	store map[string]*sessionEntry
}

func NewSessionStore() *SessionStore {
	s := &SessionStore{
		store: make(map[string]*sessionEntry),
	}
	go s.cleanupLoop()
	return s
}

// Get 查询缓存，未命中或已过期返回 false
func (s *SessionStore) Get(token string) (*SessionUser, bool) {
	s.mu.RLock()
	entry, ok := s.store[token]
	s.mu.RUnlock()
	if !ok || time.Now().After(entry.expiresAt) {
		return nil, false
	}
	return entry.user, true
}

// Set 写入缓存并重置 TTL（保留已有的 flags）
func (s *SessionStore) Set(token string, user *SessionUser) {
	s.mu.Lock()
	entry := &sessionEntry{
		user:      user,
		expiresAt: time.Now().Add(sessionTTL),
		flags:     make(map[string]bool),
	}
	// 若已有 entry，保留其 flags（flags 独立于用户会话，由外部单独写入）
	if existing, ok := s.store[token]; ok && existing.flags != nil {
		for k, v := range existing.flags {
			entry.flags[k] = v
		}
	}
	s.store[token] = entry
	s.mu.Unlock()
}

// SetFlag 设置指定 Token 的布尔标记（如 ignoreVipUpgrade，§5.8）
// 若该 Token 的 Session 条目不存在则不操作
func (s *SessionStore) SetFlag(token, key string, value bool) {
	s.mu.Lock()
	if entry, ok := s.store[token]; ok {
		if entry.flags == nil {
			entry.flags = make(map[string]bool)
		}
		entry.flags[key] = value
	}
	s.mu.Unlock()
}

// GetFlag 读取指定 Token 的布尔标记，不存在时返回 false
func (s *SessionStore) GetFlag(token, key string) bool {
	s.mu.RLock()
	entry, ok := s.store[token]
	s.mu.RUnlock()
	if !ok || time.Now().After(entry.expiresAt) || entry.flags == nil {
		return false
	}
	return entry.flags[key]
}

// Delete 清除指定 Token 的缓存
func (s *SessionStore) Delete(token string) {
	s.mu.Lock()
	delete(s.store, token)
	s.mu.Unlock()
}

// cleanupLoop 每 10 分钟扫描清理过期条目，防止内存泄漏
func (s *SessionStore) cleanupLoop() {
	ticker := time.NewTicker(10 * time.Minute)
	for range ticker.C {
		now := time.Now()
		s.mu.Lock()
		for token, entry := range s.store {
			if now.After(entry.expiresAt) {
				delete(s.store, token)
			}
		}
		s.mu.Unlock()
	}
}
