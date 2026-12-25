# AsyncFlow

Discord bot + web dashboard for async standups and polls. One Go binary runs the bot, the REST/WebSocket API and the schedulers; a React app is the landing page and the dashboard. Live at https://www.asyncflow.space.

## Vision & constraints

- AsyncFlow is the portfolio piece. A recruiter should understand it in 30 seconds; an engineer should find the hard parts (timezone scheduling, Discord's 3-second reply limit, live updates) explained and the code worth reading.
- Everything runs on free tiers and open-source packages. A paid dependency or plan needs the owner's explicit yes.
- Prefer boring, widely used tools. A new dependency must replace more code than it adds.
- Keep the Discord-dark identity below. Upgrades refine it; they do not rebrand it.
- Keep every existing route, bot command, API path, link and piece of data working. Real servers use this bot.
- Copy describes what the code does. Example: blocker detection is keyword matching with negation handling, so call it "automatic blocker detection", not "AI-powered".

## Theme spec (extracted from the repo)

Dark only. Dense, calm, Discord-native: flat layered greys, thin borders, one indigo accent.

| Token | Value | Use |
|---|---|---|
| `canvas` | `#1e1f22` | page background, inputs, inset wells, dark borders |
| `surface` | `#2b2d31` | cards, sidebar, table rows |
| `raised` | `#313338` | dashboard main area, chat mockups |
| `band` | `#232428` | table headers, alternate sections, sidebar footer |
| `hover` | `#35373c` | row and nav hover |
| `border` | `#3f4147` | default 1px border |
| `muted` | `#99AAB5` | secondary text |
| `foreground` | `#ffffff` | primary text (`#dcddde` for long body text) |
| `brand` | `#5865F2`, hover `#4752C4` | primary buttons, active state |
| `standup` | `#38bdf8` | standup data and charts |
| `poll` | `#c084fc` | poll data and charts |
| `success` | `#23a559` app, `#43b581` landing | submitted, live |
| `danger` | `#da373c` | blockers, destructive actions |
| `warning` | `#faa61a` | caution |
| `support` | `#FFDD00` | Buy Me a Coffee only |

- Poll option series, in order: `#2dd4bf #38bdf8 #818cf8 #c084fc #e879f9 #f472b6 #fb923c`.
- Logo: "AF" in a `#38bdf8` to `#5865F2` diagonal gradient on a `canvas` rounded square (`frontend/public/asyncflow-logo.svg`). This is the one brand gradient.
- Font: Inter 400–800, headings 700–800 with tight tracking. Monospace for commands, IDs and dates.
- Radius: 8px controls, 12px panels, 16px cards, full for avatars and pills. Icons: 24px grid, 2px stroke, rounded.
- Signature motif: realistic Discord message mockups (bot tag, embed with indigo left bar, native poll).
- Voice: direct, a little cheeky, second person. Anchor line: "Kill the sync meetings. Embrace AsyncFlow."

Contrast rules (WCAG AA, measured; several current pairings fail):

- `brand` is a fill, with white text on it (4.6:1). As text on dark it reaches only 2.7–3.6:1, so indigo text and the focus ring use `brand-text` `#949cf7`.
- Red text uses `danger-text` `#ff7075`; `danger` stays for fills and borders.
- Green text uses `#43b581`. Fills in `poll`, `success` or `#43b581` take `canvas`-coloured text, since white on them is under 3.2:1.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Web app | React 19 + React Router 8 framework mode, `ssr: false`, public pages prerendered | The app already uses React Router. Prerendering gives public pages real HTML for SEO, the dashboard stays a client app, and the output is static files any host can serve. Next.js would add a second server beside Go; Astro would split one app into two. |
| Language | TypeScript 6.0, `strict` | typescript-eslint does not accept TypeScript 7 yet (peer range `<6.1`). Move to 7 when it does. |
| Styling | Tailwind CSS 4, tokens in `@theme` + shadcn CSS variables | Already on Tailwind 4; Hairline UI components read shadcn variables. |
| Data | RTK Query, one API slice in `app/store/api.ts` | Covers every endpoint. Loaded only behind the login. |
| Charts | Plain HTML and CSS in `features/dashboard/charts.tsx` | Two bar charts do not justify a chart library. |
| Web tests | Vitest for logic; Playwright with axe for every page and the key flows, against `e2e/mock-api.ts` | No backend or Discord login needed. |
| Backend | Go, standard `net/http` method routing, GORM, discordgo, `log/slog` | Works, cheap to host, and is the strongest engineering story here. Improve in place. |
| Data stores | PostgreSQL (Neon), Redis (Upstash) | Existing free tiers. |
| CI | GitHub Actions | Lint, typecheck, test and build on every push. |

### Commands

From `frontend/`: `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`.

From `backend/`: `go run ./cmd/bot`, `go vet ./...`, `go test ./...`. Database tests are skipped unless `TEST_DATABASE_URL` is set.

`docker compose up -d` starts local Postgres and Redis. The bot loads `backend/.env`; set `REGISTER_COMMANDS=true` only when slash commands changed.

A change is done when lint, typecheck, tests and build pass for the side it touched.

## UI tool workflow (every UI task, in this order)

1. **Astryx**: inspect how its templates lay out a similar page. Reference only; `@astryxdesign/*` never appears in `package.json` or an import.
2. **Hallmark**: design every new page. Existing pages get an audit only, unless the owner asks for a redesign. The dashboard screens are cleared for redesign (2026-12-25).
3. **Hairline UI**: first place to look for components. Free `@hairline/*` items only, never `@hairline-pro/*`.
4. **21st.dev**: only when Hairline has nothing suitable. Free plan allows 2 downloads per day, so search first and pick one.
5. **unslop**: final clean-up pass on every finished screen.

Small fixes (a label, a spacing bug) need step 5 only.

When a tool's suggestion conflicts with the theme spec, the theme spec wins.

End every UI task with this checklist:

```
UI tools: [ ] Astryx (reference)  [ ] Hallmark  [ ] Hairline: <items>  [ ] 21st.dev: <item, n/2 today>  [ ] unslop
Confirmed: 0 @astryxdesign imports, 0 paid Hairline/21st items
```

Verify the import claim with `grep -rn "@astryxdesign\|@hairline-pro" frontend --include='*.ts*' --include='package.json' --exclude-dir=node_modules`.

## Architecture

```
backend/
  cmd/bot/            entry point, wires everything
  internal/api/       HTTP + WebSocket handlers, dtos/
  internal/bot/       Discord interactions: standup/, poll/
  internal/services/  business logic shared by api and bot
  internal/store/     Redis state   internal/models/  GORM models
frontend/app/
  routes/             one file per page; public pages are prerendered
  features/<name>/    landing, dashboard, standups, polls, history
  components/ui/      Hairline and shadcn components
  content/            typed data: landing copy, commands, templates, case study
```

- Page copy lives in `content/`, so editing text never means editing a component.
- Bot and API share rules through `internal/services`; a handler parses input, checks access, calls a service and writes a DTO.
- Every API handler that takes a standup, poll or server ID confirms the caller may access it, and parses numeric IDs to `uint` before they reach GORM.
- GORM `AutoMigrate` runs on boot against production data. Model changes are additive; a rename or drop needs a written migration and the owner's yes.
- Go sends `null` for empty lists; `list()` in `app/store/api.ts` turns it into `[]`.
- Filters, tabs and pages live in the URL through `app/lib/use-query-state.ts`.
- Dates are stored as the user's local `YYYY-MM-DD`; compare calendar days, not elapsed hours, so daylight saving changes do not break streaks.

## Quality bar

- Core Web Vitals on mobile for public pages: LCP < 2.0s, INP < 200ms, CLS < 0.1. Landing page JS under 120 kB as served (Brotli; 114 kB on 2026-12-25, nearly all of it React and the router).
- WCAG 2.2 AA: semantic landmarks, labelled inputs, visible focus, full keyboard use, zoom enabled, `prefers-reduced-motion` respected.
- Mobile first, checked at 360, 768 and 1280px.
- Every public page has its own title, description, canonical URL, OG image and a sitemap entry; the landing page keeps its `SoftwareApplication` JSON-LD.
- Dialogs and toasts instead of `alert()` and `confirm()`. Every data view has loading, empty and error states.

## Deployment

- Web: Vercel Hobby, project root `frontend/`. Hobby is for non-commercial use, so keep the output plain static files that can move to Cloudflare Pages.
- Backend: Render free web service. It sleeps after 15 minutes without inbound traffic, and a sleeping bot misses scheduled standups, so an uptime monitor must ping it. One always-on service fits the 750 free hours per month.
- Render sits behind a proxy: read the client IP from the forwarded header for rate limiting.
- Secrets live in host dashboards and untracked `.env` files. This repo is public, so unpatched security findings stay out of tracked files.

## Design references

What the best developer sites do, and how it applies here:

| Source | Pattern | In AsyncFlow |
|---|---|---|
| Evil Martians' study of 100 dev tool pages | A working product embed in the hero is the strongest visual; plain copy, two specific CTAs, features told as problems solved | The hero is a standup you can answer. CTAs are "Add to Discord" and "See how it's built" |
| brittanychiang.com | Identity in one line, content readable without interaction, accessibility as the visible skill | Public pages work with JavaScript off; keyboard and screen reader support is part of the pitch |
| joshwcomeau.com | Explain a hard idea with something the reader can operate | `/how-its-built` has a timezone scheduler to scrub, not a paragraph about timezones |
| rauno.me, Web Interface Guidelines | 90% familiar, 10% novel; motion under 200ms; none on frequent actions; feedback next to its trigger | Novelty is spent on the landing page. The dashboard only animates state changes |
| Linear | Dense, calm app screens; keyboard first | Tables before cards, 32–40px controls, filters in the URL |

- Every claim on a public page links to the code or can be tried on the spot. No invented numbers, logos or quotes.
- Case study order: the problem, the constraint that made it hard, the decision, what it cost.
- App screens follow Hallmark's app-screen rules: no emoji as icons, no tracked capitals, no card inside a card, state in the URL, and four states (loading, empty, error, full) per data region.
