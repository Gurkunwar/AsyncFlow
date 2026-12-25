import { Select } from "./ui/select";
import { Tabs } from "./ui/tabs";
import { SearchInput } from "./page";
import { useQueryState } from "@/lib/use-query-state";
import type { ListQuery } from "@/lib/types";
import { api } from "@/store/api";

/** The filters shared by the standup and poll lists, read from and written to the URL. */
export function useListQuery() {
  const [params, update] = useQueryState();
  const query: ListQuery = {
    filter: params.get("by") === "me" ? "me" : "all",
    page: Math.max(1, Number(params.get("page")) || 1),
    limit: 12,
    search: params.get("q") ?? "",
    guild_id: params.get("server") ?? "",
  };
  const filtered = query.filter === "me" || !!query.search || !!query.guild_id;
  return { query, filtered, update };
}

export function ListFilters({ noun, query, update }: { noun: string } & Pick<ReturnType<typeof useListQuery>, "query" | "update">) {
  const { data: guilds = [] } = api.useGuildsQuery();
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Tabs
        variant="pills"
        label={`Which ${noun} to show`}
        value={query.filter}
        onValueChange={(by) => update({ by: by === "me" ? "me" : null, page: null })}
        items={[
          { value: "all", label: "All" },
          { value: "me", label: "Created by me" },
        ]}
      />
      <Select
        label="Server"
        hideLabel
        className="w-full sm:w-52"
        value={query.guild_id || "all"}
        onValueChange={(server) => update({ server: server === "all" ? null : server, page: null })}
        options={[{ value: "all", label: "All servers" }, ...guilds.map((guild) => ({ value: guild.id, label: guild.name }))]}
      />
      <div className="w-full sm:ml-auto sm:w-64">
        <SearchInput label={`Search ${noun}`} value={query.search ?? ""} onSearch={(q) => update({ q, page: null })} />
      </div>
    </div>
  );
}
