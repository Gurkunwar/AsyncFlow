import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Channel, DiscordButton, Message, ReportEmbed } from "@/components/discord";
import { demo } from "@/content/landing";
import { findBlocker } from "@/lib/blockers";

type Stage = "prompt" | "skipped" | "done" | number;

/** The bot's real conversation: a direct message in, a thread post out. */
export function StandupDemo() {
  const [stage, setStage] = useState<Stage>("prompt");
  const [answers, setAnswers] = useState<string[]>(demo.suggestions);
  const field = useRef<HTMLTextAreaElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const asking = typeof stage === "number";
  const blocker = stage === "done" ? findBlocker(answers) : null;

  useEffect(() => {
    if (typeof stage === "number") field.current?.select();
    else if (stage !== "prompt") status.current?.focus({ preventScroll: true });
  }, [stage]);

  return (
    <div role="group" aria-label="Try a standup" className="overflow-hidden rounded-xl border border-border text-left">
      <Channel name="@ AsyncFlow" detail="Direct message">
        <Message from="AsyncFlow" time="Today at 9:00 AM">
          {asking ? (
            <form
              key={stage}
              className="mt-1 animate-rise"
              onSubmit={(event) => {
                event.preventDefault();
                setStage(stage + 1 < demo.questions.length ? stage + 1 : "done");
              }}
            >
              <label htmlFor="demo-answer" className="flex justify-between gap-4 text-sm font-semibold text-foreground">
                {demo.questions[stage]}
                <span className="font-normal text-muted-foreground tabular-nums">
                  {stage + 1}/{demo.questions.length}
                </span>
              </label>
              <textarea
                id="demo-answer"
                ref={field}
                required
                rows={2}
                maxLength={200}
                value={answers[stage]}
                onChange={(event) => setAnswers(answers.map((old, i) => (i === stage ? event.target.value : old)))}
                className="mt-2 block w-full resize-none rounded-sm border border-border bg-canvas px-3 py-2 text-base text-foreground sm:text-sm"
              />
              <div className="mt-2.5 flex gap-2">
                <DiscordButton type="submit">Submit</DiscordButton>
                <DiscordButton tone="secondary" onClick={() => setStage("prompt")}>
                  Cancel
                </DiscordButton>
              </div>
            </form>
          ) : stage === "prompt" ? (
            <>
              <p>
                It’s time for your <strong className="font-semibold text-foreground">{demo.team}</strong> standup. Ready to submit?
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <DiscordButton onClick={() => setStage(0)}>Fill Standup</DiscordButton>
                <DiscordButton tone="secondary" onClick={() => setStage("skipped")}>
                  Skip Today
                </DiscordButton>
              </div>
            </>
          ) : (
            <>
              <p ref={status} tabIndex={-1} className="outline-none">
                {stage === "done"
                  ? "Standup complete! Your team has been notified."
                  : "You have successfully skipped today’s standup."}
              </p>
              <div className="mt-2.5">
                <DiscordButton
                  tone="secondary"
                  onClick={() => {
                    setAnswers(demo.suggestions);
                    setStage("prompt");
                  }}
                >
                  Start over
                </DiscordButton>
              </div>
            </>
          )}
        </Message>
      </Channel>

      <div className="border-t border-canvas">
        <Channel name="# daily-standup" detail={`${demo.team} thread`}>
          {stage === "done" && (
            <Message from="AsyncFlow" time="Just now" arriving>
              <ReportEmbed title={`${demo.team} Update`} name="You" questions={demo.questions} answers={answers} />
              <p className="mt-2 text-[13px] text-muted-foreground">
                {blocker ? (
                  <>
                    On the dashboard, this is now a blocker because of the word{" "}
                    <strong className="font-semibold text-danger-text">{blocker.keyword}</strong>.{" "}
                    <Link to="/how-its-built#trade-offs" className="text-brand-text underline underline-offset-4">
                      Why keywords?
                    </Link>
                  </>
                ) : (
                  "Nothing here sounds like a blocker, so the dashboard stays quiet."
                )}
              </p>
            </Message>
          )}
          {stage === "skipped" && (
            <Message from="AsyncFlow" time="Just now" arriving>
              <div className="mt-1.5 rounded-sm border-l-4 border-border bg-surface px-3.5 py-3 text-sm">
                <p className="font-semibold text-foreground">{demo.team} Update (Skipped)</p>
                <p>You skipped the standup today.</p>
              </div>
            </Message>
          )}
          <Message from="AsyncFlow" time="Today at 8:42 AM">
            <ReportEmbed
              title={`${demo.team} Update`}
              name={demo.report.name}
              questions={demo.questions}
              answers={demo.report.answers}
            />
          </Message>
        </Channel>
      </div>
    </div>
  );
}
