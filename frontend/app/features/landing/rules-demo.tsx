import { useState } from "react";
import { Channel, Message } from "@/components/discord";
import { rules } from "@/content/landing";
import { standupTemplates, WEEKDAYS } from "@/content/templates";
import { useToday } from "@/lib/use-today";
import { Segments } from "./segments";

const templates = standupTemplates.filter((template) => template.id !== "custom");

function nextDay(days: string[], date: Date) {
  // getDay() is what "yesterday" is to WEEKDAYS: Sunday is 0 there and Monday is 0 here.
  for (let i = 0; i < 7; i++) {
    const day = WEEKDAYS[(date.getDay() + i) % 7]!;
    if (days.includes(day)) return i === 0 ? "tomorrow" : `on ${day}`;
  }
}

/** Choose a template and days, and see the message that comes out. */
export function RulesDemo() {
  const date = useToday();
  const [id, setId] = useState(templates[0]!.id);
  const [days, setDays] = useState(WEEKDAYS.slice(0, 5));
  const template = templates.find((item) => item.id === id)!;
  const next = nextDay(days, date);

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex flex-col gap-4 border-b border-seam bg-surface p-4">
        <Segments
          name="rules-template"
          label="Template"
          value={id}
          onChange={setId}
          options={templates.map((item) => ({ value: item.id, label: rules.shortNames[item.id as keyof typeof rules.shortNames] }))}
        />
        <fieldset className="flex gap-1.5">
          <legend className="sr-only">Days</legend>
          {WEEKDAYS.map((day) => (
            <label
              key={day}
              className="flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-md border border-border text-sm font-semibold text-muted-foreground transition-[color,background-color,border-color,transform] duration-150 select-none hover:border-muted-foreground active:scale-95 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring pointer-coarse:h-11"
            >
              <input
                type="checkbox"
                aria-label={day}
                checked={days.includes(day)}
                onChange={() => setDays(days.includes(day) ? days.filter((other) => other !== day) : [...days, day])}
                className="sr-only"
              />
              <span aria-hidden="true">
                {day[0]}
                <span className="max-sm:hidden">{day.slice(1, 3)}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <Channel name="@ AsyncFlow" detail={next ? `Asks ${next} at 9:00 AM` : "Never asks"}>
        <Message from="AsyncFlow" time="9:00 AM">
          <p>
            It’s time for your <strong className="font-semibold text-foreground">Engineering</strong> standup. Ready to submit?
          </p>
          <ol key={id} className="mt-3 flex min-h-[8.5rem] flex-col gap-2">
            {template.questions.map((question, i) => (
              <li key={question} className="animate-rise rounded-sm border-l-4 border-primary bg-surface px-3 py-2 text-sm" style={{ animationDelay: `${i * 70}ms` }}>
                {question}
              </li>
            ))}
          </ol>
        </Message>
      </Channel>
    </div>
  );
}
