package auth

import (
	"app/internal/models"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// UserRepository 负责本地用户表的 upsert 操作
type UserRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) *UserRepository {
	return &UserRepository{db: db}
}

// Upsert 以 openid 为唯一键：存在则更新基础信息，不存在则创建新记录
// create_time 仅在首次创建时写入，不参与 update
func (r *UserRepository) Upsert(u *models.User) error {
	return r.db.Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "openid"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"uid", "username", "truename", "mobile", "email", "avatar",
			"group_id", "pgroup_id", "updated_at",
		}),
	}).Create(u).Error
}
