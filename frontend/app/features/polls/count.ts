import type { Member, Poll } from "@/lib/types";

/** Turns raw votes into results per option, who voted for what, and who has not voted. */
export function countPoll(poll: Poll, members: Member[]) {
  const options = poll.Options ?? [];
  const votes = poll.Votes ?? [];
  const labels = new Map(options.map((option) => [option.ID, option.Label]));
  const known = new Map(members.map((member) => [member.id, member]));

  const results = options.map((option) => {
    const count = votes.filter((vote) => vote.OptionID === option.ID).length;
    return { id: option.ID, label: option.Label, votes: count, percent: votes.length ? Math.round((count / votes.length) * 100) : 0 };
  });
  const voters = [...new Map(votes.map((vote) => [vote.UserID, vote])).values()].map((vote) => ({
    id: vote.UserID,
    name: known.get(vote.UserID)?.username ?? `User ${vote.UserID.slice(-4)}`,
    avatar: known.get(vote.UserID)?.avatar,
    choice: labels.get(vote.OptionID) ?? "Unknown",
  }));
  const voted = new Set(voters.map((voter) => voter.id));
  const waiting = members
    .filter((member) => !voted.has(member.id))
    .map((member) => ({ id: member.id, name: member.username, avatar: member.avatar as string | undefined, choice: "" }));

  return { total: votes.length, results, voters, waiting };
}
