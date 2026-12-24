/**
 * Phase 4 privacy tests — RLS isolation between tracker and partner accounts.
 *
 * These tests use the real Supabase project (via the anon key) with sessions
 * generated for the two pre-created demo users. The service role key is
 * required to generate magic-link tokens; it must be in SUPABASE_SERVICE_ROLE_KEY.
 *
 * Run with:  npx vitest run src/test/phase4.test.ts
 *
 * Env required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
 *               SUPABASE_SERVICE_ROLE_KEY
 */

import { describe, it, expect, beforeAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

const TRACKER_ID = "1bc62abe-e405-49f5-ab18-f1f0d7918963";
const PARTNER_ID = "ac63c4d1-ea7c-4b81-b13f-6e810f5f6d2c";

let partnerClient: SupabaseClient;
let trackerClient: SupabaseClient;

async function getSession(userId: string): Promise<string> {
  const admin = createClient(URL, SERVICE);
  // Generate a magic link to get a hashed token
  const email = userId === TRACKER_ID ? "tracker@ourcycle.internal" : "partner@ourcycle.internal";
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data?.properties?.hashed_token) throw new Error(`Could not generate link: ${error?.message}`);
  // Exchange for a session using the anon client
  const anon = createClient(URL, ANON);
  const { data: sessionData, error: sessionError } = await anon.auth.verifyOtp({
    token_hash: data.properties.hashed_token,
    type: "magiclink",
  });
  if (sessionError || !sessionData.session?.access_token) {
    throw new Error(`Could not create session: ${sessionError?.message}`);
  }
  return sessionData.session.access_token;
}

beforeAll(async () => {
  if (!URL || !ANON || !SERVICE) {
    console.warn("Skipping Phase 4 privacy tests: env vars not set");
    return;
  }
  const [partnerToken, trackerToken] = await Promise.all([
    getSession(PARTNER_ID),
    getSession(TRACKER_ID),
  ]);
  partnerClient = createClient(URL, ANON, { global: { headers: { Authorization: `Bearer ${partnerToken}` } } });
  trackerClient = createClient(URL, ANON, { global: { headers: { Authorization: `Bearer ${trackerToken}` } } });
}, 30_000);

describe("Phase 4 — Privacy: partner cannot read tracker-only tables", () => {
  it("partner gets zero rows from vault_items", async () => {
    if (!partnerClient) return;
    const { data, error } = await partnerClient
      .from("vault_items")
      .select("id")
      .eq("user_id", TRACKER_ID);
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("partner gets zero rows from vault_keys", async () => {
    if (!partnerClient) return;
    const { data, error } = await partnerClient
      .from("vault_keys")
      .select("id")
      .eq("user_id", TRACKER_ID);
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("partner cannot read pair_codes at all", async () => {
    if (!partnerClient) return;
    const { data } = await partnerClient.from("pair_codes").select("id");
    // RLS returns empty, not an error — either 0 rows or null
    expect((data ?? []).length).toBe(0);
  });

  it("partner cannot read tracker share_settings", async () => {
    if (!partnerClient) return;
    // share_settings rows are only accessible to the tracker via RLS
    // The partner's client should get 0 rows for tracker's settings
    const { data } = await partnerClient
      .from("share_settings")
      .select("id");
    // Partner has no couples row as tracker, so they get nothing
    expect((data ?? []).length).toBe(0);
  });

  it("tracker cannot read partner vault_items", async () => {
    if (!trackerClient) return;
    const { data, error } = await trackerClient
      .from("vault_items")
      .select("id")
      .eq("user_id", PARTNER_ID);
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("shared_snapshots returns nothing when accounts are not linked", async () => {
    if (!partnerClient) return;
    // If the accounts aren't linked, partner gets 0 rows from shared_snapshots
    const { data } = await partnerClient
      .from("shared_snapshots")
      .select("id");
    // Either 0 rows (no linked couple) or rows only for their own couple
    // This passes as long as no unintended cross-account rows appear
    const admin = createClient(URL, SERVICE);
    const { data: allSnaps } = await admin.from("shared_snapshots").select("id, couple_id");
    // For each snap the partner can see, verify it belongs to their couple
    for (const row of data ?? []) {
      const snap = allSnaps?.find((s) => s.id === row.id);
      if (snap) {
        // Verify couple has partner_id = PARTNER_ID
        const { data: couple } = await admin.from("couples").select("partner_id").eq("id", snap.couple_id).single();
        expect(couple?.partner_id).toBe(PARTNER_ID);
      }
    }
  });
});
