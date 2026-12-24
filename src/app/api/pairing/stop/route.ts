import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { coupleId, action } = (await req.json()) as { coupleId: string; action: "pause" | "stop" };

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  // Verify this user is the tracker for this couple
  const { data: couple } = await admin
    .from("couples")
    .select("id")
    .eq("id", coupleId)
    .eq("tracker_id", user.id)
    .single();
  if (!couple) return NextResponse.json({ error: "Not authorised" }, { status: 403 });

  // Always delete the snapshot immediately
  await admin.from("shared_snapshots").delete().eq("couple_id", coupleId);

  if (action === "stop") {
    await admin.from("couples").update({ status: "ended", ended_at: new Date().toISOString() }).eq("id", coupleId);
  } else {
    await admin.from("couples").update({ status: "paused" }).eq("id", coupleId);
  }

  return NextResponse.json({ ok: true });
}
