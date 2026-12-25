package api

import (
	"context"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/Gurkunwar/asyncflow/internal/services"
	"github.com/Gurkunwar/asyncflow/internal/testutil"
)

// newTestServer has standup 1 (owned by "manager") and poll 1 (created by "member"), both in server g1.
func newTestServer(t *testing.T) (*Server, *testutil.Discord) {
	t.Helper()
	db := testutil.DB(t)
	dg := testutil.NewDiscord(t)

	for _, row := range []any{
		&models.Guild{GuildID: "g1"},
		&models.Standup{Name: "Backend", GuildID: "g1", ManagerID: "manager", ReportChannelID: "c1",
			Questions: []string{"What did you do?"}},
		&models.StandupHistory{UserID: "member", StandupID: 1, Date: "2026-01-01", Answers: []string{"private answer"}},
		&models.Poll{GuildID: "g1", ChannelID: "c1", MessageID: "m1", CreatorID: "member", Question: "Lunch?",
			IsActive: true},
	} {
		if err := db.Create(row).Error; err != nil {
			t.Fatalf("seed: %v", err)
		}
	}

	return &Server{
		DB:             db,
		Session:        dg.Session,
		StandupService: &services.StandupService{DB: db, Session: dg.Session},
		PollService:    services.NewPollService(db, dg.Session),
	}, dg
}

func call(h http.HandlerFunc, userID, method, target, body string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, target, strings.NewReader(body))
	r = r.WithContext(context.WithValue(r.Context(), UserIDKey, userID))
	w := httptest.NewRecorder()
	h(w, r)
	return w
}

func TestOnlyPeopleWithAccessReachAnEndpoint(t *testing.T) {
	const ok, created, denied = http.StatusOK, http.StatusCreated, http.StatusForbidden
	newStandup := `{"name":"New","guild_id":"g1","report_channel_id":"c1","questions":["q"]}`
	newPoll := `{"guild_id":"g1","channel_id":"c1","question":"q","options":["a","b"],"duration":1}`
	memberChange := `{"standup_id":1,"user_id":"member"}`

	tests := []struct {
		name    string
		handler func(*Server) http.HandlerFunc
		method  string
		target  string
		body    string
		want    map[string]int
	}{
		{"read standup", func(s *Server) http.HandlerFunc { return s.HandleGetStandup }, "GET", "/?id=1", "",
			map[string]int{"manager": ok, "admin": ok, "owner": ok, "member": denied, "outsider": denied}},
		{"read standup history", func(s *Server) http.HandlerFunc { return s.HandleGetStandupHistory }, "GET", "/?standup_id=1", "",
			map[string]int{"manager": ok, "admin": ok, "member": denied, "outsider": denied}},
		{"add standup member", func(s *Server) http.HandlerFunc { return s.HandleAddStandupMember }, "POST", "/", memberChange,
			map[string]int{"manager": ok, "admin": ok, "member": denied, "outsider": denied}},
		{"remove standup member", func(s *Server) http.HandlerFunc { return s.HandleRemoveStandupMember }, "POST", "/", memberChange,
			map[string]int{"member": denied, "outsider": denied}},
		{"create standup", func(s *Server) http.HandlerFunc { return s.HandleCreateStandup }, "POST", "/", newStandup,
			map[string]int{"admin": created, "owner": created, "member": denied, "outsider": denied}},
		{"read poll", func(s *Server) http.HandlerFunc { return s.HandleGetPoll }, "GET", "/?id=1", "",
			map[string]int{"member": ok, "admin": ok, "manager": denied, "outsider": denied}},
		{"read poll history", func(s *Server) http.HandlerFunc { return s.HandleGetPollHistory }, "GET", "/?poll_id=1", "",
			map[string]int{"member": ok, "admin": ok, "manager": denied, "outsider": denied}},
		{"create poll", func(s *Server) http.HandlerFunc { return s.HandleCreateWebPoll }, "POST", "/", newPoll,
			map[string]int{"admin": created, "member": denied, "outsider": denied}},
		{"list channels", func(s *Server) http.HandlerFunc { return s.HandleGetGuildChannels }, "GET", "/?guild_id=g1", "",
			map[string]int{"admin": ok, "manager": ok, "member": denied, "outsider": denied}},
		{"list roles", func(s *Server) http.HandlerFunc { return s.HandleGetGuildRoles }, "GET", "/?guild_id=g1", "",
			map[string]int{"admin": ok, "manager": ok, "member": denied, "outsider": denied}},
		{"list members", func(s *Server) http.HandlerFunc { return s.HandleGetGuildMembers }, "GET", "/?guild_id=g1", "",
			map[string]int{"admin": ok, "member": ok, "outsider": denied}},
	}

	for _, tt := range tests {
		for user, want := range tt.want {
			t.Run(tt.name+" as "+user, func(t *testing.T) {
				s, dg := newTestServer(t)
				w := call(tt.handler(s), user, tt.method, tt.target, tt.body)
				if w.Code != want {
					t.Errorf("status = %d, want %d; body: %s", w.Code, want, w.Body)
				}
				if want == denied && len(dg.Calls("POST")) > 0 {
					t.Errorf("denied request still made the bot post: %v", dg.Calls("POST"))
				}
			})
		}
	}
}

