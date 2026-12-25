package utils

import (
	"fmt"
	"slices"
	"time"

	"github.com/bwmarrin/discordgo"
)

func ExtractUserID(intr *discordgo.InteractionCreate) string {
	if intr.Member != nil {
		return intr.Member.User.ID
	}
	if intr.User != nil {
		return intr.User.ID
	}
	if intr.Message != nil && intr.Message.Author != nil {
		return intr.Message.Author.ID
	}
	return ""
}

func RespondWithError(session *discordgo.Session, interaction *discordgo.Interaction, message string) {
	session.InteractionRespond(interaction, &discordgo.InteractionResponse{
		Type: discordgo.InteractionResponseChannelMessageWithSource,
		Data: &discordgo.InteractionResponseData{
			Content: "❌ " + message,
			Flags:   discordgo.MessageFlagsEphemeral,
		},
	})
}

func IsServerAdmin(intr *discordgo.InteractionCreate) bool {
	if intr.Member == nil {
		return false
	}

	return intr.Member.Permissions&discordgo.PermissionAdministrator != 0
}

func HasAdminPermissions(s *discordgo.Session, userID, channelID string) bool {
    perms, err := s.UserChannelPermissions(userID, channelID)
    if err != nil {
        return false
    }
    return perms&discordgo.PermissionAdministrator != 0 || perms&discordgo.PermissionManageGuild != 0
}

func guildMember(s *discordgo.Session, userID, guildID string) (*discordgo.Member, error) {
	if member, err := s.State.Member(guildID, userID); err == nil {
		return member, nil
	}
	return s.GuildMember(guildID, userID)
}

func IsGuildMember(s *discordgo.Session, userID, guildID string) bool {
	_, err := guildMember(s, userID, guildID)
	return err == nil
}

// IsGuildAdmin reports whether the user owns the server or has Administrator or Manage Server in it.
func IsGuildAdmin(s *discordgo.Session, userID, guildID string) bool {
	guild, err := s.State.Guild(guildID)
	if err != nil {
		// The API serves requests before the gateway has filled the state cache.
		if guild, err = s.Guild(guildID); err != nil {
			return false
		}
	}
	if guild.OwnerID == userID {
		return true
	}

	member, err := guildMember(s, userID, guildID)
	if err != nil {
		return false
	}
	var perms int64
	for _, role := range guild.Roles {
		if role.ID == guildID || slices.Contains(member.Roles, role.ID) {
			perms |= role.Permissions
		}
	}
	return perms&(discordgo.PermissionAdministrator|discordgo.PermissionManageGuild) != 0
}

func FormatLocalTime(dbTimeStr string, userTZ string) string {
	if userTZ == "" {
		return fmt.Sprintf("**%s (Your Local Time)**\n> ⚠️ *Wait! You haven't set a timezone yet. Run `/timezone` so this triggers at your actual morning!*", dbTimeStr)
	}

	return fmt.Sprintf("**%s** (%s)", dbTimeStr, userTZ)
}

func GetUserLocalTime(tz string) time.Time {
	loc, err := time.LoadLocation(tz)
	if err != nil || tz == "" {
		loc = time.UTC
	}
	return time.Now().In(loc)
}

func RespondWithMessage(session *discordgo.Session, intr *discordgo.InteractionCreate, content string,
	ephemeral bool) {

	flags := discordgo.MessageFlags(0)
	if ephemeral {
		flags = discordgo.MessageFlagsEphemeral
	}
	session.InteractionRespond(intr.Interaction, &discordgo.InteractionResponse{
		Type: discordgo.InteractionResponseChannelMessageWithSource,
		Data: &discordgo.InteractionResponseData{
			Content: content,
			Flags:   flags,
		},
	})
}

func UpdateMessage(session *discordgo.Session, intr *discordgo.InteractionCreate, content string,
	components []discordgo.MessageComponent) {

	if components == nil {
		components = []discordgo.MessageComponent{}
	}
	session.InteractionRespond(intr.Interaction, &discordgo.InteractionResponse{
		Type: discordgo.InteractionResponseUpdateMessage,
		Data: &discordgo.InteractionResponseData{
			Content:    content,
			Components: components,
		},
	})
}

func ParseCommandOptions(intr *discordgo.InteractionCreate) map[string]*discordgo.
	ApplicationCommandInteractionDataOption {

	optionMap := make(map[string]*discordgo.ApplicationCommandInteractionDataOption)
	if intr.Type == discordgo.InteractionApplicationCommand {
		for _, opt := range intr.ApplicationCommandData().Options {
			optionMap[opt.Name] = opt
		}
	}
	return optionMap
}

func Ptr(s string) *string {
	return &s
}