package api

import (
	"net/http"

	"github.com/Gurkunwar/asyncflow/internal/services"
	"github.com/bwmarrin/discordgo"
	"gorm.io/gorm"
)

type Server struct {
	DB             *gorm.DB
	Session        *discordgo.Session
	StandupService *services.StandupService
	PollService    *services.PollService
	WSHub          *Hub
}

func NewServer(db *gorm.DB,
	session *discordgo.Session,
	standupService *services.StandupService,
	pollService *services.PollService) *Server {

	hub := NewHub()
	go hub.Run()

	standupService.WSBroadcast = hub.Broadcast
	pollService.WSBroadcast = hub.Broadcast

	return &Server{
		DB:             db,
		Session:        session,
		StandupService: standupService,
		PollService:    pollService,
		WSHub:          hub,
	}
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	registerProtected := func(path string, handler http.HandlerFunc) {
		mux.HandleFunc(path, RateLimitMiddleware(AuthMiddleware(handler)))
	}

	mux.HandleFunc("/", RateLimitMiddleware(s.handleRoot))
	mux.HandleFunc("/api/auth/discord", RateLimitMiddleware(HandleDiscordLogin(s.DB)))
	mux.HandleFunc("/api/ws", s.HandleWebSocket)

	registerProtected("/api/dashboard/stats", s.HandleGetDashboardStats)
	registerProtected("/api/dashboard/poll-stats", s.HandleGetPollStats)
	registerProtected("/api/dashboard/today", s.HandleGetToday)

	registerProtected("/api/user-guilds", s.HandleGetUserGuilds)
	registerProtected("/api/guild-channels", s.HandleGetGuildChannels)
	registerProtected("/api/guild-members", s.HandleGetGuildMembers)
	registerProtected("/api/guilds/roles", s.HandleGetGuildRoles)

	registerProtected("/api/managed-standups", s.HandleGetManagedStandups(s.Session))
	registerProtected("/api/standups/create", s.HandleCreateStandup)
	registerProtected("/api/standups/update", s.HandleUpdateStandup)
	registerProtected("/api/standups/delete", s.HandleDeleteStandup)
	registerProtected("/api/standups/add-member", s.HandleAddStandupMember)
	registerProtected("/api/standups/remove-member", s.HandleRemoveStandupMember)
	registerProtected("/api/standups/get", s.HandleGetStandup)
	registerProtected("/api/standups/history", s.HandleGetStandupHistory)
	registerProtected("/api/standups/test", s.HandleTestRunStandup)
	registerProtected("/api/standups/stats", s.HandleGetStandupStats)

	registerProtected("/api/managed-polls", s.HandleGetManagedPolls)
	registerProtected("/api/polls/get", s.HandleGetPoll)
	registerProtected("/api/polls/create", s.HandleCreateWebPoll)
	registerProtected("/api/polls/delete", s.HandleDeleteWebPoll)
	registerProtected("/api/polls/end", s.HandleEndWebPoll)
	registerProtected("/api/polls/export", s.HandleExportWebPoll)
	registerProtected("/api/polls/history", s.HandleGetPollHistory)

	registerProtected("/api/user/settings/get", s.HandleGetUserSettings)
	registerProtected("/api/user/settings/update", s.HandleUpdateUserSettings)

	return withCORS(mux)
}

func (s *Server) GetDiscordMetadata(guildID, channelID string) (string, string) {
	gName := "Unknown Server"
	if guild, err := s.Session.State.Guild(guildID); err == nil {
		gName = guild.Name
	}

	cName := "unknown-channel"
	if channel, err := s.Session.State.Channel(channelID); err == nil {
		cName = channel.Name
	}
	return gName, cName
}

func (s *Server) handleRoot(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write([]byte(`{"status": "online", "message": "AsyncFlow API is running gracefully"}`))
}
