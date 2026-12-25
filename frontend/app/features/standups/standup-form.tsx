import { Plus, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Channel, Message, ReportEmbed } from "@/components/discord";
import { FormErrors, inputClass, panel } from "@/components/page";
import { ChannelSelect, ServerPicker } from "@/components/server-picker";
import { Select } from "@/components/ui/select";
import { SortableList } from "@/components/ui/sortable-list";
import { TimePicker } from "@/components/ui/time-picker";
import { MAX_QUESTIONS, standupTemplates, WEEKDAYS } from "@/content/templates";
import { formatTime } from "@/lib/format";
import type { StandupInput } from "@/lib/types";
import { errorText } from "@/store/api";

type Question = { id: string; text: string };
type Errors = { guild?: string; channel?: string; days?: string; questions?: string; form?: string };

/** Creates a standup when `standup` is missing, edits it otherwise. */
export function StandupForm({
  standup,
  submitLabel,
  extraActions,
  onSubmit,
}: {
  standup?: StandupInput & { guild_id: string };
  submitLabel: string;
  extraActions?: ReactNode;
  onSubmit: (input: StandupInput & { guild_id: string }) => Promise<unknown>;
}) {
  const nextId = useRef(0);
  const withIds = (texts: string[]): Question[] => texts.map((text) => ({ id: `q${nextId.current++}`, text }));

  const [template, setTemplate] = useState(standupTemplates[0]!.id);
  const [name, setName] = useState(standup?.name ?? "");
  const [time, setTime] = useState(standup?.time || "09:00");
  const [days, setDays] = useState(() => (standup?.days || WEEKDAYS.slice(0, 5).join(",")).split(",").map((day) => day.trim()));
  const [guildId, setGuildId] = useState(standup?.guild_id ?? "");
  const [channelId, setChannelId] = useState(standup?.report_channel_id ?? "");
  const [questions, setQuestions] = useState<Question[]>(() =>
    (standup?.questions.length ? standup.questions : standupTemplates[0]!.questions).map((text, i) => ({ id: `start${i}`, text })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  async function submit() {
    const texts = questions.map((question) => question.text.trim()).filter(Boolean);
    const problems: Errors = {
      guild: guildId ? undefined : "Choose a server",
      channel: channelId ? undefined : "Choose where reports go",
      days: days.length ? undefined : "Pick at least one day",
      questions: texts.length ? undefined : "Ask at least one question",
    };
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) return;

    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        time,
        days: WEEKDAYS.filter((day) => days.includes(day)).join(","),
        guild_id: guildId,
        report_channel_id: channelId,
        questions: texts,
      });
    } catch (error) {
      setErrors({ form: errorText(error, "The standup was not saved. Try again.") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <form
        className={`${panel} flex flex-col gap-7 p-5 sm:p-6`}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Name
            <input className={inputClass} required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Frontend" />
          </label>
          {standup ? (
            <ChannelSelect guildId={guildId} value={channelId} label="Report channel" error={errors.channel} onChange={setChannelId} />
          ) : (
            <Select
              label="Template"
              value={template}
              onValueChange={(id) => {
                setTemplate(id);
                setQuestions(withIds(standupTemplates.find((item) => item.id === id)!.questions));
              }}
              options={standupTemplates.map((item) => ({ value: item.id, label: item.name }))}
            />
          )}
        </div>

        {!standup && (
          <ServerPicker
            guildId={guildId}
            channelId={channelId}
            channelLabel="Report channel"
            errors={errors}
            onChange={(next) => {
              setGuildId(next.guildId);
              setChannelId(next.channelId);
            }}
          />
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <TimePicker label="Ask at" hint="On each person’s own clock" value={time} onValueChange={(value) => setTime(value ?? "09:00")} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">On these days</legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => (
                <label
                  key={day}
                  className="flex h-9 w-12 cursor-pointer pointer-coarse:h-11 items-center justify-center rounded-md border border-border text-sm text-muted-foreground transition-colors duration-150 hover:bg-hover has-checked:border-primary has-checked:bg-primary has-checked:font-medium has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    aria-label={day}
                    checked={days.includes(day)}
                    onChange={(event) => setDays(event.target.checked ? [...days, day] : days.filter((other) => other !== day))}
                  />
                  <span aria-hidden="true">{day.slice(0, 3)}</span>
                </label>
              ))}
            </div>
            {errors.days && <p className="mt-1.5 text-sm text-danger-text">{errors.days}</p>}
          </fieldset>
        </div>

        <fieldset>
          <legend className="mb-1.5 flex w-full justify-between text-sm font-medium">
            Questions
            <span className="font-normal text-muted-foreground tabular-nums">
              {questions.length} of {MAX_QUESTIONS}
            </span>
          </legend>
          <SortableList
            label="Questions"
            items={questions}
            onReorder={setQuestions}
            getLabel={(question) => question.text || "empty question"}
            renderItem={(question, { index }) => (
              <span className="flex items-center gap-1">
                <input
                  className={inputClass}
                  aria-label={`Question ${index + 1}`}
                  placeholder="What should the bot ask?"
                  value={question.text}
                  onChange={(event) => setQuestions(questions.map((other) => (other.id === question.id ? { ...other, text: event.target.value } : other)))}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove question ${index + 1}`}
                  disabled={questions.length === 1}
                  onClick={() => setQuestions(questions.filter((other) => other.id !== question.id))}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </span>
            )}
          />
          {errors.questions && <p className="mt-1.5 text-sm text-danger-text">{errors.questions}</p>}
          <Button variant="secondary" size="sm" className="mt-3" disabled={questions.length >= MAX_QUESTIONS} onClick={() => setQuestions([...questions, ...withIds([""])])}>
            <Plus aria-hidden="true" className="size-4" /> Add a question
          </Button>
        </fieldset>

        <div className="border-t border-border pt-5">
          <FormErrors errors={errors} />
          <div className="flex flex-wrap justify-end gap-2">
            {extraActions}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : submitLabel}
            </Button>
          </div>
        </div>
      </form>

      <aside aria-label="Preview" className="xl:sticky xl:top-0">
        <p className="mb-2 text-sm text-muted-foreground">What your team will see</p>
        <div className="overflow-hidden rounded-xl border border-border">
          <Channel name="@ AsyncFlow" detail="Direct message">
            <Message from="AsyncFlow" time={`Today at ${formatTime(time)}`}>
              <p>
                It’s time for your <strong className="font-semibold text-foreground">{name.trim() || "team"}</strong> standup.
              </p>
            </Message>
            <Message from="AsyncFlow" time="After they answer">
              <ReportEmbed
                title={`${name.trim() || "Team"} Update`}
                name="AlexDev"
                questions={questions.map((question) => question.text.trim()).filter(Boolean)}
                answers={Array(MAX_QUESTIONS).fill("…")}
              />
            </Message>
          </Channel>
        </div>
      </aside>
    </div>
  );
}
