import { type Journal, sampleJournal } from "./areas.ts";
export const quests = [
  {
    title: "Drink water",
    unit: "glasses",
    target: 8,
    step: 1,
    area: "Hydration",
    tip: "Keep a glass nearby and take a sip when you feel thirsty.",
  },
  {
    title: "Move your body",
    unit: "min",
    target: 30,
    step: 5,
    area: "Movement",
    tip: "Pick a comfortable stretch or a short walk. Seated movement counts too.",
  },
  {
    title: "Eat balanced meals",
    unit: "meals",
    target: 3,
    step: 1,
    area: "Nutrition",
    tip: "Choose a meal you enjoy. Add a colorful fruit or vegetable if you like.",
  },
  {
    title: "Log your sleep",
    unit: "hours",
    target: 8,
    step: 0.5,
    area: "Sleep",
    tip: "Record last night’s sleep. Take a moment to plan your wind-down routine.",
  },
  {
    title: "Mindful pause",
    unit: "min",
    target: 5,
    step: 1,
    area: "Mindfulness",
    tip: "Set your phone down for a quiet moment and notice the sounds around you.",
  },
  {
    title: "Self-care check-in",
    unit: "check-in",
    target: 1,
    step: 1,
    area: "Self-care",
    tip: "Make a little time for yourself or review your upcoming appointments.",
  },
];
export const moods = ["Rough", "Low", "Okay", "Good", "Great"];
export const plants = ["Tulips", "Sunflower", "Lavender", "Citrus tree"];
export const levels = [
  "Seed",
  "Sprout",
  "Seedling",
  "Sapling",
  "Blossom",
  "Evergreen",
];
export type Day = {
  values: number[];
  goals: number[];
  mood?: number;
  note?: string;
  meals: string[];
  eaten: boolean[];
};
export type Care = {
  id: string;
  title: string;
  date: string;
  done: boolean;
  note: string;
};
export type Life = {
  journal?: Journal;
  name: string;
  avatar: number;
  goals: number[];
  days: Record<string, Day>;
  care: Care[];
  groceries: { text: string; done: boolean }[];
  owned: number[];
  challenge?: { start: string; index: number };
  demo: boolean;
};
export const dateKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export function shift(key: string, delta: number) {
  let d = new Date(key + "T12:00");
  d.setDate(d.getDate() + delta);
  return dateKey(d);
}
export const fmt = (
  key: string,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) => new Date(key + "T12:00").toLocaleDateString("en-US", opts);
export const emptyDay = (goals: number[]): Day => ({
  goals,
  values: goals.map(() => 0),
  meals: ["", "", ""],
  eaten: [false, false, false],
});
export function score(d?: Day) {
  return d ? d.values.filter((v, i) => v >= d.goals[i]).length : 0;
}
export const total = (l: Life) =>
  Object.values(l.days).reduce((v, d) => v + score(d), 0);
export const cost = (i: number) => [40, 80, 120, 160][i];
export const points = (l: Life) =>
  total(l) * 10 - l.owned.reduce((a, i) => a + cost(i), 0);
export function updateDay(l: Life, k: string, part: Partial<Day>) {
  let next = { ...(l.days[k] ?? emptyDay(l.goals)), ...part };
  return { ...l, days: { ...l.days, [k]: next } };
}
export function createLife(today: string, demo = false): Life {
  const goals = quests.map((q) => q.target);
  const life: Life = {
    goals,
    name: demo ? "Alex" : "Friend",
    avatar: 0,
    days: {},
    care: [],
    groceries: [],
    owned: [],
    demo,
  };
  if (demo) {
    life.journal = sampleJournal(today, shift(today, 1), shift(today, 90));
    [3, 4, 6, 3, 5, 4, 2].forEach((n, i) => {
      let day = emptyDay(goals);
      day.values =
        i === 6 ? [5, 30, 2, 8, 0, 0] : goals.map((v, j) => (j < n ? v : 0));
      if (i < 6) day.mood = [3, 2, 4, 3, 4, 3][i];
      life.days[shift(today, i - 6)] = day;
    });
    life.days[today].meals = [
      "Banana oatmeal",
      "Chicken tinola",
      "Tofu and veggie rice bowl",
    ];
    life.days[today].eaten = [true, true, false];
  }
  return life;
}
export function streak(l: Life, key: string) {
  let n = 0;
  if (!score(l.days[key])) key = shift(key, -1);
  while (score(l.days[key])) {
    n++;
    key = shift(key, -1);
  }
  return n;
}
export function challengeStats(l: Life, today: string) {
  const c = l.challenge;
  if (!c) return null;
  const end = shift(c.start, 29);
  const count = Object.entries(l.days).filter(
    ([k, d]) =>
      k >= c.start &&
      k <= end &&
      k <= today &&
      d.values[c.index] >= d.goals[c.index],
  ).length;
  return { count, end, finished: today > end || count === 30 };
}
export const recipes = [
  [
    "Banana oatmeal",
    "oats, milk, banana, cinnamon",
    "Simmer oats with milk until soft. Top with sliced banana and cinnamon.",
  ],
  [
    "Egg and tomato toast",
    "eggs, tomato, bread",
    "Scramble eggs until set. Spoon onto toast with chopped tomato.",
  ],
  [
    "Mango yogurt bowl",
    "mango, plain yogurt, oats",
    "Layer diced mango with yogurt and toasted oats.",
  ],
  [
    "Mung bean stew",
    "cooked mung beans, spinach, garlic, rice",
    "Sauté garlic, stir in cooked beans and water, simmer and add spinach. Serve with rice.",
  ],
  [
    "Tofu and veggie rice bowl",
    "tofu, carrots, broccoli, rice",
    "Brown cubed tofu, stir-fry with chopped vegetables until tender and serve over rice.",
  ],
  [
    "Tuna cucumber wrap",
    "canned tuna, cucumber, tortilla, lettuce",
    "Drain tuna, slice the cucumber and roll together with lettuce in a tortilla.",
  ],
  [
    "Chicken tinola",
    "cooked chicken, ginger, green papaya, malunggay, broth",
    "Simmer sliced ginger and papaya in broth until tender. Stir in cooked chicken and malunggay, then heat through.",
  ],
  [
    "Chickpea salad",
    "cooked chickpeas, cucumber, tomato, calamansi",
    "Combine chopped vegetables with chickpeas. Finish with fresh calamansi juice.",
  ],
  [
    "Squash and coconut stew",
    "squash, coconut milk, green beans, tofu",
    "Simmer cubed squash and green beans in coconut milk until tender. Stir in browned tofu and heat through.",
  ],
];
