/**
 * Daily log schema — all categories and options from PRD §"Daily log".
 * This file has no browser dependencies; safe to import in tests.
 */

export interface DayLog {
  date: string; // "YYYY-MM-DD"

  // Flow
  flow?: "spotting" | "light" | "medium" | "heavy" | "very_heavy";

  // Bleeding details
  clots?: boolean;
  bleedingColor?: string; // free text
  products?: string[];

  // Pain — each key is the symptom, value is severity 1-3
  pain?: Partial<Record<PainSymptom, 1 | 2 | 3>>;

  // Body
  body?: BodySymptom[];

  // Digestion
  digestion?: DigestionSymptom[];

  // Mood
  mood?: MoodSymptom[];

  // Energy & sleep
  energy?: 1 | 2 | 3 | 4 | 5;
  sleepHours?: number;
  sleepQuality?: "poor" | "fair" | "good";
  insomnia?: boolean;

  // Discharge
  discharge?: DischargeType;

  // Sex
  sex?: SexOption[];

  // Tests
  lhTest?: TestResult;
  pregnancyTest?: TestResult;

  // Measurements
  basalTemp?: number;
  tempUnit?: "C" | "F";
  weight?: number;
  weightUnit?: "kg" | "lb";
  waterMl?: number;

  // Activity
  activity?: ActivityOption[];

  // Pill & medicines
  pillTaken?: "taken" | "late" | "missed";
  painkillers?: { name: string; time: string }[];

  // Other
  travel?: boolean;
  stress?: boolean;
  illness?: boolean;
  alcohol?: boolean;
  notes?: string;
  customTags?: string[];
}

export type PainSymptom =
  | "cramps" | "headache" | "migraine" | "backache"
  | "breast_tenderness" | "ovulation_pain" | "pelvic_pain" | "joint_muscle_pain";

export type BodySymptom =
  | "bloating" | "acne" | "fatigue" | "dizziness" | "nausea"
  | "hot_flushes" | "night_sweats" | "chills" | "swelling"
  | "itching" | "dryness" | "burning";

export type DigestionSymptom =
  | "constipation" | "diarrhoea" | "gas" | "cravings"
  | "low_appetite" | "high_appetite";

export type MoodSymptom =
  | "calm" | "happy" | "energetic" | "playful" | "sad" | "anxious"
  | "irritable" | "mood_swings" | "angry" | "low" | "foggy"
  | "overwhelmed" | "self_critical" | "sensitive";

export type DischargeType =
  | "none" | "sticky" | "creamy" | "watery" | "egg_white" | "spotting" | "unusual";

export type SexOption =
  | "none" | "protected" | "unprotected" | "solo"
  | "sex_drive_low" | "sex_drive_normal" | "sex_drive_high";

export type TestResult = "negative" | "positive" | "unclear";

export type ActivityOption =
  | "rest" | "walk" | "run" | "gym" | "yoga"
  | "cycling" | "swimming" | "dance" | "sport";

// ── Human-readable labels ──────────────────────────────────────────────────

export const FLOW_LABELS: Record<string, string> = {
  spotting: "Spotting",
  light: "Light",
  medium: "Medium",
  heavy: "Heavy",
  very_heavy: "Very heavy",
};

export const PAIN_LABELS: Record<PainSymptom, string> = {
  cramps: "Cramps",
  headache: "Headache",
  migraine: "Migraine",
  backache: "Backache",
  breast_tenderness: "Breast tenderness",
  ovulation_pain: "Ovulation pain",
  pelvic_pain: "Pelvic pain",
  joint_muscle_pain: "Joint / muscle pain",
};

export const BODY_LABELS: Record<BodySymptom, string> = {
  bloating: "Bloating",
  acne: "Acne",
  fatigue: "Fatigue",
  dizziness: "Dizziness",
  nausea: "Nausea",
  hot_flushes: "Hot flushes",
  night_sweats: "Night sweats",
  chills: "Chills",
  swelling: "Swelling",
  itching: "Itching",
  dryness: "Dryness",
  burning: "Burning",
};

export const DIGESTION_LABELS: Record<DigestionSymptom, string> = {
  constipation: "Constipation",
  diarrhoea: "Diarrhoea",
  gas: "Gas",
  cravings: "Cravings",
  low_appetite: "Low appetite",
  high_appetite: "High appetite",
};

export const MOOD_LABELS: Record<MoodSymptom, string> = {
  calm: "Calm",
  happy: "Happy",
  energetic: "Energetic",
  playful: "Playful",
  sad: "Sad",
  anxious: "Anxious",
  irritable: "Irritable",
  mood_swings: "Mood swings",
  angry: "Angry",
  low: "Low",
  foggy: "Foggy",
  overwhelmed: "Overwhelmed",
  self_critical: "Self-critical",
  sensitive: "Sensitive",
};

export const DISCHARGE_LABELS: Record<DischargeType, string> = {
  none: "None",
  sticky: "Sticky",
  creamy: "Creamy",
  watery: "Watery",
  egg_white: "Egg white",
  spotting: "Spotting",
  unusual: "Unusual",
};

export const SEX_LABELS: Record<SexOption, string> = {
  none: "None",
  protected: "Protected",
  unprotected: "Unprotected",
  solo: "Solo",
  sex_drive_low: "Drive: low",
  sex_drive_normal: "Drive: normal",
  sex_drive_high: "Drive: high",
};

export const ACTIVITY_LABELS: Record<ActivityOption, string> = {
  rest: "Rest",
  walk: "Walk",
  run: "Run",
  gym: "Gym",
  yoga: "Yoga",
  cycling: "Cycling",
  swimming: "Swimming",
  dance: "Dance",
  sport: "Sport",
};
