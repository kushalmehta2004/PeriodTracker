"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

export default function PartnerUs() {
  const { user } = useAuth();
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [linkedAt, setLinkedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    async function load() {
      const { data } = await supabase
        .from("couples")
        .select("id, status, linked_at")
        .eq("partner_id", user!.id)
        .in("status", ["linked", "paused"])
        .maybeSingle();
      if (data) { setCoupleId(data.id); setLinkedAt(data.linked_at); }
      setLoading(false);
    }
    load();
  }, [user]);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setRedeeming(true);
    setError("");
    try {
      const session = (await supabase.auth.getSession()).data.session;
      const res = await fetch("/api/pairing/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error); return; }
      setCoupleId(json.coupleId);
      setLinkedAt(new Date().toISOString());
    } catch { setError("Could not connect. Try again."); }
    finally { setRedeeming(false); }
  }

  if (loading) return <div style={{ minHeight: "100dvh", background: "var(--bg-base)" }} />;

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", padding: "60px 16px 100px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 4px" }}>Us</h1>
      <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 24px" }}>
        Connect with your partner to see her shared cycle view.
      </p>

      {!coupleId ? (
        <div style={{ background: "var(--bg-card)", borderRadius: 16, padding: "20px 16px", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" }}>Enter pairing code</p>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 16px", lineHeight: 1.5 }}>
            Ask your partner to open the Us tab on her phone and generate a code, then enter it here.
          </p>
          <form onSubmit={handleRedeem} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX"
              maxLength={9}
              required
              autoCapitalize="characters"
              autoComplete="off"
              style={{
                width: "100%", padding: "12px 14px", borderRadius: 10,
                border: "1.5px solid var(--border)", fontSize: 20, fontWeight: 700,
                letterSpacing: 4, textAlign: "center", fontFamily: "monospace",
                background: "var(--bg-base)", color: "var(--text-primary)", outline: "none",
                boxSizing: "border-box",
              }}
            />
            {error && <p style={{ fontSize: 13, color: "#c0606a", margin: 0 }}>{error}</p>}
            <button
              type="submit"
              disabled={redeeming}
              style={{
                padding: "14px", borderRadius: 12, border: "none",
                background: redeeming ? "var(--border)" : "var(--accent)",
                color: "white", fontSize: 16, fontWeight: 700, cursor: redeeming ? "not-allowed" : "pointer",
              }}
            >
              {redeeming ? "Connecting…" : "Connect"}
            </button>
          </form>
        </div>
      ) : (
        <div style={{ background: "var(--bg-card)", borderRadius: 16, padding: "20px 16px", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" }}>Connected</p>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: 0 }}>
            Linked{linkedAt ? ` on ${new Date(linkedAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}` : ""}.
            Check the Today tab to see what's shared.
          </p>
        </div>
      )}
    </div>
  );
}
