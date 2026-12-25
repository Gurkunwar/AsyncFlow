import { ApiProvider } from "@reduxjs/toolkit/query/react";
import { Coffee, History, LayoutDashboard, LogOut, MessagesSquare, Settings, Vote } from "lucide-react";
import type { AnchorHTMLAttributes } from "react";
import { Link, Outlet, redirect, useLocation, useNavigate } from "react-router";
import type { Route } from "./+types/app-layout";
import { CommandMenu } from "@/components/command-menu";
import { Sidebar, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Toaster } from "@/components/ui/toast-stack";
import { links } from "@/content/site";
import { avatarUrl } from "@/lib/format";
import { clearSession, getToken, getUser } from "@/lib/session";
import { api } from "@/store/api";

export function clientLoader() {
  if (!getToken()) throw redirect("/login");
  return getUser();
}

const nav = [
  { id: "/dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { id: "/standups", label: "Standups", icon: MessagesSquare, href: "/standups" },
  { id: "/polls", label: "Polls", icon: Vote, href: "/polls" },
  { id: "/history", label: "History", icon: History, href: "/history" },
  { id: "/settings", label: "Settings", icon: Settings, href: "/settings" },
];
const footer = [{ id: "coffee", label: "Buy me a coffee", icon: Coffee, href: links.coffee }];

function NavLink({ href = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return href.startsWith("http") ? <a href={href} target="_blank" rel="noopener noreferrer" {...props} /> : <Link viewTransition to={href} {...props} />;
}

export default function AppLayout({ loaderData: user }: Route.ComponentProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logOut = () => {
    clearSession();
    navigate("/");
  };

  return (
    <ApiProvider api={api}>
      <Sidebar
        className="h-dvh"
        label="Main"
        linkAs={NavLink}
        value={nav.find((item) => pathname.startsWith(item.id))?.id ?? ""}
        defaultCollapsed={localStorage.getItem("sidebarCollapsed") === "true"}
        onCollapsedChange={(collapsed) => localStorage.setItem("sidebarCollapsed", String(collapsed))}
        sections={[{ id: "main", items: nav }]}
        footer={footer}
        workspaces={[{ id: "asyncflow", name: "AsyncFlow", logo: "/asyncflow-logo.svg" }]}
        workspaceActions={[{ id: "home", label: "Go to the website", onSelect: () => navigate("/") }]}
        user={{ name: user?.username ?? "Guest", avatar: user ? avatarUrl(user.avatar, user.id) : undefined }}
        userMenu={[
          {
            id: "logout",
            label: "Log out",
            icon: <LogOut className="size-4" />,
            destructive: true,
            onSelect: logOut,
          },
        ]}
      >
        <div className="flex h-dvh min-w-0 flex-col bg-raised">
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-seam px-3">
            <SidebarTrigger />
            <CommandMenu pages={nav} onLogOut={logOut} />
            <ThemeToggle />
          </div>
          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8 sm:py-8">
              <Outlet />
            </div>
          </main>
        </div>
      </Sidebar>
      <Toaster />
    </ApiProvider>
  );
}
