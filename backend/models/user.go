package models

import "time"

type User struct {
	ID                int       `json:"id" gorm:"primaryKey"`
	Username          string    `json:"username"`
	Password          string    `json:"password"`
	Role              string    `json:"role"`
	Name              string    `json:"name"`
	IncorrectPassword int       `json:"incorrect_password"`
	LastLogin         time.Time `json:"last_login"`
	IsActive          bool      `json:"is_active"`
}

type LoginInput struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}
