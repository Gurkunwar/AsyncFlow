import type { ReactNode } from "react";

/** For the link that names a row: the whole row opens it. */
export const rowLink = "rounded-sm text-[15px] font-semibold after:absolute after:inset-0";

/** A table on wide screens. On phones each row becomes a block with its labels. */
export function DataTable<T extends { id: number | string }>({
  caption,
  columns,
  rows,
  busy,
}: {
  caption: string;
  columns: { label: string; hideLabel?: boolean; className?: string; cell: (row: T) => ReactNode }[];
  rows: T[];
  busy?: boolean;
}) {
  return (
    <table className={`w-full text-left text-sm transition-opacity duration-150 max-md:block ${busy ? "opacity-60" : ""}`} aria-busy={busy}>
      <caption className="sr-only">{caption}</caption>
      <thead className="text-muted-foreground max-md:sr-only">
        <tr>
          {columns.map((column) => (
            <th key={column.label} scope="col" className={`h-10 px-4 font-medium whitespace-nowrap ${column.className ?? ""}`}>
              {column.hideLabel ? <span className="sr-only">{column.label}</span> : column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="max-md:block">
        {rows.map((row) => (
          <tr key={row.id} className="relative border-t border-border/60 transition-colors duration-150 hover:bg-hover max-md:block max-md:py-3 max-md:first:border-t-0">
            {columns.map((column, i) => (
              <td
                key={column.label}
                className={`px-4 py-2.5 max-md:flex max-md:items-center max-md:justify-between max-md:gap-6 max-md:py-1 max-md:text-left! ${column.hideLabel ? "relative" : ""} ${column.className ?? ""}`}
              >
                {i > 0 && !column.hideLabel && <span className="shrink-0 text-muted-foreground md:hidden">{column.label}</span>}
                {column.cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
