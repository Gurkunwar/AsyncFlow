const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID ?? "";
const STATE_KEY = "oauthState";

// Every permission the bot's code uses, and nothing more.
const BOT_PERMISSIONS =
  (1n << 10n) | // View Channels
  (1n << 11n) | // Send Messages
  (1n << 14n) | // Embed Links
  (1n << 16n) | // Read Message History (maps poll votes to options)
  (1n << 35n) | // Create Public Threads
  (1n << 38n) | // Send Messages in Threads
  (1n << 49n); // Create Polls

export function inviteUrl(guildId?: string) {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    permissions: String(BOT_PERMISSIONS),
    scope: "bot applications.commands",
  });
  if (guildId) {
    params.set("guild_id", guildId);
    params.set("disable_guild_select", "true");
  }
  return `https://discord.com/api/oauth2/authorize?${params}`;
}

/** Remembers a one-time state, so a login somebody else started cannot be finished in this browser. */
export function loginUrl() {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);
  return `https://discord.com/api/oauth2/authorize?${new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: import.meta.env.VITE_DISCORD_REDIRECT_URI ?? "",
    response_type: "code",
    scope: "identify guilds",
    prompt: "consent",
    state,
  })}`;
}

export function checkState(state: string | null) {
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return expected !== null && state === expected;
}
