import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { type Life, fmt, shift, score } from "./model";
import { modules, weekly, weekStart, complete, type Area } from "./areas";
export type Dashboard = { life: Life; today: string; go: (p: number) => void };
export function Art({ area }: { area: Area }) {
  const index = modules.findIndex((m) => m.key === area);
  return (
    <span
      aria-hidden
      className="area-art"
      style={{
        backgroundPosition:
          (index % 3) * 50 + "% " + Math.floor(index / 3) * 100 + "%",
      }}
    />
  );
}
const plural = (n: number, label: string, many = label + "s") =>
  n + " " + (n === 1 ? label : many);
export function Overview({ life: l, today, go }: Dashboard) {
  const start = weekStart(today),
    { active, days, minutes } = weekly(l, start, today);
  const records = l.journal?.entries ?? [];
  const count = (key: Area) => records.filter((e) => e.kind === key).length;
  const plans = records.filter((e) => e.kind === "family" && !e.completed);
  const goals = records.filter((e) => e.kind === "future" && !complete(e));
  const monthly = records.filter(
    (e) => e.kind === "finances" && e.date.slice(0, 7) === today.slice(0, 7),
  );
  const status: Record<Area, string> = {
    fitness: score(l.days[today]) + " of 6 quests today",
    learning: minutes ? minutes + " min this week" : "",
    faith: count("faith")
      ? plural(count("faith"), "journal entry", "journal entries")
      : "",
    finances: monthly.length
      ? plural(monthly.length, "transaction") + " this month"
      : "",
    family: plans.length
      ? plural(plans.length, "activity", "activities") + " planned"
      : "",
    future: goals.length ? plural(goals.length, "active goal") : "",
  };
  return (
    <>
      <section className="hero sixhero">
        <div className="spark s1">✦</div>
        <div className="spark s2">✦</div>
        <div className="heroText">
          <div className="level">
            <CalendarDays size={15} />
            {fmt(start)} – {fmt(shift(start, 6))}
          </div>
          <h2>Your week in bloom</h2>
          <div className="meterText">{active} of 6 areas active</div>
          <div className="segments">
            {modules.map((m) => (
              <span className={days[m.key].size ? "lit" : ""} key={m.key} />
            ))}
          </div>
          <button className="primary" onClick={() => go(3)}>
            Weekly review <ArrowRight size={17} />
          </button>
        </div>
      </section>
      <section className="area-grid-wrap">
        <h2>My 6 F’s</h2>
        <div className="area-grid">
          {modules.map((m, i) => (
            <motion.button
              key={m.key}
              className={"area-card " + m.key}
              aria-label={m.name}
              onClick={() => go(m.page)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Art area={m.key} />
              <span className="area-open">
                <ArrowRight size={18} />
              </span>
              <h3>{m.name}</h3>
              <p>{status[m.key] || m.prompt}</p>
            </motion.button>
          ))}
        </div>
      </section>
    </>
  );
}
export function Review({ life, today, go }: Dashboard) {
  const [offset, set] = useState(0);
  const start = shift(weekStart(today), offset * 7),
    end = shift(start, 6);
  const { active, days } = weekly(life, start, end > today ? today : end);
  const dates = Array.from({ length: 7 }, (_, i) => shift(start, i));
  return (
    <section className="card flow review">
      <div className="row">
        <h2>My 6 F’s</h2>
        <div className="row">
          <button
            className="icon"
            aria-label="Previous week"
            onClick={() => set(offset - 1)}
          >
            <ChevronLeft />
          </button>
          <b>
            {fmt(start)} – {fmt(end)}
          </b>
          <button
            className="icon"
            aria-label="Next week"
            disabled={!offset}
            onClick={() => set(offset + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <p>{active} of 6 areas active this week</p>
      <div className="weekgrid">
        <b />
        {dates.map((d) => (
          <small key={d}>{fmt(d, { weekday: "short" })}</small>
        ))}
      </div>
      {modules.map((m) => (
        <button className="weekgrid" key={m.key} onClick={() => go(m.page)}>
          <b>{m.name}</b>
          {dates.map((d) => (
            <span
              key={d}
              aria-label={fmt(d) + (days[m.key].has(d) ? " active" : "")}
              className={days[m.key].has(d) ? "logged" : ""}
            >
              {days[m.key].has(d) ? <Check size={14} /> : ""}
            </span>
          ))}
        </button>
      ))}
      <details>
        <summary>What counts as activity?</summary>
        <p>
          A wellness log or mood, study session, faith entry or answered prayer,
          transaction, completed family activity, new goal or finished milestone
          counts once per area per day. A check marks participation, without
          rating your faith or finances.
        </p>
      </details>
    </section>
  );
}
