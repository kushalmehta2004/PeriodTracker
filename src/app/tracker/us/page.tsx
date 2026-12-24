"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useVault } from "@/contexts/VaultContext";
import { supabase } from "@/lib/supabase";
import { getUserPeriods, getCycleDefaults } from "@/lib/db";
import { predict, fmtDate } from "@/lib/predictions";
import { buildSnapshot, getPhaseCard, type ShareToggles, type SnapshotPayload } from "@/lib/snapshot";
import { decryptItem, vaultItemId } from "@/lib/vault";
import type { DayLog } from "@/lib/log-schema";

type CoupleStatus = "none" | "pending" | "linked" | "paused";

interface CoupleRow {
  id: string;
  status: CoupleStatus;
  partner_id: string | null;
  linked_at: string | null;
}

interface ShareSettingsRow {
  couple_id: string;
  phase_cycle_day: boolean;
  period_dates: boolean;
  fertile_window: boolean;
  mood_energy: boolean;
  symptoms: boolean;
  what_i_need: boolean;
  what_i_need_text: string | null;
}

const DEFAULT_TOGGLES: ShareToggles = {
  phase_cycle_day: true,
  period_dates: true,
  fertile_window: false,
  mood_energy: false,
  symptoms: false,
  what_i_need: false,
};

const SWITCH_LABELS: { key: keyof ShareToggles; label: string; desc: string }[] = [
  { key: "phase_cycle_day", label: "Phase & cycle day", desc: "Which part of the cycle she's in" },
  { key: "period_dates", label: "Period dates & predictions", desc: "Past periods and next predicted date" },
  { key: "fertile_window", label: "Fertile window & ovulation", desc: "Fertile days and ovulation date" },
  { key: "mood_energy", label: "Mood & energy", desc: "Today's mood and energy level from her log" },
  { key: "symptoms", label: "Symptoms", desc: "Body symptoms she logged today" },
  { key: "what_i_need", label: "What I need today", desc: "A message she writes for him to see" },
];

