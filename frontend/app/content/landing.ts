export const hero = {
  title: ["Kill the sync meetings.", "Embrace AsyncFlow."],
  lead: "Standups and polls inside your Discord server, on everyone’s own clock.",
};

/** The default "Daily Agile Scrum" template, answered the way the product shows it. */
export const demo = {
  team: "Engineering",
  questions: ["What did you accomplish yesterday?", "What will you do today?", "Are you stuck anywhere?"],
  suggestions: ["Shipped the new Redis cache layer.", "Start on the settings page.", "Blocked waiting for PR #142 review."],
  report: {
    name: "SarahP",
    answers: ["Fixed the login redirect.", "Write the release notes.", "No, smooth sailing."],
  },
};

export const timezones = {
  title: "Nobody gets pinged at 3 AM",
  body: "Set one time. Each person hears from the bot when that time comes round where they live, daylight saving included.",
  cities: [
    { name: "San Francisco", zone: "America/Los_Angeles" },
    { name: "New York", zone: "America/New_York" },
    { name: "London", zone: "Europe/London" },
    { name: "Mumbai", zone: "Asia/Kolkata" },
    { name: "Tokyo", zone: "Asia/Tokyo" },
  ],
};

export const routines = {
  title: "The bot does the asking",
  points: [
    ["Your questions", "Start from a scrum, retrospective or workload template, or write up to five of your own."],
    ["Your days", "Pick the time and the weekdays once. No more manual pings."],
    ["Days off", "One button skips today, and the report says so."],
    ["One thread a day", "Answers come in by direct message and land in a single dated thread."],
  ],
};

export const polls = {
  title: "Decide without counting emoji",
  body: "Run a native Discord poll on sprint priorities, team health or lunch, from chat or the dashboard. Up to ten options, open for an hour or a week.",
  note: "Whoever posted it can see who voted for what, and so can the server’s admins.",
  question: "What feature should we tackle next sprint?",
  options: [
    { label: "User settings page", votes: 3 },
    { label: "Jira integration", votes: 2 },
  ],
};

export const dashboard = {
  title: "Blockers don’t get buried in chat",
  body: "The dashboard pulls out answers that sound like a blocker, keeps every report searchable, and exports any page of it to CSV.",
  caption: "The dashboard, with sample data",
};

export const steps = {
  title: "Running by tomorrow morning",
  items: [
    ["Add it to your server", "Invite the bot, then log in with Discord."],
    ["Set the rules", "Choose the questions, the time and who takes part."],
    ["Go async", "Your team answers in chat. You review online."],
  ],
};

export const closing = {
  title: "Skip tomorrow’s standup",
  body: "Free to use, and the code is open.",
};
