import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { checkPage } from "./check-page";
import { mockApi } from "./mock-api";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const screens = {
  "/dashboard": "Dashboard",
  "/dashboard?view=polls": "Dashboard",
  "/standups": "Standups",
  "/standups/new": "New standup",
  "/standups/1": "Backend daily",
  "/standups/1?tab=settings": "Backend daily",
  "/standups/1?tab=analytics": "Backend daily",
  "/standups/1?tab=reports": "Backend daily",
  "/polls": "Polls",
  "/polls/new": "New poll",
  "/polls/7": "What feature should we tackle next sprint?",
  "/history": "History",
  "/history?view=polls": "History",
  "/settings": "Settings",
};

for (const [path, heading] of Object.entries(screens)) {
  test(`${path} is accessible and fits the screen`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await mockApi(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.locator('[aria-label^="Loading"]')).toHaveCount(0);
    await checkPage(page);
    expect(errors).toEqual([]);
  });
}

test("creating a standup sends what the form shows", async ({ page }) => {
  const calls = await mockApi(page);
  await page.goto("/standups/new");
  await page.getByLabel("Name").fill("Platform");
  await page.getByRole("button", { name: "Create standup" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose a server" })).toBeInViewport();
  expect(calls.some((call) => call.path === "standups/create")).toBe(false);

  await page.getByLabel("Discord server").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100); // scrolling closes an open list
  await page.getByLabel("Discord server").click();
  await expect(page.getByRole("option", { name: "Book club" })).toHaveCount(0);
  await page.getByRole("option", { name: "Northwind" }).click();
  await page.getByLabel("Report channel").click();
  await page.getByRole("option", { name: "# general" }).click();
  await page.getByText("Fri", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Friday" })).not.toBeChecked();
  await page.getByRole("button", { name: "Remove question 2" }).click();
  await page.getByRole("button", { name: "Create standup" }).click();

  await expect(page).toHaveURL("/standups/1");
  expect(calls.find((call) => call.path === "standups/create")?.body).toEqual({
    name: "Platform",
    time: "09:00",
    days: "Monday,Tuesday,Wednesday,Thursday",
    guild_id: "g1",
    report_channel_id: "c2",
    questions: ["What did you accomplish yesterday?", "Are you stuck anywhere?"],
  });
});

test("only the creator sees settings and analytics", async ({ page }) => {
  await mockApi(page, { "standups/get": { ID: 1, name: "Design weekly", guild_id: "g1", manager_id: "someone-else", questions: null, participants: null, time: "", Days: "" } });
  await page.goto("/standups/1?tab=settings");
  await expect(page.getByRole("heading", { name: "Design weekly" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Members" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Settings" })).toHaveCount(0);
});

test("deleting asks first and explains a failure", async ({ page }) => {
  const calls = await mockApi(page, {
    "standups/delete": (route: import("@playwright/test").Route) =>
      route.fulfill({ status: 403, headers: { "Access-Control-Allow-Origin": "*" }, body: "Not found, or not yours to change" }),
  });
  await page.goto("/standups");
  await page.getByRole("button", { name: "Delete Design weekly" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Design weekly?" });
  await expect(dialog).toBeVisible();
  expect(calls.some((call) => call.path === "standups/delete")).toBe(false);
  await dialog.getByRole("button", { name: "Delete standup" }).click();
  await expect(page.getByText("Not found, or not yours to change")).toBeVisible();
  await expect(dialog).toBeVisible();
});

test("history filters reach the server and the page exports to CSV", async ({ page }) => {
  const calls = await mockApi(page);
  await page.goto("/history");
  await page.getByRole("tab", { name: "Skipped" }).click();
  await page.getByLabel("Date").fill("2026-12-24");
  await expect.poll(() => decodeURIComponent(calls.findLast((call) => call.path === "standups/history")!.search)).toContain("search=is:skipped+date:2026-12-24");
  await expect(page).toHaveURL(/status=skipped/);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = readFileSync(await (await download).path(), "utf8");
  expect(csv.split("\n")[0]).toBe('"Date","User","Status","What did you accomplish yesterday?","What will you do today?","Are you stuck anywhere?"');
  expect(csv).toContain('"Blocked waiting for PR #142 review."');
});

test("lists say when they are empty, filtered out or broken", async ({ page }) => {
  let broken = true;
  await mockApi(page, {
    "managed-polls": (route: import("@playwright/test").Route) =>
      route.fulfill({
        status: broken ? 500 : 200,
        headers: { "Access-Control-Allow-Origin": "*" },
        contentType: "application/json",
        body: broken ? JSON.stringify({ error: "Database is asleep" }) : JSON.stringify({ data: [], total_count: 0, page: 1, total_pages: 0 }),
      }),
  });
  await page.goto("/polls");
  await expect(page.getByText("Database is asleep")).toBeVisible();
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No polls yet")).toBeVisible();
  await page.getByRole("searchbox").fill("lunch");
  await expect(page.getByText("No polls match")).toBeVisible();
});

test("an expired session goes back to login", async ({ page }) => {
  await page.route(/\/api\//, (route) => route.fulfill({ status: 401, contentType: "text/plain", body: "Invalid or expired token\n", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } }));
  await page.goto("/login");
  await page.evaluate(() => localStorage.setItem("token", "old"));
  await page.goto("/dashboard");
  await expect(page.getByText("Your session ended.")).toBeVisible();
});

test("today says who is missing and updates when they answer", async ({ page }) => {
  let status = "waiting";
  const asks = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
  await mockApi(page, {
    "dashboard/today": (route: import("@playwright/test").Route) =>
      route.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: [
          {
            id: 1,
            name: "Backend daily",
            people: [
              { user_id: "1", username: "jonas", avatar: "", asks_at: asks(-2), status },
              { user_id: "2", username: "sarahp", avatar: "", asks_at: asks(3), status: "later" },
            ],
          },
        ],
      }),
  });
  let send: (message: string) => void = () => {};
  await page.routeWebSocket(/\/api\/ws/, (socket) => {
    send = (message) => socket.send(message);
  });
  await page.goto("/dashboard");
  const today = page.getByRole("region", { name: "Today" });
  await expect(today.getByText("Waiting for jonas")).toBeVisible();
  await expect(page.getByText("Live. New answers")).toBeVisible();

  status = "answered";
  send('{"type":"NEW_STANDUP_REPORT"}');
  await expect(today.getByText(/^Next is sarahp at/)).toBeVisible();
});

test("the keyboard search opens pages and standups", async ({ page }) => {
  await mockApi(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Control+k");
  const search = page.getByRole("dialog", { name: "Command palette" });
  await expect(search.getByRole("option", { name: "Friday retro" })).toBeVisible();
  await checkPage(page);
  await page.keyboard.type("backend");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/standups/1");
  await expect(search).toHaveCount(0);

  await page.getByRole("button", { name: /Search/ }).click();
  await page.keyboard.type("settings");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/settings");
});

test("the theme can be switched from the dashboard", async ({ page }) => {
  await mockApi(page);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f2f3f5");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("dark theme");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("a new user gets setup steps until they hide them", async ({ page }) => {
  await mockApi(page, {
    "user-guilds": [{ id: "g3", name: "Book club", bot_present: false }],
    "user/settings/get": { timezone: "UTC" },
    "dashboard/today": [],
    "dashboard/stats": { total_teams: 0, total_members: 0, recent_reports: 0, weekly_data: null, busiest_day: "", breakdown_data: null, blockers: null },
  });
  await page.goto("/dashboard");
  const steps = page.getByRole("region", { name: "Set up AsyncFlow" });
  await expect(steps.getByText("0 of 4 done").first()).toBeAttached();
  await checkPage(page);
  await steps.getByRole("button", { name: "Set your timezone" }).click();
  await steps.getByRole("button", { name: "Open settings" }).click();
  await expect(page).toHaveURL("/settings");
  await page.goBack();
  await steps.getByRole("button", { name: "Hide" }).click();
  await expect(steps).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("No standups yet")).toBeVisible();
  await expect(steps).toHaveCount(0);
});

test("somebody already set up never sees the steps", async ({ page }) => {
  await mockApi(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("region", { name: "Today" }).getByText("Waiting for jonas")).toBeVisible();
  await expect(page.getByRole("region", { name: "Set up AsyncFlow" })).toHaveCount(0);
});

test("adding a member shows at once and goes back if it fails", async ({ page }) => {
  let answer = () => {};
  await mockApi(page, {
    "standups/add-member": async (route: import("@playwright/test").Route) => {
      await new Promise<void>((resolve) => (answer = resolve));
      await route.fulfill({ status: 500, headers: { "Access-Control-Allow-Origin": "*" }, body: "Could not add them" });
    },
  });
  await page.goto("/standups/1");
  await page.getByRole("button", { name: "Add tomasz" }).click();
  await expect(page.getByRole("button", { name: "Remove tomasz" })).toBeVisible();
  await expect(page.getByText("6 of 7 taking part")).toBeVisible();
  answer();
  await expect(page.getByText("Could not add them")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add tomasz" })).toBeVisible();
});

test("a whole row opens the standup", async ({ page }) => {
  await mockApi(page);
  await page.goto("/standups");
  await page.getByText("#mobile").click({ force: true }); // the name's link lies over the row
  await expect(page).toHaveURL("/standups/2");
});
