import { useNavigate } from "react-router";
import type { Route } from "./+types/standup";
import { Button } from "@/components/button";
import { ConfirmButton, ErrorState, LoadingRows, PageHeader, panel } from "@/components/page";
import { Tabs } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast-stack";
import { StandupReports } from "@/features/history/standup-reports";
import { Analytics } from "@/features/standups/analytics";
import { Members } from "@/features/standups/members";
import { StandupForm } from "@/features/standups/standup-form";
import { formatTime } from "@/lib/format";
import { appMeta } from "@/lib/meta";
import { getUser } from "@/lib/session";
import type { Standup } from "@/lib/types";
import { useQueryState } from "@/lib/use-query-state";
import { api, errorText } from "@/store/api";

export const meta = () => appMeta("Standup");

export default function StandupPage({ params }: Route.ComponentProps) {
  const [query, update] = useQueryState();
  const { data: standup, isLoading, error, refetch } = api.useStandupQuery(params.id);
  const { data: guilds } = api.useGuildsQuery();
  const back = { to: "/standups", label: "Standups" };

  if (!standup) {
    return (
      <>
        <PageHeader title="Standup" back={back} />
        <div className={panel}>{isLoading ? <LoadingRows what="the standup" /> : <ErrorState error={error} what="this standup" onRetry={refetch} />}</div>
      </>
    );
  }

  // Server admins can look and manage people. Only the creator can change or measure it.
  const isCreator = standup.manager_id === getUser()?.id;
  const tabs = [
    { value: "members", label: "Members" },
    ...(isCreator
      ? [
          { value: "settings", label: "Settings" },
          { value: "analytics", label: "Analytics" },
        ]
      : []),
    { value: "reports", label: "Reports" },
  ];
  const tab = tabs.find((item) => item.value === query.get("tab"))?.value ?? "members";
  const server = guilds?.find((guild) => guild.id === standup.guild_id)?.name;

  return (
    <>
      <PageHeader title={standup.name} back={back} detail={`Asks at ${formatTime(standup.time || "09:00")}${server ? ` in ${server}` : ""}`} />
      <Tabs
        className="mb-6"
        label="Standup sections"
        value={tab}
        items={tabs}
        onValueChange={(next) => update({ ...Object.fromEntries([...query.keys()].map((key) => [key, null])), tab: next === "members" ? null : next })}
      />
      {tab === "members" && <Members standup={standup} canEdit={isCreator} />}
      {tab === "settings" && <Settings standup={standup} />}
      {tab === "analytics" && <Analytics standupId={params.id} />}
      {tab === "reports" && <StandupReports standupId={params.id} />}
    </>
  );
}

function Settings({ standup }: { standup: Standup }) {
  const navigate = useNavigate();
  const [save] = api.useUpdateStandupMutation();
  const [remove] = api.useDeleteStandupMutation();
  const [test, { isLoading: testing }] = api.useTestStandupMutation();
  const id = String(standup.ID);

  return (
    <StandupForm
      standup={{
        name: standup.name,
        time: standup.time,
        days: standup.Days,
        guild_id: standup.guild_id,
        report_channel_id: standup.report_channel_id,
        questions: standup.questions ?? [],
      }}
      submitLabel="Save changes"
      onSubmit={async (input) => {
        await save({ ...input, id: standup.ID, sync_role_id: standup.sync_role_id }).unwrap();
        toast("Changes saved", { type: "success" });
      }}
      extraActions={
        <>
          <ConfirmButton
            trigger={
              <Button variant="danger" className="sm:mr-auto">
                Delete
              </Button>
            }
            title={`Delete ${standup.name}?`}
            body="The bot stops asking, and the reports can no longer be opened here. The team is told in the report channel."
            confirm="Delete standup"
            onConfirm={async () => {
              await remove(id).unwrap();
              navigate("/standups");
            }}
          />
          <Button
            variant="secondary"
            disabled={testing}
            onClick={() =>
              test(id)
                .unwrap()
                .then(() => toast("Test sent", { type: "success", description: "Check your Discord direct messages." }))
                .catch((error) => toast("Test not sent", { type: "error", description: errorText(error, "Is the bot online and in the server?") }))
            }
          >
            {testing ? "Sending…" : "Send me a test"}
          </Button>
        </>
      }
    />
  );
}
