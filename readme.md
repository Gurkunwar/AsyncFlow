# AsyncFlow

Async standups and polls for Discord teams. The bot asks each person at 9:00 on their own clock, collects the answers in a daily thread, and a live dashboard shows who is stuck.

**[asyncflow.space](https://www.asyncflow.space)** · [How it's built](https://www.asyncflow.space/how-its-built) · [Support server](https://discord.gg/575ckXFtFG)

![The dashboard with who has answered today and who is next, blockers and answers per day, showing sample data](docs/images/dashboard.png)

## What it does

- **Standups on local time.** You set one time. Each teammate gets the questions by direct message when their own clock reaches it.
- **Answers in Discord.** People answer in a form, or skip the day with one button. Reports land in a thread for that date.
- **Today at a glance.** The dashboard shows who has answered, who is late and who is asked next, and updates as answers arrive.
- **Automatic blocker detection.** Answers that mention being stuck are listed on the dashboard. It is keyword matching that understands "not blocked", not AI.
- **Polls.** Post a native Discord poll from the dashboard or a slash command, and watch the votes arrive.
- **History.** Filter every report and vote by person, date or text, and export to CSV.

## The parts worth reading

| Problem | Where |
|---|---|
| Nine o'clock is a different moment for everyone, and it moves twice a year | [`standup_worker.go`](backend/internal/services/standup_worker.go) |
| Discord drops a button press that is not answered within three seconds | [`standup_flow.go`](backend/internal/bot/standup/standup_flow.go) |
| Dashboards update live without polling the server | [`websocket.go`](backend/internal/api/websocket.go) |

The [case study](https://www.asyncflow.space/how-its-built) explains each one, with what the choice cost.

## Stack

- **Backend:** Go, `net/http`, GORM, discordgo, PostgreSQL, Redis. One program runs the bot, the API, the WebSocket hub and the scheduler.
- **Web:** React 19, React Router 8, TypeScript, Tailwind CSS 4, RTK Query. Public pages are prerendered to static HTML.
- **Checks:** Go tests against a real Postgres, Vitest, Playwright and axe, run by [GitHub Actions](.github/workflows/ci.yml) on every push.

```
backend/
  cmd/bot/            entry point
  internal/api/       HTTP and WebSocket handlers
  internal/bot/       Discord commands and buttons
  internal/services/  rules shared by the API and the bot
  internal/models/    database tables
  internal/store/     Redis
frontend/
  app/routes/         one file per page
  app/content/        all public page text: edit here, not in components
  app/features/       landing, dashboard, standups, polls, history
  e2e/                browser tests
```

## Run it locally

You need Go 1.27.5+, Node 22.22+, Docker, and a Discord application from the [developer portal](https://discord.com/developers/applications) with a bot user. Under OAuth2, add the redirect `http://localhost:5173/auth/callback`.

```bash
git clone https://github.com/Gurkunwar/AsyncFlow.git
cd AsyncFlow
docker volume create dailybot_postgres_data   # first time only
docker compose up -d                          # Postgres and Redis
```

Create `backend/.env`:

```bash
DISCORD_BOT_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_REDIRECT_URI=http://localhost:5173/auth/callback
DATABASE_URL=postgres://admin:password@localhost:5432/asyncflow?sslmode=disable
JWT_SECRET=        # any long random string, for example from: openssl rand -hex 32
REGISTER_COMMANDS=true
```

Create `frontend/.env`:

```bash
VITE_API_BASE_URL=http://localhost:8080/api
VITE_DISCORD_CLIENT_ID=
VITE_DISCORD_REDIRECT_URI=http://localhost:5173/auth/callback
```

Then start both, each in its own terminal:

```bash
cd backend && go run ./cmd/bot
cd frontend && npm install && npm run dev
```

The dashboard is at http://localhost:5173 and the API at http://localhost:8080. Set `REGISTER_COMMANDS` back to `false` after the first run; it is only needed when slash commands change.

Optional backend variables:

| Variable | Default | Use |
|---|---|---|
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `PORT` | `8080` | API port |
| `FRONTEND_URL` | `http://localhost:5173/dashboard` | Where the bot's dashboard button goes |

## Tests

```bash
cd backend
docker compose exec db createdb -U admin asyncflow_test   # first time only
TEST_DATABASE_URL="postgres://admin:password@localhost:5432/asyncflow_test?sslmode=disable" go test ./...

cd frontend
npm run lint && npm run typecheck && npm test
npx playwright install chromium   # first time only
npm run e2e
```

Database tests are skipped without `TEST_DATABASE_URL`. Each one works in its own schema and removes it afterwards.

## Deploy

- **Web:** Vercel with the project root set to `frontend/`. The build is plain static files, so any static host works if unknown paths serve `__spa-fallback.html`.
- **Backend:** one always-on instance, such as Render. Do not run two copies, since both would send every prompt. On a free plan that sleeps, an uptime monitor has to keep it awake or prompts are missed.
- **Data:** Neon for Postgres and Upstash for Redis both have free plans.

## More screenshots

![Poll results with votes per option](docs/images/poll-results.png)
![History of standup answers with filters](docs/images/history.png)

All screenshots show sample data.

## Contributing

Fork the repository, create a branch, and open a pull request. CI has to pass.

If AsyncFlow saves you a meeting, you can [buy me a coffee](https://buymeacoffee.com/gurkunwarsingh).

## License

[MIT](LICENSE)
