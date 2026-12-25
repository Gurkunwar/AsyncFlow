import { Button } from "@/components/button";
import { DataTable } from "@/components/data-table";
import { EmptyState, ErrorState, LoadingRows, panel } from "@/components/page";
import { Person } from "@/components/person";
import { Tabs } from "@/components/ui/tabs";
import { download, toCsv } from "@/lib/csv";
import { plural } from "@/lib/format";
import { useQueryState } from "@/lib/use-query-state";
import { api } from "@/store/api";

const PERIODS = ["7", "30", "90"];

export function Analytics({ standupId }: { standupId: string }) {
  const [params, update] = useQueryState();
  const days = PERIODS.find((period) => period === params.get("days")) ?? "30";
  const { data, isLoading, isFetching, isError, error, refetch } = api.useStandupStatsQuery({ id: standupId, days: Number(days) });
  const stats = [...(data?.stats ?? [])].sort((a, b) => a.health - b.health);

  function exportStats() {
    const rows = stats.map((row) => [row.username, row.user_id, row.attended, row.skipped, row.ignored, row.health]);
    download(`standup_stats_${days}days.csv`, toCsv(["Username", "User ID", "Attended", "Skipped", "Ignored", "Health (%)"], rows));
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          variant="pills"
          label="Period"
          value={days}
          onValueChange={(next) => update({ days: next === "30" ? null : next })}
          items={PERIODS.map((period) => ({ value: period, label: `${period} days` }))}
        />
        {data && <p className="text-sm text-muted-foreground">The standup ran {plural(data.total_days, "time")} in this period.</p>}
        <Button variant="secondary" className="sm:ml-auto" disabled={!stats.length} onClick={exportStats}>
          Export CSV
        </Button>
      </div>
      <div className={panel}>
        {isLoading ? (
          <LoadingRows what="analytics" />
        ) : isError ? (
          <ErrorState error={error} what="the analytics" onRetry={refetch} />
        ) : stats.length ? (
          <DataTable
            caption="Participation per person, lowest first"
            busy={isFetching}
            rows={stats.map((row) => ({ ...row, id: row.user_id }))}
            columns={[
              { label: "Person", cell: (row) => <Person id={row.user_id} name={row.username} avatar={row.avatar} /> },
              { label: "Answered", className: "text-right tabular-nums", cell: (row) => row.attended },
              { label: "Skipped", className: "text-right tabular-nums", cell: (row) => row.skipped },
              { label: "No reply", className: "text-right tabular-nums", cell: (row) => row.ignored },
              {
                label: "Answer rate",
                className: "md:w-56",
                cell: (row) => (
                  <span className="flex w-36 items-center gap-3 md:w-full">
                    <span aria-hidden="true" className="h-1.5 flex-1 rounded-full bg-hover">
                      <span className="block h-full rounded-full bg-standup" style={{ width: `${Math.min(100, row.health)}%` }} />
                    </span>
                    <span className="w-10 text-right tabular-nums">{row.health}%</span>
                  </span>
                ),
              },
            ]}
          />
        ) : (
          <EmptyState title="Nobody takes part yet">Add people on the Members tab first.</EmptyState>
        )}
      </div>
    </>
  );
}
