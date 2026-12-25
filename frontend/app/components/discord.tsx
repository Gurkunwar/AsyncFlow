import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Discord's own message parts, used wherever a public page shows what the bot posts. */

export function Channel({ name, detail, children }: { name: ReactNode; detail?: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-raised">
      <div className="flex h-11 items-center gap-2 border-b border-seam px-4 text-sm font-semibold">
        <span className="truncate">{name}</span>
        {detail && <span className="ml-auto truncate text-[13px] font-normal text-muted-foreground">{detail}</span>}
      </div>
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </div>
  );
}

const AVATARS: Record<string, string> = { SarahP: "bg-chart-1", MikeT: "bg-chart-7", AlexDev: "bg-poll", You: "bg-standup" };

export function Message({ from, time, arriving, children }: { from: string; time: string; arriving?: boolean; children: ReactNode }) {
  const bot = from === "AsyncFlow";
  return (
    <div className={`flex gap-3 ${arriving ? "animate-rise" : ""}`}>
      {bot ? (
        <img src="/asyncflow-logo.svg" alt="" width={40} height={40} className="size-10 shrink-0 rounded-full" />
      ) : (
        <span
          aria-hidden="true"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full font-semibold text-canvas ${AVATARS[from]}`}
        >
          {from[0]}
        </span>
      )}
      <div className="min-w-0 flex-1 text-[15px] text-body">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="font-semibold text-foreground">{from}</span>
          {bot && <span className="rounded-sm bg-primary px-1 py-px text-[11px] font-semibold text-primary-foreground">Bot</span>}
          <span className="text-xs text-muted-foreground">{time}</span>
        </p>
        {children}
      </div>
    </div>
  );
}

/** A report always looks like this: the indigo bar is the product's signature. */
export function ReportEmbed({ title, name, questions, answers }: { title: string; name: string; questions: string[]; answers: string[] }) {
  return (
    <div className="mt-1.5 max-w-[32rem] rounded-sm border-l-4 border-primary bg-surface px-3.5 py-3 text-sm">
      <p className="font-semibold text-foreground">{title}</p>
      <p className="text-muted-foreground">
        Progress report from <strong className="font-semibold text-body">{name}</strong>
      </p>
      <dl className="mt-2.5 flex flex-col gap-2">
        {questions.map((question, i) => (
          <div key={question}>
            <dt className="text-[13px] font-semibold text-foreground">{question}</dt>
            <dd className="break-words">{answers[i]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DiscordButton({ tone = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "secondary" }) {
  const color = tone === "primary" ? "bg-primary text-primary-foreground hover:bg-brand-hover" : "bg-hover text-foreground hover:bg-border";
  return (
    <button
      type="button"
      className={`h-9 cursor-pointer rounded-sm px-4 text-sm font-semibold transition-[background-color,transform] duration-150 active:scale-[0.98] pointer-coarse:h-11 ${color}`}
      {...props}
    />
  );
}
