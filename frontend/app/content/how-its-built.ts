import { source } from "./site";

export const intro = {
  title: "How AsyncFlow is built",
  lead: "One Go program runs the Discord bot, the API, the live updates and the scheduler. This page covers the three parts that were hard, and what each choice cost.",
};

export type Problem = {
  id: string;
  title: string;
  paragraphs: string[];
  decision: string;
  code: { file: string; href: string; text: string };
};

export const timezoneProblem: Problem = {
  id: "timezones",
  title: "Nine o’clock happens all day long",
  paragraphs: [
    "A team standup at 9:00 is not one event. It is a different moment for every timezone on the team, and those moments move twice a year when clocks change.",
    "The obvious shortcut, saving each person’s next prompt as a UTC time, goes stale the day daylight saving starts.",
  ],
  decision:
    "So nothing is precomputed. Once a minute the scheduler asks what time it is for each person, and sends the prompt if it matches. The timezone database ships inside the binary, and a saved report for that local date stops a second prompt.",
  code: {
    file: "standup_worker.go",
    href: source("backend/internal/services/standup_worker.go"),
    text: `userLocalTime := time.Now().In(loc)

if userLocalTime.Hour() == targetHour &&
    userLocalTime.Minute() == targetMinute {
    today := userLocalTime.Format("2006-01-02")
    // no report saved for today? send the prompt
}`,
  },
};

export const replyProblem: Problem = {
  id: "three-seconds",
  title: "Discord hangs up after three seconds",
  paragraphs: [
    "Press a button in Discord and the bot has three seconds to answer, or the user sees “This interaction failed”.",
    "Finishing a standup means loading a profile, writing the report, updating a streak, opening the day’s thread and posting to it. Several of those wait on another service.",
  ],
  decision:
    "The bot answers first and works second. It replies straight away, then a goroutine does the slow part. Answers so far live in Redis between questions, keyed by person and standup, and expire after 24 hours, so a redeploy halfway through does not lose them.",
  code: {
    file: "standup_flow.go",
    href: source("backend/internal/bot/standup/standup_flow.go"),
    text: `session.InteractionRespond(intr.Interaction, done)

finalState := *state
go func() {
    h.finalizeStandup(session, &finalState)
    h.Redis.Del(context.Background(), "state:"+redisKey)
}()`,
  },
};

export const replyTimeline = {
  title: "What happens after the last answer",
  now: ["Button pressed", "Answer added to Redis", "“Standup complete!” sent"],
  later: ["Report saved to Postgres", "Streak updated", "Posted to today’s thread", "Dashboards told to refresh"],
};

export const liveProblem: Problem = {
  id: "live",
  title: "The dashboard should not need a refresh",
  paragraphs: [
    "A manager with the dashboard open wants to see reports as they arrive. Asking the server every few seconds would work, and would waste most of a free hosting plan.",
  ],
  decision:
    "Every open dashboard holds a WebSocket. When a report or vote lands, the hub sends a tiny “something changed” message with no data in it, and the browser fetches through the normal API with its normal access checks. A connection that cannot keep up is dropped, and the browser reconnects.",
  code: {
    file: "websocket.go",
    href: source("backend/internal/api/websocket.go"),
    text: `for client := range h.Clients {
    select {
    case client.Send <- message:
    default: // too slow: let it reconnect
        close(client.Send)
        delete(h.Clients, client)
    }
}`,
  },
};

export const tradeOffs = {
  title: "What each choice cost",
  rows: [
    {
      choice: "One program for the bot, API and scheduler",
      why: "One thing to deploy, and it fits a free plan.",
      cost: "It cannot run as two copies: both would send every prompt.",
    },
    {
      choice: "Check the clock every minute",
      why: "Daylight saving needs no special handling.",
      cost: "A prompt is missed if the server is down for that exact minute.",
    },
    {
      choice: "Find blockers by keyword",
      why: "Free, instant, and anyone can read the rule.",
      cost: "It reads words, not meaning. “Helped Sam ship” is flagged because of “help”.",
    },
    {
      choice: "Public pages as static files",
      why: "They load fast and can be hosted anywhere.",
      cost: "The dashboard still needs JavaScript.",
    },
  ],
};

export const stack = {
  title: "The parts",
  items: [
    ["Bot and API", "Go, discordgo, net/http, GORM"],
    ["Data", "PostgreSQL for records, Redis for conversations in progress"],
    ["Web", "React, React Router, TypeScript, Tailwind CSS, RTK Query"],
    ["Checks", "Go tests against a real Postgres, Vitest, Playwright and axe on every push"],
    ["Hosting", "Render for the bot, Vercel for the web, Neon and Upstash for data"],
  ],
};
