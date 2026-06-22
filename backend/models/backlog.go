package models

import "time"

type Backlog struct {
	BacklogCode      string     `json:"id"`
	TaskName         string     `json:"taskName"`
	Pic              string     `json:"pic"`
	Customer         string     `json:"customer"`
	Project          string     `json:"project"`
	Module           string     `json:"module"`
	StartDate        string     `json:"startDate"`
	EndDate          string     `json:"endDate"`
	ActualFinishDate *time.Time `json:"actualFinishDate"`
	Status           string     `json:"status"`
	Complexity       string     `json:"complexity"`
	Difficulty       string     `json:"difficulty"`
	Priority         string     `json:"priority"`
	RequestBy        string     `json:"requestBy"`
	IsEvent          bool       `json:"isEvent"`
	Visibility       string     `json:"visibility"`
	CreatedAt        time.Time  `json:"createdAt"`
	Purpose          string     `json:"purpose"`
}

type NationalEvent struct {
	ID        uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	EventName string    `gorm:"type:varchar(255);not null" json:"eventName"`
	EventDate time.Time `gorm:"type:date;not null;unique" json:"eventDate"`
	IsHoliday bool      `gorm:"default:true" json:"isHoliday"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}
