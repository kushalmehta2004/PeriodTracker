"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getUserPeriods, upsertPeriod, deletePeriod, getCycleDefaults } from "@/lib/db";
import { predict, fmtDate } from "@/lib/predictions";
import type { LocalPeriodEntry } from "@/lib/db";

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const DAY_NAMES = ["Su","Mo","Tu","We","Th","Fr","Sa"];

function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

type DayType = "period" | "period-predicted" | "fertile" | "ovulation" | "fertile-range" | null;

interface DayInfo {
  type: DayType;
  isToday: boolean;
  inEditMode: boolean;
  selected: boolean; // in edit mode — is this day selected?
}

export default function TrackerCalendar() {
  const { user } = useAuth();
  const [today, setToday] = useState("");
  useEffect(() => { setToday(fmtDate(new Date())); }, []);
  const todayDate = today ? parseDate(today) : new Date();

  const [viewDate, setViewDate] = useState(new Date(2000, 0, 1));
  useEffect(() => { const n = new Date(); setViewDate(new Date(n.getFullYear(), n.getMonth(), 1)); }, []);
  const [periods, setPeriods] = useState<LocalPeriodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editYear, setEditYear] = useState(0);
  const [editMonth, setEditMonth] = useState(0);
  const [editSelectedDays, setEditSelectedDays] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);

  // Build a set of all logged period days: "YYYY-MM-DD" → true
  const loggedDays = new Set<string>();
  for (const p of periods) {
    const start = parseDate(p.startDate);
    const end = parseDate(p.endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      loggedDays.add(fmtDate(new Date(d)));
    }
  }

  const [prediction, setPrediction] = useState<ReturnType<typeof predict> | null>(null);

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

  // Build predicted period sets for 6 months out
  const predictedDays = new Set<string>();
  const fertileDays = new Set<string>();
  const fertileRangeDays = new Set<string>();
  let ovulationDay = "";

  if (prediction) {
    // Predicted period: nextPeriodRangeStart → nextPeriodRangeEnd (outlined)
    // Solid center: nextPeriodStart ± 0 days (just the start)
    const pStart = parseDate(prediction.nextPeriodRangeStart);
    const pEnd = parseDate(prediction.nextPeriodRangeEnd);
    for (let d = new Date(pStart); d <= pEnd; d.setDate(d.getDate() + 1)) {
      predictedDays.add(fmtDate(new Date(d)));
    }
    // For 5 more cycles
    for (let cycle = 1; cycle <= 5; cycle++) {
      const cycleOffset = cycle * prediction.cycleLength;
      const cStart = new Date(pStart); cStart.setDate(cStart.getDate() + cycleOffset);
      const cEnd = new Date(pEnd); cEnd.setDate(cEnd.getDate() + cycleOffset);
      for (let d = new Date(cStart); d <= cEnd; d.setDate(d.getDate() + 1)) {
        predictedDays.add(fmtDate(new Date(d)));
      }
    }

    if (!prediction.hideOvulation) {
      ovulationDay = prediction.ovulationDate;
      const fStart = parseDate(prediction.fertileWindowStart);
      const fEnd = parseDate(prediction.fertileWindowEnd);
      for (let d = new Date(fStart); d <= fEnd; d.setDate(d.getDate() + 1)) {
        const s = fmtDate(new Date(d));
        if (s !== ovulationDay) fertileDays.add(s);
      }
      // ±1 day range tint
      const rangeStart = new Date(fStart); rangeStart.setDate(rangeStart.getDate() - 1);
      const rangeEnd = new Date(fEnd); rangeEnd.setDate(rangeEnd.getDate() + 1);
      for (let d = new Date(rangeStart); d <= rangeEnd; d.setDate(d.getDate() + 1)) {
        const s = fmtDate(new Date(d));
        if (!fertileDays.has(s) && s !== ovulationDay) fertileRangeDays.add(s);
      }
    }
  }

  function getDayType(dateStr: string): DayType {
    if (loggedDays.has(dateStr)) return "period";
    if (dateStr === ovulationDay) return "ovulation";
    if (fertileDays.has(dateStr)) return "fertile";
    if (fertileRangeDays.has(dateStr)) return "fertile-range";
    if (predictedDays.has(dateStr)) return "period-predicted";
    return null;
  }

  // ── Edit mode helpers ────────────────────────────────────────────────────
  function enterEditMode(year: number, month: number) {
    setEditYear(year);
    setEditMonth(month);
    // Pre-select days that are logged period days in this month
    const sel = new Set<number>();
    for (let day = 1; day <= daysInMonth(year, month); day++) {
      const s = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (loggedDays.has(s)) sel.add(day);
    }
    setEditSelectedDays(sel);
    setEditMode(true);
  }

  function toggleEditDay(day: number) {
    setEditSelectedDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day); else next.add(day);
      return next;
    });
  }

  async function saveEditMode() {
    if (!user) return;
    setSaving(true);
    try {
      // Find contiguous ranges in editSelectedDays for this month
      const sortedDays = Array.from(editSelectedDays).sort((a, b) => a - b);
      // Remove any existing period entries that overlap this month
      const monthStart = `${editYear}-${String(editMonth + 1).padStart(2, "0")}-01`;
      const monthEnd = `${editYear}-${String(editMonth + 1).padStart(2, "0")}-${String(daysInMonth(editYear, editMonth)).padStart(2, "0")}`;
      for (const p of periods) {
        if (p.endDate >= monthStart && p.startDate <= monthEnd) {
          await deletePeriod(user.id, p.startDate);
        }
      }
      // Create new entries from contiguous ranges
      if (sortedDays.length > 0) {
        const ranges: { start: number; end: number }[] = [];
        let rangeStart = sortedDays[0], rangeEnd = sortedDays[0];
        for (let i = 1; i < sortedDays.length; i++) {
          if (sortedDays[i] === rangeEnd + 1) {
            rangeEnd = sortedDays[i];
          } else {
            ranges.push({ start: rangeStart, end: rangeEnd });
            rangeStart = rangeEnd = sortedDays[i];
          }
        }
        ranges.push({ start: rangeStart, end: rangeEnd });

        for (const r of ranges) {
          const startDate = `${editYear}-${String(editMonth + 1).padStart(2, "0")}-${String(r.start).padStart(2, "0")}`;
          const endDate = `${editYear}-${String(editMonth + 1).padStart(2, "0")}-${String(r.end).padStart(2, "0")}`;
          await upsertPeriod({ userId: user.id, startDate, endDate, createdAt: Date.now() });
        }
      }
      await loadData();
      setEditMode(false);
    } finally {
      setSaving(false);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const totalDays = daysInMonth(year, month);

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", paddingTop: 56, paddingBottom: 24 }}>
      {/* ── Month nav ───────────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px 12px",
          position: "sticky",
          top: 56,
          background: "var(--bg-base)",
          zIndex: 10,
        }}
      >
        <NavBtn onClick={() => setViewDate(addMonths(viewDate, -1))} label="Previous month">
          {"‹"}
        </NavBtn>
        <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>
          {MONTH_NAMES[month]} {year}
        </div>
        <NavBtn onClick={() => setViewDate(addMonths(viewDate, 1))} label="Next month">
          {"›"}
        </NavBtn>
      </div>

      {/* ── Day-name header ──────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", padding: "0 8px 4px" }}>
        {DAY_NAMES.map((n) => (
          <div key={n} style={{ textAlign: "center", fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>
            {n}
          </div>
        ))}
      </div>

      {/* ── Days grid ───────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", padding: "0 8px", gap: "2px 0" }}>
        {/* Empty cells before first day */}
        {Array.from({ length: firstDow }).map((_, i) => (
          <div key={`e${i}`} />
        ))}

        {Array.from({ length: totalDays }).map((_, i) => {
          const day = i + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isToday = dateStr === today;
          const inEdit = editMode && editYear === year && editMonth === month;
          const isSelected = inEdit && editSelectedDays.has(day);
          const type = inEdit ? (isSelected ? "period" : null) : getDayType(dateStr);

          return (
            <DayCell
              key={day}
              day={day}
              type={type}
              isToday={isToday}
              isOvulation={!editMode && dateStr === ovulationDay}
              editMode={inEdit}
              onClick={() => {
                if (inEdit) {
                  toggleEditDay(day);
                }
              }}
            />
          );
        })}
      </div>

      {/* ── Edit mode controls ──────────────────────────────────────── */}
      {editMode ? (
        <div style={{ padding: "16px 16px 0", display: "flex", gap: 10 }}>
          <button
            onClick={saveEditMode}
            disabled={saving}
            style={btnStyle("#c0606a")}
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            onClick={() => setEditMode(false)}
            style={btnStyle("var(--border)", "var(--text-primary)")}
          >
            Cancel
          </button>
        </div>
      ) : (
        <div style={{ padding: "16px 16px 0" }}>
          <button
            onClick={() => enterEditMode(year, month)}
            style={btnStyle("var(--accent)")}
          >
            Edit period dates
          </button>
        </div>
      )}

      {/* ── Legend ──────────────────────────────────────────────────── */}
      <div style={{ padding: "16px 16px 0", display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
        <LegendItem color="#c0606a" label="Period (logged)" solid />
        <LegendItem color="#c0606a" label="Period (predicted)" solid={false} />
        {!prediction?.hideOvulation && (
          <>
            <LegendItem color="#6aad8e" label="Fertile window" solid />
            <LegendItem color="#5ba3c9" label="Ovulation" dot />
          </>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function DayCell({
  day, type, isToday, isOvulation, editMode, onClick,
}: {
  day: number;
  type: DayType;
  isToday: boolean;
  isOvulation: boolean;
  editMode: boolean;
  onClick: () => void;
}) {
  let bg = "transparent";
  let border = "none";
  let textColor = "var(--text-primary)";

  if (type === "period") bg = "rgba(192,96,106,0.85)";
  else if (type === "period-predicted") border = "1.5px solid rgba(192,96,106,0.7)";
  else if (type === "fertile") bg = "rgba(106,173,142,0.35)";
  else if (type === "fertile-range") bg = "rgba(106,173,142,0.12)";

  if (type === "period") textColor = "white";

  return (
    <button
      onClick={onClick}
      aria-label={`Day ${day}`}
      style={{
        position: "relative",
        height: 44,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "none",
        border: "none",
        cursor: editMode ? "pointer" : "default",
        padding: 0,
      }}
    >
      <span
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: bg,
          border: isToday && type !== "period"
            ? "2px solid var(--accent)"
            : border,
          fontSize: 14,
          fontWeight: isToday ? 700 : 400,
          color: textColor,
          boxSizing: "border-box",
        }}
      >
        {day}
      </span>
      {/* Ovulation dot */}
      {isOvulation && (
        <span
          style={{
            position: "absolute",
            bottom: 4,
            left: "50%",
            transform: "translateX(-50%)",
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "#5ba3c9",
          }}
        />
      )}
    </button>
  );
}

function NavBtn({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        background: "none",
        border: "none",
        fontSize: 24,
        color: "var(--text-secondary)",
        cursor: "pointer",
        padding: "4px 8px",
        lineHeight: 1,
      }}
    >
      {children}
    </button>
  );
}

function LegendItem({ color, label, solid, dot }: { color: string; label: string; solid?: boolean; dot?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
      {dot ? (
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
      ) : (
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: solid ? color : "transparent",
            border: solid ? "none" : `2px solid ${color}`,
            display: "inline-block",
            flexShrink: 0,
          }}
        />
      )}
      {label}
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-base)" }}>
      <div style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid var(--accent)", borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function btnStyle(bg: string, color = "white"): React.CSSProperties {
  return {
    flex: 1,
    padding: "13px",
    borderRadius: 12,
    border: "none",
    background: bg,
    color,
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  };
}
