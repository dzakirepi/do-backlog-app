package models

import "time"

type Suggestion struct {
	ID              int       `json:"id"`
	UserID          int       `json:"user_id"`
	Username        string    `json:"username"`
	Title           string    `json:"title"`
	Category        string    `json:"category"`
	Content         string    `json:"content"`
	Status          string    `json:"status"`
	ManagerFeedback string    `json:"manager_feedback"`
	CreatedAt       time.Time `json:"created_at"`
}

type SuggestionInput struct {
	Title    string `json:"title" binding:"required"`
	Category string `json:"category" binding:"required"`
	Content  string `json:"content" binding:"required"`
}

type FeedbackInput struct {
	Status          string `json:"status" binding:"required"`
	ManagerFeedback string `json:"manager_feedback" binding:"required"`
}