func TestIDsAreNeverRunAsSQL(t *testing.T) {
	s, _ := newTestServer(t)
	for name, h := range map[string]http.HandlerFunc{"standup": s.HandleGetStandup, "poll": s.HandleGetPoll} {
		t.Run(name, func(t *testing.T) {
			w := call(h, "manager", "GET", "/?id="+url.QueryEscape("1=1 OR id IS NOT NULL"), "")
			if w.Code != http.StatusBadRequest {
				t.Errorf("status = %d, want 400; body: %s", w.Code, w.Body)
			}
		})
	}
}

func TestChannelMustBelongToTheSameServer(t *testing.T) {
	s, dg := newTestServer(t)
	tests := []struct {
		name, body string
		handler    http.HandlerFunc
		user       string
	}{
		{"create standup", `{"name":"New","guild_id":"g1","report_channel_id":"c2","questions":["q"]}`, s.HandleCreateStandup, "admin"},
		{"update standup", `{"id":1,"name":"Backend","report_channel_id":"c2","questions":["q"]}`, s.HandleUpdateStandup, "manager"},
		{"create poll", `{"guild_id":"g1","channel_id":"c2","question":"q","options":["a","b"],"duration":1}`, s.HandleCreateWebPoll, "admin"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			w := call(tt.handler, tt.user, "POST", "/", tt.body)
			if w.Code != http.StatusBadRequest {
				t.Errorf("status = %d, want 400; body: %s", w.Code, w.Body)
			}
		})
	}
	if posts := dg.Calls("POST"); len(posts) > 0 {
		t.Errorf("bot posted to another server: %v", posts)
	}
}

func TestOnlyServerMembersCanBeAddedToAStandup(t *testing.T) {
	s, dg := newTestServer(t)
	w := call(s.HandleAddStandupMember, "manager", "POST", "/", `{"standup_id":1,"user_id":"outsider"}`)
	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400; body: %s", w.Code, w.Body)
	}
	if posts := dg.Calls("POST"); len(posts) > 0 {
		t.Errorf("bot messaged someone outside the server: %v", posts)
	}
}

func TestRateLimitIsPerVisitorBehindTheProxy(t *testing.T) {
	h := RateLimitMiddleware(func(w http.ResponseWriter, r *http.Request) {})
	hit := func(clientIP string) int {
		r := httptest.NewRequest("GET", "/", nil) // same RemoteAddr every time, like Render's proxy
		r.Header.Set("CF-Connecting-IP", clientIP)
		w := httptest.NewRecorder()
		h(w, r)
		return w.Code
	}

	var last int
	for range 50 {
		last = hit("198.51.100.1")
	}
	if last != http.StatusTooManyRequests {
		t.Fatalf("noisy visitor got %d, want 429", last)
	}
	if got := hit("198.51.100.2"); got != http.StatusOK {
		t.Errorf("another visitor got %d, want 200", got)
	}
}

func TestStandupResponseListsItsParticipants(t *testing.T) {
	s, _ := newTestServer(t)
	if got := call(s.HandleGetStandup, "manager", "GET", "/?id=1", "").Body.String(); !strings.Contains(got, `"participants":[]`) {
		t.Errorf("empty standup should send an empty list, got %s", got)
	}
	call(s.HandleAddStandupMember, "manager", "POST", "/", `{"standup_id":1,"user_id":"member"}`)
	if got := call(s.HandleGetStandup, "manager", "GET", "/?id=1", "").Body.String(); !strings.Contains(got, `"participants":[{"user_id":"member"`) {
		t.Errorf("added member is missing, got %s", got)
	}
}
