package api

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/models"
)

func TestTodayShowsWhoWasAskedAndWhoAnswered(t *testing.T) {
	server, _ := newTestServer(t)
	now := time.Now().UTC()
	everyDay := "Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday"
	asked := now.Add(-2 * time.Hour)
	standup := models.Standup{Name: "Round the clock", GuildID: "g1", ManagerID: "boss", Time: asked.Format("15:04"), Days: everyDay}
	for _, person := range []string{"replied", "skipped", "silent"} {
		standup.Participants = append(standup.Participants, models.UserProfile{UserID: person, Username: person, Timezone: "UTC"})
	}
	// Four hours behind UTC all year, so this person's turn is still two hours away.
	standup.Participants = append(standup.Participants, models.UserProfile{UserID: "later", Username: "later", Timezone: "Etc/GMT+4"})
	if err := server.DB.Create(&standup).Error; err != nil {
		t.Fatal(err)
	}
	date := asked.Format("2006-01-02")
	server.DB.Create(&models.StandupHistory{UserID: "replied", StandupID: standup.ID, Date: date, Answers: []string{"done"}})
	server.DB.Create(&models.StandupHistory{UserID: "skipped", StandupID: standup.ID, Date: date, IsSkipped: true})
	server.DB.Create(&models.StandupHistory{UserID: "silent", StandupID: standup.ID, Date: "2020-01-01", Answers: []string{"old"}})

	var teams []struct {
		Name   string
		People []struct {
			UserID string `json:"user_id"`
			Status string
		}
	}
	read := func(user string) {
		teams = nil
		res := call(server.HandleGetToday, user, "GET", "/", "")
		if res.Code != 200 {
			t.Fatalf("status %d, want 200", res.Code)
		}
		if err := json.Unmarshal(res.Body.Bytes(), &teams); err != nil {
			t.Fatal(err)
		}
	}

	read("boss")
	if len(teams) != 1 || teams[0].Name != "Round the clock" {
		t.Fatalf("teams %+v, want only Round the clock", teams)
	}
	got := map[string]string{}
	for _, person := range teams[0].People {
		got[person.UserID] = person.Status
	}
	for user, want := range map[string]string{"replied": "answered", "skipped": "skipped", "silent": "waiting", "later": "later"} {
		if got[user] != want {
			t.Errorf("%s is %q, want %q", user, got[user], want)
		}
	}
	if last := teams[0].People[3].UserID; last != "later" {
		t.Errorf("last is %q, want people in the order they are asked", last)
	}

	read("stranger")
	if len(teams) != 0 {
		t.Errorf("a stranger sees %+v", teams)
	}
}
