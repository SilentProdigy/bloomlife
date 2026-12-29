import { test } from "node:test";
import assert from "node:assert/strict";
import { weekly, weekStart, monthly, cents, complete } from "../app/areas.ts";
import { createLife, points } from "../app/model.ts";
const today = "2026-12-30";
test("existing records retain their points and work with no six F data", () => {
  const l = createLife(today, true);
  delete l.journal;
  const start = weekStart(today);
  assert.equal(start, "2026-12-28");
  assert.equal(weekStart("2027-01-03"), start);
  assert.equal(weekly(l, start, today).active, 1);
  assert.equal(points(l), 270);
});
test("weekly review counts each area once and keeps planned activity separate", () => {
  const l = createLife(today);
  const entries = [
    { date: today, kind: "learning", minutes: 25 },
    { date: today, kind: "learning", minutes: 20 },
    { date: today, kind: "family" },
    { date: "2026-12-20", kind: "faith", answered: today },
    {
      date: today,
      kind: "future",
      created: "2026-12-20",
      steps: [{ text: "one" }],
    },
  ];
  l.journal = { entries };
  const review = () => weekly(l, weekStart(today), today);
  assert.equal(review().minutes, 45);
  assert.equal(review().active, 2);
  assert.equal(review().days.learning.size, 1);
  assert.equal(complete(entries[4]), false);
  entries[2].completed = today;
  entries[4].steps[0].done = today;
  assert.equal(complete(entries[4]), true);
  assert.equal(review().active, 4);
});
test("giving counts once and all arithmetic stays in centavos", () => {
  const entries = ["Income", "Giving", "Expense", "Expense"].map(
    (category, i) => ({
      kind: "finances",
      date: i === 3 ? "2027-01-01" : today,
      category,
      cents: cents(["1000.50", "99.99", "0.01", "20"][i]),
    }),
  );
  const m = monthly(entries, "2026-12");
  assert.equal(m.income, 100050);
  assert.equal(m.giving, 9999);
  assert.equal(m.spending, 10000);
  assert.equal(m.net, 90050);
  assert.equal(monthly(entries, "2027-01").net, -2000);
});
