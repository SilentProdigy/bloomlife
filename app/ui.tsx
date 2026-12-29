import { useEffect, useRef, type ReactNode } from "react";
import { X, Check, ChevronRight } from "lucide-react";
import { fmt, score, shift, moods, type Life } from "./model";
export function Item({ i, size = 48 }: { i: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="item"
      style={{
        width: size,
        height: size,
        backgroundPosition:
          ((i % 4) * 100) / 3 + "% " + (Math.floor(i / 4) * 100) / 3 + "%",
      }}
    />
  );
}
export function Sheet({
  children,
  title,
  close,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <section className="panel flow">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Face({ i }: { i: number }) {
  const ink = ["#954038", "#a76531", "#946514", "#35735c", "#296c42"][i];
  return (
    <svg viewBox="0 0 50 50" aria-hidden="true">
      <circle
        cx="25"
        cy="25"
        r="24"
        fill={["#ffaaa0", "#ffc592", "#ffdf79", "#abe1c7", "#82d590"][i]}
      />
      <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none">
        {i === 4 ? (
          <path d="M12 22q3-7 7 0M31 22q3-7 7 0" />
        ) : (
          <path d="M16 20v3m18-3v3" />
        )}
        <path
          d={
            [
              "M17 35q8-10 16 0",
              "M19 33q6-5 12 0",
              "M19 32h12",
              "M17 30q8 10 16 0",
              "M16 29q9 17 18 0Z",
            ][i]
          }
          fill={i === 4 ? ink : "none"}
        />
      </g>
      <g fill="#f67766" opacity=".48">
        <ellipse cx="11" cy="28" rx="3.8" ry="2.6" />
        <ellipse cx="39" cy="28" rx="3.8" ry="2.6" />
      </g>
    </svg>
  );
}
export function Feel({
  mood,
  select,
}: {
  mood?: number;
  select: (i: number) => void;
}) {
  return (
    <div className="moods">
      {moods.map((m, i) => (
        <button key={m} aria-pressed={mood === i} onClick={() => select(i)}>
          <Face i={i} />
          {m}
          {mood === i && <Check size={13} />}
        </button>
      ))}
    </div>
  );
}
export function Week({
  life,
  today,
  pick,
  more,
}: {
  life: Life;
  today: string;
  pick: (k: string) => void;
  more?: () => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6)),
    sum = days.reduce((a, k) => a + score(life.days[k]), 0);
  return (
    <section className="card flow">
      <div className="row">
        <h2>Weekly progress</h2>
        {more && (
          <button className="link" onClick={more}>
            Insights <ChevronRight size={16} />
          </button>
        )}
      </div>
      <p>
        <strong>{sum} quests</strong> completed in the last 7 days
      </p>
      <div className="chart">
        {days.map((k) => (
          <button
            key={k}
            aria-label={fmt(k) + " · " + score(life.days[k]) + " quests"}
            onClick={() => pick(k)}
            className={k === today ? "current" : ""}
          >
            <span>
              <i style={{ height: (score(life.days[k]) * 100) / 6 + "%" }} />
            </span>
            {fmt(k, { weekday: "short" })}
          </button>
        ))}
      </div>
    </section>
  );
}
