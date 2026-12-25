import type { ReactNode } from "react";
import { Button } from "@/components/button";
import { inputClass, SearchInput } from "@/components/page";
import { useQueryState } from "@/lib/use-query-state";

export const PAGE_SIZE = 20;

/** History filters live in the URL. The API reads them as one search string, like "is:skipped date:2026-12-25". */
export function useHistoryFilters() {
  const [params, update] = useQueryState();
  const filters = {
    status: params.get("status") ?? "",
    member: params.get("member") ?? "",
    date: params.get("date") ?? "",
    text: params.get("q") ?? "",
  };
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = [
    filters.status && `is:${filters.status}`,
    filters.member && `user:${filters.member}`,
    filters.date && `date:${filters.date}`,
    filters.text,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    filters,
    page,
    search,
    set: (changes: Parameters<typeof update>[0]) => update({ page: null, ...changes }),
    clear: () => update({ status: null, member: null, date: null, q: null, page: null }),
  };
}

export function FilterRow({
  view,
  searchLabel,
  children,
  onExport,
}: {
  view: ReturnType<typeof useHistoryFilters>;
  searchLabel: string;
  children?: ReactNode;
  onExport?: () => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      {children}
      <input type="date" aria-label="Date" value={view.filters.date} onChange={(event) => view.set({ date: event.target.value })} className={`${inputClass} sm:w-40`} />
      <div className="w-full sm:w-56">
        <SearchInput label={searchLabel} value={view.filters.text} onSearch={(q) => view.set({ q })} />
      </div>
      <Button variant="secondary" className="sm:ml-auto" title="Exports the rows on this page" disabled={!onExport} onClick={onExport}>
        Export CSV
      </Button>
    </div>
  );
}
