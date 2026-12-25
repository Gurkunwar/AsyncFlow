import { Link } from "react-router";
import { buttonClass } from "@/components/button";
import { EmptyState, ErrorState, LoadingRows, PageHeader, panel } from "@/components/page";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { PollVotes } from "@/features/history/poll-votes";
import { StandupReports } from "@/features/history/standup-reports";
import { appMeta } from "@/lib/meta";
import { useQueryState } from "@/lib/use-query-state";
import { api } from "@/store/api";

export const meta = () => appMeta("History");

// shortcut: lists the 50 newest, add a searchable picker when someone runs more than that
const NEWEST = { filter: "all", page: 1, limit: 50 } as const;

export default function History() {
  const [params, update] = useQueryState();
  const showPolls = params.get("view") === "polls";
  const standups = api.useStandupsQuery(NEWEST, { skip: showPolls });
  const polls = api.usePollsQuery(NEWEST, { skip: !showPolls });

  const list = showPolls ? polls : standups;
  const options = showPolls
    ? (polls.data?.data ?? []).map((poll) => ({ value: String(poll.id), label: poll.question, description: poll.guild_name }))
    : (standups.data?.data ?? []).map((standup) => ({ value: String(standup.id), label: standup.name, description: standup.guild_name }));
  const id = params.get("id") ?? options[0]?.value;
  const reset = { status: null, member: null, date: null, q: null, page: null };

  return (
    <>
      <PageHeader
        title="History"
        detail="Every report and vote, newest first."
        actions={
          <Tabs
            variant="pills"
            label="Which history to show"
            value={showPolls ? "polls" : "standups"}
            onValueChange={(view) => update({ ...reset, id: null, view: view === "polls" ? "polls" : null })}
            items={[
              { value: "standups", label: "Standups" },
              { value: "polls", label: "Polls" },
            ]}
          />
        }
      />
      {list.isLoading ? (
        <div className={panel}>
          <LoadingRows what="history" />
        </div>
      ) : list.isError ? (
        <div className={panel}>
          <ErrorState error={list.error} what="your history" onRetry={list.refetch} />
        </div>
      ) : id ? (
        <>
          <Select
            label={showPolls ? "Poll" : "Standup"}
            className="mb-4 w-full sm:w-96"
            value={id}
            options={options}
            onValueChange={(next) => update({ ...reset, id: next })}
          />
          {showPolls ? <PollVotes key={id} pollId={id} /> : <StandupReports key={id} standupId={id} />}
        </>
      ) : (
        <div className={panel}>
          <EmptyState
            title={showPolls ? "No polls yet" : "No standups yet"}
            action={
              <Link to={showPolls ? "/polls/new" : "/standups/new"} className={buttonClass()}>
                {showPolls ? "Create a poll" : "Create a standup"}
              </Link>
            }
          >
            History starts with the first one.
          </EmptyState>
        </div>
      )}
    </>
  );
}
