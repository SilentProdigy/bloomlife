import { useState, useEffect } from "react";
import {
  Trash2,
  Copy,
  Plus,
  ShoppingBasket,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Check,
} from "lucide-react";
import { db } from "./cloud";
import {
  type Life,
  emptyDay,
  updateDay,
  shift,
  fmt,
  recipes,
  dateKey,
  score,
} from "./model";
import { Item, Sheet } from "./ui";
type Props = { life: Life; today: string; change: (l: Life) => void };
export function Meals({ life, today, change }: Props) {
  const [key, day] = useState(today),
    [slot, pick] = useState(-1),
    [text, write] = useState(""),
    [food, add] = useState(""),
    [notice, notify] = useState("");
  const d = life.days[key] ?? emptyDay(life.goals);
  const labels = ["Breakfast", "Lunch", "Dinner"];
  function plan(i: number, name: string) {
    let meals = [...d.meals],
      eaten = [...d.eaten];
    meals[i] = name;
    eaten[i] = false;
    change(
      updateDay(life, key, {
        meals,
        eaten,
        values: d.values.map((v, j) =>
          j === 2 && d.eaten[i] ? Math.max(0, v - 1) : v,
        ),
      }),
    );
    pick(-1);
  }
  function groceries(items: string[]) {
    const list = [...life.groceries];
    let count = 0;
    items.forEach((t) => {
      if (
        t.trim() &&
        !list.some((g) => g.text.toLowerCase() === t.trim().toLowerCase())
      ) {
        list.push({ text: t.trim(), done: false });
        count++;
      }
    });
    change({ ...life, groceries: list });
    notify(count ? count + " added to groceries" : "Already on your list");
    add("");
  }
  return (
    <div className="columns">
      <section className="card flow">
        <div className="row">
          <button
            className="icon"
            aria-label="Previous day"
            onClick={() => day(shift(key, -1))}
          >
            <ArrowLeft />
          </button>
          <input
            className="date"
            type="date"
            aria-label="Meal date"
            value={key}
            onChange={(e) => e.target.value && day(e.target.value)}
          />
          <button
            className="icon"
            aria-label="Next day"
            onClick={() => day(shift(key, 1))}
          >
            <ArrowRight />
          </button>
        </div>
        {labels.map((label, i) => {
          const r = recipes.find((r) => r[0] === d.meals[i]);
          return (
            <div className="line flow" key={label}>
              <div className="row">
                <h3>{label}</h3>
                <button
                  className="link"
                  onClick={() => {
                    pick(i);
                    write(d.meals[i]);
                    notify("");
                  }}
                >
                  {d.meals[i] ? "Change" : "+ Plan meal"}
                </button>
              </div>
              {d.meals[i] && (
                <>
                  <label className="check">
                    <input
                      type="checkbox"
                      disabled={key > today}
                      checked={d.eaten[i]}
                      onChange={() => {
                        const eaten = [...d.eaten];
                        eaten[i] = !eaten[i];
                        change(
                          updateDay(life, key, {
                            eaten,
                            values: d.values.map((v, j) =>
                              j === 2
                                ? Math.max(0, v + (eaten[i] ? 1 : -1))
                                : v,
                            ),
                          }),
                        );
                      }}
                    />
                    {d.meals[i]}
                  </label>
                  {r && (
                    <details>
                      <summary>Recipe & ingredients</summary>
                      <p>{r[1]}</p>
                      <p>{r[2]}</p>
                      <button
                        className="soft"
                        onClick={() => groceries(r[1].split(", "))}
                      >
                        Add ingredients to list
                      </button>
                      <small role="status">{notice}</small>
                    </details>
                  )}
                </>
              )}
            </div>
          );
        })}
        <p>Tick a meal after eating to log it in your daily quests.</p>
      </section>
      <section className="card flow">
        <h2>
          <ShoppingBasket /> Groceries
        </h2>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            groceries([food]);
          }}
        >
          <input
            required
            aria-label="Grocery item"
            placeholder="Add an item"
            maxLength={80}
            value={food}
            onChange={(e) => add(e.target.value)}
          />
          <button className="primary" aria-label="Add grocery">
            <Plus />
          </button>
        </form>
        {life.groceries.map((g, i) => (
          <div className="row" key={i}>
            <label className="check">
              <input
                type="checkbox"
                checked={g.done}
                onChange={() =>
                  change({
                    ...life,
                    groceries: life.groceries.map((x, j) =>
                      i === j ? { ...x, done: !x.done } : x,
                    ),
                  })
                }
              />
              {g.text}
            </label>
            <button
              aria-label={"Remove " + g.text}
              onClick={() =>
                change({
                  ...life,
                  groceries: life.groceries.filter((_, j) => i !== j),
                })
              }
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {!life.groceries.length && (
          <p>Add your own items or use a recipe to fill this list.</p>
        )}
      </section>
      {slot >= 0 && (
        <Sheet title={labels[slot]} close={() => pick(-1)}>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) plan(slot, text.trim());
            }}
          >
            <input
              aria-label="Custom meal"
              placeholder="Your own meal"
              value={text}
              required
              maxLength={100}
              onChange={(e) => write(e.target.value)}
            />
            <button className="primary">Save</button>
          </form>
          {d.meals[slot] && (
            <button className="link" onClick={() => plan(slot, "")}>
              Remove meal
            </button>
          )}
          <h3>Recipe ideas</h3>
          {recipes.map((r) => (
            <button
              className="row soft"
              key={r[0]}
              onClick={() => plan(slot, r[0])}
            >
              {r[0]}
              <Plus size={16} />
            </button>
          ))}
        </Sheet>
      )}
    </div>
  );
}
export function Care({ life, change, today }: Props) {
  const [title, name] = useState(""),
    [date, setDate] = useState(today),
    [note, edit] = useState(""),
    [id, setId] = useState("");
  function clear() {
    name("");
    edit("");
    setDate(today);
    setId("");
  }
  return (
    <div className="columns">
      <section className="card flow">
        <h2>Care calendar</h2>
        <p>
          Upcoming visits appear in your in-app reminders. Keep sensitive
          medical details out of shared devices.
        </p>
        {!life.care.length && <Item i={5} size={84} />}
        {[...life.care]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((c) => (
            <div className="line flow" key={c.id}>
              <div className="row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={c.done}
                    onChange={() =>
                      change({
                        ...life,
                        care: life.care.map((x) =>
                          x === c ? { ...x, done: !x.done } : x,
                        ),
                      })
                    }
                  />
                  {c.title}
                </label>
                <button
                  className="link"
                  onClick={() => {
                    name(c.title);
                    setDate(c.date);
                    edit(c.note);
                    setId(c.id);
                  }}
                >
                  Edit
                </button>
              </div>
              <p>
                {fmt(c.date, { dateStyle: "medium" })} ·{" "}
                {c.done ? "Done" : c.date < today ? "Overdue" : "Planned"}
              </p>
              {c.note && <p>{c.note}</p>}
            </div>
          ))}
      </section>
      <form
        className="card flow"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          change({
            ...life,
            care: [
              ...life.care.filter((c) => c.id !== id),
              {
                title,
                date,
                note,
                done: life.care.find((c) => c.id === id)?.done ?? false,
                id: id || crypto.randomUUID(),
              },
            ],
          });
          clear();
        }}
      >
        <h2>{id ? "Edit" : "New"} reminder</h2>
        <label>
          Appointment or record
          <input
            required
            maxLength={80}
            value={title}
            placeholder="Dental checkup"
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          Date
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Notes
          <textarea
            maxLength={500}
            value={note}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <button className="primary">Save reminder</button>
        {id && (
          <>
            <button type="button" onClick={clear}>
              Cancel
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm("Delete this reminder?")) {
                  change({
                    ...life,
                    care: life.care.filter((c) => c.id !== id),
                  });
                  clear();
                }
              }}
            >
              Delete
            </button>
          </>
        )}
      </form>
    </div>
  );
}
type CircleData = {
  code: string;
  members: { nickname: string; week: string; quests: number }[];
};
export function Family({
  life,
  today,
  account,
  signin,
}: {
  life: Life;
  today: string;
  account: boolean;
  signin: () => void;
}) {
  const [code, type] = useState(""),
    [data, set] = useState<CircleData | null>(null),
    [status, msg] = useState(""),
    [busy, wait] = useState(false);
  const week = shift(today, -((new Date(today + "T12:00").getDay() + 6) % 7));
  const completed = Array.from({ length: 7 }, (_, i) =>
    score(life.days[shift(week, i)]),
  ).reduce((a, b) => a + b, 0);
  async function run(action: string) {
    if (!db || !account) return;
    wait(true);
    msg("");
    const result = await db.rpc("bloom_circle", {
      action,
      invite: action === "join" ? code.trim() : null,
      display_name: life.name,
      week_of: week,
      completed,
    });
    if (result.error)
      msg(
        action === "join"
          ? "Check your invite code or connection."
          : "Circle unavailable. Check setup or connection.",
      );
    else set(result.data);
    wait(false);
  }
  useEffect(() => {
    run("sync");
  }, [account, completed, life.name, week]);
  const sum =
    data?.members.reduce((a, m) => a + (m.week === week ? m.quests : 0), 0) ??
    0;
  return (
    <section className="card flow">
      <h2>Grow together</h2>
      <p>
        Share just your display name and weekly quest count. The family goal is
        10 quests per member each week, starting Monday. Open this page to
        refresh everyone’s totals.
      </p>
      {!account ? (
        <button className="primary" onClick={signin}>
          Account & sync
        </button>
      ) : data ? (
        <>
          <h2>
            {sum} / {data.members.length * 10} quests{" "}
            {sum >= data.members.length * 10 && <Check />}
          </h2>
          {data.members.map((m, i) => (
            <div className="row line" key={i}>
              {m.nickname}
              <strong>{m.week === week ? m.quests : 0}</strong>
            </div>
          ))}
          <p>Share this invitation privately. Anyone with it can join.</p>
          <button
            className="soft"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(data.code);
                msg("Copied invitation");
              } catch {
                msg("Select the code to copy manually.");
              }
            }}
          >
            <Copy size={16} />
            {data.code}
          </button>
          <button className="link" disabled={busy} onClick={() => run("sync")}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() => confirm("Leave your family circle?") && run("leave")}
          >
            Leave circle
          </button>
        </>
      ) : (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() => run("create")}
          >
            Create a circle
          </button>
          <input
            aria-label="Invitation code"
            placeholder="Invitation code"
            value={code}
            onChange={(e) => type(e.target.value)}
          />
          <button
            disabled={!code || busy}
            className="soft"
            onClick={() => run("join")}
          >
            Join circle
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
