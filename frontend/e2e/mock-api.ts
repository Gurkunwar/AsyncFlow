import type { Page, Route } from "@playwright/test";

const user = { id: "80351110224678912", username: "alexdev", avatar: "" };

const people = [
  ["80351110224678912", "alexdev"],
  ["80351110224678913", "sarahp"],
  ["80351110224678914", "mike.t"],
  ["80351110224678915", "jonas"],
  ["80351110224678916", "priya"],
  ["80351110224678917", "tomasz"],
  ["80351110224678918", "yuki"],
].map(([id, username]) => ({ id: id!, username: username!, avatar: "" }));

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const dayAgo = (days: number) => ago(days * 24).slice(0, 10);
const page = <T>(data: T[]) => ({ data, total_count: data.length, page: 1, total_pages: data.length > 12 ? 2 : 1 });

/** The past seven days, oldest first, from a count per weekday (Sunday first), so chart and totals agree. */
const week = (perWeekday: number[]) => Array.from({ length: 7 }, (_, i) => perWeekday[(new Date().getDay() + 1 + i) % 7]!);

/** A moment some hours from now, on the half hour like a real standup. */
const inHours = (hours: number) => new Date(Math.round(Date.now() / 1_800_000 + hours * 2) * 1_800_000).toISOString();
const asked = (person: number, hours: number, status: string) => ({ user_id: people[person]!.id, username: people[person]!.username, avatar: "", asks_at: inHours(hours), status });

const questions = ["What did you accomplish yesterday?", "What will you do today?", "Are you stuck anywhere?"];

const standups = [
  { id: 1, name: "Backend daily", time: "09:00", guild_name: "Northwind", channel_name: "daily-standup", creator_name: "alexdev" },
  { id: 2, name: "Mobile daily", time: "09:30", guild_name: "Northwind", channel_name: "mobile", creator_name: "alexdev" },
  { id: 3, name: "Design weekly", time: "14:00", guild_name: "Northwind", channel_name: "design", creator_name: "priya" },
  { id: 4, name: "Friday retro", time: "16:30", guild_name: "Side project", channel_name: "general", creator_name: "alexdev" },
].map((row) => ({ ...row, report_channel_id: "c1" }));

const standup = {
  ID: 1,
  name: "Backend daily",
  guild_id: "g1",
  manager_id: user.id,
  report_channel_id: "c1",
  questions,
  time: "09:00",
  Days: "Monday,Tuesday,Wednesday,Thursday,Friday",
  participants: people.slice(0, 5).map((p) => ({ user_id: p.id, username: p.username, avatar: "" })),
  sync_role_id: "",
};

const answers = [
  ["Shipped the new Redis cache layer.", "Start on the settings page.", "Blocked waiting for PR #142 review."],
  ["Fixed the login redirect.", "Write the release notes.", "No, smooth sailing."],
  ["Paired with Tomasz on the export job.", "Finish the CSV tests.", "Stuck on the staging database, it drops connections after a minute."],
  ["Reviewed three pull requests.", "Timezone picker.", "Nothing."],
];
const reports = people.slice(1).flatMap((person, i) => ({
  id: i + 1,
  user_id: person.id,
  user_name: person.username,
  avatar: "",
  date: dayAgo(i < 4 ? 0 : 1),
  answers: i === 3 ? ["Skipped / OOO"] : answers[i % answers.length]!,
  is_skipped: i === 3,
}));

const polls = [
  { id: 7, question: "What feature should we tackle next sprint?", guild_name: "Northwind", channel_name: "planning", is_active: true, creator_name: "alexdev" },
  { id: 6, question: "Is Thursday good for the release?", guild_name: "Northwind", channel_name: "general", is_active: false, creator_name: "priya" },
];
const poll = {
  ID: 7,
  GuildID: "g1",
  Question: polls[0]!.question,
  IsActive: true,
  Options: ["User settings page", "Jira integration", "Faster exports"].map((Label, i) => ({ ID: i + 1, Label })),
  Votes: [1, 1, 1, 2, 3].map((OptionID, i) => ({ UserID: people[i]!.id, OptionID })),
};

