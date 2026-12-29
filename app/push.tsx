import { useEffect, useState } from "react";
import { db } from "./cloud";
const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
export function Push({ id }: { id: string }) {
  const [on, set] = useState(false),
    [message, notice] = useState(""),
    [busy, wait] = useState(true);
  useEffect(() => {
    if (
      !key ||
      !db ||
      !("PushManager" in window) ||
      !("serviceWorker" in navigator)
    )
      return;
    db.from("bloom_push")
      .select("subscription")
      .eq("user_id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) notice("Could not check reminder settings.");
        else set(!!data);
        wait(false);
      });
  }, [id]);
  if (
    !key ||
    !db ||
    typeof window === "undefined" ||
    !("PushManager" in window) ||
    !("serviceWorker" in navigator)
  )
    return null;
  async function toggle() {
    wait(true);
    try {
      if (on) {
        const result = await db!.from("bloom_push").delete().eq("user_id", id);
        if (result.error) throw result.error;
        set(false);
        notice("Daily notifications off.");
      } else {
        if ((await Notification.requestPermission()) !== "granted")
          throw Error();
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg?.active) throw Error();
        const subscription =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: key,
          }));
        const result = await db!
          .from("bloom_push")
          .upsert({ user_id: id, subscription: subscription.toJSON() });
        if (result.error) throw result.error;
        set(true);
        notice("Daily notification enabled for this device.");
      }
    } catch {
      notice("Could not update reminders. Check permissions and connection.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h3>Daily notification</h3>
      <p>
        One general check-in reminder per account, around 9 AM Philippine time.
        It continues after sign-out until you turn it off.
      </p>
      <button disabled={busy} className="soft" onClick={toggle}>
        {on ? "Turn off reminders" : "Enable on this device"}
      </button>
      <small>{message}</small>
    </>
  );
}
