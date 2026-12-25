export const hero = {
  title: ["Kill the sync meetings.", "Embrace AsyncFlow."],
  lead: "A Discord bot for standups and polls. It asks each teammate at 9:00 on their own clock.",
  team: [
    { name: "Yuki", city: "Tokyo", zone: "Asia/Tokyo", lat: 35.7, lon: 139.7, color: "bg-chart-6", answer: "Merged the export fix." },
    { name: "Priya", city: "Mumbai", zone: "Asia/Kolkata", lat: 19.1, lon: 72.9, color: "bg-chart-7", answer: "Writing tests for the importer." },
    { name: "Alex", city: "London", zone: "Europe/London", lat: 51.5, lon: -0.1, color: "bg-poll", answer: "Reviewing PR #142." },
    { name: "Mike", city: "New York", zone: "America/New_York", lat: 40.7, lon: -74, color: "bg-standup", answer: "Stuck on the staging database." },
    { name: "Sarah", city: "San Francisco", zone: "America/Los_Angeles", lat: 37.8, lon: -122.4, color: "bg-chart-1", answer: "Fixed the login redirect." },
  ],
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
  body: "This is how it goes in Discord. Go on, answer it.",
  points: [
    ["Days off", "One button skips today, and the report says so."],
    ["One thread a day", "Answers come in by direct message and land in a single dated thread."],
  ],
};

export const rules = {
  title: "Your questions, on your days",
  shortNames: { daily_scrum: "Scrum", weekly_retro: "Retrospective", mental_health: "Workload" },
  points: [
    ["Your questions", "Start from a scrum, retrospective or workload template, or write up to five of your own."],
    ["Your days", "Pick the time and the weekdays once. No more manual pings."],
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

export const chat = {
  title: "Or never leave Discord",
  body: "Run standups and polls from chat. Here is every command and what it does.",
};

export const dashboard = {
  title: "Blockers don’t get buried in chat",
  body: "The dashboard shows who has answered and who is next, pulls out answers that sound like a blocker, keeps every report searchable, and exports any page of it to CSV.",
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
