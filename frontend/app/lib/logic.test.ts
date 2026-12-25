import { beforeEach, describe, expect, test, vi } from "vitest";
import { findBlocker } from "./blockers";
import { toCsv } from "./csv";
import { avatarUrl, busiestDay, formatTime, relativeTime } from "./format";
import { checkState, inviteUrl, loginUrl } from "./oauth";
import { sunLatitude, sunLongitude, terminator } from "./sun";
import { promptHourUtc } from "./timezones";
import { statusAt, teamSummary } from "./today";
import type { TodayPerson } from "./types";

describe("findBlocker", () => {
  test("flags an answer with a blocker word", () => {
    expect(findBlocker(["Shipped it.", "Blocked waiting for PR #142 review."])).toEqual({
      answer: "Blocked waiting for PR #142 review.",
      keyword: "blocked",
    });
  });
  test("ignores a negated word", () => {
    expect(findBlocker(["Not blocked today", "no issues"])).toBeNull();
  });
  test("a far away negation does not count", () => {
    expect(findBlocker(["No meetings today, which was nice, but the build is failing"])?.keyword).toBe("failing");
  });
});

describe("toCsv", () => {
  test("quotes every cell and doubles quotes inside", () => {
    expect(toCsv(["Date", "Any, blockers?"], [["2026-12-24", 'Said "soon"\nthen left']])).toBe(
      '"Date","Any, blockers?"\n"2026-12-24","Said ""soon""\nthen left"',
    );
  });
  test("stops spreadsheet formulas typed by members", () => {
    expect(toCsv(["Answer"], [["=HYPERLINK(1)"], ["-1"], ["@x"]])).toBe(`"Answer"\n"'=HYPERLINK(1)"\n"'-1"\n"'@x"`);
  });
  test("numbers stay numbers", () => {
    expect(toCsv(["Attended"], [[4]])).toBe('"Attended"\n"4"');
  });
});

describe("format", () => {
  test("relative time", () => {
    const now = new Date("2026-12-25T12:00:00Z");
    expect(relativeTime("2026-12-25T11:59:30Z", now)).toBe("just now");
    expect(relativeTime("2026-12-25T11:15:00Z", now)).toBe("45m ago");
    expect(relativeTime("2026-12-25T07:00:00Z", now)).toBe("5h ago");
    expect(relativeTime("2026-12-22T12:00:00Z", now)).toBe("3d ago");
  });
  test("12 hour time", () => {
    expect(formatTime("09:05")).toBe("9:05 AM");
    expect(formatTime("00:30")).toBe("12:30 AM");
    expect(formatTime("12:00")).toBe("12:00 PM");
  });
  test("avatar comes from a hash, a full URL or Discord's default set", () => {
    expect(avatarUrl("abc", "42")).toBe("https://cdn.discordapp.com/avatars/42/abc.png");
    expect(avatarUrl("42/abc", "42")).toBe("https://cdn.discordapp.com/avatars/42/abc.png");
    expect(avatarUrl("https://x.test/a.png", "42")).toBe("https://x.test/a.png");
    expect(avatarUrl("0", "80351110224678912")).toMatch(/embed\/avatars\/[0-5]\.png$/);
    expect(avatarUrl("", "not-a-number")).toBe("https://cdn.discordapp.com/embed/avatars/0.png");
  });
});

describe("oauth", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
  });
  test("login sends a random state and only that state is accepted, once", () => {
    const state = new URL(loginUrl()).searchParams.get("state");
    expect(state).toMatch(/^[\w-]{20,}$/);
    expect(checkState("someone-elses")).toBe(false);
    const second = new URL(loginUrl()).searchParams.get("state");
    expect(checkState(second)).toBe(true);
    expect(checkState(second)).toBe(false);
  });
  test("a callback without a login is refused", () => {
    expect(checkState(null)).toBe(false);
  });
  test("the invite asks for what the bot uses, never administrator", () => {
    const permissions = BigInt(new URL(inviteUrl("7")).searchParams.get("permissions")!);
    for (const bit of [10n, 11n, 14n, 16n, 35n, 38n, 49n]) expect(permissions & (1n << bit), `bit ${bit}`).not.toBe(0n);
    expect(permissions & 8n).toBe(0n);
    expect(new URL(inviteUrl("7")).searchParams.get("guild_id")).toBe("7");
  });
});

