import { NumberRoll } from "@/components/ui/number-roll";
import { Skeleton } from "@/components/ui/skeleton";
import { plural } from "@/lib/format";

type Series = "standup" | "poll";
const fill: Record<Series, string> = { standup: "bg-standup", poll: "bg-poll" };

/** Seven days, one bar each. Every bar carries its number, so there is no axis to read across to. */
export function WeekBars({ counts, unit, series }: { counts: number[]; unit: string; series: Series }) {
  const max = Math.max(1, ...counts);
  const today = new Date();
  return (
    <ol className="flex h-44 items-stretch gap-1 px-4 pt-5 pb-3">
      {counts.map((count, i) => {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (counts.length - 1 - i));
        const name = day.toLocaleDateString("en", { weekday: "long" });
        return (
          <li key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-md px-1 pt-1 hover:bg-hover" title={`${name}: ${plural(count, unit)}`}>
            <span className="sr-only">
              {name}: {plural(count, unit)}
            </span>
            <span aria-hidden="true" className="flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`text-sm tabular-nums ${count ? "font-semibold" : "text-muted-foreground"}`}>{count}</span>
              <span className={`w-full max-w-6 origin-bottom animate-grow-y rounded-t-[4px] ${count ? fill[series] : "bg-border"}`} style={{ height: count ? `${(count / max) * 78}%` : 2, animationDelay: `${i * 40}ms` }} />
            </span>
            <span aria-hidden="true" className="text-[13px] text-muted-foreground">
              {i === counts.length - 1 ? "Today" : name.slice(0, 3)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Ranked names with thin bars, so long names stay readable. */
export function RankedBars({ rows, unit, series }: { rows: { label: string; count: number }[]; unit: string; series: Series }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ol className="flex flex-col gap-3 p-4">
      {rows.map((row, i) => (
        <li key={row.label}>
          <div className="flex justify-between gap-4 text-sm">
            <span className="truncate" title={row.label}>
              {row.label}
            </span>
            <span className="shrink-0 text-muted-foreground tabular-nums">{plural(row.count, unit)}</span>
          </div>
          <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-hover">
            <div className={`h-full origin-left animate-grow-x rounded-full ${fill[series]}`} style={{ width: `${(row.count / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Figures({ items, loading }: { items: [label: string, value: string | number | undefined][]; loading: boolean }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end gap-1 bg-surface p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-bold tracking-tight tabular-nums">
            {loading ? <Skeleton width={56} height={24} /> : typeof value === "number" ? <NumberRoll value={value} from={0} locales="en" /> : value || "None yet"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
