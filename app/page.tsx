"use client";
import { modules, complete } from "./areas";
import { Overview, Review } from "./overview";
import { JournalPage } from "./journal";
import {
  BookOpen,
  Cross,
  Wallet,
  Flag,
  Activity,
  Heart,
  ChevronLeft,
} from "lucide-react";
import { Petals } from "./petals";
import { Push } from "./push";
import { useEffect, useState, useRef } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  House,
  Sprout,
  Utensils,
  ChartNoAxesColumn,
  UsersRound,
  Gift,
  Settings,
  CalendarDays,
  Bell,
  Plus,
  Minus,
  ArrowRight,
  Check,
  ChevronRight,
  Sparkles,
  HeartPulse,
  Flame,
  Leaf,
  Download,
  Menu,
  X,
  Sun,
  NotebookPen,
  SlidersHorizontal,
  Flower2,
  Cloud,
} from "lucide-react";
import {
  type Life,
  quests,
  score,
  total,
  points,
  cost,
  levels,
  plants,
  shift,
  fmt,
  dateKey,
  emptyDay,
  updateDay,
  createLife,
  moods,
  streak,
  challengeStats,
} from "./model";
import { db, useLife } from "./cloud";
import { Care, Family, Meals } from "./extras";
import { Item, Sheet, Feel, Week, Face } from "./ui";
const pages = [
  modules[0].name,
  "My garden",
  "Meal planner",
  "Insights",
  "Family circle",
  "Rewards",
  "Health care",
  "Settings",
  "Home",
  ...modules.slice(1).map((m) => m.name),
];
const icons = [
  Activity,
  Sprout,
  Utensils,
  ChartNoAxesColumn,
  UsersRound,
  Gift,
  HeartPulse,
  Settings,
  House,
  BookOpen,
  Cross,
  Wallet,
  Heart,
  Flag,
];
const routes = [
  "fitness",
  "garden",
  "meals",
  "insights",
  "circle",
  "rewards",
  "care",
  "settings",
  "home",
  "learning",
  "faith",
  "finances",
  "family",
  "future",
];
function fromHash() {
  const i = routes.indexOf(location.hash.slice(1));
  return i < 0 ? 8 : i;
}
type Prompt = Event & { prompt: () => Promise<void> };
export default function App() {
  const { life, change, sync, conflict, status, account, uid } = useLife();
  const [now, time] = useState(0);
  const [today, date] = useState(""),
    [page, jump] = useState(8),
    [modal, show] = useState(""),
    [drawer, menu] = useState(false),
    [toast, tell] = useState(""),
    [install, offer] = useState<Prompt>(),
    [history, pick] = useState(""),
    [index, select] = useState(0),
    [draft, input] = useState(""),
    [mood, feel] = useState(2),
    [email, type] = useState(""),
    [authMsg, message] = useState(""),
    [ai, setAI] = useState(""),
    [idea, advise] = useState(4),
    [installed, standalone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function say(s: string) {
    clearTimeout(timer.current);
    tell(s);
    timer.current = setTimeout(() => tell(""), 2400);
  }
  function go(i: number) {
    if (i === 3) pick("");
    if (location.hash !== "#" + routes[i])
      window.history.pushState(null, "", "#" + routes[i]);
    jump(i);
    menu(false);
    show("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const tick = () => {
      date(dateKey());
      time(new Date().getHours());
    };
    tick();
    const route = () => {
      jump(fromHash());
      show("");
      menu(false);
      window.scrollTo(0, 0);
    };
    route();
    window.addEventListener("hashchange", route);
    const t = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    const available = (e: Event) => {
      e.preventDefault();
      offer(e as Prompt);
    };
    const done = () => {
      standalone(true);
      offer(undefined);
    };
    if (matchMedia("(display-mode: standalone)").matches) done();
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", done);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => say("Offline setup unavailable"));
    return () => {
      clearInterval(t);
      window.removeEventListener("hashchange", route);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  useEffect(() => {
    show("");
    input("");
    message("");
    pick("");
    jump(fromHash());
  }, [uid]);
  async function getApp() {
    if (install) {
      await install.prompt();
      offer(undefined);
    } else show("Install BloomLife");
  }
  if (!life || !today)
    return (
      <main className="splash flow">
        <img src="/mark.svg" alt="" width={65} />
        <h1>BloomLife</h1>
        {status && <p>{status}</p>}
        {account && (
          <>
            <button onClick={() => sync()}>Retry sync</button>
            <button onClick={() => db?.auth.signOut({ scope: "local" })}>
              Sign out
            </button>
          </>
        )}
      </main>
    );
  const l = life,
    d = l.days[today] ?? emptyDay(l.goals),
    n = score(d),
    earned = total(l),
    balance = points(l),
    level = Math.floor(earned / 10),
    rank = levels[Math.min(level, 5)],
    days = streak(l, today),
    challenge = challengeStats(l, today);
  const area = modules.find((m) => m.page === page)?.key;
  const upcoming = (l.journal?.entries ?? [])
    .filter(
      (e) =>
        ((e.kind === "family" && !e.completed) ||
          (e.kind === "future" && !complete(e))) &&
        e.date <= shift(today, 7),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const q = quests[index],
    due = l.care.filter((c) => !c.done && c.date <= shift(today, 7)),
    hour = now,
    greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const pending = quests
    .map((_, i) => i)
    .filter((i) => d.values[i] < d.goals[i]);
  const key = history || today,
    past = l.days[key] ?? emptyDay(l.goals);
  function log(i: number, value: number) {
    const values = [...d.values];
    values[i] = Math.max(
      0,
      Math.min(i === 3 ? 24 : 999, Math.round(value * 10) / 10),
    );
    const eaten = [...d.eaten];
    if (i === 2)
      while (eaten.filter(Boolean).length > values[i])
        eaten[eaten.lastIndexOf(true)] = false;
    const next = updateDay(l, today, { values, eaten });
    if (points(next) < 0) {
      say("Return a reward before removing spent points");
      return;
    }
    change(next);
    if (score(next.days[today]) > n) say("Quest complete! +10 petals");
  }
  function quest(i: number) {
    select(i);
    input(String(d.values[i]));
    show("Log activity");
  }
  function journal(i: number) {
    feel(i);
    input(d.note ?? "");
    show("Daily check-in");
  }
  function coach() {
    advise((d.mood ?? 2) < 2 && pending.includes(4) ? 4 : (pending[0] ?? 5));
    setAI("");
    show("Bloom companion");
  }
  async function suggest() {
    setAI("Thinking…");
    try {
      const token = (await db?.auth.getSession())?.data.session?.access_token;
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: {
          authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mood: d.mood ?? -1, open: pending }),
      });
      if (!res.ok) throw Error();
      advise((await res.json()).index);
      setAI("AI pick from your open quests");
    } catch {
      setAI("AI unavailable. Showing an on-device suggestion.");
    }
  }
  const props = {
    life: l,
    change: (next: Life) => {
      if (points(next) < 0) {
        say("Return a reward before removing spent points");
        return;
      }
      change(next);
    },
    today,
  };
  function nav(i: number) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={page === i ? "selected" : ""}
        aria-current={page === i ? "page" : undefined}
        onClick={() => go(i)}
      >
        <Icon size={21} />
        {pages[i]}
      </button>
    );
  }
  const hero = (
    <section className="hero">
      {page === 1 && (
        <div className="collection">
          {l.owned.map((i) => (
            <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <Item i={12 + i} size={63} />
            </motion.span>
          ))}
        </div>
      )}
      <div className="spark s1">✦</div>
      <div className="spark s2">✦</div>
      <div className="heroText">
        <div className="level">
          <Sprout size={17} /> Level {level + 1} <span>•</span> {rank}
        </div>
        <h2>
          {page === 1
            ? l.name.split(" ")[0] + "’s garden"
            : n === 6
              ? "All quests complete!"
              : "Your daily bloom"}
        </h2>
        <div className="meterText">
          {page === 1
            ? (earned % 10) + " of 10 quests to level up"
            : n + " of 6 quests complete"}
          <b>{page === 1 ? (earned % 10) * 10 : Math.round((n / 6) * 100)}%</b>
        </div>
        <div className="meter">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: (page === 1 ? (earned % 10) * 10 : (n * 100) / 6) + "%",
            }}
            transition={{ duration: 0.65 }}
          />
        </div>
        <button className="primary" onClick={() => go(page === 1 ? 5 : 1)}>
          {page === 1 ? "Get plants" : "Visit garden"} <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
  const settings = (
    <div className="columns">
      <div className="flow">
        <section className="card flow">
          <h2>Your profile</h2>
          <form
            key={l.name}
            className="flow"
            onSubmit={(e) => {
              e.preventDefault();
              const v = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (v) {
                change({ ...l, name: v });
                say("Profile saved");
              }
            }}
          >
            <div className="avatars">
              {[0, 1, 2, 3].map((i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Avatar " + (i + 1)}
                  aria-pressed={l.avatar === i}
                  onClick={() => change({ ...l, avatar: i })}
                >
                  <Item i={8 + i} size={59} />
                </button>
              ))}
            </div>
            <label>
              Display name
              <input
                required
                name="name"
                maxLength={40}
                defaultValue={l.name}
              />
            </label>
            <button className="primary">Save profile</button>
          </form>
          <button className="soft" onClick={() => show("Daily goals")}>
            <SlidersHorizontal size={17} />
            Edit daily goals
          </button>
          {!installed && (
            <button className="soft" onClick={getApp}>
              <Download size={18} />
              Install BloomLife
            </button>
          )}
        </section>
        <section className="card flow">
          <h2>Your data</h2>
          <p>
            {l.demo
              ? "Sample profile. Start fresh to replace example records."
              : "Use this app on a trusted device. Local entries remain in this browser until cleared."}
          </p>
          <button
            className="soft"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(l)], { type: "application/json" }),
              );
              a.download = "bloomlife-" + today + ".json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            Export my data
          </button>
          <button
            className="danger"
            onClick={() => {
              input("");
              show("Start fresh");
            }}
          >
            {l.demo ? "Start fresh" : "Reset all six modules"}
          </button>
        </section>
      </div>
      <section className="card flow">
        <h2>
          <Cloud /> Account & sync
        </h2>
        <p>{status}</p>
        {account ? (
          <>
            <Push id={uid} />
            {conflict && (
              <>
                <p>
                  Another device has newer changes. Choose which version to
                  keep. The other will be replaced.
                </p>
                <button className="soft" onClick={() => sync("local")}>
                  Keep this device
                </button>
                <button className="soft" onClick={() => sync("remote")}>
                  Use cloud version
                </button>
              </>
            )}
            <button className="soft" onClick={() => sync()}>
              Sync now
            </button>
            <button
              className="link"
              onClick={() => {
                if (
                  status === "Synced" ||
                  confirm("Unsynced changes will be lost. Sign out?")
                )
                  db?.auth.signOut({ scope: "local" });
              }}
            >
              Sign out
            </button>
          </>
        ) : db ? (
          <form
            className="flow"
            onSubmit={async (e) => {
              e.preventDefault();
              message("Sending…");
              const result = await db!.auth.signInWithOtp({
                email: email.trim(),
                options: { emailRedirectTo: location.origin },
              });
              message(
                result.error?.message ??
                  "Check your email for the sign-in link.",
              );
            }}
          >
            <p>
              Sign in to a separate cloud profile for sync and family circles.
              Guest entries stay on this device.
            </p>
            <input
              type="email"
              required
              aria-label="Email"
              placeholder="Email address"
              value={email}
              onChange={(e) => type(e.target.value)}
            />
            <button className="primary">Email sign-in link</button>
            <p role="status">{authMsg}</p>
          </form>
        ) : (
          <p>
            Local mode. Email sign-in and family sharing need a Supabase
            connection.
          </p>
        )}
      </section>
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className="shell">
        {drawer && (
          <button
            aria-label="Dismiss menu"
            className="shade"
            onClick={() => menu(false)}
          />
        )}
        <aside className={drawer ? "open" : ""}>
          <div className="brand">
            <img src="/mark.svg" alt="" />
            BloomLife
            <button
              className="close"
              aria-label="Close menu"
              onClick={() => menu(false)}
            >
              <X />
            </button>
          </div>
          <nav>
            {nav(8)}
            <div className="nav-label">My 6 F’s</div>
            {modules.map((m) => nav(m.page))}
            <div className="nav-break" />
            {[1, 3, 5].map(nav)}
          </nav>
          <div className="sideEnd">
            <button
              className="guide"
              onClick={() => {
                menu(false);
                coach();
              }}
            >
              <Sparkles size={20} />
              Bloom companion
            </button>
            <nav>{nav(7)}</nav>
            <button className="profile" onClick={() => go(7)}>
              <Item i={l.avatar + 8} size={43} />
              <span>
                <b>{l.name}</b>
                <small>
                  {l.demo
                    ? "Demo profile"
                    : account
                      ? "Cloud profile"
                      : "Local profile"}
                </small>
              </span>
              <ChevronRight size={17} />
            </button>
          </div>
        </aside>
        <main>
          {status.startsWith("Storage full") && <p role="alert">{status}</p>}
          <header>
            <div>
              <div className="dateline">
                {fmt(today, { weekday: "long", month: "long", day: "numeric" })}
              </div>
              <h1>
                {page === 8
                  ? "Good " + greeting + ", " + l.name.split(" ")[0] + "!"
                  : pages[page]}
                {page === 8 && (
                  <Sun className="sun" fill="#ffc753" color="#f8ac35" />
                )}
              </h1>
            </div>
            <div className="tools">
              <button
                className="stat fire"
                aria-label={days + " day streak"}
                onClick={() => go(3)}
              >
                <Flame size={20} fill="#ff9945" color="#fb873a" />
                {days}
                <span>day{days === 1 ? "" : "s"}</span>
              </button>
              <button
                className="stat"
                aria-label={balance + " petals"}
                onClick={() => go(5)}
              >
                <Flower2 size={20} fill="#ffc3ad" color="#ec805c" />
                {balance}
              </button>
              <button
                className="icon bell"
                aria-label="Reminders"
                onClick={() => show("Reminders")}
              >
                <Bell size={21} />
                {!!(due.length + upcoming.length) && <i />}
              </button>
              <button
                aria-label="Profile"
                className="avatar"
                onClick={() => go(7)}
              >
                <Item i={8 + l.avatar} size={46} />
                {l.demo && <span className="flag">Demo</span>}
              </button>
            </div>
          </header>
          <motion.div
            className="flow content"
            key={uid + ":" + page}
            initial={{ opacity: 0.6, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {page === 8 && <Overview {...props} go={go} />}
            {page !== 8 && (
              <div className="subnav">
                <button
                  className="link"
                  onClick={() =>
                    go([2, 6].includes(page) ? 0 : page === 4 ? 12 : 8)
                  }
                >
                  <ChevronLeft size={17} />
                  {[2, 6].includes(page)
                    ? "Fitness and Health"
                    : page === 4
                      ? "Family"
                      : "All modules"}
                </button>
                {[0, 2, 6].includes(page) && (
                  <div className="tabs">
                    {[0, 2, 6].map((i) => (
                      <button
                        key={i}
                        aria-pressed={i === page}
                        onClick={() => go(i)}
                      >
                        {i === 0 ? "Daily quests" : pages[i]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {area && area !== "fitness" && (
              <JournalPage area={area} {...props} go={go} />
            )}
            {page === 3 && (
              <>
                <Review {...props} go={go} />
                <h2>Fitness and Health</h2>
              </>
            )}
            {(page === 0 || page === 1) && hero}
            {page === 0 && (
              <div className="columns">
                <section className="card quests">
                  <div className="row">
                    <h2>Daily quests</h2>
                    <button
                      className="link"
                      onClick={() => show("Daily goals")}
                    >
                      <SlidersHorizontal size={16} />
                      Edit goals
                    </button>
                  </div>
                  {quests.map((a, i) => {
                    const done = d.values[i] >= d.goals[i];
                    return (
                      <div className="quest" key={a.title}>
                        <button className="questName" onClick={() => quest(i)}>
                          <span className={"tile tile" + i}>
                            <Item i={i} size={41} />
                          </span>
                          <span>
                            <b>{a.title}</b>
                            <small>
                              {d.values[i]} / {d.goals[i]} {a.unit}
                            </small>
                          </span>
                        </button>
                        <span className="reward">
                          <Flower2 size={15} />
                          {done ? "10" : "+10"}
                        </span>
                        <button
                          aria-label={(done ? "Edit " : "Add ") + a.title}
                          onClick={() =>
                            done ? quest(i) : log(i, d.values[i] + a.step)
                          }
                          className={"add " + (done ? "done" : "")}
                        >
                          {done ? <Check /> : <Plus />}
                        </button>
                      </div>
                    );
                  })}
                </section>
                <div className="flow">
                  <section className="card moodcard">
                    <h2>How are you feeling?</h2>
                    <Feel mood={d.mood} select={journal} />
                    {d.mood !== undefined && (
                      <button className="link" onClick={() => journal(d.mood!)}>
                        <NotebookPen size={17} />
                        Edit check-in
                      </button>
                    )}
                  </section>
                  <Week
                    life={l}
                    today={today}
                    pick={(k) => {
                      pick(k);
                      show("Day summary");
                    }}
                    more={() => go(3)}
                  />
                  <button className="card row companion" onClick={coach}>
                    <Sparkles />
                    <b>Bloom companion</b>
                    <ChevronRight />
                  </button>
                </div>
              </div>
            )}
            {page === 1 && (
              <>
                <section className="card flow">
                  <div className="row">
                    <h2>My plants</h2>
                    <button className="link" onClick={() => go(5)}>
                      Rewards <ChevronRight />
                    </button>
                  </div>
                  <p>
                    {earned} quests completed. Every 10 quests grow your garden
                    by one level.
                  </p>
                  <div className="plants">
                    {plants.map((name, i) => (
                      <button key={i} onClick={() => go(5)}>
                        <span className={!l.owned.includes(i) ? "locked" : ""}>
                          <Item i={12 + i} size={102} />
                        </span>
                        {l.owned.includes(i) ? name : "Unlock " + name}
                      </button>
                    ))}
                  </div>
                </section>
                <section className="card flow">
                  <h2>30-day challenge</h2>
                  {challenge && l.challenge ? (
                    <>
                      <h3>{quests[l.challenge.index].title}</h3>
                      <p>
                        {challenge.count} days completed ·{" "}
                        {fmt(l.challenge.start)} – {fmt(challenge.end)}
                      </p>
                      <div className="meter">
                        <div
                          style={{ width: (challenge.count * 100) / 30 + "%" }}
                        />
                      </div>
                      <button
                        className="soft"
                        onClick={() => {
                          if (
                            challenge.finished ||
                            confirm(
                              "End this challenge? Your daily logs will stay.",
                            )
                          )
                            change({ ...l, challenge: undefined });
                        }}
                      >
                        {challenge.finished
                          ? "Choose a new challenge"
                          : "End challenge"}
                      </button>
                    </>
                  ) : (
                    <>
                      <p>
                        Pick a quest to practice for 30 days. Each day you reach
                        your goal counts.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {quests.map((q, i) => (
                          <button
                            key={i}
                            className="soft"
                            onClick={() =>
                              change({
                                ...l,
                                challenge: { start: today, index: i },
                              })
                            }
                          >
                            {q.title}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              </>
            )}
            {page === 2 && <Meals {...props} />}
            {page === 3 && (
              <div className="columns">
                <div className="flow">
                  <Week life={l} today={today} pick={pick} />
                  <section className="card flow">
                    <h2>Last 30 days</h2>
                    <p>
                      {days} day streak · Complete one quest a day to keep
                      growing.
                    </p>
                    {quests.map((q, i) => (
                      <div className="row" key={i}>
                        <Item i={i} size={31} />
                        <span className="flex-1">{q.area}</span>
                        <b>
                          {
                            Array.from(
                              { length: 30 },
                              (_, j) => l.days[shift(today, -j)],
                            ).filter((d) => d && d.values[i] >= d.goals[i])
                              .length
                          }{" "}
                          days
                        </b>
                      </div>
                    ))}
                  </section>
                </div>
                <section className="card flow">
                  <h2>Day summary</h2>
                  <input
                    type="date"
                    aria-label="History date"
                    value={key}
                    max={today}
                    onChange={(e) => pick(e.target.value)}
                  />
                  <Summary day={past} />
                </section>
              </div>
            )}
            {page === 4 && (
              <Family {...props} account={!!account} signin={() => go(7)} />
            )}
            {page === 5 && (
              <section className="card flow">
                <h2>Garden rewards</h2>
                <p>
                  Earn 10 petals per completed quest. You have {balance} petals
                  to spend on plants for your garden.
                </p>
                <div className="plants">
                  {plants.map((name, i) => {
                    const has = l.owned.includes(i);
                    return (
                      <div className="flow" key={i}>
                        <Item i={12 + i} size={110} />
                        <h3>{name}</h3>
                        <button
                          className="soft"
                          disabled={!has && balance < cost(i)}
                          onClick={() => {
                            change({
                              ...l,
                              owned: has
                                ? l.owned.filter((x) => x !== i)
                                : [...l.owned, i],
                            });
                            say(
                              has
                                ? "Petals returned"
                                : name + " added to garden",
                            );
                          }}
                        >
                          {has ? "Return for " + cost(i) : "Get for " + cost(i)}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button className="link" onClick={() => go(1)}>
                  Visit garden <ArrowRight />
                </button>
              </section>
            )}
            {page === 6 && <Care {...props} />}
            {page === 7 && settings}
            {(page === 0 || page === 8) && l.demo && (
              <div className="demo">
                Exploring a sample profile{" "}
                <button
                  className="link"
                  onClick={() => {
                    input("");
                    show("Start fresh");
                  }}
                >
                  Start fresh <ArrowRight size={15} />
                </button>
              </div>
            )}
            {page !== 7 && conflict && (
              <button className="danger" onClick={() => go(7)}>
                {status}
              </button>
            )}
          </motion.div>
        </main>
        <nav className="bottom">
          {[8, 1, 3, 5].map(nav)}
          <button onClick={() => menu(true)}>
            <Menu size={21} />
            More
          </button>
        </nav>
        {modal && (
          <Sheet key={modal} title={modal} close={() => show("")}>
            {modal === "Log activity" && (
              <>
                <div className="flex items-center gap-3">
                  <Item i={index} size={62} />
                  <div>
                    <h3>{q.title}</h3>
                    <p>
                      Goal · {d.goals[index]} {q.unit}
                    </p>
                  </div>
                </div>
                <p>{q.tip}</p>
                <form
                  className="flow"
                  onSubmit={(e) => {
                    e.preventDefault();
                    log(index, Number(draft));
                    show("");
                  }}
                >
                  <div className="row">
                    <button
                      type="button"
                      className="icon"
                      aria-label="Decrease"
                      onClick={() =>
                        input(String(Math.max(0, Number(draft) - q.step)))
                      }
                    >
                      <Minus />
                    </button>
                    <input
                      aria-label="Total today"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={index === 3 ? 24 : index === 5 ? 1 : 999}
                      step={index === 3 ? 0.1 : 1}
                      value={draft}
                      required
                      onChange={(e) => input(e.target.value)}
                    />
                    <button
                      className="icon"
                      type="button"
                      aria-label="Increase"
                      onClick={() =>
                        input(
                          String(
                            Math.min(
                              index === 3 ? 24 : index === 5 ? 1 : 999,
                              Number(draft) + q.step,
                            ),
                          ),
                        )
                      }
                    >
                      <Plus />
                    </button>
                  </div>
                  <button className="primary">Save total</button>
                </form>
                {index === 2 && (
                  <button className="link" onClick={() => go(2)}>
                    Plan meals
                  </button>
                )}
                {index === 5 && (
                  <button className="link" onClick={() => go(6)}>
                    Care calendar
                  </button>
                )}
              </>
            )}
            {modal === "Daily goals" && (
              <form
                className="flow"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  const goals = l.goals.map((_, i) =>
                    i === 5 ? 1 : Number(data.get(String(i))),
                  );
                  const next = {
                    ...l,
                    goals,
                    days: Object.fromEntries(
                      Object.entries(l.days).map(([k, day]) => [
                        k,
                        k >= today ? { ...day, goals } : day,
                      ]),
                    ),
                  };
                  if (points(next) < 0)
                    return say("Return spent petals before changing goals");
                  change(next);
                  show("");
                  say("Goals saved");
                }}
              >
                <p>
                  Set personal targets for today and future days. These are
                  editable examples.
                </p>
                {quests.slice(0, 5).map((q, i) => (
                  <label key={i} className="row">
                    {q.area} ({q.unit})
                    <input
                      name={String(i)}
                      required
                      type="number"
                      min={i === 3 ? 0.5 : 1}
                      max={i === 3 ? 24 : 999}
                      step={i === 3 ? 0.5 : 1}
                      defaultValue={l.goals[i]}
                    />
                  </label>
                ))}
                <button className="primary">Save goals</button>
              </form>
            )}
            {modal === "Daily check-in" && (
              <>
                <Feel mood={mood} select={feel} />
                <label>
                  Reflection (optional)
                  <textarea
                    placeholder="What’s on your mind?"
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => input(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  onClick={() => {
                    change(updateDay(l, today, { mood, note: draft }));
                    show("");
                    say("Check-in saved");
                  }}
                >
                  Save check-in
                </button>
              </>
            )}
            {modal === "Day summary" && (
              <>
                <p>{fmt(key, { dateStyle: "full" })}</p>
                <Summary day={past} />
              </>
            )}
            {modal === "Reminders" && (
              <>
                {upcoming.length > 0 && (
                  <>
                    <h3>Family plans and goals</h3>
                    {upcoming.map((e) => (
                      <button
                        key={e.id}
                        className="link"
                        onClick={() => go(e.kind === "family" ? 12 : 13)}
                      >
                        {e.title} · {fmt(e.date)}
                        {e.date < today ? " · Past due" : ""}
                      </button>
                    ))}
                  </>
                )}
                <h3>Care visits in the next week</h3>
                {due.length ? (
                  due.map((c) => (
                    <p key={c.id}>
                      {c.title} · {fmt(c.date)}{" "}
                      {c.date < today ? "(overdue)" : ""}
                    </p>
                  ))
                ) : (
                  <p>No upcoming visits.</p>
                )}
                <button className="link" onClick={() => go(6)}>
                  Manage reminders
                </button>
                <h3>Today</h3>
                <p>{6 - n} open quests</p>
                {d.mood === undefined && (
                  <button className="soft" onClick={() => journal(2)}>
                    Check in with yourself
                  </button>
                )}
              </>
            )}
            {modal === "Start fresh" && (
              <>
                <p>
                  This replaces your {l.demo ? "sample" : "current"} logs,
                  plants, rewards, reminders and entries across all six modules
                  with an empty profile.
                </p>
                <label>
                  Your name
                  <input
                    maxLength={40}
                    value={draft}
                    onChange={(e) => input(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  disabled={!draft.trim()}
                  onClick={() => {
                    change({
                      ...createLife(today),
                      name: draft.trim(),
                      avatar: l.avatar,
                    });
                    go(8);
                  }}
                >
                  Replace and start fresh
                </button>
              </>
            )}
            {modal === "Install BloomLife" && (
              <>
                <p>
                  On iPhone or iPad, open this page in Safari and choose Share →
                  Add to Home Screen.
                </p>
                <p>
                  On Android or desktop, open your browser menu and choose
                  Install app or Add to Home screen. Installation requires HTTPS
                  or localhost and a supported browser.
                </p>
              </>
            )}
            {modal === "Bloom companion" && (
              <>
                <Item i={idea} size={72} />
                <h3>
                  {pending.length ? quests[idea].title : "All done for today"}
                </h3>
                <p>
                  {pending.length
                    ? quests[idea].tip
                    : "Enjoy some time to yourself. Your garden will be here tomorrow."}
                </p>
                {!!pending.length && (
                  <>
                    <button className="primary" onClick={() => quest(idea)}>
                      Log activity
                    </button>
                    <button
                      className="link"
                      onClick={() => {
                        setAI("");
                        advise(
                          pending[(pending.indexOf(idea) + 1) % pending.length],
                        );
                      }}
                    >
                      Another idea
                    </button>
                    {account && (
                      <>
                        <p>
                          AI selection sends only your mood rating and open
                          quest numbers to OpenAI. Your journal stays private.
                        </p>
                        <button
                          className="soft"
                          disabled={ai === "Thinking…"}
                          onClick={suggest}
                        >
                          Ask AI to pick
                        </button>
                      </>
                    )}
                    <small>{ai || "On-device suggestion"}</small>
                  </>
                )}
              </>
            )}
            {toast && <p role="status">{toast}</p>}
          </Sheet>
        )}
        {toast.startsWith("Quest complete") && <Petals />}
        {toast && !modal && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
function Summary({ day }: { day: ReturnType<typeof emptyDay> }) {
  return (
    <>
      <h3>{score(day)} of 6 quests complete</h3>
      {quests.map((q, i) => (
        <div key={i} className="row">
          <span>{q.area}</span>
          <strong>
            {day.values[i]} / {day.goals[i]} {q.unit}
          </strong>
        </div>
      ))}
      {day.mood !== undefined ? (
        <>
          <div className="flex gap-2 items-center">
            <div className="w-9">
              <Face i={day.mood} />
            </div>
            {moods[day.mood]}
          </div>
          <p className="whitespace-pre-wrap">{day.note}</p>
        </>
      ) : (
        <p>No mood recorded.</p>
      )}
    </>
  );
}
