import { Plus } from "lucide-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/button";
import { DataTable, rowLink } from "@/components/data-table";
import { ListFilters, useListQuery } from "@/components/list-filters";
import { ConfirmButton, EmptyState, ErrorState, LoadingRows, PageHeader, Pager, panel } from "@/components/page";
import { appMeta } from "@/lib/meta";
import { api } from "@/store/api";

export const meta = () => appMeta("Polls");

export default function Polls() {
  const { query, filtered, update } = useListQuery();
  const { data, isLoading, isFetching, isError, error, refetch } = api.usePollsQuery(query);
  const [remove] = api.useDeletePollMutation();
  const create = (
    <Link to="/polls/new" className={buttonClass()}>
      <Plus aria-hidden="true" className="size-4" /> New poll
    </Link>
  );

  return (
    <>
      <PageHeader title="Polls" detail="Native Discord polls, posted by the bot and counted here." actions={create} />
      <ListFilters noun="polls" query={query} update={update} />
      <div className={panel}>
        {isLoading ? (
          <LoadingRows what="polls" />
        ) : isError ? (
          <ErrorState error={error} what="your polls" onRetry={refetch} />
        ) : data?.data.length ? (
          <DataTable
            caption="Polls"
            busy={isFetching}
            rows={data.data}
            columns={[
              {
                label: "Question",
                cell: (row) => (
                  <Link viewTransition to={`/polls/${row.id}`} className={`${rowLink} break-words`}>
                    {row.question}
                  </Link>
                ),
              },
              { label: "Status", cell: (row) => (row.is_active ? <span className="font-semibold text-success-text">Open</span> : <span className="text-muted-foreground">Closed</span>) },
              { label: "Channel", cell: (row) => <span className="truncate">#{row.channel_name}</span> },
              { label: "Server", cell: (row) => row.guild_name },
              { label: "Created by", cell: (row) => row.creator_name || "Unknown" },
              {
                label: "Actions",
                hideLabel: true,
                className: "text-right",
                cell: (row) => (
                  <ConfirmButton
                    trigger={
                      <Button variant="ghost" size="sm" aria-label={`Delete ${row.question}`}>
                        Delete
                      </Button>
                    }
                    title="Delete this poll?"
                    body={`“${row.question}” and its votes are removed here and in Discord. This cannot be undone.`}
                    confirm="Delete poll"
                    onConfirm={() => remove(String(row.id)).unwrap()}
                  />
                ),
              },
            ]}
          />
        ) : filtered ? (
          <EmptyState
            title="No polls match"
            action={
              <Button variant="secondary" onClick={() => update({ by: null, server: null, q: null, page: null })}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState title="No polls yet" action={create}>
            Ask a question in a channel and watch the votes come in.
          </EmptyState>
        )}
      </div>
      <Pager page={query.page} pages={data?.total_pages ?? 1} onPage={(page) => update({ page })} />
    </>
  );
}
