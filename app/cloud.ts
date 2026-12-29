import { createClient } from "@supabase/supabase-js";
import { useEffect, useState, useRef } from "react";
import { createLife, dateKey, type Life } from "./model";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const db = url && key ? createClient(url, key) : null;
type Cache = { data: Life; revision: number; dirty: boolean };
const prefix = "bloom-v1-";
function read(id: string): Cache | null {
  try {
    const s = localStorage.getItem(prefix + id);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}
function save(id: string, c: Cache) {
  localStorage.setItem(prefix + id, JSON.stringify(c));
}
export function useLife() {
  const [life, set] = useState<Life>(),
    [uid, user] = useState(""),
    [status, msg] = useState(""),
    [conflict, choose] = useState(false);
  const busy = useRef(false),
    owner = useRef(""),
    active = useRef<Cache | null>(null);
  const load = (c: Cache) => {
    active.current = c;
    set(c.data);
  };
  function change(data: Life) {
    const id = owner.current;
    const c = {
      data,
      revision: active.current?.revision ?? 0,
      dirty: id !== "guest",
    };
    try {
      save(id, c);
      load(c);
      msg(c.dirty ? "Sync pending" : "Saved on device");
    } catch {
      msg("Storage full. Changes could not be saved.");
    }
  }
  async function sync(force?: "local" | "remote") {
    const id = owner.current;
    if (!db || !id || id === "guest" || busy.current) return;
    busy.current = true;
    try {
      const { data: remote, error } = await db
        .from("bloom_profiles")
        .select("data,revision")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      if (owner.current !== id) return;
      let c = active.current;
      if (!remote && !c)
        c = { data: createLife(dateKey()), revision: 0, dirty: true };
      if (remote && (!c?.dirty || force === "remote")) {
        const latest = { ...remote, dirty: false } as Cache;
        save(id, latest);
        load(latest);
        choose(false);
        msg("Synced");
        return;
      }
      if (!c) return;
      if ((remote?.revision ?? 0) !== c.revision && force !== "local") {
        choose(true);
        msg("Choose a version in Settings");
        return;
      }
      choose(false);
      let revision = (remote?.revision ?? 0) + 1;
      const row = { data: c.data, revision };
      const result = await (
        remote
          ? db
              .from("bloom_profiles")
              .update(row)
              .eq("user_id", id)
              .eq("revision", revision - 1)
          : db.from("bloom_profiles").insert({ ...row, user_id: id })
      )
        .select("revision")
        .single();
      if (result.error) throw result.error;
      if (owner.current !== id) return;
      const latest = {
        data: active.current?.data ?? c.data,
        revision,
        dirty: !!active.current && active.current !== c,
      };
      save(id, latest);
      load(latest);
      msg(latest.dirty ? "Sync pending" : "Synced");
    } catch {
      if (owner.current === id)
        msg("Sync unavailable. Check connection or setup.");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    function switchTo(id: string) {
      if (owner.current === id) return;
      owner.current = id;
      user(id);
      choose(false);
      const cached = read(id);
      active.current = cached;
      set(
        cached?.data ??
          (id === "guest" ? createLife(dateKey(), true) : undefined),
      );
      msg(id === "guest" ? "Saved on device" : "Connecting…");
      if (id !== "guest") setTimeout(() => sync(), 0);
    }
    const sub = db?.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" && owner.current && owner.current !== "guest")
        localStorage.removeItem(prefix + owner.current);
      switchTo(session?.user.id ?? "guest");
    });
    if (!db) switchTo("guest");
    function refresh() {
      if (document.visibilityState === "visible") sync();
    }
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = setInterval(() => {
      if (active.current?.dirty) sync();
    }, 15000);
    return () => {
      sub?.data.subscription.unsubscribe();
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (uid && uid !== "guest" && life && active.current?.dirty) {
      const timer = setTimeout(() => sync(), 500);
      return () => clearTimeout(timer);
    }
  }, [life, uid]);
  return {
    life,
    change,
    status,
    sync,
    conflict,
    account: uid && uid !== "guest",
    uid,
  };
}
