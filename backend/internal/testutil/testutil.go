// Package testutil provides a throwaway database and an offline Discord session for tests.
package testutil

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/database"
	"github.com/bwmarrin/discordgo"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// DB returns a migrated database in its own schema, dropped when the test ends.
// It needs TEST_DATABASE_URL and skips the test without it.
func DB(t *testing.T) *gorm.DB {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}

	admin, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		t.Fatalf("connect to test database: %v", err)
	}
	schema := fmt.Sprintf("test_%d", time.Now().UnixNano())
	if err := admin.Exec("CREATE SCHEMA " + schema).Error; err != nil {
		t.Fatalf("create schema: %v", err)
	}

	sep := "?"
	if strings.Contains(dsn, "?") {
		sep = "&"
	}
	t.Setenv("DATABASE_URL", dsn+sep+"search_path="+schema)
	db, err := database.InitDB()
	if err != nil {
		t.Fatalf("migrate test database: %v", err)
	}
	db.Logger = logger.Discard

	t.Cleanup(func() {
		if conn, err := db.DB(); err == nil {
			conn.Close()
		}
		admin.Exec("DROP SCHEMA " + schema + " CASCADE")
		if conn, err := admin.DB(); err == nil {
			conn.Close()
		}
	})
	return db
}

// Discord answers the bot's HTTP calls offline and records them as "METHOD /path body".
type Discord struct {
	*discordgo.Session
	mu    sync.Mutex
	calls []string
}

func (d *Discord) RoundTrip(r *http.Request) (*http.Response, error) {
	var body []byte
	if r.Body != nil {
		body, _ = io.ReadAll(r.Body)
	}
	path := strings.TrimPrefix(r.URL.Path, "/api/v"+discordgo.APIVersion)
	d.mu.Lock()
	d.calls = append(d.calls, r.Method+" "+path+" "+string(body))
	d.mu.Unlock()

	status, reply := http.StatusOK, `{"id":"1"}`
	switch {
	case r.Method == "GET" && (strings.HasSuffix(path, "/channels") ||
		strings.HasSuffix(path, "/roles") || strings.HasSuffix(path, "/members")):
		reply = `[]`
	case r.Method == "GET":
		status, reply = http.StatusNotFound, `{"message":"Not found","code":0}`
	}
	return &http.Response{
		StatusCode: status,
		Header:     http.Header{"Content-Type": {"application/json"}},
		Body:       io.NopCloser(strings.NewReader(reply)),
		Request:    r,
	}, nil
}

// Calls lists recorded requests that start with prefix.
func (d *Discord) Calls(prefix string) []string {
	d.mu.Lock()
	defer d.mu.Unlock()
	var found []string
	for _, c := range d.calls {
		if strings.HasPrefix(c, prefix) {
			found = append(found, c)
		}
	}
	return found
}

// NewDiscord returns a session whose bot is in servers "g1" and "g2".
//
//	g1: channel "c1"; "owner" owns it, "admin" has Manage Server, "manager" and "member" are plain members
//	g2: channel "c2"; "outsider" owns it and is not in g1
func NewDiscord(t *testing.T) *Discord {
	t.Helper()
	session, err := discordgo.New("Bot test")
	if err != nil {
		t.Fatal(err)
	}
	d := &Discord{Session: session}
	session.Client = &http.Client{Transport: d}
	session.State.User = &discordgo.User{ID: "bot"}

	guild := func(id, channelID, ownerID string, members ...*discordgo.Member) {
		botPerms := int64(discordgo.PermissionViewChannel | discordgo.PermissionSendMessages |
			discordgo.PermissionCreatePublicThreads)
		member := func(userID string, roles ...string) *discordgo.Member {
			return &discordgo.Member{GuildID: id, User: &discordgo.User{ID: userID}, Roles: roles}
		}
		err := session.State.GuildAdd(&discordgo.Guild{
			ID:      id,
			OwnerID: ownerID,
			Roles: []*discordgo.Role{
				{ID: id},
				{ID: id + "-admin", Permissions: discordgo.PermissionManageGuild},
				{ID: id + "-bot", Permissions: botPerms},
			},
			Channels: []*discordgo.Channel{{ID: channelID, GuildID: id, Type: discordgo.ChannelTypeGuildText}},
			Members:  append(members, member(ownerID), member("bot", id+"-bot")),
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	plain := func(userID string, roles ...string) *discordgo.Member {
		return &discordgo.Member{GuildID: "g1", User: &discordgo.User{ID: userID}, Roles: roles}
	}
	guild("g1", "c1", "owner", plain("admin", "g1-admin"), plain("manager"), plain("member"))
	guild("g2", "c2", "outsider")
	return d
}
