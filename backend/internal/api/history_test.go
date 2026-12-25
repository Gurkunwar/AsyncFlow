package api

import (
	"encoding/json"
	"net/url"
	"testing"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/models"
)

func TestHistoryFiltersMatchWhatTheTableShows(t *testing.T) {
	server, _ := newTestServer(t)
	report := func(userID, date string, createdAt time.Time) {
		history := models.StandupHistory{UserID: userID, StandupID: 1, Date: date, Answers: []string{"asked member about it"}}
		history.CreatedAt = createdAt
		if err := server.DB.Create(&history).Error; err != nil {
			t.Fatal(err)
		}
	}
	// Half past midnight on the 25th in Mumbai is still the 24th on the server.
	report("manager", "2026-12-25", time.Date(2026, 12, 24, 19, 0, 0, 0, time.UTC))
	report("member", "2026-12-24", time.Date(2026, 12, 24, 9, 0, 0, 0, time.UTC))

	for search, want := range map[string]int{
		"date:2026-12-25":             1,
		"date:2026-12-24":             1,
		"date:not-a-date":             0,
		"user:member":                 2,
		"user:member date:2026-12-25": 0,
		"":                            3,
	} {
		res := call(server.HandleGetStandupHistory, "manager", "GET", "/?standup_id=1&search="+url.QueryEscape(search), "")
		if res.Code != 200 {
			t.Errorf("search %q: status %d, want 200", search, res.Code)
			continue
		}
		var page struct {
			TotalCount int `json:"total_count"`
		}
		json.Unmarshal(res.Body.Bytes(), &page)
		if page.TotalCount != want {
			t.Errorf("search %q: %d reports, want %d", search, page.TotalCount, want)
		}
	}
}
