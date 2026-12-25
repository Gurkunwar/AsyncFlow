package api

import (
	"encoding/json"
	"log"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/api/dtos"
	"github.com/Gurkunwar/asyncflow/internal/bot/utils"
	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/bwmarrin/discordgo"
)

func (s *Server) HandleGetManagedStandups(dg *discordgo.Session) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		managerID := r.Context().Value(UserIDKey).(string)
		onlyMe := r.URL.Query().Get("filter") == "me"

		page, _ := strconv.Atoi(r.URL.Query().Get("page"))
		if page < 1 {
			page = 1
		}
		limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
		if limit <= 0 {
			limit = 12
		}
		offset := (page - 1) * limit

		searchQuery := r.URL.Query().Get("search")
		guildFilter := r.URL.Query().Get("guild_id")

		var combos []struct {
			GuildID         string
			ReportChannelID string
		}
		s.DB.Model(&models.Standup{}).
			Distinct("guild_id", "report_channel_id").
			Select("guild_id", "report_channel_id").
			Find(&combos)

		var adminGuildIDs []string
		for _, gc := range combos {
			if gc.ReportChannelID == "" {
				continue
			}
			p, err := s.Session.UserChannelPermissions(managerID, gc.ReportChannelID)
			if err == nil && (p&discordgo.PermissionAdministrator != 0 ||
				p&discordgo.PermissionManageGuild != 0) {
				adminGuildIDs = append(adminGuildIDs, gc.GuildID)
			}
		}

		query := s.DB.Model(&models.Standup{}).Order("id desc")

		if guildFilter != "" && guildFilter != "All" {
			query = query.Where("guild_id = ?", guildFilter)

			if onlyMe {
				query = query.Where("manager_id = ?", managerID)
			} else {
				isAdminOfSelected := false
				for _, id := range adminGuildIDs {
					if id == guildFilter {
						isAdminOfSelected = true
						break
					}
				}

				if !isAdminOfSelected {
					query = query.Where("manager_id = ?", managerID)
				}
			}
		} else {
			if onlyMe {
				query = query.Where("manager_id = ?", managerID)
			} else {
				if len(adminGuildIDs) > 0 {
					query = query.Where(
						s.DB.Where("manager_id = ?", managerID).Or("guild_id IN ?", adminGuildIDs),
					)
				} else {
					query = query.Where("manager_id = ?", managerID)
				}
			}
		}

		if searchQuery != "" {
			query = query.Where("name ILIKE ?", "%"+searchQuery+"%")
		}

		var totalCount int64
		query.Count(&totalCount)

		var allStandups []models.Standup
		if err := query.Offset(offset).Limit(limit).Find(&allStandups).Error; err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		var response []dtos.StandupDTO
		for _, st := range allStandups {
			gName, cName := s.GetDiscordMetadata(st.GuildID, st.ReportChannelID)

			var profile models.UserProfile
			s.DB.Where("user_id = ?", st.ManagerID).First(&profile)
			creatorName := profile.Username
			if creatorName == "" {
				creatorName = "User " + st.ManagerID[len(st.ManagerID)-4:]
			}

			response = append(response, dtos.StandupDTO{
				ID:              st.ID,
				Name:            st.Name,
				Time:            st.Time,
				GuildName:       gName,
				ChannelName:     cName,
				ReportChannelID: st.ReportChannelID,
				CreatorName:     creatorName,
			})
		}
		if response == nil {
			response = []dtos.StandupDTO{}
		}

		totalPages := int(math.Ceil(float64(totalCount) / float64(limit)))

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"data":        response,
			"total_count": totalCount,
			"page":        page,
			"total_pages": totalPages,
		})
	}
}

func sendJSONError(w http.ResponseWriter, statusCode int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(map[string]string{"error": message})
}

func (s *Server) HandleCreateStandup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		sendJSONError(w, http.StatusMethodNotAllowed, "Method not allowed")
		return
	}

	var payload struct {
		Name            string   `json:"name"`
		Time            string   `json:"time"`
		Days            string   `json:"days"`
		GuildID         string   `json:"guild_id"`
		ReportChannelID string   `json:"report_channel_id"`
		Questions       []string `json:"questions"`
	}

	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		sendJSONError(w, http.StatusBadRequest, "Invalid request payload")
		return
	}

	managerID := callerID(r)

	if !s.requireGuildAdmin(w, r, payload.GuildID) {
		return
	}
	if payload.ReportChannelID != "" && !s.requireChannelInGuild(w, payload.ReportChannelID, payload.GuildID) {
		return
	}

	standup := models.Standup{
		Name:            payload.Name,
		Time:            payload.Time,
		Days:            payload.Days,
		GuildID:         payload.GuildID,
		ReportChannelID: payload.ReportChannelID,
		ManagerID:       managerID,
		Questions:       payload.Questions,
	}

	createdStandup, err := s.StandupService.CreateStandup(standup)
	if err != nil {
		sendJSONError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.StandupService.AddMemberToStandup(managerID, createdStandup.ID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]any{
		"id":      createdStandup.ID,
		"message": "Standup created successfully!",
	})
}

