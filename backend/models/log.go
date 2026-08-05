package models

import "time"

type AuditLog struct {
	ID        int       `json:"id"`
	User      string    `json:"user"`
	Role      string    `json:"role"`
	Action    string    `json:"action"`
	Module    string    `json:"module"`
	Details   string    `json:"details"`
	CreatedAt time.Time `json:"created_at"`
}
