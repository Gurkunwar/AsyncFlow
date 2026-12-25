import { type ReactNode, useState } from "react";
import { Button, buttonClass } from "@/components/button";
import { ErrorState, PageHeader, panel } from "@/components/page";
import { Skeleton } from "@/components/ui/skeleton";
import { COMMON_TIMEZONES, TimezonePicker } from "@/components/ui/timezone-picker";
import { toast } from "@/components/ui/toast-stack";
import { links } from "@/content/site";
import { appMeta } from "@/lib/meta";
import { inviteUrl } from "@/lib/oauth";
import { api, errorText } from "@/store/api";

export const meta = () => appMeta("Settings");

export default function Settings() {
  const { data, isError, error, refetch } = api.useSettingsQuery();
  return (
    <>
      <PageHeader title="Settings" />
      <div className={`${panel} divide-y divide-border`}>
        {isError ? (
          <ErrorState error={error} what="your timezone" onRetry={refetch} />
        ) : (
          <Row title="Your timezone" detail="The bot asks for your standup when the clock reaches the set time here. Until you change it, that is UTC.">
            {data ? <Timezone key={data.timezone} saved={data.timezone || "UTC"} /> : <Skeleton shape="block" height={44} />}
          </Row>
        )}
        <Row title="Add AsyncFlow to another server" detail="Run standups for a different team. You need permission to manage that server.">
          <a href={inviteUrl()} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "secondary" })}>
            Invite the bot
          </a>
        </Row>
        <Row title="Help and feedback" detail="Report a bug, ask for a feature or get help setting up in the support server.">
          <a href={links.support} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "secondary" })}>
            Join the support server
          </a>
        </Row>
        <Row title="Notifications" detail="Choosing which direct messages and emails you get is planned, not built yet." />
      </div>
    </>
  );
}

function Row({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return (
    <section className="grid items-center gap-x-10 gap-y-4 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 max-w-[34rem] text-sm leading-relaxed text-muted-foreground">{detail}</p>
      </div>
      {children && <div className="min-w-0 md:justify-self-end">{children}</div>}
    </section>
  );
}

function Timezone({ saved }: { saved: string }) {
  const [zone, setZone] = useState(saved);
  const [update, { isLoading }] = api.useUpdateSettingsMutation();
  const zones = COMMON_TIMEZONES.some((entry) => entry.iana === saved)
    ? COMMON_TIMEZONES
    : [{ iana: saved, city: saved.split("/").at(-1)!.replaceAll("_", " "), region: saved.split("/")[0]! }, ...COMMON_TIMEZONES];

  async function save() {
    try {
      await update({ timezone: zone }).unwrap();
      toast("Timezone saved", { type: "success" });
    } catch (error) {
      toast("Timezone not saved", { type: "error", description: errorText(error, "Try again.") });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <TimezonePicker label="Your timezone" zones={zones} value={zone} onChange={setZone} />
      <Button disabled={isLoading || zone === saved} onClick={save}>
        {isLoading ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}
