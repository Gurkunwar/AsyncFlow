import { useNavigate } from "react-router";
import type { Route } from "./+types/poll";
import { Button } from "@/components/button";
import { DataTable } from "@/components/data-table";
import { ConfirmButton, EmptyState, ErrorState, LoadingRows, PageHeader, panel, PanelHeader } from "@/components/page";
import { Person } from "@/components/person";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast-stack";
import { countPoll } from "@/features/polls/count";
import { download } from "@/lib/csv";
import { plural } from "@/lib/format";
import { appMeta } from "@/lib/meta";
import { useQueryState } from "@/lib/use-query-state";
import { api, errorText } from "@/store/api";

export const meta = () => appMeta("Poll");

const SERIES = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5", "bg-chart-6", "bg-chart-7"];

export default function PollPage({ params }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [query, update] = useQueryState();
  const { data: poll, isLoading, error, refetch } = api.usePollQuery(params.id, { pollingInterval: 3000, skipPollingIfUnfocused: true });
  const { data: members = [] } = api.useGuildMembersQuery(poll?.GuildID ?? "", { skip: !poll });
  const [end] = api.useEndPollMutation();
  const [remove] = api.useDeletePollMutation();
  const [getCsv, { isFetching: exporting }] = api.useLazyPollExportQuery();
  const back = { to: "/polls", label: "Polls" };

  if (!poll) {
    return (
      <>
        <PageHeader title="Poll" back={back} />
        <div className={panel}>{isLoading ? <LoadingRows what="the poll" /> : <ErrorState error={error} what="this poll" onRetry={refetch} />}</div>
      </>
    );
  }

  const { total, results, voters, waiting } = countPoll(poll, members);
  const showWaiting = query.get("people") === "waiting";
  const people = showWaiting ? waiting : voters;

  return (
    <>
      <PageHeader
        title={poll.Question}
        back={back}
        detail={poll.IsActive ? "Open. Votes update every few seconds." : "Closed"}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={exporting}
              onClick={() =>
                getCsv(params.id)
                  .unwrap()
                  .then((csv) => download(`poll_${params.id}_results.csv`, csv))
                  .catch((reason) => toast("Nothing was exported", { type: "error", description: errorText(reason, "Try again.") }))
              }
            >
              Export CSV
            </Button>
            {poll.IsActive && (
              <ConfirmButton
                trigger={<Button variant="secondary">End now</Button>}
                title="End this poll now?"
                body="Discord closes voting straight away. The results stay."
                confirm="End poll"
                cancel="Keep it open"
                onConfirm={() => end(params.id).unwrap()}
              />
            )}
            <ConfirmButton
              trigger={<Button variant="danger">Delete</Button>}
              title="Delete this poll?"
              body="The poll and its votes are removed here and in Discord. This cannot be undone."
              confirm="Delete poll"
              onConfirm={async () => {
                await remove(params.id).unwrap();
                navigate("/polls");
              }}
            />
          </>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className={panel}>
          <PanelHeader title="Results" aside={plural(total, "vote")} />
          <ol className="flex flex-col gap-4 p-4">
            {results.map((result, i) => (
              <li key={result.id}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 font-medium break-words">{result.label}</span>
                  <span className="shrink-0 text-sm tabular-nums">
                    <span className="text-muted-foreground">{plural(result.votes, "vote")}</span>
                    <strong className="ml-3 inline-block w-10 text-right font-semibold">{result.percent}%</strong>
                  </span>
                </div>
                <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-hover">
                  <div
                    className={`h-full origin-left rounded-full transition-transform duration-300 ease-out ${SERIES[i % SERIES.length]}`}
                    style={{ transform: `scaleX(${result.percent / 100})` }}
                  />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={panel}>
          <PanelHeader title="People" aside={members.length ? `${voters.length} of ${voters.length + waiting.length} voted` : null} />
          <div className="border-b border-border/60 p-3">
            <Tabs
              variant="pills"
              label="Which people to show"
              value={showWaiting ? "waiting" : "voted"}
              onValueChange={(next) => update({ people: next === "waiting" ? "waiting" : null })}
              items={[
                { value: "voted", label: "Voted", count: voters.length },
                { value: "waiting", label: "Not yet", count: waiting.length },
              ]}
            />
          </div>
          {people.length ? (
            <div className="max-h-[28rem] overflow-y-auto">
              <DataTable
                caption={showWaiting ? "People who have not voted" : "People who voted"}
                rows={people}
                columns={[
                  { label: "Person", cell: (person) => <Person id={person.id} name={person.name} avatar={person.avatar} /> },
                  ...(showWaiting ? [] : [{ label: "Voted for", cell: (person: (typeof voters)[number]) => person.choice }]),
                ]}
              />
            </div>
          ) : (
            <EmptyState title={showWaiting ? "Everyone has voted" : "No votes yet"} />
          )}
        </section>
      </div>
    </>
  );
}
