package services

import (
	"fmt"
	"strings"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/models"
)

// Schedule is when a standup asks, with the defaults for fields left empty.
func Schedule(standup models.Standup) (hour, minute int, days string, err error) {
	clock, days := standup.Time, standup.Days
	if clock == "" {
		clock = "09:00"
	}
	if days == "" {
		days = "Monday,Tuesday,Wednesday,Thursday,Friday"
	}
	_, err = fmt.Sscanf(clock, "%d:%d", &hour, &minute)
	return hour, minute, days, err
}

// PromptAround returns when a person is asked within twelve hours of now, before or after.
// Every clock passes the set time once in that window. It is false when that day is off.
func PromptAround(standup models.Standup, timezone string, now time.Time) (time.Time, bool) {
	hour, minute, days, err := Schedule(standup)
	if err != nil {
		return time.Time{}, false
	}
	loc, err := time.LoadLocation(timezone)
	if err != nil {
		loc = time.UTC
	}

	local := now.In(loc)
	at := time.Date(local.Year(), local.Month(), local.Day(), hour, minute, 0, 0, loc)
	if at.Sub(now) > 12*time.Hour {
		at = at.AddDate(0, 0, -1)
	} else if now.Sub(at) > 12*time.Hour {
		at = at.AddDate(0, 0, 1)
	}
	return at, strings.Contains(days, at.Weekday().String())
}
