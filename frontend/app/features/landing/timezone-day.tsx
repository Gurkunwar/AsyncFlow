import { type CSSProperties, useId, useState } from "react";
import { timezones } from "@/content/landing";
import { formatTime } from "@/lib/format";
import { offsetHours, promptHourUtc } from "@/lib/timezones";
import { useToday } from "@/lib/use-today";
import { Segments } from "./segments";

const HOURS = [0, 6, 12, 18, 24];
const percent = (hour: number) => `${(hour / 24) * 100}%`;
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
const MEETING_ZONE = "America/New_York";

/** One UTC day. Each row is lit by that city's own daylight and marks when the person there is asked. */
export function TimezoneDay() {
  const id = useId();
  const date = useToday();
  const [time, setTime] = useState(9);
  const [mode, setMode] = useState<"async" | "meeting">("async");

  const rows = timezones.cities.map(({ name, zone }) => {
    const at = promptHourUtc(mode === "meeting" ? MEETING_ZONE : zone, time, date);
    const offset = (offsetHours(zone, date) + 24) % 24;
    const local = (at + offset) % 24;
    return { name, at, offset, local, asleep: local >= 22 || local < 6 };
  });
  const woken = rows.filter((row) => row.asleep).map((row) => row.name);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Segments
          name={`${id}-mode`}
          label="How the team meets"
          value={mode}
          onChange={setMode}
          options={[
            { value: "meeting", label: "One meeting for all" },
            { value: "async", label: "AsyncFlow" },
          ]}
        />
        <div className="flex min-w-0 flex-1 basis-80 items-center gap-x-4">
          <label htmlFor={id} className="shrink-0 font-semibold">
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
            style={{ "--fill": percent(time) } as CSSProperties}
            className="range h-11 w-full max-w-80 min-w-0"
          />
          <output htmlFor={id} className="w-20 shrink-0 text-lg font-semibold tabular-nums">
            {formatTime(clock(time))}
          </output>
        </div>
      </div>

      <ul className="mt-6 flex flex-col">
        {rows.map(({ name, at, offset, local, asleep }) => (
          <li key={name} className="grid grid-cols-[1fr_auto] items-center gap-x-6 border-t border-border/60 py-3 md:grid-cols-[9rem_minmax(0,1fr)_11rem]">
            <span className="font-semibold">{name}</span>
            <span className="text-right tabular-nums md:order-3">
              <span className={`text-lg font-semibold transition-colors duration-300 ${asleep ? "text-danger-text" : ""}`}>{formatTime(clock(local))}</span>
              <span className="ml-3 text-sm text-muted-foreground">{clock(at)} UTC</span>
            </span>
            <span aria-hidden="true" className="relative col-span-2 mt-2.5 block h-9 md:order-2 md:col-span-1 md:mt-0">
              <span className="absolute inset-0 overflow-hidden rounded-md">
                {/* Two of this city's days in a row, slid so its midnight falls at the right UTC hour. */}
                <span className="daylight absolute inset-y-0 left-0 w-[200%]" style={{ transform: `translateX(-${(offset / 24) * 50}%)` }} />
              </span>
              <span className="absolute -inset-x-2 inset-y-0 overflow-x-clip px-2">
                <span className="block h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(${percent(at)})` }}>
                  <span
                    className={`absolute -inset-y-1 left-0 w-2 -translate-x-1/2 rounded-full ring-3 ring-canvas transition-colors duration-300 ${asleep ? "bg-danger-text" : "bg-foreground"}`}
                  />
                </span>
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="hidden grid-cols-[9rem_minmax(0,1fr)_11rem] gap-x-6 text-[13px] text-muted-foreground tabular-nums md:grid">
        <span />
        <span className="flex justify-between">
          {HOURS.map((hour) => (
            <span key={hour}>{clock(hour)}</span>
          ))}
        </span>
        <span className="text-right">UTC</span>
      </div>

      <p aria-live="polite" className="mt-5 text-lg">
        {mode === "async"
          ? `Everyone is asked at ${formatTime(clock(time))}, five different moments.`
          : woken.length
            ? `Set for New York. ${new Intl.ListFormat("en").format(woken)} should be asleep.`
            : "Set for New York. Nobody has to wake up, this time."}
      </p>
    </div>
  );
}
