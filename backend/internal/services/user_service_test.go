package services

import (
	"testing"
	"time"
)

func TestCalendarDaysBetweenIgnoresClockChanges(t *testing.T) {
	newYork, err := time.LoadLocation("America/New_York")
	if err != nil {
		t.Fatal(err)
	}
	at := func(month time.Month, day, hour int) time.Time {
		return time.Date(2026, month, day, hour, 0, 0, 0, newYork)
	}
	tests := []struct {
		name     string
		from, to time.Time
		want     int
	}{
		{"same day", at(3, 3, 9), at(3, 3, 23), 0},
		{"next day, less than 24 hours later", at(3, 3, 23), at(3, 4, 1), 1},
		{"across the 23 hour day in spring", at(3, 8, 9), at(3, 9, 9), 1},
		{"across the 25 hour day in autumn", at(11, 1, 9), at(11, 2, 9), 1},
		{"a missed day", at(3, 7, 9), at(3, 9, 9), 2},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := calendarDaysBetween(tt.from, tt.to, newYork); got != tt.want {
				t.Errorf("got %d, want %d", got, tt.want)
			}
		})
	}
}
