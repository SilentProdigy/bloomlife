import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  UsersRound,
  Target,
} from "lucide-react";
import {
  type Entry,
  type Focus,
  type Journal,
  weekly,
  weekStart,
  money,
  cents,
  monthly,
  complete,
} from "./areas";
import { fmt, shift } from "./model";
import { type Dashboard, Art } from "./overview";
import { Sheet } from "./ui";

const labels = {
  learning: ["Study time", "Log session", "Study topic", "What did you learn?"],
  faith: ["Faith journal", "New entry", "Title", "Prayer or reflection"],
  finances: ["Monthly budget", "Add transaction", "Description", "Notes"],
  family: ["Time together", "Plan activity", "Activity", "Plan or memory"],
  future: ["My goals", "New goal", "Goal", "Why does this matter?"],
};
const filters = {
  faith: ["Prayer", "Devotion", "Bible study", "Sermon", "Gratitude"],
  finances: ["Expense", "Income", "Giving"],
};
type Props = Dashboard & {
  area: Focus;
  change: (life: Dashboard["life"]) => void;
};
export function JournalPage({ life, today, go, area, change }: Props) {
  const data = life.journal ?? { entries: [] };
  const [month, setMonth] = useState(today.slice(0, 7)),
    [edit, setEdit] = useState<Entry | "new" | "target" | null>(null),
    [filter, choose] = useState("All"),
    [confirmId, remove] = useState(""),
    [notice, alert] = useState("");
  const { minutes } = weekly(life, weekStart(today), today),
    target = data.minutes ?? 60;
  const records = data.entries.filter((e) => e.kind === area);
  const ledger = monthly(records, month);
  const budget = data.budgets?.[month];
  const plans = records.filter((e) => e.kind === "family" && !e.completed);
  const finished = records.filter(
    (e) => e.kind === "future" && complete(e),
  ).length;
  const openPrayers = records.filter(
    (e) => e.kind === "faith" && e.category === "Prayer" && !e.answered,
  ).length;
  const [headline, add, title] = labels[area];
  const list = (area === "finances" ? ledger.transactions : records)
    .filter((e) => {
      if (filter === "All") return true;
      if (e.kind === "faith")
        return filter === "Answered" ? !!e.answered : e.category === filter;
      if (e.kind === "future") return complete(e) === (filter === "Completed");
      if (e.kind === "family")
        return !!e.completed === (filter === "Completed");
      return true;
    })
    .sort((a, b) => {
      if (
        a.kind === "family" &&
        b.kind === "family" &&
        !!a.completed !== !!b.completed
      )
        return a.completed ? 1 : -1;
      if (
        a.kind === "future" &&
        b.kind === "future" &&
        complete(a) !== complete(b)
      )
        return complete(a) ? 1 : -1;
      return (
        (area === "family" || area === "future" ? 1 : -1) *
        a.date.localeCompare(b.date)
      );
    });
  function commit(patch: Partial<Journal>) {
    change({ ...life, journal: { ...data, ...patch } });
  }
  function save(e: Entry) {
    commit({ entries: [e, ...data.entries.filter((x) => x.id !== e.id)] });
    if (e.kind === "finances") setMonth(e.date.slice(0, 7));
    choose("All");
    setEdit(null);
    alert("Saved");
  }
  function move(delta: number) {
    const first = month + "-01";
    setMonth(shift(first, delta < 0 ? -1 : 31).slice(0, 7));
  }
  const stat = {
    learning: minutes + " / " + target + " min this week",
    faith: openPrayers + " open prayer" + (openPrayers === 1 ? "" : "s"),
    finances: money(ledger.net) + " net",
    family: plans.length + " open " + (plans.length === 1 ? "plan" : "plans"),
    future: finished + " of " + records.length + " goals reached",
  }[area];
  const tabs =
    area === "faith"
      ? [...filters.faith, "Answered"]
      : area === "family" || area === "future"
        ? ["Open", "Completed"]
        : [];
  const isBudget = area === "finances";
  return (
    <>
      <section className={"summary " + area}>
        <Art area={area} />
        <div className="flow">
          <h2>{headline}</h2>
          <strong>{stat}</strong>
          {area === "learning" && (
            <div className="meter">
              <div
                style={{ width: Math.min(100, (minutes * 100) / target) + "%" }}
              />
            </div>
          )}
          {area === "faith" && (
            <p>
              Keep prayers, Scripture references and reflections in your own
              journal.
            </p>
          )}
          {area === "family" && (
            <p>Your personal plans stay separate from Family circle.</p>
          )}
          {area === "future" && (
            <p>Make a plan and check off each milestone as you go.</p>
          )}
          {(area === "learning" || isBudget) && (
            <button className="link" onClick={() => setEdit("target")}>
              <Target size={16} />
              {isBudget ? "Set monthly budget" : "Edit weekly goal"}
            </button>
          )}
        </div>
        <button
          className="primary"
          onClick={() => {
            alert("");
            setEdit("new");
          }}
        >
          <Plus size={18} />
          {add}
        </button>
      </section>
      {isBudget && (
        <section className="card flow">
          <div className="row">
            <button
              className="icon"
              aria-label="Previous month"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <h2>{fmt(month + "-01", { month: "long", year: "numeric" })}</h2>
            <button
              disabled={month >= today.slice(0, 7)}
              aria-label="Next month"
              className="icon"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="totals">
            {[
              ["Income", ledger.income],
              ["Expenses", ledger.spending - ledger.giving],
              ["Giving", ledger.giving],
              ["Budget", budget],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <small>{label}</small>
                <b>{typeof value === "number" ? money(value) : "Unset"}</b>
              </div>
            ))}
          </div>
          {budget !== undefined && (
            <>
              <div className="meter">
                <div
                  style={{
                    width:
                      Math.min(100, (ledger.spending * 100) / budget) + "%",
                    background:
                      budget < ledger.spending ? "#c55c37" : undefined,
                  }}
                />
              </div>
              <p>
                {money(Math.abs(budget - ledger.spending))}{" "}
                {budget < ledger.spending ? "over budget" : "remaining"} ·
                Expenses and giving count toward the budget.
              </p>
            </>
          )}
        </section>
      )}
      {area === "family" && (
        <button className="card row circle-button" onClick={() => go(4)}>
          <UsersRound />
          <b>Family circle</b>
          <span>Shared wellness quests</span>
          <ChevronRight />
        </button>
      )}
      <section className="card flow">
        <div className="row">
          <h2>
            {
              {
                learning: "Study sessions",
                faith: "Journal entries",
                finances: "Transactions",
                family: "Family activities",
                future: "Goals",
              }[area]
            }
          </h2>
          <small role="status">{notice}</small>
        </div>
        {!!tabs.length && (
          <div className="tabs">
            {["All", ...tabs].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => choose(f)}
              >
                {f}
              </button>
            ))}
          </div>
        )}
        {!list.length && (
          <div className="empty-area">
            <p>
              {filter !== "All"
                ? "No matching entries."
                : isBudget
                  ? "No transactions for this month."
                  : "No entries yet."}
            </p>
            {filter !== "All" && (
              <button className="link" onClick={() => choose("All")}>
                Show all
              </button>
            )}
          </div>
        )}
        {list.map((e) => (
          <article className="line flow record" key={e.id}>
            <div className="row">
              <div className="record-title">
                <h3>{e.title}</h3>
                <small>
                  {e.kind === "future" ? "Target · " : ""}
                  {fmt(e.date, { dateStyle: "medium" })}
                  {e.kind === "learning" && " · " + e.minutes + " min"}
                  {e.kind === "family" && e.who && " · " + e.who}
                  {(e.kind === "faith" || e.kind === "finances") &&
                    " · " + e.category}
                  {e.kind === "faith" && e.reference && " · " + e.reference}
                  {((e.kind === "future" && !complete(e)) ||
                    (e.kind === "family" && !e.completed)) &&
                    e.date < today &&
                    " · Past due"}
                </small>
              </div>
              <button
                className="icon"
                aria-label={"Edit " + e.title}
                onClick={() => {
                  alert("");
                  setEdit(e);
                }}
              >
                <Pencil size={17} />
              </button>
              <button
                className="icon"
                aria-label={"Delete " + e.title}
                onClick={() => remove(e.id)}
              >
                <Trash2 size={17} />
              </button>
            </div>
            {e.kind === "finances" && (
              <b className={e.category === "Income" ? "positive" : ""}>
                {e.category === "Income" ? "+" : "−"}
                {money(e.cents)}
              </b>
            )}
            {e.note && <p className="whitespace-pre-wrap">{e.note}</p>}
            {e.kind === "faith" && e.category === "Prayer" && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!e.answered}
                  onChange={() =>
                    save({ ...e, answered: e.answered ? undefined : today })
                  }
                />
                Answered{e.answered ? " · " + fmt(e.answered) : ""}
              </label>
            )}
            {e.kind === "family" && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!e.completed}
                  onChange={() =>
                    save({ ...e, completed: e.completed ? undefined : today })
                  }
                />
                Completed{e.completed ? " · " + fmt(e.completed) : ""}
              </label>
            )}
            {e.kind === "future" && (
              <>
                <small>
                  {e.steps.filter((s) => s.done).length} of {e.steps.length}{" "}
                  milestones complete
                </small>
                <div className="meter">
                  <div
                    style={{
                      width:
                        (e.steps.filter((s) => s.done).length * 100) /
                          e.steps.length +
                        "%",
                    }}
                  />
                </div>
                {e.steps.map((s, i) => (
                  <label className="check" key={i}>
                    <input
                      type="checkbox"
                      checked={!!s.done}
                      onChange={() =>
                        save({
                          ...e,
                          steps: e.steps.map((step, j) =>
                            j !== i
                              ? step
                              : {
                                  ...step,
                                  done: step.done ? undefined : today,
                                },
                          ),
                        })
                      }
                    />
                    {s.text}
                  </label>
                ))}
              </>
            )}
          </article>
        ))}
      </section>
      {edit === "target" && (
        <Sheet
          title={isBudget ? "Monthly budget" : "Weekly study goal"}
          close={() => setEdit(null)}
        >
          <form
            className="flow"
            onSubmit={(event) => {
              event.preventDefault();
              const value = String(
                new FormData(event.currentTarget).get("target"),
              );
              commit(
                isBudget
                  ? { budgets: { ...data.budgets, [month]: cents(value) } }
                  : { minutes: Number(value) },
              );
              setEdit(null);
            }}
          >
            <label>
              {isBudget
                ? fmt(month + "-01", { month: "long", year: "numeric" }) +
                  " budget (₱)"
                : "Minutes per week"}
              <input
                name="target"
                type="number"
                required
                min={isBudget ? 0.01 : 1}
                max={isBudget ? 999999999 : 10080}
                step={isBudget ? 0.01 : 1}
                defaultValue={isBudget ? (budget ? budget / 100 : "") : target}
              />
            </label>
            <button className="primary">Save target</button>
            {isBudget && budget !== undefined && (
              <button
                className="danger"
                type="button"
                onClick={() => {
                  const budgets = { ...data.budgets };
                  delete budgets[month];
                  commit({ budgets });
                  setEdit(null);
                }}
              >
                Remove budget
              </button>
            )}
          </form>
        </Sheet>
      )}
      {edit && edit !== "target" && (
        <Editor
          area={area}
          initial={edit === "new" ? undefined : edit}
          today={today}
          defaultDate={
            isBudget && month !== today.slice(0, 7) ? month + "-01" : today
          }
          save={save}
          close={() => setEdit(null)}
        />
      )}
      {confirmId && (
        <Sheet
          title={
            "Delete " +
            (area === "finances"
              ? "transaction"
              : area === "faith"
                ? "journal entry"
                : title.toLowerCase()) +
            "?"
          }
          close={() => remove("")}
        >
          <p>
            “{records.find((e) => e.id === confirmId)?.title}” will be removed
            from your profile.
          </p>
          <button
            className="primary"
            onClick={() => {
              commit({
                entries: data.entries.filter((e) => e.id !== confirmId),
              });
              remove("");
              alert("Deleted");
            }}
          >
            Confirm deletion
          </button>
          <button onClick={() => remove("")}>Cancel</button>
        </Sheet>
      )}
    </>
  );
}

