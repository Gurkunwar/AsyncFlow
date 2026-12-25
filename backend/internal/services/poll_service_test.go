package services

import (
	"testing"

	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/Gurkunwar/asyncflow/internal/testutil"
)

func TestPollExportIsSafeCSV(t *testing.T) {
	db := testutil.DB(t)
	poll := models.Poll{GuildID: "g1", Question: "Lunch?", Options: []models.PollOption{
		{Label: `Pizza, "large"`}, {Label: "=SUM(1)"},
	}}
	if err := db.Create(&poll).Error; err != nil {
		t.Fatal(err)
	}
	db.Create(&models.UserProfile{UserID: "1", Username: "alex"})
	db.Create(&models.PollVote{PollID: poll.ID, OptionID: poll.Options[0].ID, UserID: "1"})
	db.Create(&models.PollVote{PollID: poll.ID, OptionID: poll.Options[1].ID, UserID: "2"})

	got, err := (&PollService{DB: db}).GenerateCSVExport(poll.ID)
	if err != nil {
		t.Fatal(err)
	}
	want := "Option,Discord User ID,Username\n\"Pizza, \"\"large\"\"\",1,alex\n'=SUM(1),2,Unknown User\n"
	if got != want {
		t.Errorf("got  %q\nwant %q", got, want)
	}
}
