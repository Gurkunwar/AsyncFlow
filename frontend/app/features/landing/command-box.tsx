import { useState } from "react";
import { commands } from "@/content/commands";

/** Discord's own way in: type a slash and the list narrows. */
export function CommandBox() {
  const [text, setText] = useState("");
  const query = text.trim().toLowerCase().replace(/^\//, "");
  const groups = commands
    .map(({ group, items }) => ({ group, items: items.filter(([name, does]) => `${name} ${does}`.toLowerCase().includes(query)) }))
    .filter(({ items }) => items.length);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-raised">
      <div tabIndex={0} role="region" aria-label="Slash commands" className="h-[25rem] overflow-y-auto overscroll-contain p-2 focus-visible:-outline-offset-2">
        {groups.map(({ group, items }) => (
          <div key={group}>
            <h3 className="px-3 pt-3 pb-1 text-sm font-semibold text-muted-foreground">{group}</h3>
            <dl>
              {items.map(([name, does]) => (
                <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-md px-3 py-2 transition-colors duration-100 hover:bg-hover">
                  <dt className="font-mono text-[15px] text-foreground">{name}</dt>
                  <dd className="text-sm text-muted-foreground">{does}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        {!groups.length && <p className="px-3 py-3 text-muted-foreground">No command does that yet.</p>}
      </div>
      <div className="border-t border-canvas p-3">
        <input
          type="text"
          aria-label="Find a command"
          placeholder="/ find a command"
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-11 w-full rounded-md border border-muted-foreground/70 bg-hover px-4 text-base text-foreground placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}
