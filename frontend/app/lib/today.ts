import type { TodayPerson } from "./types";

export const clockTime = (date: string | Date) => new Date(date).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

/** Time passes while the page is open: "later" becomes "waiting" once the moment has come. */
export const statusAt = (person: TodayPerson, now: Date) => (person.status === "later" && new Date(person.asks_at) <= now ? "waiting" : person.status);

/** The one thing to know about a team right now. */
export function teamSummary(people: TodayPerson[], now: Date) {
  const waiting = people.filter((person) => statusAt(person, now) === "waiting").map((person) => person.username);
  if (waiting.length) {
    const names = waiting.length > 3 ? [...waiting.slice(0, 2), `${waiting.length - 2} more`] : waiting;
    return `Waiting for ${new Intl.ListFormat("en").format(names)}`;
  }
  const next = people.find((person) => statusAt(person, now) === "later");
  return next ? `Next is ${next.username} at ${clockTime(next.asks_at)}` : "Everyone is done";
}