func (s *Server) HandleUpdateStandup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var payload struct {
		ID              uint     `json:"id"`
		Name            string   `json:"name"`
		Time            string   `json:"time"`
		Days            string   `json:"days"`
		ReportChannelID string   `json:"report_channel_id"`
		Questions       []string `json:"questions"`
		SyncRoleID      string   `json:"sync_role_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid request payload", http.StatusBadRequest)
		return
	}

	managerID := r.Context().Value(UserIDKey).(string)

	var standup models.Standup
	if err := s.DB.Where("id = ? AND manager_id = ?", payload.ID, managerID).First(&standup).Error; err != nil {
		http.Error(w, "Not found, or not yours to change", http.StatusForbidden)
		return
	}
	if payload.ReportChannelID != "" && !s.requireChannelInGuild(w, payload.ReportChannelID, standup.GuildID) {
		return
	}

	standup.Name = payload.Name
	standup.Time = payload.Time
	standup.Days = payload.Days
	standup.ReportChannelID = payload.ReportChannelID
	standup.Questions = payload.Questions
	standup.SyncRoleID = payload.SyncRoleID

	if err := s.StandupService.UpdateStandup(standup); err != nil {
		http.Error(w, "Failed to update", http.StatusInternalServerError)
		return
	}

	err := s.StandupService.SyncRoleMembers(standup.ID)
	if err != nil {
		log.Printf("Warning: Role sync failed: %v", err)
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Standup updated successfully!",
	})
}

func (s *Server) HandleDeleteStandup(w http.ResponseWriter, r *http.Request) {
	standupIDStr := r.URL.Query().Get("id")
	standupID, _ := strconv.ParseUint(standupIDStr, 10, 32)
	managerID := r.Context().Value(UserIDKey).(string)

	if err := s.DB.Where("id = ? AND manager_id = ?", standupID, managerID).
		First(&models.Standup{}).Error; err != nil {

		http.Error(w, "Not found, or not yours to change", http.StatusForbidden)
		return
	}

	if err := s.StandupService.DeleteStandup(uint(standupID)); err != nil {
		http.Error(w, "Failed to delete", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Deleted successfully"})
}

func (s *Server) HandleGetStandupHistory(w http.ResponseWriter, r *http.Request) {
	standupID, ok := parseID(w, r.URL.Query().Get("standup_id"))
	if !ok {
		return
	}
	if _, ok := s.authorizeStandup(w, r, standupID); !ok {
		return
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 {
		limit = 20
	}
	offset := (page - 1) * limit

	search := r.URL.Query().Get("search")

	query := s.DB.Table("standup_histories").
		Select("standup_histories.*, user_profiles.username as joined_user_name, user_profiles.avatar as joined_avatar").
		Joins("LEFT JOIN user_profiles ON user_profiles.user_id = standup_histories.user_id").
		Where("standup_histories.standup_id = ?", standupID)

	if search != "" {
		tokens := strings.Fields(search)
		for _, token := range tokens {
			token = strings.ToLower(token)

			if token == "is:skipped" {
				query = query.Where("standup_histories.is_skipped = ? OR standup_histories.answers::text ILIKE ?",
					true, "%Skipped / OOO%")
			} else if token == "is:submitted" {
				query = query.Where("standup_histories.is_skipped = ? AND "+
					"(standup_histories.answers::text NOT ILIKE ? OR standup_histories.answers IS NULL)",
					false, "%Skipped / OOO%")
			} else if strings.HasPrefix(token, "date:") {
				dateVal := strings.TrimPrefix(token, "date:")
				if dateVal == "today" {
					dateVal = time.Now().Format("2006-01-02")
				}
				query = query.Where("standup_histories.date = ?", dateVal)
			} else if userID, ok := strings.CutPrefix(token, "user:"); ok {
				query = query.Where("standup_histories.user_id = ?", userID)
			} else {
				query = query.Where("user_profiles.username ILIKE ? OR standup_histories.answers::text ILIKE ?",
					"%"+token+"%", "%"+token+"%")
			}
		}
	}

	var totalCount int64
	query.Count(&totalCount)

	type Result struct {
		models.StandupHistory
		JoinedUserName string
		JoinedAvatar   string
	}
	var results []Result

	if err := query.Order("standup_histories.created_at desc").
		Offset(offset).Limit(limit).
		Scan(&results).Error; err != nil {
		http.Error(w, "Failed to fetch history", http.StatusInternalServerError)
		return
	}

	var data []HistoryDTO
	for _, r := range results {
		userName := r.JoinedUserName
		if userName == "" {
			userName = "User " + r.UserID[len(r.UserID)-4:]
		}
		data = append(data, HistoryDTO{
			ID:        r.ID,
			UserID:    r.UserID,
			UserName:  userName,
			Avatar:    r.JoinedAvatar,
			Date:      r.Date,
			Answers:   r.Answers,
			IsSkipped: r.IsSkipped,
			CreatedAt: r.CreatedAt.Format("2006-01-02 15:04:05"),
		})
	}

	if data == nil {
		data = []HistoryDTO{}
	}
	totalPages := int(math.Ceil(float64(totalCount) / float64(limit)))

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"data": data, "total_count": totalCount, "page": page, "total_pages": totalPages,
	})
}

func (s *Server) HandleAddStandupMember(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var reqBody struct {
		StandupID uint   `json:"standup_id"`
		UserID    string `json:"user_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil {
		http.Error(w, "Invalid Payload", http.StatusBadRequest)
		return
	}

	standup, ok := s.authorizeStandup(w, r, reqBody.StandupID)
	if !ok {
		return
	}
	if !utils.IsGuildMember(s.Session, reqBody.UserID, standup.GuildID) {
		http.Error(w, "That user is not in this server", http.StatusBadRequest)
		return
	}

	if err := s.StandupService.AddMemberToStandup(reqBody.UserID, reqBody.StandupID); err != nil {
		http.Error(w, "Database error", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Member added successfully"})
}

func (s *Server) HandleRemoveStandupMember(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var reqBody struct {
		StandupID uint   `json:"standup_id"`
		UserID    string `json:"user_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	if _, ok := s.authorizeStandup(w, r, reqBody.StandupID); !ok {
		return
	}

	if err := s.StandupService.RemoveMemberFromStandup(reqBody.UserID, reqBody.StandupID); err != nil {
		http.Error(w, "Failed to remove member", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Member removed successfully"})
}

func (s *Server) HandleGetStandup(w http.ResponseWriter, r *http.Request) {
	standupID, ok := parseID(w, r.URL.Query().Get("id"))
	if !ok {
		return
	}
	standup, ok := s.authorizeStandup(w, r, standupID)
	if !ok {
		return
	}
	if err := s.DB.Model(standup).Association("Participants").Find(&standup.Participants); err != nil {
		http.Error(w, "Failed to load members", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(standup)
}

func (s *Server) HandleTestRunStandup(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var reqBody struct {
		StandupID uint `json:"standup_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil {
		http.Error(w, "Invalid Payload", http.StatusBadRequest)
		return
	}

	managerID := r.Context().Value(UserIDKey).(string)

	if err := s.StandupService.TestRun(reqBody.StandupID, managerID); err != nil {
		http.Error(w, "Failed to trigger test run: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Test run initiated! Check your Discord DMs."})
}

func (s *Server) HandleGetStandupStats(w http.ResponseWriter, r *http.Request) {
	standupIDStr := r.URL.Query().Get("id")
	standupID, _ := strconv.ParseUint(standupIDStr, 10, 32)

	daysStr := r.URL.Query().Get("days")
	days, _ := strconv.Atoi(daysStr)
	if days <= 0 {
		days = 30
	}

	managerID := r.Context().Value(UserIDKey).(string)

	var standup models.Standup
	if err := s.DB.Preload("Participants").Where("id = ? AND manager_id = ?",
		standupID, managerID).First(&standup).Error; err != nil {
		http.Error(w, "Only the standup's creator can see its analytics", http.StatusForbidden)
		return
	}

	endDate := time.Now()
	startDate := endDate.AddDate(0, 0, -days)

	totalDays, _ := s.StandupService.GetTotalStandupDays(uint(standupID), startDate, endDate)
	histories, _ := s.StandupService.GetHistoryForDateRange(uint(standupID), startDate, endDate)

	type UserStatDTO struct {
		UserID   string `json:"user_id"`
		Username string `json:"username"`
		Avatar   string `json:"avatar"`
		Attended int    `json:"attended"`
		Skipped  int    `json:"skipped"`
		Ignored  int    `json:"ignored"`
		Health   int    `json:"health"`
	}

	statsMap := make(map[string]*UserStatDTO)

	for _, p := range standup.Participants {
		var profile models.UserProfile
		s.DB.Where("user_id = ?", p.UserID).First(&profile)

		username := profile.Username
		if username == "" {
			username = "User " + p.UserID[len(p.UserID)-4:]
		}

		statsMap[p.UserID] = &UserStatDTO{
			UserID:   p.UserID,
			Username: username,
			Avatar:   profile.Avatar,
		}
	}

	for _, hs := range histories {
		if stat, exists := statsMap[hs.UserID]; exists {
			isSkipped := hs.IsSkipped
			if len(hs.Answers) > 0 && hs.Answers[0] == "Skipped / OOO" {
				isSkipped = true
			}
			if isSkipped {
				stat.Skipped++
			} else {
				stat.Attended++
			}
		}
	}

	var results []UserStatDTO
	for _, stat := range statsMap {
		ignored := int(totalDays) - (stat.Attended + stat.Skipped)
		if ignored < 0 {
			ignored = 0
		}
		stat.Ignored = ignored

		health := 0
		if totalDays > 0 {
			// Health = (Attended / Total Days) * 100
			health = int(math.Round(float64(stat.Attended) / float64(totalDays) * 100))
		}
		stat.Health = health
		results = append(results, *stat)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"total_days":       totalDays,
		"days_looked_back": days,
		"stats":            results,
	})
}
