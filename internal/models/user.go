package models

import "time"

// User 本地用户表，以 openid 为唯一键，每次认证时与 UCenter 同步
type User struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	UpdatedAt  time.Time `json:"updated_at"`
	UID        int       `json:"uid" gorm:"index"`
	OpenID     string    `json:"openid" gorm:"uniqueIndex;size:128"`
	Username   string    `json:"username" gorm:"size:128"`
	Truename   string    `json:"truename" gorm:"size:128"`
	Mobile     string    `json:"mobile" gorm:"size:32"`
	Email      string    `json:"email" gorm:"size:256"`
	Avatar     string    `json:"avatar" gorm:"size:512"`
	GroupID    string    `json:"group_id" gorm:"index;size:128"`   // 当前组织ID
	PGroupID   string    `json:"pgroup_id" gorm:"index;size:128"`  // VIP父组织ID，用于组织隔离
	CreateTime int64     `json:"create_time"`
}
