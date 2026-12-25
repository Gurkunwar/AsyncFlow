import { Button } from "@/components/button";
import { DataTable } from "@/components/data-table";
import { EmptyState, ErrorState, LoadingRows, Pager, panel } from "@/components/page";
import { Person } from "@/components/person";
import { download, toCsv } from "@/lib/csv";
import { api } from "@/store/api";
import { FilterRow, PAGE_SIZE, useHistoryFilters } from "./filters";

export function PollVotes({ pollId }: { pollId: string }) {
  const view = useHistoryFilters();
  // Status and member only apply to standups, so they never reach this query.
  const search = [view.filters.date && `date:${view.filters.date}`, view.filters.text].filter(Boolean).join(" ");
  const { data, isLoading, isFetching, isError, error, refetch } = api.usePollHistoryQuery({ id: pollId, page: view.page, limit: PAGE_SIZE, search });
  const votes = data?.data ?? [];

  function exportPage() {
    const rows = votes.map((vote) => [vote.created_at, vote.user_name, vote.option]);
    download(`poll_history_${pollId}_page_${view.page}.csv`, toCsv(["Date", "User", "Voted For"], rows));
  }

  return (
    <>
      <FilterRow view={view} searchLabel="Search people or options" onExport={votes.length ? exportPage : undefined} />
      <div className={panel}>
        {isLoading ? (
          <LoadingRows what="votes" />
        ) : isError ? (
          <ErrorState error={error} what="the votes" onRetry={refetch} />
        ) : votes.length ? (
          <DataTable
            caption="Votes"
            busy={isFetching}
            rows={votes}
            columns={[
              { label: "Person", cell: (vote) => <Person id={vote.user_id} name={vote.user_name} avatar={vote.avatar} /> },
              { label: "Voted for", cell: (vote) => vote.option },
              { label: "When (UTC)", cell: (vote) => <span className="font-mono text-[13px] text-muted-foreground">{vote.created_at}</span> },
            ]}
          />
        ) : search ? (
          <EmptyState
            title="No votes match"
            action={
              <Button variant="secondary" onClick={view.clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState title="No votes yet">They show up here as soon as someone votes.</EmptyState>
        )}
      </div>
      <Pager page={view.page} pages={data?.total_pages ?? 1} onPage={(page) => view.set({ page })} />
    </>
  );
}