const replies: Record<string, unknown> = {
  "dashboard/stats": {
    total_teams: 4,
    total_members: 19,
    recent_reports: 72,
    weekly_data: week([0, 14, 17, 15, 13, 12, 1]),
    busiest_day: "Tuesday",
    breakdown_data: [
      { team_name: "Backend daily", count: 31 },
      { team_name: "Mobile daily", count: 24 },
      { team_name: "Design weekly", count: 11 },
      { team_name: "Friday retro", count: 6 },
    ],
    blockers: [
      { id: 1, user_id: people[1]!.id, user: "sarahp", avatar: "", team: "Backend daily", task: answers[0]![2], created_at: ago(0.4) },
      { id: 2, user_id: people[2]!.id, user: "mike.t", avatar: "", team: "Backend daily", task: answers[2]![2], created_at: ago(2) },
      { id: 3, user_id: people[6]!.id, user: "yuki", avatar: "", team: "Mobile daily", task: "The Android build is failing on the new signing key. I need someone with Play Console access.", created_at: ago(5) },
    ],
  },
  "dashboard/poll-stats": {
    total_polls: 12,
    active_polls: 1,
    total_votes: 86,
    weekly_data: week([0, 4, 0, 9, 0, 5, 0]),
    busiest_day: "Wednesday",
    top_polls: [
      { poll_question: "Is Thursday good for the release?", count: 14 },
      { poll_question: polls[0]!.question, count: 5 },
    ],
    recent_polls: polls.map(({ id, question, is_active }) => ({ id, question, is_active, created_at: ago(id === 7 ? 3 : 60) })),
  },
  "dashboard/today": [
    { id: 1, name: "Backend daily", people: [asked(4, -7, "answered"), asked(0, -2, "answered"), asked(3, -2, "waiting"), asked(1, 3, "later"), asked(2, 6, "later")] },
    { id: 4, name: "Friday retro", people: [asked(5, 4, "later"), asked(3, 4, "later"), asked(1, 9, "later")] },
    { id: 2, name: "Mobile daily", people: [asked(6, -10, "answered"), asked(4, -6, "answered"), asked(0, -1, "answered"), asked(5, -1, "skipped")] },
  ],
  "user-guilds": [
    { id: "g1", name: "Northwind", bot_present: true },
    { id: "g2", name: "Side project", bot_present: true },
    { id: "g3", name: "Book club", bot_present: false },
  ],
  "guild-members": people,
  "guild-channels": [
    { id: "c1", name: "daily-standup" },
    { id: "c2", name: "general" },
  ],
  "guilds/roles": [{ id: "r1", name: "backend", color: 0 }],
  "managed-standups": page(standups),
  "standups/get": standup,
  "standups/stats": {
    total_days: 21,
    stats: people.slice(0, 5).map((p, i) => ({ user_id: p.id, username: p.username, avatar: "", attended: 20 - i * 3, skipped: i % 3, ignored: 21 - (20 - i * 3) - (i % 3), health: Math.round(((20 - i * 3) / 21) * 100) })),
  },
  "standups/history": page(reports),
  "standups/create": { id: 1 },
  "managed-polls": page(polls),
  "polls/get": poll,
  "polls/history": page(poll.Votes.map((vote, i) => ({ id: i + 1, user_id: vote.UserID, user_name: people[i]!.username, avatar: "", option: poll.Options[vote.OptionID - 1]!.Label, created_at: "2026-12-24 10:3" + i + ":00" }))),
  "polls/export": "Username,Option\nsarahp,User settings page\n",
  "polls/create": { id: 7 },
  "user/settings/get": { timezone: "Asia/Kolkata" },
};

export type Call = { path: string; method: string; body: unknown; search: string };

/**
 * Answers every API call from the fixtures above and records it.
 * `overrides` replaces single replies; a function can fulfil the route itself.
 */
export async function mockApi(target: Page, overrides: Record<string, unknown> = {}, { loggedIn = true } = {}) {
  const calls: Call[] = [];
  const all = { ...replies, ...overrides };
  if (loggedIn) {
    await target.addInitScript((session) => {
      localStorage.setItem("token", "test-token");
      localStorage.setItem("user", session);
    }, JSON.stringify(user));
  }
  await target.route("https://cdn.discordapp.com/**", (route) => route.abort());
  await target.routeWebSocket(/\/api\/ws/, () => {});
  await target.route(/\/api\/(?!ws)/, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.split("/api/")[1]!;
    calls.push({ path, method: request.method(), body: request.postDataJSON?.() ?? null, search: url.search });
    const reply = all[path];
    const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (typeof reply === "function") return reply(route);
    return route.fulfill({ status: 200, headers, contentType: "application/json", body: typeof reply === "string" ? reply : JSON.stringify(reply ?? { message: "ok" }) });
  });
  return calls;
}