describe("promptHourUtc", () => {
  const winter = new Date("2026-01-15T00:00:00Z");
  test("nine o'clock lands at a different moment in each city", () => {
    expect(promptHourUtc("Asia/Kolkata", 9, winter)).toBe(3.5);
    expect(promptHourUtc("America/New_York", 9, winter)).toBe(14);
    expect(promptHourUtc("Asia/Tokyo", 9, winter)).toBe(0);
    expect(promptHourUtc("Asia/Tokyo", 8, winter)).toBe(23);
  });
  test("follows daylight saving", () => {
    expect(promptHourUtc("America/New_York", 9, new Date("2026-07-15T00:00:00Z"))).toBe(13);
  });
});

describe("daylight", () => {
  const winter = new Date("2026-12-21T00:00:00Z");
  /** Is the sun up, by the textbook altitude formula? */
  const sunIsUp = (lat: number, fromNoon: number, sunLat: number) => {
    const [a, b, c] = [lat, sunLat, fromNoon].map((degrees) => (degrees * Math.PI) / 180) as [number, number, number];
    return Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(c) > 0;
  };

  test("puts the sun over the tropics at the solstices and the equator between them", () => {
    expect(sunLatitude(winter)).toBeCloseTo(-23.4, 1);
    expect(sunLatitude(new Date("2026-06-21T00:00:00Z"))).toBeCloseTo(23.4, 1);
    expect(Math.abs(sunLatitude(new Date("2026-03-21T00:00:00Z")))).toBeLessThan(1);
  });
  test("moves noon west by 15 degrees an hour", () => {
    expect(sunLongitude(12)).toBe(0);
    expect(sunLongitude(17)).toBe(-75);
  });
  test("draws the edge where the sun sets", () => {
    for (const sunLat of [-23.4, 12]) {
      for (const fromNoon of [0, 40, 100, 170]) {
        const edge = terminator(fromNoon, sunLat);
        expect(sunIsUp(edge + 1, fromNoon, sunLat)).toBe(sunLat > 0);
        expect(sunIsUp(edge - 1, fromNoon, sunLat)).toBe(sunLat < 0);
      }
    }
  });
});

describe("today", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  const person = (username: string, hour: number, status: TodayPerson["status"]): TodayPerson => ({
    user_id: username,
    username,
    avatar: "",
    asks_at: `2026-12-25T${String(hour).padStart(2, "0")}:00:00Z`,
    status,
  });
  const time = new Date("2026-12-25T15:00:00Z").toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

  test("names the people who have not answered", () => {
    expect(teamSummary([person("a", 9, "answered"), person("b", 9, "waiting"), person("c", 15, "later")], now)).toBe("Waiting for b");
    expect(teamSummary(["a", "b", "c", "d"].map((name) => person(name, 9, "waiting")), now)).toBe("Waiting for a, b, and 2 more");
  });
  test("counts somebody as waiting once their time has come, without asking the server", () => {
    expect(statusAt(person("a", 11, "later"), now)).toBe("waiting");
    expect(statusAt(person("a", 13, "later"), now)).toBe("later");
  });
  test("says who is next, or that everyone is done", () => {
    expect(teamSummary([person("a", 9, "answered"), person("c", 15, "later")], now)).toBe(`Next is c at ${time}`);
    expect(teamSummary([person("a", 9, "answered"), person("b", 9, "skipped")], now)).toBe("Everyone is done");
  });
});

test("names the busiest day of the past week", () => {
  const friday = new Date(2026, 11, 25);
  expect(busiestDay([1, 0, 14, 17, 15, 13, 12], friday)).toBe("Tuesday");
  expect(busiestDay([0, 0, 0, 0, 0, 0, 0], friday)).toBeUndefined();
  expect(busiestDay(null, friday)).toBeUndefined();
});
