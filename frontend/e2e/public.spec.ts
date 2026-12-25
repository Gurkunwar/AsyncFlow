import { expect, test } from "@playwright/test";
import { checkPage } from "./check-page";
import { mockApi } from "./mock-api";

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const path of ["/", "/how-its-built", "/login"]) {
  test(`${path} is accessible, fits the screen and describes itself`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    await checkPage(page);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.asyncflow.space${path}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{50,}/);
    expect(errors).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the public pages can still be read", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Kill the sync meetings/);
    await expect(page.getByText("/create-standup")).toBeVisible();
    await page.goto("/how-its-built");
    await expect(page.getByRole("heading", { name: "Discord hangs up after three seconds" })).toBeVisible();
  });
});

test("a visitor can answer the demo standup", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("group", { name: "Try a standup" });
  await demo.getByRole("button", { name: "Fill Standup" }).click();
  await demo.getByLabel("What did you accomplish yesterday?").fill("Wrote the tests");
  await demo.getByRole("button", { name: "Submit" }).click();
  await demo.getByRole("button", { name: "Submit" }).click();
  await demo.getByLabel("Are you stuck anywhere?").fill("Not blocked at all");
  await demo.getByRole("button", { name: "Submit" }).click();
  await expect(demo.getByText("Standup complete! Your team has been notified.")).toBeVisible();
  await expect(demo.getByText("Wrote the tests")).toBeVisible();
  await expect(demo.getByText("Nothing here sounds like a blocker")).toBeVisible();

  await demo.getByRole("button", { name: "Start over" }).click();
  await demo.getByRole("button", { name: "Skip Today" }).click();
  await expect(demo.getByText("You skipped the standup today.")).toBeVisible();
});

test("a visitor can vote in the demo poll", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /Jira integration/ }).check();
  await expect(page.getByText("6 votes, ends in 24 hours")).toBeVisible();
  await expect(page.getByText("50%")).toHaveCount(2);
});

test("login goes to Discord and only accepts the answer it asked for", async ({ page }) => {
  await mockApi(page, { "auth/discord": { token: "t", user: { id: "1", username: "sarahp" } } }, { loggedIn: false });
  let state = "";
  await page.route("https://discord.com/**", (route) => {
    state = new URL(route.request().url()).searchParams.get("state")!;
    return route.fulfill({ body: "discord" });
  });

  await page.goto("/auth/callback?code=abc&state=forged");
  await expect(page.getByText("Discord did not confirm that login.")).toBeVisible();

  await page.getByRole("button", { name: "Log in with Discord" }).click();
  await expect(page.getByText("discord")).toBeVisible();
  await page.goto(`/auth/callback?code=abc&state=${state}`);
  await expect(page).toHaveURL("/dashboard");
});

test("the dashboard asks strangers to log in", async ({ page }) => {
  await page.goto("/standups/1");
  await expect(page).toHaveURL("/login");
});

test("an unknown address says so", async ({ page }) => {
  await page.goto("/nope");
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
});
