import { inviteUrl } from "@/lib/oauth";
import { api } from "@/store/api";
import { Select } from "./ui/select";

/** Server, then channel. Servers without the bot get an invite link; coming back refreshes the list. */
export function ServerPicker({
  guildId,
  channelId,
  channelLabel,
  errors,
  onChange,
}: {
  guildId: string;
  channelId: string;
  channelLabel: string;
  errors: { guild?: string; channel?: string };
  onChange: (next: { guildId: string; channelId: string }) => void;
}) {
  const guilds = api.useGuildsQuery(undefined, { refetchOnFocus: true });
  const ready = guilds.data?.filter((guild) => guild.bot_present) ?? [];
  const missing = guilds.data?.filter((guild) => !guild.bot_present) ?? [];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <Select
          label="Discord server"
          value={guildId || null}
          placeholder={guilds.isLoading ? "Loading…" : ready.length ? "Choose a server" : "No servers with the bot"}
          error={errors.guild}
          onValueChange={(id) => onChange({ guildId: id, channelId: "" })}
          options={ready.map((guild) => ({ value: guild.id, label: guild.name }))}
        />
        {missing.length > 0 && (
          <details className="mt-2 text-sm text-muted-foreground">
            <summary className="cursor-pointer rounded-sm">Server not listed?</summary>
            <ul className="mt-1.5 flex flex-col gap-1.5">
              {missing.map((guild) => (
                <li key={guild.id} className="flex justify-between gap-4">
                  <span className="truncate">{guild.name}</span>
                  <a href={inviteUrl(guild.id)} target="_blank" rel="noopener noreferrer" className="shrink-0 text-brand-text underline underline-offset-4">
                    Invite the bot<span className="sr-only"> to {guild.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <ChannelSelect guildId={guildId} value={channelId} label={channelLabel} error={errors.channel} onChange={(id) => onChange({ guildId, channelId: id })} />
    </div>
  );
}

export function ChannelSelect({ guildId, value, label, error, onChange }: { guildId: string; value: string; label: string; error?: string; onChange: (id: string) => void }) {
  const { data: channels = [], isFetching } = api.useGuildChannelsQuery(guildId, { skip: !guildId });
  return (
    <Select
      label={label}
      value={value || null}
      disabled={!guildId}
      placeholder={!guildId ? "Choose a server first" : isFetching ? "Loading…" : "Choose a channel"}
      error={error}
      onValueChange={onChange}
      options={channels.map((channel) => ({ value: channel.id, label: `# ${channel.name}` }))}
    />
  );
}
