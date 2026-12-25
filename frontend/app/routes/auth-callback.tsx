import { redirect } from "react-router";
import type { Route } from "./+types/auth-callback";
import { appMeta } from "@/lib/meta";
import { checkState } from "@/lib/oauth";
import { saveSession, type SessionUser } from "@/lib/session";
import { API_BASE } from "@/lib/api-base";

export const meta = () => appMeta("Logging in");

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const params = new URL(request.url).searchParams;
  const stateMatches = checkState(params.get("state"));
  const code = params.get("code");
  if (params.has("error")) throw redirect("/login?cancelled");
  if (!code || !stateMatches) throw redirect("/login?failed");

  let session: { token: string; user: SessionUser };
  try {
    const response = await fetch(`${API_BASE}/auth/discord?code=${encodeURIComponent(code)}`);
    if (!response.ok) throw new Error(String(response.status));
    session = await response.json();
  } catch {
    throw redirect("/login?failed");
  }
  saveSession(session.token, session.user);
  throw redirect("/dashboard");
}

export function HydrateFallback() {
  return (
    <p role="status" className="grid min-h-dvh place-items-center px-4 text-center text-muted-foreground">
      Logging you in with Discord. The first login of the day can take a minute while the server wakes up.
    </p>
  );
}

export default function AuthCallback() {
  return null;
}
