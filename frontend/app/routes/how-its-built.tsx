import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { SiteLayout } from "@/components/site";
import * as copy from "@/content/how-its-built";
import { links } from "@/content/site";
import { Architecture } from "@/features/landing/architecture";
import { TimezoneDay } from "@/features/landing/timezone-day";
import { pageMeta } from "@/lib/meta";

export const meta = () =>
  pageMeta({
    title: "How AsyncFlow is built: Go, Discord and timezones",
    description:
      "The three hard parts of a Discord standup bot: timezone scheduling, Discord’s three second reply limit and live updates, with the code and the trade-offs.",
    path: "/how-its-built",
  });

const h2 = "text-[clamp(1.875rem,3.2vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.025em]";

function ProblemSection({ problem, children }: { problem: copy.Problem; children?: ReactNode }) {
  return (
    <section id={problem.id} className="scroll-mt-8 border-t border-border pt-12">
      <h2 className={h2}>{problem.title}</h2>
      <div className="mt-6 grid gap-x-16 gap-y-8 lg:grid-cols-2">
        <div className="flex max-w-[34rem] flex-col gap-4 text-lg leading-relaxed text-body">
          {problem.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p>{problem.decision}</p>
        </div>
        <figure className="min-w-0 self-start">
          <figcaption className="mb-2 text-sm">
            <a href={problem.code.href} className="font-mono text-brand-text underline underline-offset-4">
              {problem.code.file}
            </a>{" "}
            <span className="text-muted-foreground">shortened</span>
          </figcaption>
          <pre tabIndex={0} className="overflow-x-auto rounded-xl bg-band p-5 text-[14px] leading-relaxed text-body">
            <code>{problem.code.text}</code>
          </pre>
        </figure>
      </div>
      {children && <div className="mt-12">{children}</div>}
    </section>
  );
}

export default function HowItsBuilt() {
  return (
    <SiteLayout>
      <article className="mx-auto flex max-w-[1240px] flex-col gap-24 px-4 py-16 sm:px-6 lg:py-24">
        <header>
          <h1 className="max-w-[16ch] text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">{copy.intro.title}</h1>
          <p className="mt-6 max-w-[38rem] text-xl leading-relaxed text-muted-foreground">{copy.intro.lead}</p>
          <div className="mt-14">
            <Architecture />
          </div>
        </header>

        <ProblemSection problem={copy.timezoneProblem}>
          <h3 className="mb-4 text-lg font-semibold">Move the standup and watch the prompts move</h3>
          <TimezoneDay />
        </ProblemSection>

        <ProblemSection problem={copy.replyProblem}>
          <h3 className="text-lg font-semibold">{copy.replyTimeline.title}</h3>
          <div className="mt-4 grid gap-8 md:grid-cols-[3fr_4fr]">
            {[
              { label: "Inside the three seconds", steps: copy.replyTimeline.now, bar: "bg-primary" },
              { label: "In the background", steps: copy.replyTimeline.later, bar: "bg-border" },
            ].map(({ label, steps, bar }) => (
              <div key={label}>
                <div className={`h-1.5 rounded-full ${bar}`} />
                <p className="mt-3 text-muted-foreground">{label}</p>
                <ol className="mt-2 list-inside list-decimal leading-loose text-body marker:text-muted-foreground">
                  {steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </ProblemSection>

        <ProblemSection problem={copy.liveProblem} />

        <section id="trade-offs" className="scroll-mt-8 border-t border-border pt-12">
          <h2 className={h2}>{copy.tradeOffs.title}</h2>
          <table className="mt-8 w-full text-left max-md:block">
            <thead className="text-sm text-muted-foreground max-md:sr-only">
              <tr>
                <th scope="col" className="pb-3 font-semibold">Choice</th>
                <th scope="col" className="pb-3 font-semibold">Why</th>
                <th scope="col" className="pb-3 font-semibold">Cost</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {copy.tradeOffs.rows.map((row) => (
                <tr key={row.choice} className="border-t border-border/60 align-top max-md:block max-md:py-4">
                  <th scope="row" className="py-4 pr-8 font-semibold max-md:block max-md:py-0 md:w-1/3">{row.choice}</th>
                  <td className="py-4 pr-8 text-muted-foreground max-md:block max-md:py-1 md:w-1/3">{row.why}</td>
                  <td className="py-4 text-body max-md:block max-md:py-0 md:w-1/3">{row.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="grid gap-x-16 gap-y-8 border-t border-border pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className={h2}>{copy.stack.title}</h2>
            <a href={links.repo} className={`${buttonClass({ size: "lg" })} mt-8`}>
              Read the code on GitHub
            </a>
          </div>
          <dl className="lg:col-span-8">
            {copy.stack.items.map(([part, tools]) => (
              <div key={part} className="grid gap-x-8 border-b border-border/60 py-4 first:pt-0 sm:grid-cols-[9rem_1fr]">
                <dt className="font-semibold">{part}</dt>
                <dd className="text-muted-foreground">{tools}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </SiteLayout>
  );
}
