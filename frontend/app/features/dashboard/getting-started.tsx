import { useState } from "react";
import { useNavigate } from "react-router";
import { OnboardingChecklist } from "@/components/ui/onboarding-checklist";
import { inviteUrl } from "@/lib/oauth";
import type { DashboardStats } from "@/lib/types";
import { api } from "@/store/api";

const KEY = "setupHidden";

/** The way from nothing to a first answer. Shown until it is finished or hidden. */
export function GettingStarted({ stats }: { stats?: DashboardStats }) {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(() => localStorage.getItem(KEY) === "true");
  const [unfinished, setUnfinished] = useState(false);
  const { data: guilds } = api.useGuildsQuery(undefined, { skip: hidden, refetchOnFocus: true });
  const { data: settings } = api.useSettingsQuery(undefined, { skip: hidden });
  if (hidden || !stats || !guilds || !settings) return null;

  const tasks = [
    {
      id: "invite",
      title: "Add the bot to your server",
      description: "It needs a channel to post reports in. You need permission to manage the server.",
      done: guilds.some((guild) => guild.bot_present),
      action: { label: "Add to Discord", onClick: () => void window.open(inviteUrl(), "_blank", "noopener") },
    },
    {
      id: "timezone",
      title: "Set your timezone",
      description: "Until you do, the bot asks you on UTC time.",
      done: settings.timezone !== "UTC",
      action: { label: "Open settings", onClick: () => void navigate("/settings") },
    },
    {
      id: "standup",
      title: "Create your first standup",
      description: "Choose the questions, the days and who takes part.",
      done: stats.total_teams > 0,
      action: { label: "New standup", onClick: () => void navigate("/standups/new") },
    },
    {
      id: "answer",
      title: "Get the first answer",
      description: "Answer it yourself: run /start in Discord and it shows up here.",
      done: stats.recent_reports > 0,
    },
  ];
  const finished = tasks.every((task) => task.done);
  if (!finished && !unfinished) setUnfinished(true);
  if (finished && !unfinished) return null;

  return (
    <OnboardingChecklist
      className="mb-4"
      title="Set up AsyncFlow"
      doneDescription="The bot takes it from here. New answers appear on this page as they arrive."
      tasks={tasks}
      onDismiss={() => {
        localStorage.setItem(KEY, "true");
        setHidden(true);
      }}
    />
  );
}