export default function TrackerUs() {
  const { user } = useAuth();
  const { vault } = useVault();

  const [couple, setCouple] = useState<CoupleRow | null>(null);
  const [toggles, setToggles] = useState<ShareToggles>(DEFAULT_TOGGLES);
  const [whatINeed, setWhatINeed] = useState("");
  const [preview, setPreview] = useState(false);
  const [previewPayload, setPreviewPayload] = useState<SnapshotPayload | null>(null);

  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [pairingExpiry, setPairingExpiry] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // ── Load couple + share settings on mount ────────────────────────────────
  const loadCouple = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: coupleData } = await supabase
        .from("couples")
        .select("id, status, partner_id, linked_at")
        .eq("tracker_id", user.id)
        .in("status", ["pending", "linked", "paused"])
        .maybeSingle();

      if (coupleData) {
        setCouple(coupleData as CoupleRow);
        if (coupleData.status === "linked" || coupleData.status === "paused") {
          const { data: settingsData } = await supabase
            .from("share_settings")
            .select("*")
            .eq("couple_id", coupleData.id)
            .maybeSingle();
          if (settingsData) {
            const s = settingsData as ShareSettingsRow;
            setToggles({
              phase_cycle_day: s.phase_cycle_day,
              period_dates: s.period_dates,
              fertile_window: s.fertile_window,
              mood_energy: s.mood_energy,
              symptoms: s.symptoms,
              what_i_need: s.what_i_need,
            });
            setWhatINeed(s.what_i_need_text ?? "");
          }
          // Restore pending code from localStorage
          try {
            const stored = localStorage.getItem("oc_pair_code");
            if (stored) {
              const { code, expiresAt } = JSON.parse(stored);
              if (new Date(expiresAt) > new Date()) {
                setPairingCode(code);
                setPairingExpiry(new Date(expiresAt));
              } else {
                localStorage.removeItem("oc_pair_code");
              }
            }
          } catch { /* ignore */ }
        }
      } else {
        setCouple(null);
      }

      // Restore pending code if status is pending
      if (coupleData?.status === "pending") {
        try {
          const stored = localStorage.getItem("oc_pair_code");
          if (stored) {
            const { code, expiresAt, coupleId } = JSON.parse(stored);
            if (coupleId === coupleData.id && new Date(expiresAt) > new Date()) {
              setPairingCode(code);
              setPairingExpiry(new Date(expiresAt));
            } else {
              localStorage.removeItem("oc_pair_code");
            }
          }
        } catch { /* ignore */ }
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadCouple(); }, [loadCouple]);

  // Poll for partner linking if status is pending
  useEffect(() => {
    if (couple?.status !== "pending") return;
    const id = setInterval(loadCouple, 5000);
    return () => clearInterval(id);
  }, [couple?.status, loadCouple]);

  // Countdown timer
  useEffect(() => {
    if (!pairingExpiry) return;
    const tick = () => {
      const diff = Math.max(0, pairingExpiry.getTime() - Date.now());
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${m}:${String(s).padStart(2, "0")}`);
      if (diff === 0) setPairingCode(null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pairingExpiry]);

  // ── Generate pairing code ─────────────────────────────────────────────────
  async function handleGenerateCode() {
    if (!user) return;
    setGenerating(true);
    setError("");
    try {
      const session = (await supabase.auth.getSession()).data.session;
      const res = await fetch("/api/pairing/create", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error); return; }
      setPairingCode(json.code);
      const expiry = new Date(json.expiresAt);
      setPairingExpiry(expiry);
      setCouple({ id: json.coupleId, status: "pending", partner_id: null, linked_at: null });
      localStorage.setItem("oc_pair_code", JSON.stringify({ code: json.code, expiresAt: json.expiresAt, coupleId: json.coupleId }));
    } catch { setError("Could not generate code. Try again."); }
    finally { setGenerating(false); }
  }

  // ── Save share settings + regenerate snapshot ─────────────────────────────
  async function handleSave() {
    if (!user || !couple) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      // Update share_settings
      await supabase.from("share_settings").upsert({
        couple_id: couple.id,
        ...toggles,
        what_i_need_text: whatINeed || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "couple_id" });

      // Regenerate snapshot
      await pushSnapshot(couple.id);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch { setError("Could not save settings."); }
    finally { setSaving(false); }
  }

  async function pushSnapshot(coupleId: string) {
    if (!user) return;
    const today = fmtDate(new Date());
    const [periods, defaults] = await Promise.all([
      getUserPeriods(user.id),
      getCycleDefaults(user.id),
    ]);
    const prediction = predict(
      periods.map((e) => ({ startDate: e.startDate, endDate: e.endDate })),
      defaults?.usualCycleLength ?? 28,
      defaults?.usualPeriodLength ?? 5,
      today
    );

    // Try to get today's log if vault is unlocked
    let todayLog: { mood?: string[]; energy?: number; body?: string[] } | null = null;
    if (vault) {
      try {
        const itemId = await vaultItemId("log", today, vault.rawKey);
        const { data } = await supabase
          .from("vault_items")
          .select("ciphertext, iv")
          .eq("user_id", user.id)
          .eq("item_id", itemId)
          .maybeSingle();
        if (data) {
          const decrypted = await decryptItem<DayLog>(data.ciphertext, data.iv, vault.key);
          todayLog = { mood: decrypted.mood, energy: decrypted.energy, body: decrypted.body };
        }
      } catch { /* vault locked or no log */ }
    }

    const payload = buildSnapshot(
      prediction,
      toggles,
      todayLog,
      whatINeed || null,
      periods.map((p) => ({ startDate: p.startDate, endDate: p.endDate }))
    );

    await supabase.from("shared_snapshots").upsert(
      { couple_id: coupleId, payload, generated_at: new Date().toISOString() },
      { onConflict: "couple_id" }
    );
  }

  // ── Build preview ─────────────────────────────────────────────────────────
  async function handlePreview() {
    if (!user) return;
    const today = fmtDate(new Date());
    const [periods, defaults] = await Promise.all([
      getUserPeriods(user.id),
      getCycleDefaults(user.id),
    ]);
    const prediction = predict(
      periods.map((e) => ({ startDate: e.startDate, endDate: e.endDate })),
      defaults?.usualCycleLength ?? 28,
      defaults?.usualPeriodLength ?? 5,
      today
    );
    const payload = buildSnapshot(prediction, toggles, null, whatINeed || null,
      periods.map((p) => ({ startDate: p.startDate, endDate: p.endDate })));
    setPreviewPayload(payload);
    setPreview(true);
  }

  // ── Stop / pause sharing ──────────────────────────────────────────────────
  async function handleStop(action: "pause" | "stop") {
    if (!user || !couple) return;
    setStopping(true);
    setError("");
    try {
      const session = (await supabase.auth.getSession()).data.session;
      const res = await fetch("/api/pairing/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ coupleId: couple.id, action }),
      });
      if (!res.ok) { const j = await res.json(); setError(j.error); return; }
      if (action === "stop") {
        setCouple(null);
        localStorage.removeItem("oc_pair_code");
      } else {
        setCouple({ ...couple, status: "paused" });
      }
    } catch { setError("Could not update sharing."); }
    finally { setStopping(false); }
  }

  // ── Resume sharing ────────────────────────────────────────────────────────
  async function handleResume() {
    if (!user || !couple) return;
    setSaving(true);
    await supabase.from("couples").update({ status: "linked" }).eq("id", couple.id);
    setCouple({ ...couple, status: "linked" });
    await pushSnapshot(couple.id);
    setSaving(false);
  }

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading) {
    return <div style={{ minHeight: "100dvh", background: "var(--bg-base)" }} />;
  }

  if (preview && previewPayload) {
    return <PreviewScreen payload={previewPayload} onClose={() => setPreview(false)} />;
  }

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", padding: "60px 16px 100px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 4px" }}>Us</h1>
      <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 24px" }}>
        Connect with your partner and control what he sees.
      </p>

      {error && <p style={{ fontSize: 13, color: "#c0606a", margin: "0 0 12px" }}>{error}</p>}

      {/* ── Not paired ─────────────────────────────────────────────────── */}
      {!couple && (
        <Card>
          <p style={titleStyle}>Connect with your partner</p>
          <p style={subStyle}>Generate a code and share it with him. It expires in 15 minutes and works once.</p>
          <Btn onClick={handleGenerateCode} loading={generating} accent>Generate code</Btn>
        </Card>
      )}

      {/* ── Pending — code shown ───────────────────────────────────────── */}
      {couple?.status === "pending" && pairingCode && (
        <Card>
          <p style={titleStyle}>Share this code with your partner</p>
          <div style={{ textAlign: "center", margin: "16px 0" }}>
            <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: 6, color: "var(--accent)", fontFamily: "monospace" }}>
              {pairingCode.slice(0, 4)}-{pairingCode.slice(4)}
            </span>
          </div>
          <p style={{ ...subStyle, textAlign: "center" }}>Expires in {countdown}</p>
          <p style={{ ...subStyle, textAlign: "center", marginTop: 8 }}>Waiting for him to enter it…</p>
          <Btn onClick={handleGenerateCode} loading={generating} style={{ marginTop: 12 }}>Generate new code</Btn>
        </Card>
      )}

      {couple?.status === "pending" && !pairingCode && (
        <Card>
          <p style={titleStyle}>Waiting for partner</p>
          <p style={subStyle}>The code has expired. Generate a new one.</p>
          <Btn onClick={handleGenerateCode} loading={generating} accent>Generate new code</Btn>
        </Card>
      )}

      {/* ── Paused ────────────────────────────────────────────────────── */}
      {couple?.status === "paused" && (
        <Card>
          <p style={titleStyle}>Sharing is paused</p>
          <p style={subStyle}>He can't see any cycle data right now. Resume when you're ready.</p>
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <Btn onClick={handleResume} loading={saving} accent>Resume sharing</Btn>
            <Btn onClick={() => handleStop("stop")} loading={stopping} danger>Stop sharing</Btn>
          </div>
        </Card>
      )}

      {/* ── Linked ────────────────────────────────────────────────────── */}
      {couple?.status === "linked" && (
        <>
          <Card>
            <p style={titleStyle}>Connected</p>
            <p style={subStyle}>
              Linked{couple.linked_at ? ` on ${new Date(couple.linked_at).toLocaleDateString("en", { month: "short", day: "numeric" })}` : ""}.
              Changes save instantly.
            </p>
          </Card>

          {/* Sharing switches */}
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 2 }}>
            {SWITCH_LABELS.map(({ key, label, desc }) => (
              <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--bg-card)", borderRadius: 12, marginBottom: 6 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{label}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{desc}</div>
                </div>
                <Toggle checked={toggles[key]} onChange={(v) => setToggles((p) => ({ ...p, [key]: v }))} />
              </div>
            ))}
          </div>

          {/* What I need today */}
          {toggles.what_i_need && (
            <div style={{ marginTop: 8 }}>
              <label style={{ fontSize: 13, color: "var(--text-secondary)", display: "block", marginBottom: 6 }}>
                What I need today (optional — he'll see this)
              </label>
              <input
                type="text"
                value={whatINeed}
                onChange={(e) => setWhatINeed(e.target.value)}
                placeholder="e.g. Need space, Snacks please, Just be close"
                maxLength={120}
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1.5px solid var(--border)", fontSize: 15, background: "var(--bg-card)", color: "var(--text-primary)", outline: "none", boxSizing: "border-box" }}
              />
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <Btn onClick={handleSave} loading={saving} accent>{saved ? "Saved ✓" : "Save & sync"}</Btn>
            <Btn onClick={handlePreview}>Preview his view</Btn>
          </div>

          <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20, display: "flex", gap: 10 }}>
            <Btn onClick={() => handleStop("pause")} loading={stopping}>Pause sharing</Btn>
            <Btn onClick={() => handleStop("stop")} loading={stopping} danger>Stop sharing</Btn>
          </div>
          <p style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 8 }}>
            Pause hides data temporarily. Stop sharing removes the connection permanently.
          </p>
        </>
      )}
    </div>
  );
}

// ── Preview screen ────────────────────────────────────────────────────────────

function PreviewScreen({ payload, onClose }: { payload: SnapshotPayload; onClose: () => void }) {
  const card = payload.phase ? getPhaseCard(payload.phase) : null;
  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", padding: "0 16px 100px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0 20px" }}>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "var(--text-primary)" }}>←</button>
        <span style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>Preview — what he sees</span>
      </div>
      <PartnerTodayContent payload={payload} card={card} />
    </div>
  );
}

export function PartnerTodayContent({ payload, card }: { payload: SnapshotPayload; card: { title: string; feeling: string; tip: string } | null }) {
  const accent = "#c0606a";
  if (!payload.phase && !payload.nextPeriodRangeStart) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-secondary)", fontSize: 15 }}>
        Nothing shared yet. She hasn't turned on any sharing switches.
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {card && (
        <div style={{ background: "var(--bg-card)", borderRadius: 16, padding: "20px 18px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: accent, marginBottom: 8 }}>
            {card.title}
          </div>
          {payload.cycleDay !== undefined && (
            <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text-primary)", marginBottom: 8 }}>
              Day {payload.cycleDay}
            </div>
          )}
          <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: "0 0 10px", lineHeight: 1.5 }}>{card.feeling}</p>
          <div style={{ background: "rgba(192,96,106,0.07)", borderRadius: 10, padding: "12px 14px" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: accent }}>Today: </span>
            <span style={{ fontSize: 13, color: "var(--text-primary)" }}>{card.tip}</span>
          </div>
        </div>
      )}

      {payload.whatINeed && (
        <div style={{ background: "rgba(192,96,106,0.08)", borderRadius: 14, padding: "16px 18px", border: "1.5px solid var(--accent)" }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: accent, marginBottom: 6 }}>What she needs today</div>
          <p style={{ fontSize: 17, fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>{payload.whatINeed}</p>
        </div>
      )}

      {payload.nextPeriodRangeStart && (
        <InfoCard title="Next period">
          {fmt(payload.nextPeriodRangeStart)}–{fmt(payload.nextPeriodRangeEnd ?? "")}
        </InfoCard>
      )}

      {payload.fertileWindowStart && (
        <InfoCard title="Fertile window">
          {fmt(payload.fertileWindowStart)}–{fmt(payload.fertileWindowEnd ?? "")}
          {payload.ovulationDate && <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: 8 }}>Ovulation {fmt(payload.ovulationDate)}</span>}
        </InfoCard>
      )}

      {payload.mood && payload.mood.length > 0 && (
        <InfoCard title="Mood today">
          {payload.mood.map((m) => <Chip key={m}>{m.replace(/_/g, " ")}</Chip>)}
        </InfoCard>
      )}

      {payload.bodySymptoms && payload.bodySymptoms.length > 0 && (
        <InfoCard title="Symptoms today">
          {payload.bodySymptoms.map((s) => <Chip key={s}>{s.replace(/_/g, " ")}</Chip>)}
        </InfoCard>
      )}
    </div>
  );
}

// ── Small helpers ─────────────────────────────────────────────────────────────

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function fmt(d: string): string {
  if (!d) return "";
  const [, m, day] = d.split("-").map(Number);
  return `${MONTHS[m - 1]} ${day}`;
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg-card)", borderRadius: 14, padding: "14px 16px", border: "1px solid var(--border)" }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)", marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 15, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>{children}</div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ background: "var(--border)", borderRadius: 20, padding: "3px 10px", fontSize: 13, color: "var(--text-primary)", textTransform: "capitalize" }}>{children}</span>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg-card)", borderRadius: 16, padding: "18px 16px", border: "1px solid var(--border)", marginBottom: 16 }}>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{
        width: 44, height: 26, borderRadius: 13, border: "none", cursor: "pointer",
        background: checked ? "var(--accent)" : "var(--border)",
        position: "relative", flexShrink: 0, transition: "background 0.2s",
      }}
    >
      <span style={{
        position: "absolute", top: 3, left: checked ? 20 : 3,
        width: 20, height: 20, borderRadius: "50%", background: "white",
        transition: "left 0.2s",
      }} />
    </button>
  );
}

function Btn({ children, onClick, loading, accent: isAccent, danger, style: extraStyle }:
  { children: React.ReactNode; onClick?: () => void; loading?: boolean; accent?: boolean; danger?: boolean; style?: React.CSSProperties }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      style={{
        flex: 1, padding: "13px", borderRadius: 12, border: "none", cursor: loading ? "not-allowed" : "pointer",
        background: loading ? "var(--border)" : danger ? "#c0606a" : isAccent ? "var(--accent)" : "var(--bg-card)",
        color: (isAccent || danger) ? "white" : "var(--text-primary)",
        border: (!isAccent && !danger) ? "1.5px solid var(--border)" : "none",
        fontSize: 14, fontWeight: 600, ...extraStyle,
      } as React.CSSProperties}
    >
      {loading ? "…" : children}
    </button>
  );
}

const titleStyle: React.CSSProperties = { fontSize: 17, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" };
const subStyle: React.CSSProperties = { fontSize: 14, color: "var(--text-secondary)", margin: 0, lineHeight: 1.5 };
