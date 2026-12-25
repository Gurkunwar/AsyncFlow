import { useCallback } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/button";
import { EmptyState, ErrorState, LoadingRows, PageHeader, panel, PanelHeader } from "@/components/page";
import { Person } from "@/components/person";
import { Tabs } from "@/components/ui/tabs";
import { Figures, RankedBars, WeekBars } from "@/features/dashboard/charts";
import { GettingStarted } from "@/features/dashboard/getting-started";
import { Today } from "@/features/dashboard/today";
import { busiestDay, relativeTime } from "@/lib/format";
import { appMeta } from "@/lib/meta";
import type { DashboardStats, PollDashboardStats } from "@/lib/types";
import { useLiveUpdates } from "@/lib/use-live-updates";
import { useQueryState } from "@/lib/use-query-state";
import { api } from "@/store/api";

export const meta = () => appMeta("Dashboard");

const EMPTY_WEEK = [0, 0, 0, 0, 0, 0, 0];
const layout = "mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]";

export default function Dashboard() {
  const [params, update] = useQueryState();
  const view = params.get("view") === "polls" ? "polls" : "standups";
  const standups = api.useDashboardStatsQuery(undefined, { skip: view !== "standups", refetchOnMountOrArgChange: true });
  const today = api.useTodayQuery(undefined, { skip: view !== "standups", refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const polls = api.usePollDashboardStatsQuery(undefined, { skip: view !== "polls", refetchOnMountOrArgChange: true });

  const current = view === "standups" ? standups : polls;
  const { refetch } = current;
  const { refetch: refetchToday } = today;
  const live = useLiveUpdates(
    useCallback(
      (type: string) => {
        if (type !== (view === "standups" ? "NEW_STANDUP_REPORT" : "NEW_POLL_VOTE")) return;
        refetch();
        if (view === "standups") refetchToday();
      },
      [view, refetch, refetchToday],
    ),
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        detail={<span role="status">{live ? "Live. New answers and votes appear as they arrive." : "Connecting to live updates…"}</span>}
        actions={
          <Tabs
            variant="pills"
            label="Dashboard view"
            value={view}
            onValueChange={(next) => update({ view: next === "polls" ? "polls" : null })}
            items={[
              { value: "standups", label: "Standups" },
              { value: "polls", label: "Polls" },
            ]}
          />
        }
      />
      {current.isError ? (
        <div className={panel}>
          <ErrorState error={current.error} what="your dashboard" onRetry={refetch} />
        </div>
      ) : view === "standups" ? (
        <>
          <GettingStarted stats={standups.data} />
          {standups.data?.total_teams !== 0 && <Today {...today} />}
          <StandupOverview stats={standups.data} loading={standups.isLoading} />
        </>
      ) : (
        <PollOverview stats={polls.data} loading={polls.isLoading} />
      )}
    </>
  );
}

function StandupOverview({ stats, loading }: { stats?: DashboardStats; loading: boolean }) {
  const blockers = stats?.blockers ?? [];
  const teams = stats?.breakdown_data ?? [];
  if (stats?.total_teams === 0) {
    return (
      <div className={panel}>
        <EmptyState
          title="No standups yet"
          action={
            <Link to="/standups/new" className={buttonClass()}>
              Create a standup
            </Link>
          }
        >
          Create one, and this page shows who has answered, who is next and who is stuck.
        </EmptyState>
      </div>
    );
  }
  return (
    <>
      <Figures
        loading={loading}
        items={[
          ["Answers in 7 days", stats?.recent_reports],
          ["Teams", stats?.total_teams],
          ["People taking part", stats?.total_members],
          ["Busiest day", busiestDay(stats?.weekly_data)],
        ]}
      />
      <div className={layout}>
        <section className={panel}>
          <PanelHeader title="Blockers" aside={loading ? null : blockers.length || null} />
          {loading ? (
            <LoadingRows what="blockers" />
          ) : blockers.length ? (
            <ul>
              {blockers.map((blocker) => (
                <li key={blocker.id} className="animate-rise border-t border-border/60 px-4 py-3.5 first:border-t-0">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <Person id={blocker.user_id} name={blocker.user} avatar={blocker.avatar} />
                    <span className="shrink-0 text-muted-foreground tabular-nums">{relativeTime(blocker.created_at)}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed break-words text-body">{blocker.task}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{blocker.team}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nobody is blocked">Answers with words like “stuck” or “waiting” show up here.</EmptyState>
          )}
        </section>
        <div className="grid gap-4">
          <section className={panel}>
            <PanelHeader title="Answers per day" />
            <WeekBars counts={stats?.weekly_data ?? EMPTY_WEEK} unit="answer" series="standup" />
          </section>
          <section className={panel}>
            <PanelHeader title="Answers by team" />
            {teams.length ? (
              <RankedBars rows={teams.map((team) => ({ label: team.team_name, count: team.count }))} unit="answer" series="standup" />
            ) : (
              <EmptyState title={loading ? "Loading…" : "No answers yet"} />
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function PollOverview({ stats, loading }: { stats?: PollDashboardStats; loading: boolean }) {
  const recent = stats?.recent_polls ?? [];
  const top = stats?.top_polls ?? [];
  return (
    <>
      <Figures
        loading={loading}
        items={[
          ["Votes cast", stats?.total_votes],
          ["Polls", stats?.total_polls],
          ["Open now", stats?.active_polls],
          ["Busiest day", busiestDay(stats?.weekly_data)],
        ]}
      />
      <div className={layout}>
        <section className={panel}>
          <PanelHeader title="Recent polls" aside={loading ? null : recent.length || null} />
          {loading ? (
            <LoadingRows what="polls" />
          ) : recent.length ? (
            <ul>
              {recent.map((poll) => (
                <li key={poll.id} className="border-t border-border/60 first:border-t-0">
                  <Link viewTransition to={`/polls/${poll.id}`} className="flex items-baseline justify-between gap-4 px-4 py-3.5 hover:bg-hover focus-visible:-outline-offset-2">
                    <span className="min-w-0">
                      <span className="block font-medium break-words">{poll.question}</span>
                      <span className="text-sm text-muted-foreground">{poll.is_active ? "Open" : "Closed"}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{relativeTime(poll.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No polls yet"
              action={
                <Link to="/polls/new" className={buttonClass()}>
                  Create a poll
                </Link>
              }
            >
              Post one to a channel and its votes will show up here.
            </EmptyState>
          )}
        </section>
        <div className="grid gap-4">
          <section className={panel}>
            <PanelHeader title="Votes per day" />
            <WeekBars counts={stats?.weekly_data ?? EMPTY_WEEK} unit="vote" series="poll" />
          </section>
          <section className={panel}>
            <PanelHeader title="Most voted" />
            {top.length ? (
              <RankedBars rows={top.map((poll) => ({ label: poll.poll_question, count: poll.count }))} unit="vote" series="poll" />
            ) : (
              <EmptyState title={loading ? "Loading…" : "No votes yet"} />
            )}
          </section>
        </div>
      </div>
    </>
  );
}
