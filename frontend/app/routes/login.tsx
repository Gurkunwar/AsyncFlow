import { redirect, useSearchParams } from "react-router";
import { Button } from "@/components/button";
import { DiscordIcon } from "@/components/logo";
import { SiteLayout } from "@/components/site";
import { WorldMap } from "@/components/world-map";
import { pageMeta } from "@/lib/meta";
import { loginUrl } from "@/lib/oauth";
import { getToken } from "@/lib/session";
import { useToday } from "@/lib/use-today";

export const meta = () =>
  pageMeta({
    title: "Log in | AsyncFlow",
    description: "Log in with Discord to manage your team’s standups and polls.",
    path: "/login",
  });

export function clientLoader() {
  if (getToken()) throw redirect("/dashboard");
  return null;
}

const messages: Record<string, string> = {
  expired: "Your session ended. Log in again to carry on.",
  failed: "Discord did not confirm that login. Try again.",
  cancelled: "Login cancelled. Nothing was shared.",
};

export default function Login() {
  const [params] = useSearchParams();
  const date = useToday();
  const message = messages[[...params.keys()][0] ?? ""];

  return (
    <SiteLayout>
      <div className="mx-auto grid max-w-[1240px] gap-x-16 gap-y-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-32">
        <div>
          <h1 className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] font-extrabold tracking-[-0.03em]">Log in to your dashboard</h1>
          {message && (
            <p role="status" className="mt-6 rounded-md border border-warning px-4 py-3">
              {message}
            </p>
          )}
          <Button size="lg" className="mt-8" onClick={() => window.location.assign(loginUrl())}>
            <DiscordIcon /> Log in with Discord
          </Button>
        </div>
        {/* The world as it is lit right now. */}
        <WorldMap date={date} hourUtc={date.getUTCHours() + date.getUTCMinutes() / 60} className="self-center" />
        <dl className="grid gap-x-10 sm:grid-cols-3 lg:col-span-2">
          {[
            ["What AsyncFlow sees", "Your Discord name, avatar and the list of servers you are in."],
            ["What it cannot do", "Read your messages, or post as you."],
            ["Leaving", "Run /delete-my-data in Discord to remove your profile and leave every standup."],
          ].map(([term, detail]) => (
            <div key={term} className="border-t border-border py-4">
              <dt className="font-semibold">{term}</dt>
              <dd className="mt-1 text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </SiteLayout>
  );
}
