// The same rules as HandleGetDashboardStats in backend/internal/api/dashboard.go,
// so the demo on the landing page behaves like the product.
const KEYWORDS = ["blocked", "stuck", "issue", "help", "failing", "error", "bug", "can't", "waiting"];
const NEGATIONS = ["not ", "no ", "none ", "zero ", "without "];

export function findBlocker(answers: string[]) {
  for (const answer of answers) {
    const text = answer.toLowerCase();
    for (const keyword of KEYWORDS) {
      const at = text.indexOf(keyword);
      if (at === -1) continue;
      const before = text.slice(Math.max(0, at - 15), at);
      if (!NEGATIONS.some((word) => before.includes(word))) return { answer, keyword };
    }
  }
  return null;
}
