import { Globe, LogOut, MessagesSquare, Plus, SunMoon, Vote } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import type { SidebarItem } from "./ui/sidebar";
import { CommandPalette } from "./ui/command-palette";
import { switchTheme } from "@/lib/theme";
import { api } from "@/store/api";

const EVERYTHING = { filter: "all", page: 1, limit: 50 } as const;

/** Search and jump from anywhere, with ⌘K or Ctrl K. The lists load the first time it opens. */
export function CommandMenu({ pages, onLogOut }: { pages: SidebarItem[]; onLogOut: () => void }) {
  const navigate = useNavigate();
  const [opened, setOpened] = useState(false);
  const { data: standups } = api.useStandupsQuery(EVERYTHING, { skip: !opened });
  const { data: polls } = api.usePollsQuery(EVERYTHING, { skip: !opened });
  const to = (path: string) => () => void navigate(path, { viewTransition: true });

  return (
    <CommandPalette
      className="ml-auto"
      triggerLabel="Search"
      placeholder="Search standups, polls and pages"
      onOpenChange={(open) => open && setOpened(true)}
      items={[
        { id: "new-standup", group: "Create", label: "New standup", icon: <Plus />, onSelect: to("/standups/new") },
        { id: "new-poll", group: "Create", label: "New poll", icon: <Plus />, onSelect: to("/polls/new") },
        ...pages.map(({ id, label, icon: Icon, href }) => ({ id, group: "Go to", label, icon: Icon && <Icon />, onSelect: to(href!) })),
        ...(standups?.data ?? []).map((row) => ({ id: `standup-${row.id}`, group: "Standups", label: row.name, description: row.guild_name, icon: <MessagesSquare />, onSelect: to(`/standups/${row.id}`) })),
        ...(polls?.data ?? []).map((row) => ({ id: `poll-${row.id}`, group: "Polls", label: row.question, icon: <Vote />, onSelect: to(`/polls/${row.id}`) })),
        { id: "theme", group: "More", label: "Switch between light and dark theme", icon: <SunMoon />, onSelect: switchTheme },
        { id: "website", group: "More", label: "Go to the website", icon: <Globe />, onSelect: to("/") },
        { id: "logout", group: "More", label: "Log out", icon: <LogOut />, onSelect: onLogOut },
      ]}
    />
  );
}
