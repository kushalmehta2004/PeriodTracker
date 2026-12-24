/**
 * Cycle prediction engine — all logic runs on the user's device.
 * Rules follow the PRD §"Prediction engine and health rules".
 */

export interface PeriodEntry {
  startDate: string; // "YYYY-MM-DD" local date — no timestamps
  endDate: string;   // "YYYY-MM-DD"
}

export interface CyclePrediction {
  nextPeriodStart: string;    // "YYYY-MM-DD"
  nextPeriodRangeStart: string;
  nextPeriodRangeEnd: string;
  cycleLength: number;         // weighted average
  rangeDays: number;           // ± days
  ovulationDate: string;      // "YYYY-MM-DD"
  fertileWindowStart: string;
  fertileWindowEnd: string;
  currentCycleDay: number;    // 1-based
  currentPhase: "period" | "follicular" | "fertile" | "ovulation" | "luteal" | "late";
  daysUntilNextPeriod: number; // negative if late
  periodLength: number;
  hideOvulation: boolean;
}

/** Parse "YYYY-MM-DD" into a local midnight Date. */
function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Format a local Date to "YYYY-MM-DD". */
export function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/** Add days to a local Date (returns new Date). */
function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Days between two local dates (b - a). */
function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function roundHalfUp(n: number): number {
  return Math.floor(n + 0.5);
}

/**
 * Calculate cycle lengths from a list of period entries sorted oldest-first.
 * A cycle length = days from one period start to the next.
 */
function cycleLengths(periods: PeriodEntry[]): number[] {
  const lengths: number[] = [];
  for (let i = 1; i < periods.length; i++) {
    const a = parseDate(periods[i - 1].startDate);
    const b = parseDate(periods[i].startDate);
    const len = daysBetween(a, b);
    if (len >= 15 && len <= 60) lengths.push(len);
  }
  return lengths;
}

/** Sample std dev (round half up). */
function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (values.length - 1);
  return roundHalfUp(Math.sqrt(variance));
}

/**
 * Main prediction function.
 *
 * @param periods  All logged period entries, sorted oldest-first.
 * @param usualCycleLength  From onboarding; default 28 if "not sure".
 * @param usualPeriodLength  From onboarding; default 5.
 * @param today  Today's date string; defaults to real today.
 * @param hideOvulation  true when hormonal BC or pregnancy mode active.
 */
