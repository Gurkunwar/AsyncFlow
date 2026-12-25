import { Link } from "react-router";
import { buttonClass } from "@/components/button";
import { DiscordIcon } from "@/components/logo";
import { SiteLayout } from "@/components/site";
import * as copy from "@/content/landing";
import { CommandBox } from "@/features/landing/command-box";
import { PollDemo } from "@/features/landing/poll-demo";
import { RulesDemo } from "@/features/landing/rules-demo";
import { StandupDemo } from "@/features/landing/standup-demo";
import { TimezoneDay } from "@/features/landing/timezone-day";
import { WorldDay } from "@/features/landing/world-day";
import { pageMeta } from "@/lib/meta";
import { inviteUrl } from "@/lib/oauth";

export const meta = () => [
  ...pageMeta({
    title: "AsyncFlow: Discord standup bot and team polls",
    description:
      "Automate your team’s daily standups, weekly retros and native polls. AsyncFlow lives directly in your Discord server and follows everyone’s own timezone.",
    path: "/",
  }),
  {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "AsyncFlow",
      operatingSystem: "Discord",
      applicationCategory: "BusinessApplication",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description: "A Discord bot to automate daily standups, asynchronous team updates, and native polls.",
      url: "https://www.asyncflow.space/",
    },
  },
];

const container = "mx-auto max-w-[1240px] px-4 sm:px-6";
const h2 = "text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em]";
const prose = "max-w-[34rem] text-lg leading-relaxed text-muted-foreground";

function Points({ items }: { items: string[][] }) {
  return (
    <dl className="mt-8">
      {items.map(([term, detail]) => (
        <div key={term} className="border-t border-border py-5">
          <dt className="text-lg font-semibold">{term}</dt>
          <dd className="mt-1 leading-relaxed text-muted-foreground">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Home() {
  return (
    <SiteLayout>
      <section className={`${container} pt-10 pb-16 lg:pt-12 lg:pb-14`}>
        <div className="relative z-10 grid gap-x-16 gap-y-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
          <h1 className="text-[clamp(2.75rem,5.4vw,4.3rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">
            {copy.hero.title.map((line) => (
              <span key={line} className="block lg:whitespace-nowrap">
                {line}{" "}
              </span>
            ))}
          </h1>
          <div>
            <p className="max-w-[26rem] text-lg leading-snug text-pretty text-muted-foreground">{copy.hero.lead}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={inviteUrl()} className={buttonClass({ size: "lg" })}>
                <DiscordIcon /> Add to Discord
              </a>
              <Link to="/how-its-built" className={buttonClass({ variant: "secondary", size: "lg" })}>
                See how it’s built
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-8 lg:mt-4">
          <WorldDay />
        </div>
      </section>

      <section className="border-y border-seam bg-band">
        <div className={`${container} reveal grid items-start gap-x-16 gap-y-10 py-20 lg:grid-cols-12 lg:py-28`}>
          <div className="lg:sticky lg:top-28 lg:col-span-5">
            <h2 className={h2}>{copy.routines.title}</h2>
            <p className={`${prose} mt-4`}>{copy.routines.body}</p>
            <Points items={copy.routines.points} />
          </div>
          <div className="min-w-0 lg:col-span-7">
            <StandupDemo />
          </div>
        </div>
      </section>

      <section className={`${container} reveal py-24 lg:py-32`}>
        <h2 className={h2}>{copy.timezones.title}</h2>
        <p className={`${prose} mt-4`}>{copy.timezones.body}</p>
        <div className="mt-10">
          <TimezoneDay />
        </div>
      </section>

      <section className={`${container} reveal grid items-center gap-x-16 gap-y-10 pb-24 lg:grid-cols-12 lg:pb-32`}>
        <div className="lg:order-2 lg:col-span-5">
          <h2 className={h2}>{copy.rules.title}</h2>
          <Points items={copy.rules.points} />
        </div>
        <div className="min-w-0 lg:col-span-7">
          <RulesDemo />
        </div>
      </section>

      <section className={`${container} reveal grid items-center gap-x-16 gap-y-10 pb-24 lg:grid-cols-12 lg:pb-32`}>
        <div className="lg:col-span-5">
          <h2 className={h2}>{copy.polls.title}</h2>
          <p className={`${prose} mt-4`}>{copy.polls.body}</p>
          <p className="mt-4 text-body">{copy.polls.note}</p>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <PollDemo />
        </div>
      </section>

      <section className="border-y border-seam bg-band pt-20 lg:pt-28">
        <div className={container}>
          <div className="grid gap-x-16 gap-y-4 lg:grid-cols-2 lg:items-end">
            <h2 className={h2}>{copy.dashboard.title}</h2>
            <p className={prose}>{copy.dashboard.body}</p>
          </div>
          <figure className="mt-12">
            <figcaption className="mb-3 text-sm text-muted-foreground">{copy.dashboard.caption}</figcaption>
            {/* Lazy, so the one that is hidden never loads. */}
            {["", "-light"].map((theme) => (
              <picture key={theme}>
                <source media="(max-width: 640px)" srcSet={`/screenshots/dashboard-mobile${theme}.webp`} width={780} height={1000} />
                <img
                  src={`/screenshots/dashboard${theme}.webp`}
                  alt="The AsyncFlow dashboard: a line for today with who has answered, who is late and who is asked next, above team totals, blockers and answers per day."
                  width={2400}
                  height={1400}
                  loading="lazy"
                  className={`h-auto w-full rounded-t-xl border border-b-0 border-border ${theme ? "block dark:hidden" : "hidden dark:block"}`}
                />
              </picture>
            ))}
          </figure>
        </div>
      </section>

      <section className={`${container} reveal grid items-center gap-x-16 gap-y-10 py-24 lg:grid-cols-12 lg:py-32`}>
        <div className="lg:col-span-5">
          <h2 className={h2}>{copy.chat.title}</h2>
          <p className={`${prose} mt-4`}>{copy.chat.body}</p>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <CommandBox />
        </div>
      </section>

      <section className={`${container} reveal pb-24 lg:pb-32`}>
        <h2 className={h2}>{copy.steps.title}</h2>
        <ol className="mt-10 grid gap-x-12 md:grid-cols-3">
          {copy.steps.items.map(([title, detail], i) => (
            <li key={title} className="border-t border-border py-6">
              <span className="text-lg font-semibold">
                <span className="mr-2.5 text-muted-foreground tabular-nums">{i + 1}</span>
                {title}
              </span>
              <p className="mt-1.5 text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className={`${container} flex flex-col gap-8 py-16 md:flex-row md:items-center lg:py-20`}>
          <div className="mr-auto">
            <h2 className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] font-extrabold tracking-[-0.03em]">{copy.closing.title}</h2>
            <p className="mt-3 text-lg">{copy.closing.body}</p>
          </div>
          <a
            href={inviteUrl()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-canvas px-6 font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-band active:scale-[0.98]"
          >
            <DiscordIcon /> Add to Discord
          </a>
        </div>
      </section>
    </SiteLayout>
  );
}
