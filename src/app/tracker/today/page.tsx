"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getUserPeriods, upsertPeriod, getCycleDefaults } from "@/lib/db";
import { predict, cycleMessage, phaseLabel, fmtDate, type CyclePrediction } from "@/lib/predictions";
import type { LocalPeriodEntry } from "@/lib/db";

// ── Phase colours ─────────────────────────────────────────────────────────────
const PHASE_COLOR: Record<string, string> = {
  period: "#c0606a",
  follicular: "#b07cc6",
  fertile: "#6aad8e",
  ovulation: "#5ba3c9",
  luteal: "#c08840",
  late: "#c0606a",
};

export default function TrackerToday() {
  const { user } = useAuth();
  const [prediction, setPrediction] = useState<CyclePrediction | null>(null);
  const [periods, setPeriods] = useState<LocalPeriodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [logging, setLogging] = useState(false);
  const [today, setToday] = useState("");
  useEffect(() => { setToday(fmtDate(new Date())); }, []);

  const loadData = useCallback(async () => {
    if (!user || !today) return;
    try {
      const [entries, defaults] = await Promise.all([
        getUserPeriods(user.id),
        getCycleDefaults(user.id),
      ]);
      setPeriods(entries);
      const p = predict(
        entries.map((e) => ({ startDate: e.startDate, endDate: e.endDate })),
        defaults?.usualCycleLength ?? 28,
        defaults?.usualPeriodLength ?? 5,
        today
      );
      setPrediction(p);
    } finally {
      setLoading(false);
    }
  }, [user, today]);

  useEffect(() => { loadData(); }, [loadData]);

  // Is today inside a logged period?
  const activePeriod = periods.find(
    (p) => today >= p.startDate && today <= p.endDate
  );

  async function handleLogPeriod() {
    if (!user) return;
    setLogging(true);
    try {
      if (activePeriod) {
        // End period: set endDate to yesterday
        const yesterday = fmtDate(new Date(Date.now() - 86_400_000));
        await upsertPeriod({ ...activePeriod, endDate: yesterday, syncedAt: undefined });
      } else {
        // Start period: startDate = today, endDate = today + 4 (default 5 days)
        const endDate = fmtDate(new Date(Date.now() + 4 * 86_400_000));
        await upsertPeriod({
          userId: user.id,
          startDate: today,
          endDate,
          createdAt: Date.now(),
        });
      }
      await loadData();
    } finally {
      setLogging(false);
    }
  }

  if (loading) return <LoadingState />;
  if (!prediction) return null;

  const accent = PHASE_COLOR[prediction.currentPhase] ?? "#c0606a";
  const isOnPeriod = prediction.currentPhase === "period";
  const isLate = prediction.currentPhase === "late";

  // Ring progress: 0–1 through the cycle
  const ringProgress = Math.min(1, Math.max(0, prediction.currentCycleDay / prediction.cycleLength));
  const circumference = 2 * Math.PI * 56; // r=56
  const dashOffset = circumference * (1 - ringProgress);

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "var(--bg-base)",
        paddingTop: 60,
        paddingBottom: 24,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        padding: "60px 16px 24px",
      }}
    >
      {/* ── Cycle ring ───────────────────────────────────────────────── */}
      <div style={{ position: "relative", width: 180, height: 180 }}>
        <svg width="180" height="180" style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle cx="90" cy="90" r="56" fill="none" stroke="var(--border)" strokeWidth="12" />
          {/* Progress */}
          <circle
            cx="90" cy="90" r="56"
            fill="none"
            stroke={accent}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
        </svg>
        {/* Centre text */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "0 12px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, color: accent }}>
            {phaseLabel(prediction.currentPhase)}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.1 }}>
            Day {prediction.currentCycleDay}
          </div>
        </div>
      </div>

      {/* ── Main message ─────────────────────────────────────────────── */}
      <div style={{ textAlign: "center", maxWidth: 320 }}>
        <p style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          {cycleMessage(prediction)}
        </p>
      </div>

      {/* ── Log period button ─────────────────────────────────────────── */}
      <button
        onClick={handleLogPeriod}
        disabled={logging}
        style={{
          width: "100%",
          maxWidth: 340,
          padding: "16px",
          borderRadius: 16,
          border: "none",
          background: logging ? "var(--border)" : accent,
          color: "white",
          fontSize: 17,
          fontWeight: 700,
          cursor: logging ? "not-allowed" : "pointer",
          boxShadow: `0 4px 16px ${accent}44`,
        }}
      >
        {logging ? "Saving…" : isOnPeriod ? "Period ended" : "Log period start"}
      </button>

      {/* ── Info cards ───────────────────────────────────────────────── */}
      <div style={{ width: "100%", maxWidth: 340, display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Next period */}
        <InfoCard title="Next period">
          <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
            {formatDateRange(prediction.nextPeriodRangeStart, prediction.nextPeriodRangeEnd)}
          </span>
          {isLate && (
            <span style={{ marginLeft: 8, fontSize: 12, color: accent }}>
              any day now
            </span>
          )}
        </InfoCard>

        {/* Ovulation / Fertile (hidden when BC active) */}
        {!prediction.hideOvulation && (
          <InfoCard title="Fertile window">
            <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
              {formatDateRange(prediction.fertileWindowStart, prediction.fertileWindowEnd)}
            </span>
            <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: 8 }}>
              Ovulation: {formatShortDate(prediction.ovulationDate)}
            </span>
          </InfoCard>
        )}

        {/* Pregnancy chance — hidden on BC */}
        {!prediction.hideOvulation && (
          <InfoCard title="Pregnancy chance today">
            <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
              {pregnancyChance(prediction, today)}
            </span>
            <span style={{ fontSize: 11, color: "var(--text-secondary)", marginLeft: 6 }}>
              not a contraceptive guide
            </span>
          </InfoCard>
        )}

        {/* Cycle info */}
        <InfoCard title="Cycle">
          <span style={{ color: "var(--text-primary)" }}>
            Average {prediction.cycleLength} days · Period ~{prediction.periodLength} days
          </span>
        </InfoCard>
      </div>
    </div>
  );
}

// ── Helper components ─────────────────────────────────────────────────────────

function LoadingState() {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-base)",
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          border: "3px solid var(--accent)",
          borderTopColor: "transparent",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: 14,
        padding: "14px 16px",
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {title}
      </div>
      <div style={{ fontSize: 15, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
        {children}
      </div>
    </div>
  );
}

// ── Formatting helpers ────────────────────────────────────────────────────────

const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatShortDate(s: string): string {
  const [, m, d] = s.split("-").map(Number);
  return `${MONTH_SHORT[m - 1]} ${d}`;
}

function formatDateRange(start: string, end: string): string {
  const [sy, sm, sd] = start.split("-").map(Number);
  const [, em, ed] = end.split("-").map(Number);
  if (sm === em) return `${MONTH_SHORT[sm - 1]} ${sd}–${ed}`;
  return `${MONTH_SHORT[sm - 1]} ${sd} – ${MONTH_SHORT[em - 1]} ${ed}`;
}

function pregnancyChance(p: CyclePrediction, today: string): string {
  if (today >= p.fertileWindowStart && today <= p.fertileWindowEnd) return "Medium";
  if (today === p.ovulationDate) return "Medium–High";
  // 2 days around ovulation
  const ov = new Date(p.ovulationDate);
  const d1 = fmtDate(new Date(ov.getTime() - 86_400_000));
  const d2 = fmtDate(new Date(ov.getTime() + 86_400_000));
  if (today === d1 || today === d2) return "Medium";
  return "Low";
}
