import { expect, test } from "vitest";
import { countPoll } from "@/features/polls/count";
import type { Poll } from "./types";

const poll = (votes: [user: string, option: number][]): Poll => ({
  ID: 1,
  GuildID: "g1",
  Question: "Lunch?",
  IsActive: true,
  Options: [
    { ID: 10, Label: "Tacos" },
    { ID: 11, Label: "Ramen" },
    { ID: 12, Label: "Pizza" },
  ],
  Votes: votes.map(([UserID, OptionID]) => ({ UserID, OptionID })),
});
const members = [
  { id: "1001", username: "sarah", avatar: "" },
  { id: "1002", username: "mike", avatar: "" },
];

test("counts votes and says who chose what", () => {
  const { total, results, voters, waiting } = countPoll(poll([["1001", 11]]), members);
  expect(total).toBe(1);
  expect(results.map((r) => [r.label, r.votes, r.percent])).toEqual([
    ["Tacos", 0, 0],
    ["Ramen", 1, 100],
    ["Pizza", 0, 0],
  ]);
  expect(voters).toMatchObject([{ id: "1001", name: "sarah", choice: "Ramen" }]);
  expect(waiting).toMatchObject([{ id: "1002", name: "mike" }]);
});

test("keeps a voter who has left the server", () => {
  expect(countPoll(poll([["987654321", 10]]), members).voters).toMatchObject([{ name: "User 4321", choice: "Tacos" }]);
});

test("a poll without votes shows zeros, not NaN", () => {
  expect(countPoll({ ...poll([]), Votes: null }, []).results.every((r) => r.percent === 0)).toBe(true);
});
