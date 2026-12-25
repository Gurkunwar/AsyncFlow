package poll

import (
	"strings"
	"testing"

	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/Gurkunwar/asyncflow/internal/services"
	"github.com/Gurkunwar/asyncflow/internal/testutil"
	"github.com/bwmarrin/discordgo"
)

func TestPollCommandsOnlyReachPollsInTheSameServer(t *testing.T) {
	commands := map[string]func(*PollHandler, *discordgo.Session, *discordgo.InteractionCreate){
		"end":    (*PollHandler).HandlePollEnd,
		"export": (*PollHandler).HandlePollExport,
		"audit":  (*PollHandler).HandlePollAudit,
		"delete": (*PollHandler).HandlePollDelete,
	}

	for name, run := range commands {
		t.Run(name, func(t *testing.T) {
			db := testutil.DB(t)
			dg := testutil.NewDiscord(t)
			poll := models.Poll{GuildID: "g1", ChannelID: "c1", MessageID: "m1", Question: "Lunch?", IsActive: true}
			if err := db.Create(&poll).Error; err != nil {
				t.Fatal(err)
			}
			h := NewPollHandler(db, nil, services.NewPollService(db, dg.Session))

			run(h, dg.Session, &discordgo.InteractionCreate{Interaction: &discordgo.Interaction{
				ID: "i", Token: "tok", GuildID: "g2", Type: discordgo.InteractionApplicationCommand,
				Member: &discordgo.Member{User: &discordgo.User{ID: "outsider"},
					Permissions: discordgo.PermissionAdministrator},
				Data: discordgo.ApplicationCommandInteractionData{
					Options: []*discordgo.ApplicationCommandInteractionDataOption{
						{Name: "poll-id", Type: discordgo.ApplicationCommandOptionInteger, Value: float64(poll.ID)},
					},
				},
			}})

			replies := dg.Calls("POST /interactions/")
			if len(replies) != 1 || !strings.Contains(replies[0], "another server") {
				t.Errorf("reply = %v, want a refusal", replies)
			}
			for _, prefix := range []string{"GET /channels/c1", "POST /channels/c1", "DELETE /channels/c1"} {
				if calls := dg.Calls(prefix); len(calls) > 0 {
					t.Errorf("command reached the other server: %v", calls)
				}
			}
			var after models.Poll
			if err := db.First(&after, poll.ID).Error; err != nil || !after.IsActive {
				t.Errorf("poll was changed: %+v, err %v", after, err)
			}
		})
	}
}
