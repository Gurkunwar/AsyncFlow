import { useId, useState, useSyncExternalStore } from "react";
import { timezones } from "@/content/landing";
import { formatTime } from "@/lib/format";
import { promptHourUtc } from "@/lib/timezones";

const HOURS = [0, 6, 12, 18, 24];
const percent = (hour: number) => `${(hour / 24) * 100}%`;
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;

// The prerendered page and the browser must agree, so "today" only starts after hydration.
const PRERENDER_DATE = new Date("2026-01-15T00:00:00Z");
const noSubscription = () => () => {};

/** One UTC day. Each row marks the minute the scheduler sends that person's prompt. */
export function TimezoneDay() {
  const id = useId();
  const [time, setTime] = useState(9);
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const date = hydrated ? new Date() : PRERENDER_DATE;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label htmlFor={id} className="font-semibold">
          Standup time
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={23.5}
          step={0.5}
          value={time}
          onChange={(event) => setTime(Number(event.target.value))}
          aria-valuetext={formatTime(clock(time))}
          className="h-11 w-full max-w-80 cursor-pointer accent-standup"
        />
        <output htmlFor={id} className="text-lg font-semibold tabular-nums">
          {formatTime(clock(time))}
        </output>
      </div>

      <div className="mt-6">
        <ul className="-mx-1 flex flex-col overflow-x-clip px-1">
          {timezones.cities.map(({ name, zone }) => {
            const at = promptHourUtc(zone, time, date);
            return (
              <li
                key={zone}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 border-t border-border/60 py-3 md:grid-cols-[9rem_minmax(0,1fr)_6rem]"
              >
                <span className="font-semibold">{name}</span>
                <span className="text-right text-muted-foreground tabular-nums md:order-3">{clock(at)} UTC</span>
                <span aria-hidden="true" className="relative col-span-2 mt-2.5 block h-7 rounded-sm bg-surface md:order-2 md:col-span-1 md:mt-0">
                  {HOURS.slice(1, -1).map((hour) => (
                    <span key={hour} className="absolute inset-y-0 w-px bg-border/60" style={{ left: percent(hour) }} />
                  ))}
                  <span
                    className="absolute inset-0 transition-transform duration-200 ease-out"
                    style={{ transform: `translateX(${percent(at)})` }}
                  >
                    <span className="absolute inset-y-0 left-0 w-1.5 -translate-x-1/2 rounded-full bg-standup" />
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <div aria-hidden="true" className="hidden grid-cols-[9rem_minmax(0,1fr)_6rem] gap-x-6 text-[13px] text-muted-foreground tabular-nums md:grid">
          <span />
          <span className="relative h-5">
            {HOURS.map((hour) => (
              <span
                key={hour}
                className={`absolute ${hour === 0 ? "" : hour === 24 ? "-translate-x-full" : "-translate-x-1/2"}`}
                style={{ left: percent(hour) }}
              >
                {clock(hour)}
              </span>
            ))}
          </span>
          <span />
        </div>
      </div>
    </div>
  );
}
