import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Server-side only. SUPABASE_SERVICE_ROLE_KEY is never sent to the browser.
const TRACKER_USER_ID = "1bc62abe-e405-49f5-ab18-f1f0d7918963";
const PARTNER_USER_ID = "ac63c4d1-ea7c-4b81-b13f-6e810f5f6d2c";

export async function POST(req: Request) {
  const { role } = await req.json() as { role: string };

  if (role !== "tracker" && role !== "partner") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: "Server not configured — add SUPABASE_SERVICE_ROLE_KEY to Vercel env vars." },
      { status: 500 }
    );
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const email = role === "tracker"
    ? "tracker@ourcycle.internal"
    : "partner@ourcycle.internal";

  // Generate a one-time magic link (OTP) for the internal email.
  // We immediately exchange it for a session server-side so the browser
  // never sees an email or a raw token URL.
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });

  if (linkError || !linkData.properties?.hashed_token) {
    return NextResponse.json(
      { error: linkError?.message ?? "Link generation failed" },
      { status: 500 }
    );
  }

  // Exchange the OTP token for a real session using the anon client
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data: sessionData, error: sessionError } = await anon.auth.verifyOtp({
    email,
    token: linkData.properties.hashed_token,
    type: "magiclink",
  });

  if (sessionError || !sessionData.session) {
    return NextResponse.json(
      { error: sessionError?.message ?? "Session exchange failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    access_token: sessionData.session.access_token,
    refresh_token: sessionData.session.refresh_token,
  });
}
