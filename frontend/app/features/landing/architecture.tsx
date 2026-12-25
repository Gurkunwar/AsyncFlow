const box = "rounded-xl border border-border bg-surface p-5";

function Wire({ label, both }: { label: string; both?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-2 text-[13px] text-muted-foreground lg:flex-col lg:px-1 lg:py-2 lg:text-center">
      <span className="lg:max-w-24">{label}</span>
      <svg viewBox="0 0 64 12" aria-hidden="true" className="h-3 w-16 shrink-0 rotate-90 stroke-muted-foreground max-lg:-mx-6 max-lg:my-8 lg:rotate-0" fill="none" strokeWidth="1.5">
        <path d="M2 6h60M57 1.5 62 6l-5 4.5" />
        {both && <path d="M7 1.5 2 6l5 4.5" />}
      </svg>
    </div>
  );
}

/** The running system: who talks to whom, and over what. */
export function Architecture() {
  return (
    <figure aria-label="System diagram: Discord and the web dashboard both talk to one Go program, which stores data in PostgreSQL and Redis.">
      <div className="grid items-center lg:grid-cols-[1fr_auto_1.5fr_auto_1fr]">
        <div className="grid gap-4">
          <div className={box}>
            <p className="font-semibold">Discord</p>
            <p className="mt-1 text-sm text-muted-foreground">Commands, buttons and votes</p>
          </div>
          <div className={box}>
            <p className="font-semibold">Web dashboard</p>
            <p className="mt-1 text-sm text-muted-foreground">React, served as static files</p>
          </div>
        </div>
        <Wire label="Gateway, REST, WebSocket" both />
        <div className="rounded-xl border-2 border-primary bg-surface p-5">
          <p className="font-semibold">One Go program</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 text-sm text-body">
            {["Bot handlers", "HTTP API", "Minute scheduler", "WebSocket hub", "Role sync", "Monthly summary"].map((part) => (
              <li key={part} className="border-t border-border/60 py-2">
                {part}
              </li>
            ))}
          </ul>
        </div>
        <Wire label="SQL and Redis" both />
        <div className="grid gap-4">
          <div className={box}>
            <p className="font-semibold">PostgreSQL</p>
            <p className="mt-1 text-sm text-muted-foreground">Standups, reports, polls, votes</p>
          </div>
          <div className={box}>
            <p className="font-semibold">Redis</p>
            <p className="mt-1 text-sm text-muted-foreground">Answers in progress, today’s thread</p>
          </div>
        </div>
      </div>
    </figure>
  );
}
