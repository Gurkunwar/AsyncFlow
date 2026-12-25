import { Plus } from "lucide-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/button";
import { DataTable, rowLink } from "@/components/data-table";
import { ListFilters, useListQuery } from "@/components/list-filters";
import { ConfirmButton, EmptyState, ErrorState, LoadingRows, PageHeader, Pager, panel } from "@/components/page";
import { Avatar } from "@/components/ui/avatar";
import { formatTime } from "@/lib/format";
import { appMeta } from "@/lib/meta";
import { api } from "@/store/api";

export const meta = () => appMeta("Standups");

export default function Standups() {
  const { query, filtered, update } = useListQuery();
  const { data, isLoading, isFetching, isError, error, refetch } = api.useStandupsQuery(query);
  const [remove] = api.useDeleteStandupMutation();
  const create = (
    <Link to="/standups/new" className={buttonClass()}>
      <Plus aria-hidden="true" className="size-4" /> New standup
    </Link>
  );

  return (
    <>
      <PageHeader title="Standups" detail="Questions the bot asks your teams, on the days and at the time you set." actions={create} />
      <ListFilters noun="standups" query={query} update={update} />
      <div className={panel}>
        {isLoading ? (
          <LoadingRows what="standups" />
        ) : isError ? (
          <ErrorState error={error} what="your standups" onRetry={refetch} />
        ) : data?.data.length ? (
          <DataTable
            caption="Standups"
            busy={isFetching}
            rows={data.data}
            columns={[
              {
                label: "Name",
                cell: (row) => (
                  <Link viewTransition to={`/standups/${row.id}`} className={rowLink}>
                    <span className="flex items-center gap-2.5">
                      <Avatar aria-hidden="true" name={row.name} shape="square" size="sm" /> {row.name}
                    </span>
                  </Link>
                ),
              },
              { label: "Asks at", className: "tabular-nums", cell: (row) => formatTime(row.time || "09:00") },
              { label: "Reports to", cell: (row) => <span className="truncate">#{row.channel_name}</span> },
              { label: "Server", cell: (row) => row.guild_name },
              { label: "Created by", cell: (row) => row.creator_name || "Unknown" },
              {
                label: "Actions",
                hideLabel: true,
                className: "text-right",
                cell: (row) => (
                  <ConfirmButton
                    trigger={
                      <Button variant="ghost" size="sm" aria-label={`Delete ${row.name}`}>
                        Delete
                      </Button>
                    }
                    title={`Delete ${row.name}?`}
                    body="The bot stops asking, and the reports can no longer be opened here. The team is told in the report channel."
                    confirm="Delete standup"
                    onConfirm={() => remove(String(row.id)).unwrap()}
                  />
                ),
              },
            ]}
          />
        ) : filtered ? (
          <EmptyState
            title="No standups match"
            action={
              <Button variant="secondary" onClick={() => update({ by: null, server: null, q: null, page: null })}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState title="No standups yet" action={create}>
            Pick a server, a channel and a time. The bot takes it from there.
          </EmptyState>
        )}
      </div>
      <Pager page={query.page} pages={data?.total_pages ?? 1} onPage={(page) => update({ page })} />
    </>
  );
}
