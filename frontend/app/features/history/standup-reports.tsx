import { Button } from "@/components/button";
import { EmptyState, ErrorState, LoadingRows, Pager, panel } from "@/components/page";
import { Person } from "@/components/person";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { download, toCsv } from "@/lib/csv";
import { isSkipped, type StandupReport } from "@/lib/types";
import { api } from "@/store/api";
import { FilterRow, PAGE_SIZE, useHistoryFilters } from "./filters";

/** Every report of one standup. Used on the history page and on the standup itself. */
export function StandupReports({ standupId }: { standupId: string }) {
  const view = useHistoryFilters();
  const { data: standup } = api.useStandupQuery(standupId);
  const { data, isLoading, isFetching, isError, error, refetch } = api.useStandupHistoryQuery({
    id: standupId,
    page: view.page,
    limit: PAGE_SIZE,
    search: view.search,
  });
  const questions = standup?.questions ?? [];
  const reports = data?.data ?? [];

  function exportPage() {
    const rows = reports.map((report) => [report.date, report.user_name, isSkipped(report) ? "Skipped" : "Submitted", ...(report.answers ?? [])]);
    download(`standup_history_${standupId}_page_${view.page}.csv`, toCsv(["Date", "User", "Status", ...questions], rows));
  }

  return (
    <>
      <FilterRow view={view} searchLabel="Search answers" onExport={reports.length ? exportPage : undefined}>
        <Tabs
          variant="pills"
          label="Which reports to show"
          value={view.filters.status || "all"}
          onValueChange={(status) => view.set({ status: status === "all" ? null : status })}
          items={[
            { value: "all", label: "All" },
            { value: "submitted", label: "Submitted" },
            { value: "skipped", label: "Skipped" },
          ]}
        />
        <Select
          label="Member"
          hideLabel
          className="w-full sm:w-44"
          value={view.filters.member || "all"}
          onValueChange={(member) => view.set({ member: member === "all" ? null : member })}
          options={[
            { value: "all", label: "Everyone" },
            ...(standup?.participants ?? []).map((person) => ({ value: person.user_id, label: person.username || `User ${person.user_id.slice(-4)}` })),
          ]}
        />
      </FilterRow>
      <div className={panel} aria-busy={isFetching}>
        {isLoading ? (
          <LoadingRows what="reports" />
        ) : isError ? (
          <ErrorState error={error} what="the reports" onRetry={refetch} />
        ) : reports.length ? (
          <ol className={`transition-opacity duration-150 ${isFetching ? "opacity-60" : ""}`}>
            {reports.map((report) => (
              <Report key={report.id} report={report} questions={questions} />
            ))}
          </ol>
        ) : view.search ? (
          <EmptyState
            title="No reports match"
            action={
              <Button variant="secondary" onClick={view.clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState title="No reports yet">They show up here as soon as someone answers.</EmptyState>
        )}
      </div>
      <Pager page={view.page} pages={data?.total_pages ?? 1} onPage={(page) => view.set({ page })} />
    </>
  );
}

function Report({ report, questions }: { report: StandupReport; questions: string[] }) {
  const skipped = isSkipped(report);
  return (
    <li className="grid gap-x-6 gap-y-3 border-t border-border/60 p-4 first:border-t-0 md:grid-cols-[12rem_minmax(0,1fr)]">
      <div className="flex items-center justify-between gap-4 md:flex-col md:items-start md:justify-start md:gap-1.5">
        <Person id={report.user_id} name={report.user_name} avatar={report.avatar} />
        <time dateTime={report.date} className="font-mono text-[13px] text-muted-foreground">
          {report.date}
        </time>
      </div>
      {skipped ? (
        <p className="border-l-4 border-border pl-4 text-[15px] text-muted-foreground">Skipped this one</p>
      ) : (
        <dl className="flex flex-col gap-3 border-l-4 border-primary pl-4">
          {(report.answers ?? []).map((answer, i) => (
            <div key={i}>
              <dt className="text-[13px] text-muted-foreground">{questions[i] ?? `Question ${i + 1}`}</dt>
              <dd className="mt-0.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap text-body">{answer}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}
