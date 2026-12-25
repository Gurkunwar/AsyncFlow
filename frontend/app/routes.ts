import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("how-its-built", "routes/how-its-built.tsx"),
  route("login", "routes/login.tsx"),
  route("auth/callback", "routes/auth-callback.tsx"),
  layout("routes/app-layout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("standups", "routes/standups.tsx"),
    route("standups/new", "routes/standup-new.tsx"),
    route("standups/:id", "routes/standup.tsx"),
    route("polls", "routes/polls.tsx"),
    route("polls/new", "routes/poll-new.tsx"),
    route("polls/:id", "routes/poll.tsx"),
    route("history", "routes/history.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
