import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { daylightShift, mapPosition, WorldMap } from "@/components/world-map";
import { hero } from "@/content/landing";
import { formatTime } from "@/lib/format";
import { offsetHours, promptHourUtc } from "@/lib/timezones";
import { useToday } from "@/lib/use-today";

const noSubscription = () => () => {};
const HOURS_PER_SECOND = 1.6;
/** The clock waits while somebody types, so there is time to see it happen. */
const TYPING_MS = 1300;
const ANSWERS_AFTER = 0.5;
/** Three people have answered and New York is next: something to see at once, and something about to happen. */
const FIRST_HOUR = 13;

const clock = (hour: number) => {
  const minutes = Math.floor((((hour % 24) + 24) % 24) * 12) * 5;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

/** One UTC day for a team on five clocks. The bot asks each person when their own reaches 9:00. */
export function WorldDay() {
  const date = useToday();
  const team = useMemo(
    () =>
      hero.team
        .map((person) => ({ ...person, offset: offsetHours(person.zone, date), asks: promptHourUtc(person.zone, 9, date) }))
        .sort((a, b) => a.asks - b.asks),
    [date],
  );
  const stageAt = useCallback(
    (hour: number) => ({
      asked: team.filter((person) => person.asks <= hour).length,
      answered: team.filter((person) => person.asks + ANSWERS_AFTER <= hour).length,
    }),
    [team],
  );

  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const hour = useRef(FIRST_HOUR);
  const [stage, setStage] = useState(() => stageAt(FIRST_HOUR));
  const reduced = useSyncExternalStore(noSubscription, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => true);
  const [chosen, setPlaying] = useState<boolean>();
  const playing = chosen ?? !reduced;

  /** Moves everything that changes with the clock. React only hears about it when somebody is asked or answers. */
  const show = useCallback(
    (next: number) => {
      hour.current = next;
      const box = root.current;
      if (!box) return;
      box.style.setProperty("--daylight", daylightShift(next));
      box.style.setProperty("--fill", `${(next / 24) * 100}%`);
      for (const label of box.querySelectorAll<HTMLElement>("[data-offset]")) {
        const time = clock(next + Number(label.dataset.offset));
        const parts = label.dataset.utc ? [time, "UTC"] : formatTime(time).split(" ");
        for (const [i, part] of parts.entries()) if (label.children[i]!.textContent !== part) label.children[i]!.textContent = part;
      }
      if (slider.current) {
        slider.current.value = String(next);
        slider.current.setAttribute("aria-valuetext", `${clock(next)} UTC`);
      }
      setStage((old) => {
        const now = stageAt(next);
        return now.asked === old.asked && now.answered === old.answered ? old : now;
      });
    },
    [stageAt],
  );

  useEffect(() => {
    show(hour.current);
  }, [show]);

  useEffect(() => {
    if (!playing || !root.current) return;
    let frame = 0;
    let last = 0;
    let waitUntil = 0;
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const passed = Math.min(now - (last || now), 100);
      last = now;
      if (now < waitUntil) return;
      const from = hour.current;
      let next = from + (passed / 1000) * HOURS_PER_SECOND;
      if (next >= 24) next = 0;
      const typing = team.find((person) => person.asks + 0.2 > from && person.asks + 0.2 <= next);
      if (typing) waitUntil = now + TYPING_MS;
      show(next);
    };
    // Nobody is watching when it is off screen.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(step);
    });
    watcher.observe(root.current);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing, show, team]);

  const reports = team.slice(0, stage.answered);

  return (
    <div
      ref={root}
      role="group"
      aria-label="A day for a team of five in five cities"
      style={{ "--fill": `${(FIRST_HOUR / 24) * 100}%` } as CSSProperties}
      className="relative mx-auto max-w-[max(62.5rem,calc((100svh-17rem)*2.3))]"
    >
      <WorldMap date={date} hourUtc={FIRST_HOUR}>
        <ul>
          {team.map((person, i) => {
            const state = i < stage.answered ? "answered" : i < stage.asked ? "typing" : "later";
            return (
              <li key={person.name} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={mapPosition(person.lat, person.lon)}>
                <span className="sr-only">
                  {person.name} in {person.city} is asked at {clock(person.asks)} UTC, which is 9:00 AM there.
                </span>
                <span aria-hidden="true" className="relative">
                  {state === "typing" && <span className="absolute inset-0 animate-ping-once rounded-full bg-primary" />}
                  <span
                    className={`relative flex size-7 items-center justify-center rounded-full text-[13px] font-semibold text-canvas transition-[filter,scale] duration-300 sm:size-10 sm:text-base ${person.color} ${
                      state === "later" ? "scale-85 unasked" : state === "typing" ? "scale-110" : ""
                    }`}
                  >
                    {person.name[0]}
                  </span>
                  {state === "answered" && (
                    <span className="absolute -right-1 -bottom-1 flex size-4 animate-pop items-center justify-center rounded-full bg-success-text text-canvas ring-2 ring-canvas sm:size-[18px]">
                      <svg viewBox="0 0 24 24" className="size-3 fill-none stroke-current" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                  )}
                  {state === "typing" && (
                    <span className="absolute bottom-full left-1/2 mb-1.5 flex h-6 -translate-x-1/2 animate-pop items-center gap-1 rounded-full bg-primary px-2.5">
                      {[0, 150, 300].map((delay) => (
                        <span key={delay} className="size-1.5 animate-typing rounded-full bg-primary-foreground" style={{ animationDelay: `${delay}ms` }} />
                      ))}
                    </span>
                  )}
                </span>
                <span aria-hidden="true" className="mt-1 rounded-sm bg-canvas/85 px-1.5 py-0.5 text-center text-[11px] leading-tight whitespace-nowrap sm:text-[13px]">
                  <span className="hidden font-semibold text-foreground @4xl:inline">{person.city} </span>
                  <span data-offset={person.offset} className="text-body tabular-nums">
                    <span>{formatTime(clock(FIRST_HOUR + person.offset)).split(" ")[0]}</span>{" "}
                    <span className="hidden @xl:inline">{formatTime(clock(FIRST_HOUR + person.offset)).split(" ")[1]}</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </WorldMap>

      <div aria-hidden="true" className="overflow-hidden rounded-xl border border-border bg-raised max-lg:mt-4 lg:absolute lg:bottom-0 lg:left-0 lg:w-[19.5rem]">
        <p className="flex h-10 items-center justify-between border-b border-seam px-3.5 text-sm font-semibold">
          # daily-standup
          <span className="font-normal text-muted-foreground tabular-nums">
            {reports.length} of {team.length} in
          </span>
        </p>
        <ol className="flex h-[13.25rem] flex-col lg:max-xl:h-[11.25rem] justify-end gap-2 overflow-hidden p-3">
          {reports.length === 0 && <li className="m-auto text-sm text-muted-foreground">A new day starts</li>}
          {reports.map((person) => (
            <li key={person.name} className="animate-rise rounded-sm border-l-4 border-primary bg-surface px-3 py-2 text-sm">
              <p className="flex justify-between gap-3">
                <span className="font-semibold">{person.name}</span>
                <span className="text-[13px] text-muted-foreground">9:00 AM in {person.city}</span>
              </p>
              <p className="mt-0.5 truncate text-body">{person.answer}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-border bg-raised py-1 pr-4 pl-1 max-lg:mt-3 lg:absolute lg:right-0 lg:bottom-0 lg:w-[calc(100%-20.5rem)]">
        <button
          type="button"
          aria-label={playing ? "Pause the day" : "Play the day"}
          onClick={() => setPlaying(!playing)}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-[background-color,transform] duration-150 hover:bg-hover active:scale-95 pointer-coarse:size-11"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
            <path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
          </svg>
        </button>
        <span className="relative min-w-0 flex-1">
          {team.map((person) => (
            <span
              key={person.name}
              aria-hidden="true"
              className={`absolute top-1 size-2 -translate-x-1/2 rounded-full ${person.color}`}
              style={{ left: `calc(10px + (100% - 20px) * ${person.asks / 24})` }}
            />
          ))}
          <input
            ref={slider}
            type="range"
            aria-label="Time of day"
            min={0}
            max={23.95}
            step={0.05}
            defaultValue={FIRST_HOUR}
            aria-valuetext={`${clock(FIRST_HOUR)} UTC`}
            onInput={(event) => {
              setPlaying(false);
              show(Number(event.currentTarget.value));
            }}
            className="range h-10 w-full pointer-coarse:h-11"
          />
        </span>
        <span aria-hidden="true" data-offset={0} data-utc="1" className="shrink-0 text-right font-semibold tabular-nums">
          <span>{clock(FIRST_HOUR)}</span> <span>UTC</span>
        </span>
      </div>
    </div>
  );
}
