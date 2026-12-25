export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const MAX_QUESTIONS = 5;

export const standupTemplates = [
  {
    id: "daily_scrum",
    name: "Daily Agile Scrum",
    questions: ["What did you accomplish yesterday?", "What will you do today?", "Are you stuck anywhere?"],
  },
  {
    id: "weekly_retro",
    name: "Weekly Retrospective",
    questions: ["What went well this week?", "What could have gone better?", "What are our action items for next week?"],
  },
  {
    id: "mental_health",
    name: "Mental Health & Workload",
    questions: [
      "How are you feeling today (1-10)?",
      "How is your current workload?",
      "Is there anything blocking you or causing stress?",
    ],
  },
  { id: "custom", name: "Start from scratch", questions: [""] },
];

export const pollDurations = [
  { value: "1", label: "1 hour" },
  { value: "4", label: "4 hours" },
  { value: "8", label: "8 hours" },
  { value: "24", label: "24 hours" },
  { value: "72", label: "3 days" },
  { value: "168", label: "1 week" },
];
export const MAX_OPTIONS = 10;
