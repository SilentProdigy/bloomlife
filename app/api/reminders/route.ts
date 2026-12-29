import { createClient } from "@supabase/supabase-js";
import { sendNotification } from "web-push";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
function allowed(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return (
      u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      ([
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
      ].includes(u.hostname) ||
        u.hostname.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}
export async function GET(request: Request) {
  const {
    CRON_SECRET,
    SUPABASE_SECRET_KEY,
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_SUBJECT,
  } = process.env;
  if (
    !CRON_SECRET ||
    request.headers.get("authorization") !== "Bearer " + CRON_SECRET
  )
    return new Response(null, { status: 401 });
  if (
    !SUPABASE_SECRET_KEY ||
    !NEXT_PUBLIC_SUPABASE_URL ||
    !NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    !VAPID_PRIVATE_KEY ||
    !VAPID_SUBJECT
  )
    return new Response(null, { status: 503 });
  const db = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await db
    .from("bloom_push")
    .select("user_id,subscription")
    .limit(500);
  if (error) return new Response(null, { status: 502 });
  const vapidDetails = {
    subject: VAPID_SUBJECT,
    publicKey: NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey: VAPID_PRIVATE_KEY,
  };
  let sent = 0;
  for (let i = 0; i < data.length; i += 20) {
    await Promise.all(
      data.slice(i, i + 20).map(async (row) => {
        if (!allowed(row.subscription?.endpoint)) return;
        try {
          await sendNotification(row.subscription, null, {
            vapidDetails,
            TTL: 14400,
            timeout: 4000,
          });
          sent++;
        } catch (err) {
          if ([404, 410].includes((err as { statusCode: number }).statusCode))
            await db
              .from("bloom_push")
              .delete()
              .eq("user_id", row.user_id)
              .eq("subscription->>endpoint", row.subscription.endpoint);
        }
      }),
    );
  }
  return Response.json({ sent, attempted: data.length });
}
