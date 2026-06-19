package models

type SAWResult struct {
	UserID     string  `json:"user_id"` // Menggunakan string untuk nama PIC
	TotalScore float64 `json:"total_score"`
	TaskCount  int     `json:"task_count"`
}

type UserStats struct {
	TaskDone   float64
	Complexity float64
	Difficulty float64
	Priority   float64
}