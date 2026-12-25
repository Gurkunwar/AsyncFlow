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

test("the light theme is remembered and drawn before any script loads", async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto("/");
  await expect.poll(background).toBe("rgb(30, 31, 34)");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  await expect.poll(background).toBe("rgb(242, 243, 245)");

  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/how-its-built");
  await expect.poll(background).toBe("rgb(242, 243, 245)");
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  await page.unroute("**/*.js");

  await page.goto("/login");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
  await page.reload();
  await expect.poll(background).toBe("rgb(30, 31, 34)");
});

test("a visitor can move the day and see who has answered", async ({ page }) => {
  await page.goto("/");
  const day = page.getByRole("group", { name: "A day for a team of five in five cities" });
  // Nothing moves by itself for people who asked for less motion.
  await expect(day.getByRole("button", { name: "Play the day" })).toBeVisible();
  await expect(day.getByText("3 of 5 in")).toBeVisible();
  await day.getByRole("slider", { name: "Time of day" }).fill("23");
  await expect(day.getByText("5 of 5 in")).toBeVisible();
  await expect(day.getByRole("slider")).toHaveAttribute("aria-valuetext", "23:00 UTC");
  await day.getByRole("slider").fill("0");
  await expect(day.getByText("A new day starts")).toBeVisible();
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("the day plays until it is paused", async ({ page }) => {
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Time of day" });
    const start = Number(await slider.inputValue());
    await expect.poll(async () => Number(await slider.inputValue())).not.toBe(start);
    await page.getByRole("button", { name: "Pause the day" }).click();
    const stopped = await slider.inputValue();
    await page.waitForTimeout(300);
    expect(await slider.inputValue()).toBe(stopped);
  });
});

test("a visitor can compare one meeting with asking everyone in their morning", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("slider", { name: "Standup time" }).fill("10");
  await expect(page.getByText("Everyone is asked at 10:00 AM, five different moments.")).toBeVisible();
  await page.getByText("One meeting for all").click();
  await expect(page.getByText(/^Set for New York\. .*Tokyo.* should be asleep\.$/)).toBeVisible();
});

test("a visitor can set up a standup and look up a command", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Retrospective", { exact: true }).click();
  await expect(page.getByText("What went well this week?")).toBeVisible();
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]) await page.getByRole("checkbox", { name: day }).uncheck({ force: true });
  await expect(page.getByText("Never asks")).toBeVisible();

  await page.getByRole("textbox", { name: "Find a command" }).fill("/timez");
  await expect(page.getByRole("region", { name: "Slash commands" }).getByRole("term")).toHaveText(["/timezone"]);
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
