/**
 * Local IndexedDB via Dexie.
 * Stores period entries and cycle metadata on the device.
 * No raw health data leaves this file unencrypted.
 */

import Dexie, { type Table } from "dexie";

export interface LocalPeriodEntry {
  id?: number;
  userId: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
  createdAt: number; // Date.now()
  syncedAt?: number; // when last pushed to Supabase vault
}

export interface OnboardingCycleData {
  id?: number;
  userId: string;
  usualCycleLength: number;
  usualPeriodLength: number;
  updatedAt: number;
}

class OurCycleDb extends Dexie {
  periods!: Table<LocalPeriodEntry>;
  onboardingCycle!: Table<OnboardingCycleData>;

  constructor() {
    super("our-cycle");
    this.version(1).stores({
      periods: "++id, userId, startDate",
      onboardingCycle: "++id, userId",
    });
  }
}

// Singleton — safe to import anywhere in the browser
let _db: OurCycleDb | null = null;

export function getDb(): OurCycleDb {
  if (typeof window === "undefined") {
    throw new Error("getDb() must only be called in the browser");
  }
  if (!_db) _db = new OurCycleDb();
  return _db;
}

/** Return all period entries for a user, sorted oldest-first. */
export async function getUserPeriods(userId: string): Promise<LocalPeriodEntry[]> {
  const db = getDb();
  return db.periods
    .where("userId")
    .equals(userId)
    .sortBy("startDate");
}

/** Upsert a period entry (match by userId + startDate). */
export async function upsertPeriod(entry: Omit<LocalPeriodEntry, "id">): Promise<void> {
  const db = getDb();
  const existing = await db.periods
    .where({ userId: entry.userId, startDate: entry.startDate })
    .first();
  if (existing?.id != null) {
    await db.periods.update(existing.id, { ...entry });
  } else {
    await db.periods.add({ ...entry });
  }
}

/** Delete a period by startDate. */
export async function deletePeriod(userId: string, startDate: string): Promise<void> {
  const db = getDb();
  await db.periods
    .where({ userId, startDate })
    .delete();
}

/** Get onboarding cycle data for a user. */
export async function getCycleDefaults(userId: string): Promise<OnboardingCycleData | undefined> {
  const db = getDb();
  return db.onboardingCycle.where("userId").equals(userId).first();
}

/** Save or update onboarding cycle defaults. */
export async function saveCycleDefaults(data: Omit<OnboardingCycleData, "id">): Promise<void> {
  const db = getDb();
  const existing = await db.onboardingCycle.where("userId").equals(data.userId).first();
  if (existing?.id != null) {
    await db.onboardingCycle.update(existing.id, data);
  } else {
    await db.onboardingCycle.add(data);
  }
}
