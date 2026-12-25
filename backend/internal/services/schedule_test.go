package services

import (
	"testing"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/models"
)

func TestPromptAround(t *testing.T) {
	daily := models.Standup{Time: "09:00", Days: "Monday,Tuesday,Wednesday,Thursday,Friday"}
	friday := time.Date(2026, 12, 25, 6, 0, 0, 0, time.UTC)

	for name, c := range map[string]struct {
		standup  models.Standup
		timezone string
		now      time.Time
		want     string // empty: nobody is asked
	}{
		"earlier today":                     {daily, "Asia/Kolkata", friday, "2026-12-25T03:30:00Z"},
		"later today":                       {daily, "Europe/London", friday, "2026-12-25T09:00:00Z"},
		"their yesterday is closer":         {daily, "America/Los_Angeles", time.Date(2026, 12, 25, 1, 0, 0, 0, time.UTC), "2026-12-24T17:00:00Z"},
		"their tomorrow is closer":          {daily, "Asia/Tokyo", time.Date(2026, 12, 23, 14, 0, 0, 0, time.UTC), "2026-12-24T00:00:00Z"},
		"not on a day off":                  {daily, "UTC", friday.AddDate(0, 0, 1), ""},
		"the day off counts where they are": {daily, "Asia/Tokyo", time.Date(2026, 12, 27, 23, 0, 0, 0, time.UTC), "2026-12-28T00:00:00Z"},
		"empty fields use the defaults":     {models.Standup{}, "", friday, "2026-12-25T09:00:00Z"},
		"unknown timezone counts as UTC":    {daily, "Mars/Base", friday, "2026-12-25T09:00:00Z"},
		"broken time asks nobody":           {models.Standup{Time: "soon"}, "UTC", friday, ""},
	} {
		at, ok := PromptAround(c.standup, c.timezone, c.now)
		got := ""
		if ok {
			got = at.UTC().Format(time.RFC3339)
		}
		if got != c.want {
			t.Errorf("%s: %q, want %q", name, got, c.want)
		}
	}
}
