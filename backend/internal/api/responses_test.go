package api

import (
	"net/http"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/Gurkunwar/asyncflow/internal/models"
)

// 401 means "log in again" to the dashboard, so a logged-in user who does not own something gets 403.
func TestNotYoursIsForbiddenNotUnauthorized(t *testing.T) {
	s, _ := newTestServer(t)
	tests := []struct {
		name         string
		handler      http.HandlerFunc
		method       string
		target, body string
	}{
		{"update standup", s.HandleUpdateStandup, "POST", "/", `{"id":1,"name":"x"}`},
		{"delete standup", s.HandleDeleteStandup, "DELETE", "/?id=1", ""},
		{"standup stats", s.HandleGetStandupStats, "GET", "/?id=1", ""},
		{"end poll", s.HandleEndWebPoll, "POST", "/", `{"poll_id":1}`},
		{"delete poll", s.HandleDeleteWebPoll, "DELETE", "/?id=1", ""},
		{"export poll", s.HandleExportWebPoll, "GET", "/?id=1", ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if w := call(tt.handler, "outsider", tt.method, tt.target, tt.body); w.Code != http.StatusForbidden {
				t.Errorf("status = %d, want 403", w.Code)
			}
		})
	}
}

func TestTimezoneMustBeReal(t *testing.T) {
	s, _ := newTestServer(t)
	s.DB.Create(&models.UserProfile{UserID: "u1", Timezone: "UTC"})

	for zone, want := range map[string]int{"Asia/Kolkata": http.StatusOK, "Mars/Base": http.StatusBadRequest, "": http.StatusBadRequest} {
		if w := call(s.HandleUpdateUserSettings, "u1", "POST", "/", `{"timezone":"`+zone+`"}`); w.Code != want {
			t.Errorf("timezone %q: status = %d, want %d", zone, w.Code, want)
		}
	}

	var profile models.UserProfile
	s.DB.Where("user_id = ?", "u1").First(&profile)
	if profile.Timezone != "Asia/Kolkata" {
		t.Errorf("saved timezone = %q, want Asia/Kolkata", profile.Timezone)
	}
}

func TestLongBlockersAreCutBetweenCharacters(t *testing.T) {
	short := "blocked"
	if got := shorten(short, 80); got != short {
		t.Errorf("shorten(%q) = %q", short, got)
	}
	got := shorten(strings.Repeat("é", 100), 80)
	if !utf8.ValidString(got) || utf8.RuneCountInString(got) != 80 || !strings.HasSuffix(got, "...") {
		t.Errorf("shorten cut a character: %q", got)
	}
}
