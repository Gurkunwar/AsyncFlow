package services

import (
	"encoding/csv"
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/Gurkunwar/asyncflow/internal/models"
	"github.com/bwmarrin/discordgo"
	"gorm.io/gorm"
)

type PollService struct {
	DB          *gorm.DB
	Session     *discordgo.Session
	WSBroadcast chan []byte
}

func NewPollService(db *gorm.DB, session *discordgo.Session) *PollService {
	return &PollService{DB: db, Session: session}
}

func (s *PollService) CreatePoll(guildID, channelID, creatorID,
	question string, options []string, duration int) (*models.Poll, error) {

	if err := s.DB.FirstOrCreate(&models.Guild{}, models.Guild{GuildID: guildID}).Error; err != nil {
		return nil, fmt.Errorf("failed to register guild: %v", err)
	}
	if err := s.DB.FirstOrCreate(&models.UserProfile{}, models.UserProfile{UserID: creatorID}).Error; err != nil {
		return nil, fmt.Errorf("failed to register creator: %v", err)
	}

	var pollAnswers []discordgo.PollAnswer
	for _, optText := range options {
		cleanOpt := strings.TrimSpace(optText)
		if cleanOpt == "" {
			continue
		}
		pollAnswers = append(pollAnswers, discordgo.PollAnswer{
			Media: &discordgo.PollMedia{Text: cleanOpt},
		})
	}

	if len(pollAnswers) < 2 {
		return nil, errors.New("a poll must have at least 2 options")
	}

	discordQuestionText := "📊 " + question

	nativePoll := &discordgo.Poll{
		Question:         discordgo.PollMedia{Text: discordQuestionText},
		Answers:          pollAnswers,
		AllowMultiselect: false,
		Duration:         duration,
	}

	msg, err := s.Session.ChannelMessageSendComplex(channelID, &discordgo.MessageSend{
		Poll: nativePoll,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to publish poll: %w", err)
	}

	pollModel := models.Poll{
		GuildID:   guildID,
		ChannelID: channelID,
		CreatorID: creatorID,
		Question:  question,
		MessageID: msg.ID,
		IsActive:  true,
	}

	tx := s.DB.Begin()
	if err := tx.Create(&pollModel).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("db error: %w", err)
	}

	for _, answer := range pollAnswers {
		pollOpt := models.PollOption{
			PollID: pollModel.ID,
			Label:  answer.Media.Text,
		}
		if err := tx.Create(&pollOpt).Error; err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("db option error: %w", err)
		}
	}

	tx.Commit()
	return &pollModel, nil
}

func (s *PollService) HandleVoteAdd(channelID, messageID, userID string, answerID int) error {
	var poll models.Poll
	if err := s.DB.Preload("Options").
		Where("message_id = ? AND channel_id = ?", messageID, channelID).
		First(&poll).Error; err != nil {
		return errors.New("poll not found in database")
	}

	msg, err := s.Session.ChannelMessage(channelID, messageID)
	if err != nil || msg.Poll == nil {
		return errors.New("could not fetch live poll to map answer")
	}

	var selectedLabel string
	for _, a := range msg.Poll.Answers {
		if a.AnswerID == answerID {
			selectedLabel = a.Media.Text
			break
		}
	}

	if selectedLabel == "" {
		return errors.New("could not find corresponding answer label")
	}

	var optionID uint
	for _, opt := range poll.Options {
		if opt.Label == selectedLabel {
			optionID = opt.ID
			break
		}
	}

	if optionID == 0 {
		return errors.New("could not map Discord answer to database option")
	}

	if err := s.DB.Where("poll_id = ? AND user_id = ?", poll.ID, userID).
		Delete(&models.PollVote{}).Error; err != nil {
		log.Printf("Warning: failed to clear previous votes for user %s: %v", userID, err)
	}

	vote := models.PollVote{
		PollID:   poll.ID,
		OptionID: optionID,
		UserID:   userID,
	}

	return s.DB.Create(&vote).Error
}