type EditProps = {
  initial?: Entry;
  area: Focus;
  today: string;
  defaultDate: string;
  save: (e: Entry) => void;
  close: () => void;
};
function Editor({
  initial: e,
  area,
  today,
  defaultDate,
  save,
  close,
}: EditProps) {
  const [, add, title, hint] = labels[area];
  const [steps, setSteps] = useState<{ text: string; done?: string }[]>(
    e?.kind === "future" ? e.steps : [{ text: "" }],
  );
  const categories =
    area === "faith" || area === "finances" ? filters[area] : null;
  const [category, select] = useState(
    e && (e.kind === "faith" || e.kind === "finances")
      ? e.category
      : (categories?.[0] ?? ""),
  );
  const [error, fail] = useState("");
  return (
    <Sheet title={e ? "Edit entry" : add} close={close}>
      <form
        className="flow entry-form"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget),
            read = (k: string) => String(fields.get(k) ?? "").trim();
          const base = {
            id: e?.id ?? crypto.randomUUID(),
            title: read("title"),
            note: read("note"),
            date: read("date"),
          };
          if (!base.title) return fail("Please enter a title.");
          switch (area) {
            case "learning":
              return save({
                ...base,
                kind: area,
                minutes: Number(read("minutes")),
              });
            case "faith":
              return save({
                ...base,
                kind: area,
                category,
                reference: read("reference"),
                answered:
                  category === "Prayer" && e?.kind === "faith"
                    ? e.answered
                    : undefined,
              });
            case "finances":
              return save({
                ...base,
                kind: area,
                category,
                cents: cents(read("amount")),
              });
            case "family":
              return save({
                ...base,
                kind: area,
                who: read("who"),
                completed: e?.kind === "family" ? e.completed : undefined,
              });
            case "future":
              if (steps.some((s) => !s.text.trim()))
                return fail("Each milestone needs a name.");
              return save({
                ...base,
                kind: area,
                created: e?.kind === "future" ? e.created : today,
                steps,
              });
          }
        }}
      >
        {categories && (
          <label>
            Type
            <select value={category} onChange={(ev) => select(ev.target.value)}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          {title}
          <input
            name="title"
            required
            maxLength={110}
            defaultValue={e?.title}
          />
        </label>
        {area === "learning" && (
          <label>
            Minutes studied
            <input
              name="minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="1440"
              required
              defaultValue={e?.kind === "learning" ? e.minutes : 30}
            />
          </label>
        )}
        {area === "faith" && (
          <label>
            Scripture reference (optional)
            <input
              name="reference"
              maxLength={120}
              defaultValue={e?.kind === "faith" ? e.reference : ""}
              placeholder="e.g. John 15:5"
            />
          </label>
        )}
        {area === "finances" && (
          <label>
            Amount (₱)
            <input
              type="number"
              min=".01"
              max="999999999"
              step=".01"
              inputMode="decimal"
              name="amount"
              required
              defaultValue={e?.kind === "finances" ? e.cents / 100 : ""}
            />
          </label>
        )}
        {area === "family" && (
          <label>
            With whom (optional)
            <input
              name="who"
              maxLength={120}
              defaultValue={e?.kind === "family" ? e.who : ""}
            />
          </label>
        )}
        <label>
          {area === "future" ? "Target date" : "Date"}
          <input
            name="date"
            type="date"
            min="1900-01-01"
            max={area === "family" || area === "future" ? "9999-12-31" : today}
            defaultValue={
              e?.date ?? (area === "future" ? shift(today, 30) : defaultDate)
            }
            required
          />
        </label>
        {area === "future" && (
          <fieldset className="flow">
            <legend>Milestones</legend>
            {steps.map((step, i) => (
              <div className="row" key={i}>
                <input
                  aria-label={"Milestone " + (i + 1)}
                  maxLength={150}
                  required
                  value={step.text}
                  onChange={(ev) =>
                    setSteps(
                      steps.map((s, j) =>
                        i === j ? { ...s, text: ev.target.value } : s,
                      ),
                    )
                  }
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    className="icon"
                    aria-label={"Remove milestone " + (i + 1)}
                    onClick={() => setSteps(steps.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="link"
              onClick={() => setSteps([...steps, { text: "" }])}
            >
              <Plus size={16} />
              Add milestone
            </button>
          </fieldset>
        )}
        <label>
          {hint}
          <textarea name="note" maxLength={3000} defaultValue={e?.note} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save entry</button>
      </form>
    </Sheet>
  );
}
