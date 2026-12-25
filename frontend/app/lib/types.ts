// What the Go API sends. Field names follow the backend, including its mixed casing.

export type Page<T> = { data: T[]; total_count: number; page: number; total_pages: number };

export type Guild = { id: string; name: string; bot_present: boolean };
export type Channel = { id: string; name: string };
export type Role = { id: string; name: string; color: number };
export type Member = { id: string; username: string; avatar: string };

export type StandupRow = {
  id: number;
  name: string;
  time: string;
  guild_name: string;
  channel_name: string;
  report_channel_id: string;
  creator_name: string;
};

export type Standup = {
  ID: number;
  name: string;
  guild_id: string;
  manager_id: string;
  report_channel_id: string;
  questions: string[] | null;
  time: string;
  Days: string;
  participants: { user_id: string; username: string; avatar: string }[] | null;
  sync_role_id: string;
};

export type StandupInput = {
  name: string;
  time: string;
  days: string;
  report_channel_id: string;
  questions: string[];
};

export type StandupStats = {
  total_days: number;
  stats:
    | {
        user_id: string;
        username: string;
        avatar: string;
        attended: number;
        skipped: number;
        ignored: number;
        health: number;
      }[]
    | null;
};

export type StandupReport = {
  id: number;
  user_id: string;
  user_name: string;
  avatar: string;
  date: string;
  answers: string[] | null;
  is_skipped: boolean;
};

export type Blocker = {
  id: number;
  user_id: string;
  user: string;
  avatar: string;
  team: string;
  task: string;
  created_at: string;
};

export type DashboardStats = {
  total_teams: number;
  total_members: number;
  recent_reports: number;
  weekly_data: number[] | null;
  busiest_day: string;
  breakdown_data: { team_name: string; count: number }[] | null;
  blockers: Blocker[] | null;
};

export type TodayPerson = {
  user_id: string;
  username: string;
  avatar: string;
  asks_at: string;
  status: "answered" | "skipped" | "waiting" | "later";
};
export type TodayTeam = { id: number; name: string; people: TodayPerson[] };

export type PollDashboardStats = {
  total_polls: number;
  active_polls: number;
  total_votes: number;
  weekly_data: number[] | null;
  busiest_day: string;
  top_polls: { poll_question: string; count: number }[] | null;
  recent_polls: { id: number; question: string; is_active: boolean; created_at: string }[] | null;
};

export type PollRow = {
  id: number;
  question: string;
  guild_name: string;
  channel_name: string;
  is_active: boolean;
  creator_name: string;
};

export type Poll = {
  ID: number;
  GuildID: string;
  Question: string;
  IsActive: boolean;
  Options: { ID: number; Label: string }[] | null;
  Votes: { UserID: string; OptionID: number }[] | null;
};

export type PollInput = {
  guild_id: string;
  channel_id: string;
  question: string;
  duration: number;
  options: string[];
};

export type PollVoteRow = {
  id: number;
  user_id: string;
  user_name: string;
  avatar: string;
  option: string;
  created_at: string;
};

export type ListQuery = { filter: "all" | "me"; page: number; limit?: number; search?: string; guild_id?: string };
export type HistoryQuery = { id: string; page: number; limit?: number; search?: string };

export const isSkipped = (report: StandupReport) =>
  report.is_skipped || report.answers?.[0] === "Skipped / OOO";
