/**
 * Phase 2 prediction engine tests.
 * Test cases match the PRD §"Automated test cases" table exactly.
 * All period dates are hardcoded to avoid UTC/local timezone shifts.
 */

import { describe, it, expect } from "vitest";
import { predict } from "@/lib/predictions";

type PE = { startDate: string; endDate: string };
function p(start: string, end: string): PE { return { startDate: start, endDate: end }; }

describe("Phase 2 — Prediction engine", () => {

  /**
   * PRD row 1:
   * Last start 1 Jan 2027; cycles oldest-first: 28, 30, 27, 29, 31, 29
   * Hardcoded starts:
   *   2026-07-11, 2026-08-08, 2026-09-07, 2026-10-04, 2026-11-02, 2026-12-03, 2027-01-01
   * → Next period: 30 Jan 2027, Range: 29–31 Jan, Ovulation: 16 Jan, Fertile: 11–17 Jan
   */
  it("PRD row 1 — 6 cycles, weighted average", () => {
    const periods: PE[] = [
      p("2026-07-11", "2026-08-07"),
      p("2026-08-08", "2026-09-06"),
      p("2026-09-07", "2026-10-03"),
      p("2026-10-04", "2026-11-01"),
      p("2026-11-02", "2026-12-02"),
      p("2026-12-03", "2026-12-31"),
      p("2027-01-01", "2027-01-05"),
    ];
    const pred = predict(periods, 28, 5, "2027-01-10");

    // Weighted avg(28,30,27,29,31,29) weights 1–6 = 614/21 = 29.238 → 29
    expect(pred.cycleLength).toBe(29);
    expect(pred.nextPeriodStart).toBe("2027-01-30");
    expect(pred.nextPeriodRangeStart).toBe("2027-01-29");
    expect(pred.nextPeriodRangeEnd).toBe("2027-01-31");
    expect(pred.ovulationDate).toBe("2027-01-16");
    expect(pred.fertileWindowStart).toBe("2027-01-11");
    expect(pred.fertileWindowEnd).toBe("2027-01-17");
  });

  /**
   * PRD row 2:
   * Last start 10 Feb 2027; no history; usual length 28
   * → Next: 10 Mar 2027, Range: 7–13 Mar, Ovulation: 24 Feb, Fertile: 19–25 Feb
   */
  it("PRD row 2 — no history, fill with usual length", () => {
    const periods: PE[] = [p("2027-02-10", "2027-02-14")];
    const pred = predict(periods, 28, 5, "2027-02-15");

    // fill([],28,28,28) avg = 28, range ±3
    expect(pred.cycleLength).toBe(28);
    expect(pred.nextPeriodStart).toBe("2027-03-10");
    expect(pred.nextPeriodRangeStart).toBe("2027-03-07");
    expect(pred.nextPeriodRangeEnd).toBe("2027-03-13");
    expect(pred.ovulationDate).toBe("2027-02-24");
    expect(pred.fertileWindowStart).toBe("2027-02-19");
    expect(pred.fertileWindowEnd).toBe("2027-02-25");
  });

  /**
   * PRD row 3:
   * One cycle of 32; usual length 28
   * → avg(32,28,28)=88/3=29.33→29 days after last start, range ±3
   * Last start 2027-01-01; previous start 2026-11-30 (32 days before)
   */
  it("PRD row 3 — one cycle, fill to 3 with usual", () => {
    const periods: PE[] = [
      p("2026-11-30", "2026-12-31"),
      p("2027-01-01", "2027-01-05"),
    ];
    const pred = predict(periods, 28, 5, "2027-01-10");

    expect(pred.cycleLength).toBe(29); // avg(32,28,28)=29.33→29
    expect(pred.rangeDays).toBe(3);
    expect(pred.nextPeriodStart).toBe("2027-01-30"); // 2027-01-01 + 29
  });

  /**
   * PRD row 4:
   * Cycles 28, 61, 29; usual length 28
   * 61-day cycle excluded → valid: [28, 29], < 3 → fill with usual → avg(28,29,28)=28.33→28
   * Starts: 2026-01-01, +28→2026-01-29, +61→2026-03-31, +29→2026-04-29 (last)
   */
  it("PRD row 4 — 61-day cycle excluded, fill to 3 with usual", () => {
    const periods: PE[] = [
      p("2026-01-01", "2026-01-05"),
      p("2026-01-29", "2026-02-02"),
      p("2026-03-31", "2026-04-04"),
      p("2026-04-29", "2026-05-03"),
    ];
    const pred = predict(periods, 28, 5, "2026-05-05");

    expect(pred.cycleLength).toBe(28); // avg(28,29,28)=28.33→28
    expect(pred.rangeDays).toBe(3);
  });

  it("hideOvulation=true hides ovulation and fertile window", () => {
    const periods: PE[] = [p("2027-01-01", "2027-01-05")];
    const pred = predict(periods, 28, 5, "2027-01-10", true);
    expect(pred.hideOvulation).toBe(true);
  });

  it("detects 'period' phase when today is within a logged period", () => {
    const periods: PE[] = [p("2027-01-01", "2027-01-05")];
    const pred = predict(periods, 28, 5, "2027-01-03");
    expect(pred.currentPhase).toBe("period");
  });

  it("detects 'late' phase when today is past predicted next period", () => {
    const periods: PE[] = [p("2026-11-01", "2026-11-05")];
    const pred = predict(periods, 28, 5, "2027-01-10");
    expect(pred.currentPhase).toBe("late");
  });
});
