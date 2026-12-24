"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { getPhaseCard, type SnapshotPayload } from "@/lib/snapshot";
import { PartnerTodayContent } from "@/app/tracker/us/page";

export default function PartnerToday() {
  const { user } = useAuth();
  const [payload, setPayload] = useState<SnapshotPayload | null>(null);
  const [linked, setLinked] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      setLoading(true);
      try {
        // Check if linked
        const { data: couple } = await supabase
          .from("couples")
          .select("id, status")
          .eq("partner_id", user!.id)
          .eq("status", "linked")
          .maybeSingle();

        if (!couple) { setLinked(false); return; }
        setLinked(true);

        // Load snapshot
        const { data: snap } = await supabase
          .from("shared_snapshots")
          .select("payload")
          .eq("couple_id", couple.id)
          .maybeSingle();

        if (snap?.payload) setPayload(snap.payload as SnapshotPayload);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  if (loading) return <div style={{ minHeight: "100dvh", background: "var(--bg-base)" }} />;

  if (!linked) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg-base)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 10px" }}>Not connected yet</p>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            Go to the Us tab and enter the code from your partner's phone to connect.
          </p>
        </div>
      </div>
    );
  }

  if (!payload) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg-base)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 8px" }}>Waiting for data</p>
          <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            Your partner hasn't synced yet. Ask her to open the Us tab and tap "Save & sync".
          </p>
        </div>
      </div>
    );
  }

  const card = payload.phase ? getPhaseCard(payload.phase) : null;

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", padding: "60px 16px 100px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 20px" }}>Today</h1>
      <PartnerTodayContent payload={payload} card={card} />
      <p style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 20, textAlign: "center" }}>
        Updated {new Date(payload.generatedAt).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
      </p>
    </div>
  );
}
