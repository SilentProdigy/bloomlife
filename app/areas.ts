import type { Life } from "./model";
export const modules = [
  {
    key: "fitness",
    name: "Fitness and Health",
    page: 0,
    prompt: "Log a wellness quest",
  },
  {
    key: "learning",
    name: "Faculty of Learning",
    page: 9,
    prompt: "Record a study session",
  },
  { key: "faith", name: "Faith", page: 10, prompt: "Write a reflection" },
  {
    key: "finances",
    name: "Finances",
    page: 11,
    prompt: "Track income and spending",
  },
  { key: "family", name: "Family", page: 12, prompt: "Plan time together" },
  { key: "future", name: "Future", page: 13, prompt: "Set a goal" },
] as const;
export type Area = (typeof modules)[number]["key"];
export type Focus = Exclude<Area, "fitness">;
type Base = { id: string; title: string; date: string; note: string };
export type Session = Base & { kind: "learning"; minutes: number };
export type Reflection = Base & {
  kind: "faith";
  category: string;
  reference: string;
  answered?: string;
};
export type Transaction = Base & {
  kind: "finances";
  category: string;
  cents: number;
};
export type EventPlan = Base & {
  kind: "family";
  who: string;
  completed?: string;
};
export type Goal = Base & {
  kind: "future";
  created: string;
  steps: { text: string; done?: string }[];
};
export type Entry = Session | Reflection | Transaction | EventPlan | Goal;
export type Journal = {
  entries: Entry[];
  minutes?: number;
  budgets?: Record<string, number>;
};
export const money = (cents: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    cents / 100,
  );
export const cents = (amount: string) => Math.round(Number(amount) * 100);
export function monthly(entries: Entry[], month: string) {
  const transactions = entries.filter(
    (e): e is Transaction =>
      e.kind === "finances" && e.date.slice(0, 7) === month,
  );
  let income = 0,
    spending = 0,
    giving = 0;
  for (const t of transactions) {
    if (t.category === "Income") income += t.cents;
    else {
      spending += t.cents;
      if (t.category === "Giving") giving += t.cents;
    }
  }
  return { transactions, income, spending, giving, net: income - spending };
}
export function weekStart(key: string) {
  const date = new Date(key + "T12:00");
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export const complete = (goal: Goal) =>
  goal.steps.length > 0 && goal.steps.every((s) => !!s.done);
export function weekly(l: Life, start: string, end: string) {
  const within = (date?: string) => !!date && date >= start && date <= end;
  const records = l.journal?.entries ?? [];
  const days: Record<Area, Set<string>> = {
    fitness: new Set(),
    learning: new Set(),
    faith: new Set(),
    finances: new Set(),
    family: new Set(),
    future: new Set(),
  };
  const mark = (key: Area, date?: string) => {
    if (date && within(date)) days[key].add(date);
  };
  for (const [key, d] of Object.entries(l.days))
    if (d.mood !== undefined || d.values.some((v) => v > 0))
      mark("fitness", key);
  let minutes = 0;
  for (const e of records) {
    switch (e.kind) {
      case "learning":
        mark("learning", e.date);
        if (within(e.date)) minutes += e.minutes;
        break;
      case "faith":
        mark("faith", e.date);
        mark("faith", e.answered);
        break;
      case "finances":
        mark("finances", e.date);
        break;
      case "family":
        mark("family", e.completed);
        break;
      case "future":
        mark("future", e.created);
        e.steps.forEach((s) => mark("future", s.done));
        break;
    }
  }
  return {
    days,
    minutes,
    active: modules.filter((m) => days[m.key].size > 0).length,
  };
}
export function sampleJournal(
  today: string,
  tomorrow: string,
  later: string,
): Journal {
  const base = { date: today, note: "" };
  return {
    entries: [
      {
        ...base,
        id: "study",
        kind: "learning",
        title: "Public speaking",
        minutes: 25,
        note: "Practice the opening with one clear story.",
      },
      {
        ...base,
        id: "reflection",
        kind: "faith",
        category: "Devotion",
        reference: "Psalm 23",
        title: "Finding rest",
        note: "Where can I make room for quiet this week?",
      },
      {
        ...base,
        id: "family",
        kind: "family",
        date: tomorrow,
        title: "Dinner together",
        who: "Everyone",
        note: "Take turns sharing a highlight of the week.",
      },
      {
        ...base,
        id: "future",
        kind: "future",
        created: today,
        date: later,
        title: "Start a community garden",
        steps: [
          { text: "Choose a location", done: today },
          { text: "Invite volunteers" },
          { text: "Plant the first seeds" },
        ],
      },
    ],
  };
}
