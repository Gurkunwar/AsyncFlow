package dtos

import "time"

type TodayPersonDTO struct {
	UserID   string    `json:"user_id"`
	Username string    `json:"username"`
	Avatar   string    `json:"avatar"`
	AsksAt   time.Time `json:"asks_at"`
	Status   string    `json:"status"` // answered, skipped, waiting (asked, no answer yet) or later
}

type TodayTeamDTO struct {
	ID     uint             `json:"id"`
	Name   string           `json:"name"`
	People []TodayPersonDTO `json:"people"`
}
