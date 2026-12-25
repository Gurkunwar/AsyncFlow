package api

import (
	"encoding/json"
	"net/http"
	"sort"
	"time"

	"github.com/Gurkunwar/asyncflow/internal/api/dtos"
	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/Gurkunwar/asyncflow/internal/services"
)

// HandleGetToday lists, for each standup the caller runs, who is asked within twelve hours
// of now and what came of it.
func (s *Server) HandleGetToday(w http.ResponseWriter, r *http.Request) {
	managerID := r.Context().Value(UserIDKey).(string)
	now := time.Now()

	var standups []models.Standup
	if err := s.DB.Preload("Participants").Where("manager_id = ?", managerID).Order("name").Find(&standups).Error; err != nil {
		http.Error(w, "Could not load today", http.StatusInternalServerError)
		return
	}
	ids := make([]uint, len(standups))
	for i, standup := range standups {
		ids[i] = standup.ID
	}

	// A report belongs to a person's own date, which can be a day either side of the server's.
	var reports []models.StandupHistory
	if err := s.DB.Where("standup_id IN ? AND date >= ?", ids, now.UTC().AddDate(0, 0, -2).Format("2006-01-02")).
		Find(&reports).Error; err != nil {
		http.Error(w, "Could not load today", http.StatusInternalServerError)
		return
	}
	type key struct {
		standupID    uint
		userID, date string
	}
	outcome := make(map[key]string, len(reports))
	for _, report := range reports {
		status := "answered"
		if report.IsSkipped || (len(report.Answers) > 0 && report.Answers[0] == "Skipped / OOO") {
			status = "skipped"
		}
		outcome[key{report.StandupID, report.UserID, report.Date}] = status
	}

	teams := []dtos.TodayTeamDTO{}
	for _, standup := range standups {
		team := dtos.TodayTeamDTO{ID: standup.ID, Name: standup.Name}
		for _, person := range standup.Participants {
			at, asked := services.PromptAround(standup, person.Timezone, now)
			if !asked {
				continue
			}
			status, reported := outcome[key{standup.ID, person.UserID, at.Format("2006-01-02")}]
			if !reported {
				status = "waiting"
				if at.After(now) {
					status = "later"
				}
			}
			team.People = append(team.People, dtos.TodayPersonDTO{
				UserID: person.UserID, Username: person.Username, Avatar: person.Avatar, AsksAt: at.UTC(), Status: status,
			})
		}
		if len(team.People) == 0 {
			continue
		}
		sort.SliceStable(team.People, func(i, j int) bool { return team.People[i].AsksAt.Before(team.People[j].AsksAt) })
		teams = append(teams, team)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(teams)
}
