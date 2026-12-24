import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function genCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % 32]).join("");
}

async function hashCode(code: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Verify token and get user
  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  // Find or create a pending/active couple for this tracker
  let coupleId: string;
  const { data: existing } = await admin
    .from("couples")
    .select("id, status")
    .eq("tracker_id", user.id)
    .in("status", ["pending", "linked", "paused"])
    .maybeSingle();

  if (existing?.status === "linked" || existing?.status === "paused") {
    return NextResponse.json({ error: "Already paired. Stop sharing first to generate a new code." }, { status: 400 });
  }

  if (existing) {
    coupleId = existing.id;
    // Delete old unused codes for this couple
    await admin.from("pair_codes").delete().eq("couple_id", coupleId).is("used_at", null);
  } else {
    const { data: couple, error: coupleErr } = await admin
      .from("couples")
      .insert({ tracker_id: user.id, status: "pending" })
      .select("id")
      .single();
    if (coupleErr || !couple) return NextResponse.json({ error: "Could not create pairing" }, { status: 500 });
    coupleId = couple.id;
  }

  const code = genCode();
  const hash = await hashCode(code);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const { error: codeErr } = await admin.from("pair_codes").insert({
    code_hash: hash,
    tracker_id: user.id,
    couple_id: coupleId,
    expires_at: expiresAt,
  });
  if (codeErr) return NextResponse.json({ error: "Could not save code" }, { status: 500 });

  return NextResponse.json({ code, coupleId, expiresAt });
}