export function predict(
  periods: PeriodEntry[],
  usualCycleLength = 28,
  usualPeriodLength = 5,
  today = fmtDate(new Date()),
  hideOvulation = false
): CyclePrediction {
  const todayDate = parseDate(today);

  // ── Collect valid completed cycles (rule 2: 15–60 days) ──────────────────
  // Use last 6 valid cycle lengths and last 6 period lengths.
  const allLengths = cycleLengths(periods);
  const last6 = allLengths.slice(-6);

  // ── Cycle length average (rules 3 & 4) ───────────────────────────────────
  let cycleLength: number;
  let rangeDays: number;

  if (last6.length >= 3) {
    // Rule 3: weighted average — oldest weight 1, next 2, …
    const weights = last6.map((_, i) => i + 1); // 1,2,3,…
    const weightSum = weights.reduce((a, b) => a + b, 0);
    const weighted =
      last6.reduce((acc, v, i) => acc + v * weights[i], 0) / weightSum;
    cycleLength = roundHalfUp(weighted);
    // Rule 5: ± rounded sample std dev, minimum 1
    rangeDays = Math.max(1, stdDev(last6));
  } else {
    // Rule 4: fill up to 3 with usual length, divide by 3
    const filled = [...last6];
    while (filled.length < 3) filled.push(usualCycleLength);
    cycleLength = roundHalfUp(filled.reduce((a, b) => a + b, 0) / 3);
    // Rule 5: fewer than 3 cycles → ±3 days
    rangeDays = 3;
  }

  // ── Period length average (rule 6) ───────────────────────────────────────
  const pLengths = periods
    .slice(-6)
    .map((p) => daysBetween(parseDate(p.startDate), parseDate(p.endDate)) + 1)
    .filter((l) => l >= 1 && l <= 15);
  const periodLength =
    pLengths.length > 0
      ? roundHalfUp(pLengths.reduce((a, b) => a + b, 0) / pLengths.length)
      : usualPeriodLength;

  // ── Last period start ─────────────────────────────────────────────────────
  const lastPeriod = periods.length > 0 ? periods[periods.length - 1] : null;
  const lastStartDate = lastPeriod
    ? parseDate(lastPeriod.startDate)
    : todayDate; // fallback: treat today as cycle start

  // ── Next period (rule 9: never silently push forward) ────────────────────
  const nextPeriodStart = addDays(lastStartDate, cycleLength);
  const nextPeriodRangeStart = addDays(nextPeriodStart, -rangeDays);
  const nextPeriodRangeEnd = addDays(nextPeriodStart, rangeDays);

  // ── Ovulation (rule 7: next period - 14) ─────────────────────────────────
  const ovulationDate = addDays(nextPeriodStart, -14);

  // ── Fertile window (rule 8: 5 days before to 1 day after ovulation) ──────
  const fertileWindowStart = addDays(ovulationDate, -5);
  const fertileWindowEnd = addDays(ovulationDate, 1);

  // ── Current cycle day (1-based from last period start) ───────────────────
  const currentCycleDay = daysBetween(lastStartDate, todayDate) + 1;

  // ── Days until next period ────────────────────────────────────────────────
  const daysUntilNextPeriod = daysBetween(todayDate, nextPeriodStart);

  // ── Current phase ─────────────────────────────────────────────────────────
  let currentPhase: CyclePrediction["currentPhase"];
  const todayStr = today;
  const ovulStr = fmtDate(ovulationDate);
  const fertStartStr = fmtDate(fertileWindowStart);
  const fertEndStr = fmtDate(fertileWindowEnd);
  const nextStartStr = fmtDate(nextPeriodStart);
  const lastStartStr = fmtDate(lastStartDate);
  const lastEndStr = lastPeriod?.endDate ?? fmtDate(addDays(lastStartDate, periodLength - 1));

  if (todayStr >= lastStartStr && todayStr <= lastEndStr) {
    currentPhase = "period";
  } else if (daysUntilNextPeriod < 0) {
    currentPhase = "late";
  } else if (todayStr >= fertStartStr && todayStr <= fertEndStr) {
    currentPhase = "fertile";
  } else if (todayStr === ovulStr) {
    currentPhase = "ovulation";
  } else if (todayStr < fertStartStr) {
    currentPhase = "follicular";
  } else {
    currentPhase = "luteal";
  }

  return {
    nextPeriodStart: nextStartStr,
    nextPeriodRangeStart: fmtDate(nextPeriodRangeStart),
    nextPeriodRangeEnd: fmtDate(nextPeriodRangeEnd),
    cycleLength,
    rangeDays,
    ovulationDate: ovulStr,
    fertileWindowStart: fertStartStr,
    fertileWindowEnd: fertEndStr,
    currentCycleDay,
    currentPhase,
    daysUntilNextPeriod,
    periodLength,
    hideOvulation,
  };
}

/** Human-readable phase label for UI. */
export function phaseLabel(phase: CyclePrediction["currentPhase"]): string {
  switch (phase) {
    case "period": return "Period";
    case "follicular": return "Follicular phase";
    case "fertile": return "Fertile window";
    case "ovulation": return "Ovulation day";
    case "luteal": return "Luteal phase";
    case "late": return "Period may be late";
  }
}

/** One-line message for the cycle ring. */
export function cycleMessage(p: CyclePrediction): string {
  if (p.currentPhase === "period") return "Period day " + p.currentCycleDay;
  if (p.currentPhase === "late") {
    const daysLate = Math.abs(p.daysUntilNextPeriod);
    return daysLate === 1 ? "Period expected any day now" : `Period ${daysLate} days late`;
  }
  if (p.daysUntilNextPeriod === 0) return "Period likely today";
  if (p.daysUntilNextPeriod === 1) return "Period likely tomorrow";
  if (p.daysUntilNextPeriod <= 5) return `Period likely in ${p.daysUntilNextPeriod} days`;
  return `Cycle day ${p.currentCycleDay}`;
}
