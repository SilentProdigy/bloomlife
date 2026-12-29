import { test, expect } from "@playwright/test";
test.setTimeout(30000);
test.use({
  baseURL: process.env.BASE_URL || "http://127.0.0.1:3040",
  launchOptions: { executablePath: process.env.CHROME, args: ["--no-sandbox"] },
  viewport: { width: 390, height: 844 },
});
test("mobile install assets, offline reload, logs and undo", async ({
  page: p,
  context,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await btn("Fitness and Health").click();
  await expect(btn("Add Drink water")).toBeVisible();
  const manifest = await (await p.request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await p.reload();
  for (let i = 0; i < 3; i++) await btn("Add Drink water").click();
  await expect(btn("280 petals")).toBeVisible();
  await expect(p.locator("div[aria-hidden] svg")).toBeAttached();
  await btn("Edit Drink water").click();
  await btn("Decrease").click();
  await btn("Save total").click();
  await expect(btn("270 petals")).toBeVisible();
  await btn("Great").click();
  await p.getByPlaceholder("What’s on your mind?").fill("Walked outside");
  await btn("Save check-in").click();
  await p.reload();
  await expect(btn("Great")).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByText("7 / 8 glasses")).toBeVisible();
  await btn("Edit check-in").click();
  await expect(p.locator("textarea")).toHaveValue("Walked outside");
  expect(errors).toEqual([]);
});
test("plan, shop, check off meals, change goals and start fresh", async ({
  page: p,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("/");
  await btn("Fitness and Health").click();
  await btn("Meal planner").click();
  await btn("Change").last().click();
  await btn("Squash and coconut stew").click();
  await p.locator("summary").last().click();
  await p
    .getByRole("button", { name: "Add ingredients to list" })
    .last()
    .click();
  await expect(p.getByText("coconut milk", { exact: true })).toBeVisible();
  await p.getByLabel("Squash and coconut stew").check();
  await btn("Daily quests").click();
  await expect(p.getByText("3 / 3 meals")).toBeVisible();
  await btn("Edit goals").click();
  await p.getByLabel("Hydration (glasses)").fill("7");
  await btn("Save goals").click();
  await expect(p.getByText("5 / 7 glasses")).toBeVisible();
  await btn("Start fresh").click();
  await p.getByLabel("Your name").fill("Sam");
  await btn("Replace and start fresh").click();
  await expect(p.getByText("0 of 6 areas active")).toBeVisible();
  await p.reload();
  await expect(p.getByRole("heading", { name: /Sam!/ })).toBeVisible();
  await expect(btn("0 petals")).toBeVisible();
});
test("desktop rewards, challenge, care reminders and navigation", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1300, height: 900 });
  await p.goto("/");
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await btn("Rewards").click();
  await btn("Get for 40").click();
  await expect(btn("230 petals")).toBeVisible();
  await btn("Visit garden").click();
  await btn("Drink water").click();
  await expect(p.getByText(/0 days completed/)).toBeVisible();
  await btn("Fitness and Health").click();
  await btn("Health care").click();
  await p.getByPlaceholder("Dental checkup").fill("Health visit");
  await btn("Save reminder").click();
  await btn("Reminders").click();
  await expect(p.getByRole("dialog").getByText(/Health visit/)).toBeVisible();
  await btn("Close").click();
  await btn("Family").click();
  await p.getByRole("button", { name: /Family circle/ }).click();
  await btn("Account & sync").click();
  await btn("Avatar 2").click();
  await expect(btn("Avatar 2")).toHaveAttribute("aria-pressed", "true");
  expect((await p.request.get("/api/reminders")).status()).toBe(401);
});
test("Chromium reports an installable PWA with valid icons", async ({
  page: p,
  context,
}) => {
  await p.goto("/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const client = await context.newCDPSession(p);
  await client.send("Page.enable");
  const manifest = await client.send("Page.getAppManifest");
  expect(manifest.errors.filter((e) => e.critical)).toEqual([]);
  const result = await client.send("Page.getInstallabilityErrors");
  expect(result.installabilityErrors).toEqual([]);
});
test("old profile adds a study session offline and stays compatible", async ({
  page: p,
  context,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await btn("Fitness and Health").click();
  await btn("Add Drink water").click();
  await p.evaluate(() => {
    const key = "bloom-v1-guest",
      old = JSON.parse(localStorage.getItem(key)!);
    delete old.data.journal;
    old.data.name = "Casey";
    localStorage.setItem(key, JSON.stringify(old));
  });
  await context.setOffline(true);
  await p.reload();
  await expect(p.getByText("6 / 8 glasses")).toBeVisible();
  await btn("All modules").click();
  await expect(p.getByRole("heading", { name: /Casey/ })).toBeVisible();
  await btn("Faculty of Learning").click();
  await btn("Log session").click();
  await p.getByLabel("Study topic").fill("Music theory");
  await btn("Save entry").click();
  await p.reload();
  await expect(p.getByText("30 / 60 min this week")).toBeVisible();
  await btn("Edit Music theory").click();
  await p.getByLabel("Minutes studied").fill("45");
  await btn("Save entry").click();
  await expect(p.getByText("45 / 60 min this week")).toBeVisible();
  await btn("All modules").click();
  await expect(p.getByText("2 of 6 areas active")).toBeVisible();
  await btn("Fitness and Health").click();
  await expect(p.getByText("6 / 8 glasses")).toBeVisible();
});
test("faith journal and monthly budget persist, can edit and delete transactions", async ({
  page: p,
}) => {
  test.setTimeout(30000);
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("/#faith");
  await btn("New entry").click();
  await p.getByLabel("Title", { exact: true }).fill("Wisdom");
  await p.getByLabel("Prayer or reflection").fill("Practice patience today");
  await btn("Save entry").click();
  await p.getByLabel("Answered").check();
  await btn("Answered").click();
  await expect(p.getByText("Wisdom")).toBeVisible();
  await btn("All modules").click();
  await btn("Finances").click();
  await btn("Set monthly budget").click();
  await p.getByLabel(/budget \(₱\)/).fill("1000");
  await btn("Save target").click();
  await btn("Add transaction").click();
  await p.getByRole("combobox", { name: "Type" }).selectOption("Giving");
  await p.getByLabel("Description").fill("Community pantry");
  await p.getByLabel("Amount (₱)").fill("200.25");
  await btn("Save entry").click();
  await p.reload();
  await expect(p.getByText(/799.75 remaining/)).toBeVisible();
  await btn("Previous month").click();
  await expect(p.getByText("Community pantry")).not.toBeVisible();
  await btn("Next month").click();
  await btn("Edit Community pantry").click();
  await p.getByLabel("Amount (₱)").fill("300");
  await btn("Save entry").click();
  await expect(p.getByText(/700.00 remaining/)).toBeVisible();
  await btn("Delete Community pantry").click();
  await btn("Confirm deletion").click();
  await expect(p.getByText(/1,000.00 remaining/)).toBeVisible();
  await btn("All modules").click();
  await expect(p.getByText("4 of 6 areas active")).toBeVisible();
});
test("family plans and future milestones appear in the review on completion", async ({
  page: p,
}) => {
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("/#family");
  await btn("Plan activity").click();
  await p.getByLabel("Activity", { exact: true }).fill("Board games");
  await btn("Save entry").click();
  await p
    .locator("article")
    .filter({ hasText: "Board games" })
    .getByRole("checkbox")
    .check();
  await btn("All modules").click();
  await expect(p.getByText("5 of 6 areas active")).toBeVisible();
  await btn("Future").click();
  await btn("New goal").click();
  await p.getByLabel("Goal", { exact: true }).fill("Learn guitar");
  await p.getByLabel("Milestone 1").fill("Find a teacher");
  await btn("Add milestone").click();
  await p.getByLabel("Milestone 2", { exact: true }).fill("First lesson");
  await btn("Save entry").click();
  await p.getByLabel("Find a teacher").check();
  await p.getByLabel("First lesson").check();
  await p.reload();
  await expect(p.getByText("1 of 2 goals reached")).toBeVisible();
  await btn("Insights").click();
  await expect(p.getByText("5 of 6 areas active this week")).toBeVisible();
});
