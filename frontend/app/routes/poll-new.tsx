import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/button";
import { Channel, Message } from "@/components/discord";
import { FormErrors, inputClass, PageHeader, panel } from "@/components/page";
import { ServerPicker } from "@/components/server-picker";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast-stack";
import { MAX_OPTIONS, pollDurations } from "@/content/templates";
import { appMeta } from "@/lib/meta";
import { api, errorText } from "@/store/api";

export const meta = () => appMeta("New poll");

export default function NewPoll() {
  const navigate = useNavigate();
  const [create, { isLoading }] = api.useCreatePollMutation();
  const [place, setPlace] = useState({ guildId: "", channelId: "" });
  const [question, setQuestion] = useState("");
  const [duration, setDuration] = useState("24");
  const [options, setOptions] = useState(["", ""]);
  const [errors, setErrors] = useState<{ guild?: string; channel?: string; options?: string; form?: string }>({});

  const filled = options.map((option) => option.trim()).filter(Boolean);
  const length = pollDurations.find((item) => item.value === duration)!.label;

  async function submit() {
    const problems = {
      guild: place.guildId ? undefined : "Choose a server",
      channel: place.channelId ? undefined : "Choose where to post it",
      options: filled.length >= 2 ? undefined : "Give people at least two options",
    };
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) return;
    try {
      const poll = await create({
        guild_id: place.guildId,
        channel_id: place.channelId,
        question: question.trim(),
        duration: Number(duration),
        options: filled,
      }).unwrap();
      toast("Poll posted", { type: "success" });
      navigate(poll.id ? `/polls/${poll.id}` : "/polls");
    } catch (error) {
      setErrors({ form: errorText(error, "The poll was not posted. Try again.") });
    }
  }

  return (
    <>
      <PageHeader title="New poll" back={{ to: "/polls", label: "Polls" }} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <form
          className={`${panel} flex flex-col gap-7 p-5 sm:p-6`}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Question
            <input
              className={inputClass}
              required
              maxLength={290}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Where should the team lunch be?"
            />
          </label>

          <fieldset>
            <legend className="mb-1.5 flex w-full justify-between text-sm font-medium">
              Options
              <span className="font-normal text-muted-foreground tabular-nums">
                {options.length} of {MAX_OPTIONS}
              </span>
            </legend>
            <ol className="flex flex-col gap-2">
              {options.map((option, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input
                    className={inputClass}
                    aria-label={`Option ${i + 1}`}
                    maxLength={55}
                    value={option}
                    onChange={(event) => setOptions(options.map((old, at) => (at === i ? event.target.value : old)))}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove option ${i + 1}`}
                    disabled={options.length <= 2}
                    onClick={() => setOptions(options.filter((_, at) => at !== i))}
                  >
                    <X aria-hidden="true" className="size-4" />
                  </Button>
                </li>
              ))}
            </ol>
            {errors.options && <p className="mt-1.5 text-sm text-danger-text">{errors.options}</p>}
            <Button variant="secondary" size="sm" className="mt-3" disabled={options.length >= MAX_OPTIONS} onClick={() => setOptions([...options, ""])}>
              <Plus aria-hidden="true" className="size-4" /> Add an option
            </Button>
          </fieldset>

          <ServerPicker {...place} channelLabel="Post in" errors={errors} onChange={setPlace} />
          <Select label="Open for" value={duration} onValueChange={setDuration} options={pollDurations} className="sm:w-1/2 sm:pr-2.5" />

          <div className="border-t border-border pt-5">
            <FormErrors errors={errors} />
            <div className="flex justify-end">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Posting…" : "Post poll"}
              </Button>
            </div>
          </div>
        </form>

        <aside aria-label="Preview" className="xl:sticky xl:top-0">
          <p className="mb-2 text-sm text-muted-foreground">What your team will see</p>
          <div className="overflow-hidden rounded-xl border border-border">
            <Channel name="# your-channel">
              <Message from="AsyncFlow" time="Just now">
                <div className="mt-1.5 rounded-lg border border-border bg-surface p-4">
                  <p className="font-semibold break-words text-foreground">{question.trim() || "Your question"}</p>
                  <p className="text-[13px] text-muted-foreground">Select one answer</p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {(filled.length ? filled : ["First option", "Second option"]).map((option, i) => (
                      <li key={i} className="rounded-md bg-hover px-3.5 py-2.5 text-sm font-medium break-words text-foreground">
                        {option}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[13px] text-muted-foreground">0 votes, ends in {length}</p>
                </div>
              </Message>
            </Channel>
          </div>
        </aside>
      </div>
    </>
  );
}
