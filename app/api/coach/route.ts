import { createClient } from "@supabase/supabase-js";
const limits = new Map<string, number>();
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    secret = process.env.OPENAI_API_KEY;
  if (!url || !key || !secret) return new Response(null, { status: 503 });
  const {
    data: { user },
  } = await createClient(url, key).auth.getUser(
    request.headers.get("authorization")?.replace(/^Bearer /, "") || "",
  );
  if (!user) return new Response(null, { status: 401 });
  if ((limits.get(user.id) || 0) > Date.now())
    return new Response(null, { status: 429 });
  limits.set(user.id, Date.now() + 30000);
  const { mood, open } = await request.json();
  if (
    !Number.isInteger(mood) ||
    mood < -1 ||
    mood > 4 ||
    !Array.isArray(open) ||
    open.length > 6 ||
    !open.every((i) => Number.isInteger(i) && i >= 0 && i < 6)
  )
    return new Response(null, { status: 400 });
  const result = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      store: false,
      max_output_tokens: 32,
      input:
        "Select one gentle available habit for the current mood (-1 unknown, 0 rough to 4 great). 0 hydration, 1 movement, 2 meal, 3 rest, 4 mindfulness, 5 self-care. Respond with only one available digit. Mood " +
        mood +
        " available " +
        open.join(","),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) return new Response(null, { status: 502 });
  const json = await result.json();
  const digit = json.output
    .find((v: { type: string }) => v.type === "message")
    ?.content?.[0]?.text?.trim();
  if (!digit || !open.includes(Number(digit)))
    return new Response(null, { status: 502 });
  return Response.json({ index: Number(digit) });
}
