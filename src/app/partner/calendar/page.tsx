"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import type { SnapshotPayload } from "@/lib/snapshot";

const DAYS = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PartnerCalendar() {
  const { user } = useAuth();
  const [payload, setPayload] = useState<SnapshotPayload | null>(null);
  const [linked, setLinked] = useState<boolean | null>(null);
  const [viewDate, setViewDate] = useState(new Date(2000, 0, 1));
  const [today, setToday] = useState("");

  useEffect(() => {
    setViewDate(new Date());
    setToday(fmtDate(new Date()));
  }, []);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const { data: couple } = await supabase
        .from("couples")
        .select("id, status")
        .eq("partner_id", user!.id)
        .eq("status", "linked")
        .maybeSingle();
      if (!couple) { setLinked(false); return; }
      setLinked(true);
      const { data: snap } = await supabase
        .from("shared_snapshots")
        .select("payload")
        .eq("couple_id", couple.id)
        .maybeSingle();
      if (snap?.payload) setPayload(snap.payload as SnapshotPayload);
    }
    load();
  }, [user]);

  if (!today) return <div style={{ minHeight: "100dvh", background: "var(--bg-base)" }} />;

  if (linked === false) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg-base)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
        <p style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: 15 }}>
          Connect with your partner in the Us tab to see the calendar.
        </p>
      </div>
    );
  }

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Build sets of special dates from snapshot
  const periodDays = new Set<string>();
  const predictedDays = new Set<string>();
  const fertileDays = new Set<string>();
  let ovulationDay = "";

  if (payload) {
    // Past periods
    for (const p of payload.recentPeriods ?? []) {
      const start = new Date(p.startDate + "T12:00:00");
      const end = new Date(p.endDate + "T12:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        periodDays.add(fmtDate(d));
      }
    }
    // Predicted period range
    if (payload.nextPeriodRangeStart && payload.nextPeriodRangeEnd) {
      const start = new Date(payload.nextPeriodRangeStart + "T12:00:00");
      const end = new Date(payload.nextPeriodRangeEnd + "T12:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        predictedDays.add(fmtDate(d));
      }
    }
    // Fertile window
    if (payload.fertileWindowStart && payload.fertileWindowEnd) {
      const start = new Date(payload.fertileWindowStart + "T12:00:00");
      const end = new Date(payload.fertileWindowEnd + "T12:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        fertileDays.add(fmtDate(d));
      }
    }
    if (payload.ovulationDate) ovulationDay = payload.ovulationDate;
  }

  function prevMonth() { setViewDate(new Date(year, month - 1, 1)); }
  function nextMonth() { setViewDate(new Date(year, month + 1, 1)); }

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", padding: "60px 16px 100px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 20px" }}>Calendar</h1>

      {/* Month navigation */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button onClick={prevMonth} style={navBtn}>‹</button>
        <span style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>
          {MONTHS[month]} {year}
        </span>
        <button onClick={nextMonth} style={navBtn}>›</button>
      </div>

      {/* Day headers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>
        {DAYS.map((d) => (
          <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", padding: "4px 0" }}>{d}</div>
        ))}
      </div>

      {/* Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isPeriod = periodDays.has(dateStr);
          const isPredicted = predictedDays.has(dateStr);
          const isFertile = fertileDays.has(dateStr);
          const isOvulation = dateStr === ovulationDay;
          const isToday = dateStr === today;

          let bg = "transparent";
          let color = "var(--text-primary)";
          let border = "none";
          let dotColor = "";

          if (isPeriod) { bg = "#c0606a"; color = "white"; }
          else if (isPredicted) { border = "2px solid #c0606a"; color = "#c0606a"; }
          else if (isFertile) { bg = "rgba(106,173,142,0.2)"; color = "#3a8a68"; }

          if (isOvulation) dotColor = "#5ba3c9";

          return (
            <div key={i} style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: 38, borderRadius: 8, background: bg, border, color, fontWeight: isToday ? 800 : 400, fontSize: 14, outline: isToday && !isPeriod ? "2px solid var(--accent)" : "none" }}>
              {day}
              {isOvulation && (
                <span style={{ position: "absolute", bottom: 3, left: "50%", transform: "translateX(-50%)", width: 5, height: 5, borderRadius: "50%", background: dotColor }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 12 }}>
        <LegendItem color="#c0606a" filled label="Period" />
        <LegendItem color="#c0606a" filled={false} label="Predicted" />
        {fertileDays.size > 0 && <LegendItem color="#6aad8e" filled label="Fertile" />}
        {ovulationDay && <LegendItem color="#5ba3c9" filled label="Ovulation" dot />}
      </div>

      {!payload && (
        <p style={{ marginTop: 20, fontSize: 14, color: "var(--text-secondary)", textAlign: "center" }}>
          Waiting for your partner to sync.
        </p>
      )}
    </div>
  );
}

function LegendItem({ color, filled, label, dot }: { color: string; filled: boolean; label: string; dot?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      {dot ? (
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, display: "inline-block" }} />
      ) : (
        <span style={{ width: 14, height: 14, borderRadius: 4, background: filled ? color : "transparent", border: `2px solid ${color}`, display: "inline-block" }} />
      )}
      <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{label}</span>
    </div>
  );
}

const navBtn: React.CSSProperties = {
  background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8,
  width: 36, height: 36, cursor: "pointer", fontSize: 18, color: "var(--text-primary)",
  display: "flex", alignItems: "center", justifyContent: "center",
};
