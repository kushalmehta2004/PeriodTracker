import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

async function hashCode(code: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { code } = (await req.json()) as { code: string };
  if (!code) return NextResponse.json({ error: "Code required" }, { status: 400 });

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  const normalised = code.replace(/[-\s]/g, "").toUpperCase();
  const hash = await hashCode(normalised);

  // Find the code row (increment attempts regardless to prevent brute-force)
  const { data: row } = await admin
    .from("pair_codes")
    .select("id, couple_id, tracker_id, expires_at, attempts, used_at")
    .eq("code_hash", hash)
    .maybeSingle();

  if (!row) return NextResponse.json({ error: "Code not found or already used." }, { status: 400 });

  await admin.from("pair_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);

  if (row.used_at) return NextResponse.json({ error: "This code has already been used." }, { status: 400 });
  if (row.attempts >= 5) return NextResponse.json({ error: "Too many attempts. Ask for a new code." }, { status: 400 });
  if (new Date(row.expires_at) < new Date()) return NextResponse.json({ error: "Code has expired. Ask for a new one." }, { status: 400 });
  if (row.tracker_id === user.id) return NextResponse.json({ error: "You can't pair with yourself." }, { status: 400 });

  // Link the couple
  const { error: linkErr } = await admin
    .from("couples")
    .update({ partner_id: user.id, status: "linked", linked_at: new Date().toISOString() })
    .eq("id", row.couple_id);
  if (linkErr) return NextResponse.json({ error: "Could not link accounts" }, { status: 500 });

  // Create default share settings
  await admin.from("share_settings").upsert({
    couple_id: row.couple_id,
    phase_cycle_day: true,
    period_dates: true,
    fertile_window: false,
    mood_energy: false,
    symptoms: false,
    what_i_need: false,
    what_i_need_text: null,
  }, { onConflict: "couple_id" });

  // Mark code as used
  await admin.from("pair_codes").update({ used_at: new Date().toISOString() }).eq("id", row.id);

  return NextResponse.json({ coupleId: row.couple_id, trackerName: null });
}
