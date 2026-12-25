export function relativeTime(date: string, now = new Date()) {
  const minutes = Math.floor((now.getTime() - new Date(date).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}

/** The weekday with the most, from daily counts that end today. */
export function busiestDay(counts: number[] | null | undefined, today = new Date()) {
  const most = Math.max(0, ...(counts ?? []));
  if (!counts || !most) return undefined;
  const daysAgo = counts.length - 1 - counts.indexOf(most);
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo).toLocaleDateString("en", { weekday: "long" });
}

/** "13:05" to "1:05 PM" */
export function formatTime(time: string) {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count.toLocaleString("en")} ${count === 1 ? one : many}`;
}

/** The API sends an avatar as a full URL, a hash, "userId/hash", "0" or nothing. */
export function avatarUrl(avatar: string | null | undefined, userId: string) {
  if (avatar?.startsWith("http")) return avatar;
  if (avatar && avatar !== "0" && avatar !== "null") {
    return `https://cdn.discordapp.com/avatars/${userId}/${avatar.split("/").at(-1)}.png`;
  }
  const index = /^\d+$/.test(userId) ? (BigInt(userId) >> 22n) % 6n : 0n;
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
