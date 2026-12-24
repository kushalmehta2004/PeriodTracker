import type { CyclePrediction } from "./predictions";

export interface ShareToggles {
  phase_cycle_day: boolean;
  period_dates: boolean;
  fertile_window: boolean;
  mood_energy: boolean;
  symptoms: boolean;
  what_i_need: boolean;
}

export interface SnapshotPayload {
  phase?: string;
  cycleDay?: number;
  cycleLength?: number;
  nextPeriodRangeStart?: string;
  nextPeriodRangeEnd?: string;
  ovulationDate?: string;
  fertileWindowStart?: string;
  fertileWindowEnd?: string;
  mood?: string[];
  energy?: number;
  bodySymptoms?: string[];
  whatINeed?: string;
  recentPeriods?: { startDate: string; endDate: string }[];
  generatedAt: string;
}

export function buildSnapshot(
  prediction: CyclePrediction,
  toggles: ShareToggles,
  todayLog: { mood?: string[]; energy?: number; body?: string[] } | null,
  whatINeedText: string | null,
  recentPeriods: { startDate: string; endDate: string }[]
): SnapshotPayload {
  const payload: SnapshotPayload = { generatedAt: new Date().toISOString() };

  if (toggles.phase_cycle_day) {
    payload.phase = prediction.currentPhase;
    payload.cycleDay = prediction.currentCycleDay;
    payload.cycleLength = prediction.cycleLength;
  }

  if (toggles.period_dates) {
    payload.nextPeriodRangeStart = prediction.nextPeriodRangeStart;
    payload.nextPeriodRangeEnd = prediction.nextPeriodRangeEnd;
    payload.recentPeriods = recentPeriods.slice(0, 6);
  }

  if (toggles.fertile_window && !prediction.hideOvulation) {
    payload.ovulationDate = prediction.ovulationDate;
    payload.fertileWindowStart = prediction.fertileWindowStart;
    payload.fertileWindowEnd = prediction.fertileWindowEnd;
  }

  if (toggles.mood_energy && todayLog) {
    if (todayLog.mood?.length) payload.mood = todayLog.mood;
    if (todayLog.energy) payload.energy = todayLog.energy;
  }

  if (toggles.symptoms && todayLog?.body?.length) {
    payload.bodySymptoms = todayLog.body;
  }

  if (toggles.what_i_need && whatINeedText?.trim()) {
    payload.whatINeed = whatINeedText.trim();
  }

  return payload;
}

// ── Phase cards for the partner's Today tab ───────────────────────────────────

interface PhaseCard {
  title: string;
  feeling: string;
  tip: string;
}

const PHASE_CARDS: Record<string, PhaseCard> = {
  period: {
    title: "Period",
    feeling: "She may be dealing with cramps, fatigue or low energy. Everyone experiences this differently.",
    tip: "A warm water bottle, her favourite snacks, or just being nearby can help more than you think. Ask how she's feeling.",
  },
  follicular: {
    title: "Early cycle",
    feeling: "Energy often rises during this phase. She might feel more social, creative or upbeat.",
    tip: "A good time for plans together if she's up for it.",
  },
  fertile: {
    title: "Fertile window",
    feeling: "Energy is often at its peak. She may feel more social and confident.",
    tip: "She's feeling her best — enjoy time together.",
  },
  ovulation: {
    title: "Ovulation",
    feeling: "Energy peak for most people. She may feel very outgoing today.",
    tip: "Great day for a walk, a date or quality time.",
  },
  luteal: {
    title: "Second half of cycle",
    feeling: "Mood shifts, low energy or cravings are common in the days ahead.",
    tip: "Small gestures go a long way — a kind message, handling a chore, or just checking in.",
  },
  late: {
    title: "Period due soon",
    feeling: "Her period is due any day now. She may feel more tired or sensitive than usual.",
    tip: "Be patient and ask how she is. She may need extra support today.",
  },
};

export function getPhaseCard(phase: string): PhaseCard {
  return PHASE_CARDS[phase] ?? PHASE_CARDS.follicular;
}
