import test from "node:test";
import assert from "node:assert/strict";
import {
  createLife,
  shift,
  score,
  total,
  points,
  streak,
  challengeStats,
  emptyDay,
  updateDay,
} from "../app/model.ts";
const day = "2027-01-01";
test("local calendar handles month, leap year, and year boundaries", () => {
  assert.equal(shift(day, -1), "2026-12-31");
  assert.equal(shift("2028-02-28", 1), "2028-02-29");
});
test("personal data starts empty and is independent from demo history", () => {
  const d = createLife(day, true),
    l = createLife(day);
  assert.equal(total(l), 0);
  assert.equal(streak(d, day), 7);
  assert.equal(score(d.days[day]), 2);
  assert.equal(points(d), 270);
  assert.equal(points({ ...d, owned: [0, 1] }), 150);
});
test("repeated logging is idempotent, edits reverse points and preserve previous goals", () => {
  let l = createLife(day);
  const values = [8, 0, 0, 0, 0, 0];
  for (let j = 0; j < 3; j++) l = updateDay(l, day, { values });
  assert.equal(points(l), 10);
  assert.equal(points(updateDay(l, day, { values: [7, 0, 0, 0, 0, 0] })), 0);
  l.goals = [10, 30, 3, 8, 5, 1];
  assert.equal(points(l), 10);
  assert.equal(streak(l, shift(day, 1)), 1);
  assert.equal(streak(l, shift(day, 2)), 0);
});
test("30 day challenge ignores entries outside its date range", () => {
  let l = createLife(day);
  l.challenge = { start: day, index: 4 };
  for (let i = -1; i <= 30; i++)
    l = updateDay(l, shift(day, i), { values: l.goals });
  assert.equal(challengeStats(l, day).count, 1);
  assert.deepEqual(challengeStats(l, shift(day, 31)), {
    count: 30,
    end: "2027-01-30",
    finished: true,
  });
});