func (s *PollService) HandleVoteRemove(channelID, messageID, userID string, answerID int) error {
	var poll models.Poll
	if err := s.DB.Where("message_id = ? AND channel_id = ?", messageID, channelID).
		First(&poll).Error; err != nil {
		return errors.New("poll not found in database")
	}

	msg, err := s.Session.ChannelMessage(channelID, messageID)
	if err != nil || msg.Poll == nil {
		return errors.New("could not fetch live poll to map answer")
	}

	var selectedLabel string
	for _, a := range msg.Poll.Answers {
		if a.AnswerID == answerID {
			selectedLabel = a.Media.Text
			break
		}
	}

	if selectedLabel == "" {
		return errors.New("could not find corresponding answer label")
	}

	var option models.PollOption
	if err := s.DB.Where("poll_id = ? AND label = ?", poll.ID, selectedLabel).
		First(&option).Error; err != nil {
		return errors.New("could not map Discord answer to database option")
	}

	return s.DB.Where("poll_id = ? AND user_id = ? AND option_id = ?", poll.ID, userID, option.ID).
		Delete(&models.PollVote{}).Error
}

func (s *PollService) EndPoll(pollID uint) error {
	var poll models.Poll
	if err := s.DB.First(&poll, pollID).Error; err != nil {
		return errors.New("poll not found in database")
	}

	if !poll.IsActive {
		return errors.New("poll is already closed")
	}

	endpoint := discordgo.EndpointChannel(poll.ChannelID) + "/polls/" + poll.MessageID + "/expire"
	_, err := s.Session.RequestWithBucketID("POST", endpoint, map[string]interface{}{},
		discordgo.EndpointChannelMessage(poll.ChannelID, ""))

	if err != nil {
		log.Printf("Warning: Discord refused to end poll %s early (it may be deleted or already expired): %v",
			poll.MessageID, err)
	}

	poll.IsActive = false
	if err := s.DB.Save(&poll).Error; err != nil {
		return fmt.Errorf("failed to save poll status to database: %v", err)
	}

	return nil
}

func (s *PollService) DeletePoll(pollID uint) error {
	var poll models.Poll
	if err := s.DB.First(&poll, pollID).Error; err != nil {
		return errors.New("poll not found in database")
	}

	if poll.ChannelID != "" && poll.MessageID != "" {
		err := s.Session.ChannelMessageDelete(poll.ChannelID, poll.MessageID)
		if err != nil {
			log.Printf("Warning: Failed to delete Discord message for poll %d: %v", poll.ID, err)
		}
	}

	if err := s.DB.Delete(&poll).Error; err != nil {
		return fmt.Errorf("database error during deletion: %w", err)
	}

	return nil
}

func (s *PollService) GenerateCSVExport(pollID uint) (string, error) {
	var poll models.Poll
	if err := s.DB.First(&poll, pollID).Error; err != nil {
		return "", errors.New("poll not found in database")
	}

	type CSVRow struct {
		Label    string
		UserID   string
		Username string
	}
	var results []CSVRow

	err := s.DB.Table("poll_votes").
		Select("poll_options.label, poll_votes.user_id, user_profiles.username").
		Joins("JOIN poll_options ON poll_options.id = poll_votes.option_id").
		Joins("LEFT JOIN user_profiles ON user_profiles.user_id = poll_votes.user_id").
		Where("poll_votes.poll_id = ?", pollID).
		Scan(&results).Error

	if err != nil {
		return "", errors.New("database query failed for csv export")
	}

	var out strings.Builder
	w := csv.NewWriter(&out)
	w.Write([]string{"Option", "Discord User ID", "Username"})
	if len(results) == 0 {
		w.Write([]string{"No votes recorded yet.", "NONE", "NONE"})
	}
	for _, row := range results {
		name := row.Username
		if name == "" {
			name = "Unknown User"
		}
		w.Write([]string{plainCell(row.Label), row.UserID, plainCell(name)})
	}
	w.Flush()

	return out.String(), w.Error()
}

// plainCell stops a spreadsheet from running member-typed text as a formula.
func plainCell(text string) string {
	if strings.IndexAny(text, "=+-@\t\r") == 0 {
		return "'" + text
	}
	return text
}
