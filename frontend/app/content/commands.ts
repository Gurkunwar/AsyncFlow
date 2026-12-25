export const commands = [
  {
    group: "For everyone",
    items: [
      ["/start", "Answer your standup now"],
      ["/timezone", "Set the clock your reminders follow"],
      ["/history", "Read past reports"],
      ["/poll", "Post a native poll"],
      ["/help", "See what the bot can do"],
      ["/delete-my-data", "Remove your profile and leave every standup"],
    ],
  },
  {
    group: "Running standups",
    items: [
      ["/create-standup", "Start a new team standup"],
      ["/edit-standup", "Change its channel, time or days"],
      ["/standup-info", "Check its settings and members"],
      ["/add-member", "Add someone"],
      ["/remove-member", "Take someone out"],
      ["/admin-trigger-summary", "Post the monthly summary early"],
      ["/delete-standup", "Remove it for good"],
    ],
  },
  {
    group: "Running polls",
    items: [
      ["/poll-list", "Find recent polls and their IDs"],
      ["/poll-audit", "See who voted for what"],
      ["/poll-end", "Close voting early"],
      ["/poll-export", "Download the results as CSV"],
      ["/poll-delete", "Remove a poll everywhere"],
    ],
  },
] as const;
