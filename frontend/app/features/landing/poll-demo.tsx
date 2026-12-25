import { useState } from "react";
import { Channel, Message } from "@/components/discord";
import { polls } from "@/content/landing";
import { plural } from "@/lib/format";

/** A native Discord poll. Like the real one, results show once you have voted. */
export function PollDemo() {
  const [choice, setChoice] = useState<number | null>(null);
  const counts = polls.options.map((option, i) => option.votes + (choice === i ? 1 : 0));
  const total = counts.reduce((sum, count) => sum + count, 0);

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <Channel name="# team-decisions">
        <Message from="AsyncFlow" time="Today at 10:30 AM">
          <fieldset className="mt-1.5 rounded-lg border border-border bg-surface p-4">
            <legend className="sr-only">{polls.question}</legend>
            <p aria-hidden="true" className="text-base font-semibold text-foreground">
              {polls.question}
            </p>
            <p className="text-[13px] text-muted-foreground">Select one answer</p>
            <div className="mt-3 flex flex-col gap-2">
              {polls.options.map((option, i) => {
                const share = Math.round((counts[i]! / total) * 100);
                return (
                  <label
                    key={option.label}
                    className={`relative flex min-h-12 cursor-pointer items-center gap-3 overflow-hidden rounded-md border px-3.5 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                      choice === i ? "border-primary" : "border-border hover:border-muted-foreground"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 origin-left transition-transform duration-700 ease-out ${choice === i ? "bg-primary/35" : "bg-hover"}`}
                      style={{ transform: `scaleX(${choice === null ? 0 : share / 100})` }}
                    />
                    <span className="relative mr-auto font-semibold text-foreground">{option.label}</span>
                    {choice !== null && (
                      <span className="relative text-sm tabular-nums">
                        <span className="text-muted-foreground">{plural(counts[i]!, "vote")}</span>
                        <strong className="ml-3 font-semibold text-foreground">{share}%</strong>
                      </span>
                    )}
                    <input
                      type="radio"
                      name="poll-demo"
                      checked={choice === i}
                      onChange={() => setChoice(i)}
                      className="relative size-4 accent-primary"
                    />
                  </label>
                );
              })}
            </div>
            <p className="mt-3 text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
              {plural(total, "vote")}, ends in 24 hours
              {choice !== null && (
                <button
                  type="button"
                  onClick={() => setChoice(null)}
                  className="ml-3 cursor-pointer rounded-sm text-brand-text underline underline-offset-4"
                >
                  Remove vote
                </button>
              )}
            </p>
          </fieldset>
        </Message>
      </Channel>
    </div>
  );
}
