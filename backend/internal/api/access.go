package api

import (
	"net/http"
	"strconv"

	"github.com/Gurkunwar/asyncflow/internal/bot/utils"
	"github.com/Gurkunwar/asyncflow/internal/models"
)

// The authorize and require helpers write the error response themselves and report whether to continue.

func callerID(r *http.Request) string {
	return r.Context().Value(UserIDKey).(string)
}

func parseID(w http.ResponseWriter, raw string) (uint, bool) {
	id, err := strconv.ParseUint(raw, 10, 32)
	if err != nil {
		http.Error(w, "Invalid id", http.StatusBadRequest)
		return 0, false
	}
	return uint(id), true
}

func forbid(w http.ResponseWriter) bool {
	http.Error(w, "You do not have access to this", http.StatusForbidden)
	return false
}

// authorizeStandup allows the standup's manager and admins of its server.
func (s *Server) authorizeStandup(w http.ResponseWriter, r *http.Request, id uint) (*models.Standup, bool) {
	var standup models.Standup
	if err := s.DB.First(&standup, id).Error; err != nil {
		http.Error(w, "Standup not found", http.StatusNotFound)
		return nil, false
	}
	if standup.ManagerID != callerID(r) && !utils.IsGuildAdmin(s.Session, callerID(r), standup.GuildID) {
		return nil, forbid(w)
	}
	return &standup, true
}

// authorizePoll allows the poll's creator and admins of its server.
func (s *Server) authorizePoll(w http.ResponseWriter, r *http.Request, id uint) (*models.Poll, bool) {
	var poll models.Poll
	if err := s.DB.Preload("Options").First(&poll, id).Error; err != nil {
		http.Error(w, "Poll not found", http.StatusNotFound)
		return nil, false
	}
	if poll.CreatorID != callerID(r) && !utils.IsGuildAdmin(s.Session, callerID(r), poll.GuildID) {
		return nil, forbid(w)
	}
	return &poll, true
}

// requireGuildConfigurer allows server admins, plus members who manage a standup there:
// a server can grant /create-standup to people who are not admins.
func (s *Server) requireGuildConfigurer(w http.ResponseWriter, r *http.Request, guildID string) bool {
	userID := callerID(r)
	if utils.IsGuildAdmin(s.Session, userID, guildID) {
		return true
	}
	var managed int64
	s.DB.Model(&models.Standup{}).Where("guild_id = ? AND manager_id = ?", guildID, userID).Count(&managed)
	return managed > 0 && utils.IsGuildMember(s.Session, userID, guildID) || forbid(w)
}

func (s *Server) requireGuildAdmin(w http.ResponseWriter, r *http.Request, guildID string) bool {
	return utils.IsGuildAdmin(s.Session, callerID(r), guildID) || forbid(w)
}

// requireChannelInGuild stops the bot from being pointed at a channel in someone else's server.
func (s *Server) requireChannelInGuild(w http.ResponseWriter, channelID, guildID string) bool {
	channel, err := s.Session.State.Channel(channelID)
	if err != nil {
		channel, err = s.Session.Channel(channelID)
	}
	if err != nil || channel.GuildID != guildID {
		http.Error(w, "That channel does not belong to this server", http.StatusBadRequest)
		return false
	}
	return true
}
