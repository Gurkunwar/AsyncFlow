import { type BaseQueryFn, createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { FetchArgs, FetchBaseQueryError, FetchBaseQueryMeta } from "@reduxjs/toolkit/query/react";
import { API_BASE } from "@/lib/api-base";
import { clearSession, getToken } from "@/lib/session";
import type * as T from "@/lib/types";

const request = fetchBaseQuery({
  baseUrl: API_BASE,
  prepareHeaders: (headers) => {
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  },
});

const requestOrLogin: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError, object, FetchBaseQueryMeta> = async (...args) => {
  const result = await request(...args);
  // Not error.status: Go sends errors as plain text, which RTK Query reports as "PARSING_ERROR".
  if (result.meta?.response?.status === 401) {
    clearSession();
    window.location.assign("/login?expired");
  }
  return result;
};

/** Go sends an empty list as null. */
const list = <Item>(items: Item[] | null) => items ?? [];

export const api = createApi({
  baseQuery: requestOrLogin,
  tagTypes: ["Standups", "Standup", "History", "Polls", "Poll", "Settings"],
  endpoints: (build) => ({
    dashboardStats: build.query<T.DashboardStats, void>({ query: () => "dashboard/stats" }),
    today: build.query<T.TodayTeam[], void>({ query: () => "dashboard/today", transformResponse: list<T.TodayTeam> }),
    pollDashboardStats: build.query<T.PollDashboardStats, void>({ query: () => "dashboard/poll-stats" }),

    guilds: build.query<T.Guild[], void>({ query: () => "user-guilds", transformResponse: list<T.Guild> }),
    guildMembers: build.query<T.Member[], string>({
      query: (guild_id) => ({ url: "guild-members", params: { guild_id } }),
      transformResponse: list<T.Member>,
    }),
    guildChannels: build.query<T.Channel[], string>({
      query: (guild_id) => ({ url: "guild-channels", params: { guild_id } }),
      transformResponse: list<T.Channel>,
    }),
    guildRoles: build.query<T.Role[], string>({
      query: (guild_id) => ({ url: "guilds/roles", params: { guild_id } }),
      transformResponse: list<T.Role>,
    }),

    standups: build.query<T.Page<T.StandupRow>, T.ListQuery>({
      query: (params) => ({ url: "managed-standups", params }),
      providesTags: ["Standups"],
    }),
    standup: build.query<T.Standup, string>({
      query: (id) => ({ url: "standups/get", params: { id } }),
      providesTags: (_result, _error, id) => [{ type: "Standup", id }],
    }),
    standupStats: build.query<T.StandupStats, { id: string; days: number }>({
      query: (params) => ({ url: "standups/stats", params }),
      providesTags: (_result, _error, { id }) => [{ type: "Standup", id }],
    }),
    standupHistory: build.query<T.Page<T.StandupReport>, T.HistoryQuery>({
      query: ({ id, ...params }) => ({ url: "standups/history", params: { standup_id: id, ...params } }),
      providesTags: ["History"],
    }),
    createStandup: build.mutation<{ id?: number }, T.StandupInput & { guild_id: string }>({
      query: (body) => ({ url: "standups/create", method: "POST", body }),
      invalidatesTags: ["Standups"],
    }),
    updateStandup: build.mutation<unknown, T.StandupInput & { id: number; sync_role_id: string }>({
      query: (body) => ({ url: "standups/update", method: "POST", body, responseHandler: "text" }),
      invalidatesTags: (_result, _error, { id }) => ["Standups", { type: "Standup", id: String(id) }],
    }),
    deleteStandup: build.mutation<unknown, string>({
      query: (id) => ({ url: "standups/delete", method: "DELETE", params: { id }, responseHandler: "text" }),
      invalidatesTags: ["Standups"],
    }),
    testStandup: build.mutation<unknown, string>({
      query: (id) => ({
        url: "standups/test",
        method: "POST",
        body: { standup_id: Number(id) },
        responseHandler: "text",
      }),
    }),
    setMember: build.mutation<unknown, { standupId: string; userId: string; enrolled: boolean }>({
      query: ({ standupId, userId, enrolled }) => ({
        url: `standups/${enrolled ? "add-member" : "remove-member"}`,
        method: "POST",
        body: { standup_id: Number(standupId), user_id: userId },
        responseHandler: "text",
      }),
      // Show the change at once, and take it back if the server says no.
      async onQueryStarted({ standupId, userId, enrolled }, { dispatch, queryFulfilled }) {
        const change = dispatch(
          api.util.updateQueryData("standup", standupId, (standup) => {
            const others = (standup.participants ?? []).filter((person) => person.user_id !== userId);
            standup.participants = enrolled ? [...others, { user_id: userId, username: "", avatar: "" }] : others;
          }),
        );
        await queryFulfilled.catch(change.undo);
      },
      invalidatesTags: (_result, _error, { standupId }) => [{ type: "Standup", id: standupId }],
    }),

    polls: build.query<T.Page<T.PollRow>, T.ListQuery>({
      query: (params) => ({ url: "managed-polls", params }),
      providesTags: ["Polls"],
    }),
    poll: build.query<T.Poll, string>({
      query: (id) => ({ url: "polls/get", params: { id } }),
      providesTags: (_result, _error, id) => [{ type: "Poll", id }],
    }),
    pollHistory: build.query<T.Page<T.PollVoteRow>, T.HistoryQuery>({
      query: ({ id, ...params }) => ({ url: "polls/history", params: { poll_id: id, ...params } }),
      providesTags: ["History"],
    }),
    pollExport: build.query<string, string>({
      query: (id) => ({ url: "polls/export", params: { id }, responseHandler: "text" }),
    }),
    createPoll: build.mutation<{ id?: number }, T.PollInput>({
      // The type of the answer is not set to JSON, so it is read as text first.
      query: (body) => ({ url: "polls/create", method: "POST", body, responseHandler: "text" }),
      transformResponse: (text: string) => JSON.parse(text),
      invalidatesTags: ["Polls"],
    }),
    endPoll: build.mutation<unknown, string>({
      query: (id) => ({ url: "polls/end", method: "POST", body: { poll_id: Number(id) }, responseHandler: "text" }),
      invalidatesTags: (_result, _error, id) => ["Polls", { type: "Poll", id }],
    }),
    deletePoll: build.mutation<unknown, string>({
      query: (id) => ({ url: "polls/delete", method: "DELETE", params: { id }, responseHandler: "text" }),
      invalidatesTags: ["Polls"],
    }),

    settings: build.query<{ timezone: string }, void>({
      query: () => "user/settings/get",
      providesTags: ["Settings"],
    }),
    updateSettings: build.mutation<unknown, { timezone: string }>({
      query: (body) => ({ url: "user/settings/update", method: "POST", body, responseHandler: "text" }),
      invalidatesTags: ["Settings"],
    }),
  }),
});

/** The server's own words for what went wrong, or a fallback. */
export function errorText(error: unknown, fallback: string) {
  const { status, data } = (error ?? {}) as { status?: number | string; data?: unknown };
  if (status === "FETCH_ERROR") return "Could not reach the server. Check your connection and try again.";
  if (typeof data === "object" && data && "error" in data && typeof data.error === "string") return data.error;
  if (typeof data === "string" && data.trim() && data.length < 200) {
    try {
      return (JSON.parse(data) as { error?: string }).error ?? fallback;
    } catch {
      return data.trim();
    }
  }
  return fallback;
}
