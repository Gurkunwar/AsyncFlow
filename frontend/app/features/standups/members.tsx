import { useState } from "react";
import { Button } from "@/components/button";
import { EmptyState, ErrorState, LoadingRows, panel, PanelHeader, SearchInput } from "@/components/page";
import { Person } from "@/components/person";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast-stack";
import type { Standup } from "@/lib/types";
import { api, errorText } from "@/store/api";

const PAGE = 50;

export function Members({ standup, canEdit }: { standup: Standup; canEdit: boolean }) {
  const { data: members = [], isLoading, isError, error, refetch } = api.useGuildMembersQuery(standup.guild_id);
  const [setMember, change] = api.useSetMemberMutation();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const enrolled = new Set(standup.participants?.map((person) => person.user_id));
  const found = members
    .filter((member) => member.username.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => Number(enrolled.has(b.id)) - Number(enrolled.has(a.id)));
  const busyId = change.isLoading ? change.originalArgs?.userId : undefined;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className={panel}>
        <PanelHeader title="People" aside={`${enrolled.size} of ${members.length} taking part`} />
        <div className="border-b border-border/60 p-4">
          <SearchInput label="Search server members" value={search} onSearch={setSearch} />
        </div>
        {isLoading ? (
          <LoadingRows what="server members" />
        ) : isError ? (
          <ErrorState error={error} what="the server members" onRetry={refetch} />
        ) : found.length ? (
          <ul>
            {found.slice(0, limit).map((member) => {
              const isIn = enrolled.has(member.id);
              return (
                <li key={member.id} className="flex items-center justify-between gap-4 border-t border-border/60 px-4 py-2.5 first:border-t-0">
                  <Person id={member.id} name={member.username} avatar={member.avatar} />
                  <Button
                    size="sm"
                    variant={isIn ? "ghost" : "secondary"}
                    className="w-20"
                    aria-label={isIn ? `Remove ${member.username}` : `Add ${member.username}`}
                    disabled={busyId === member.id}
                    onClick={() =>
                      setMember({ standupId: String(standup.ID), userId: member.id, enrolled: !isIn })
                        .unwrap()
                        .catch((reason) => toast(`${member.username} was not changed`, { type: "error", description: errorText(reason, "Try again.") }))
                    }
                  >
                    {isIn ? "Remove" : "Add"}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Nobody by that name" />
        )}
        {found.length > limit && (
          <div className="border-t border-border/60 p-4">
            <Button variant="secondary" size="sm" onClick={() => setLimit(limit + PAGE)}>
              Show more
            </Button>
          </div>
        )}
      </section>
      {canEdit && <RoleSync standup={standup} />}
    </div>
  );
}

function RoleSync({ standup }: { standup: Standup }) {
  const { data: roles = [] } = api.useGuildRolesQuery(standup.guild_id);
  const [updateStandup, { isLoading }] = api.useUpdateStandupMutation();
  const [role, setRole] = useState(standup.sync_role_id || "off");

  async function save() {
    try {
      await updateStandup({
        id: standup.ID,
        name: standup.name,
        time: standup.time,
        days: standup.Days,
        report_channel_id: standup.report_channel_id,
        questions: standup.questions ?? [],
        sync_role_id: role === "off" ? "" : role,
      }).unwrap();
      toast("Role saved", { type: "success" });
    } catch (error) {
      toast("Role not saved", { type: "error", description: errorText(error, "Try again.") });
    }
  }

  return (
    <section className={panel}>
      <PanelHeader title="Add people by role" />
      <div className="flex flex-col gap-4 p-4">
        <p className="text-sm text-muted-foreground">Everyone with this Discord role joins the standup when you save. Remove people by hand.</p>
        <Select
          label="Role"
          value={role}
          onValueChange={setRole}
          options={[{ value: "off", label: "Off" }, ...roles.map((item) => ({ value: item.id, label: `@${item.name}` }))]}
        />
        <Button disabled={isLoading || role === (standup.sync_role_id || "off")} onClick={save}>
          {isLoading ? "Saving…" : "Save role"}
        </Button>
      </div>
    </section>
  );
}
