import { Check, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { EmptyState, ErrorState, LoadingRows, panel, PanelHeader } from "@/components/page";
import { Avatar } from "@/components/ui/avatar";
import { avatarUrl } from "@/lib/format";
import { clockTime, statusAt, teamSummary } from "@/lib/today";
import type { TodayPerson, TodayTeam } from "@/lib/types";

const says: Record<TodayPerson["status"], string> = { answered: "answered", skipped: "skipped", waiting: "no answer yet", later: "not asked yet" };

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Everyone the bot asks around now. People cross the line in the middle when their own clock says so. */
export function Today({ data: teams, isLoading, isError, error, refetch }: { data?: TodayTeam[]; isLoading: boolean; isError: boolean; error?: unknown; refetch: () => void }) {
  const now = useNow();
  const statuses = teams?.flatMap((team) => team.people.map((person) => statusAt(person, now))) ?? [];
  const count = (status: TodayPerson["status"]) => statuses.filter((other) => other === status).length;

  return (
    <section aria-label="Today" className={`@container ${panel}`}>
      <PanelHeader title="Today" aside={statuses.length ? `${count("answered")} answered, ${count("waiting")} waiting, ${count("later")} to come` : null} />
      {isError ? (
        <ErrorState error={error} what="today" onRetry={refetch} />
      ) : isLoading ? (
        <LoadingRows what="today" rows={2} />
      ) : teams?.length ? (
        <>
          <div aria-hidden="true" className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pt-3 text-[13px] whitespace-nowrap text-muted-foreground @3xl:ml-52">
            <span className="text-right">Asked</span>
            <span className="rounded-md bg-primary px-2 py-0.5 font-semibold text-primary-foreground tabular-nums">{clockTime(now)}</span>
            <span>To come</span>
          </div>
          <ul>
            {teams.map((team) => (
              <TeamRow key={team.id} team={team} now={now} />
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="A quiet day">None of your standups ask anyone within twelve hours of now.</EmptyState>
      )}
    </section>
  );
}

function TeamRow({ team, now }: { team: TodayTeam; now: Date }) {
  const isPast = (person: TodayPerson) => new Date(person.asks_at) <= now;
  return (
    <li className="relative grid border-t border-border/60 transition-colors duration-150 first:border-t-0 hover:bg-hover @3xl:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="min-w-0 px-4 pt-3 @3xl:py-4">
        <Link to={`/standups/${team.id}?tab=reports`} className="rounded-sm font-semibold after:absolute after:inset-0">
          {team.name}
        </Link>
        <p className="text-sm text-muted-foreground">{teamSummary(team.people, now)}</p>
      </div>
      <div className="grid min-w-0 grid-cols-2 px-4">
        <Side people={team.people.filter(isPast)} now={now} past />
        <Side people={team.people.filter((person) => !isPast(person))} now={now} />
      </div>
    </li>
  );
}

/** One side of the line, nearest to now first in view. What does not fit fades out at the far end. */
function Side({ people, now, past = false }: { people: TodayPerson[]; now: Date; past?: boolean }) {
  const moments = [...new Set(people.map((person) => person.asks_at))];
  return (
    <ul
      aria-label={past ? "Asked" : "To come"}
      className={`-mt-px flex min-h-20 min-w-0 items-center gap-3 overflow-hidden sm:gap-5 py-3 ${
        past ? "justify-end mask-l-from-92% pr-3.5 sm:pr-5" : "-ml-px border-l-2 border-primary mask-r-from-92% pl-3.5 sm:pl-5"
      }`}
    >
      {moments.map((moment) => (
        <li key={moment} className="shrink-0">
          <ul className="flex justify-center gap-1.5">
            {people
              .filter((person) => person.asks_at === moment)
              .map((person) => (
                <Face key={person.user_id} person={person} status={statusAt(person, now)} />
              ))}
          </ul>
          <span aria-hidden="true" className="mt-1.5 block text-center text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {clockTime(moment)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Face({ person, status }: { person: TodayPerson; status: TodayPerson["status"] }) {
  const label = `${person.username}, ${clockTime(person.asks_at)}, ${says[status]}`;
  const Mark = status === "answered" ? Check : status === "skipped" ? Minus : null;
  return (
    <li title={label} className="relative z-1 flex animate-pop">
      <span className="sr-only">{label}</span>
      <Avatar
        aria-hidden="true"
        name={person.username}
        src={avatarUrl(person.avatar, person.user_id)}
        size="sm"
        className={`rounded-full transition-[filter] duration-500 ${status === "later" || status === "skipped" ? "unasked" : ""} ${status === "waiting" ? "ring-2 ring-warning ring-offset-2 ring-offset-surface" : ""}`}
      />
      {Mark && (
        <span
          key={status}
          aria-hidden="true"
          className={`absolute -right-1 -bottom-1 flex size-4 animate-pop items-center justify-center rounded-full text-canvas ring-2 ring-surface ${status === "answered" ? "bg-success-text" : "bg-muted-foreground"}`}
        >
          <Mark className="size-3" strokeWidth={3.5} />
        </span>
      )}
    </li>
  );
}
