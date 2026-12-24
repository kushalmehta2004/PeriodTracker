/**
 * Phase 3 tests — log schema and encryption round-trip.
 * Does not hit Supabase; tests the crypto logic directly.
 */

import { describe, it, expect } from "vitest";
import { encryptItem, decryptItem, vaultItemId } from "@/lib/vault";
import type { DayLog } from "@/lib/log-schema";

// Generate a real AES-256-GCM key for testing
async function makeKey(): Promise<{ key: CryptoKey; rawKey: ArrayBuffer }> {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const rawKey = await crypto.subtle.exportKey("raw", key);
  return { key, rawKey };
}

describe("Phase 3 — Log encryption", () => {
  it("encrypts and decrypts a full day log round-trip", async () => {
    const { key } = await makeKey();

    const log: DayLog = {
      date: "2027-01-15",
      flow: "medium",
      mood: ["calm", "happy"],
      pain: { cramps: 2, headache: 1 },
      body: ["fatigue", "bloating"],
      energy: 3,
      sleepHours: 7.5,
      notes: "Felt okay today.",
    };

    const { ciphertext, iv } = await encryptItem(log, key);

    // Ciphertext must not contain any plaintext fields
    expect(ciphertext).not.toContain("calm");
    expect(ciphertext).not.toContain("Felt okay");

    const decrypted = await decryptItem<DayLog>(ciphertext, iv, key);
    expect(decrypted.flow).toBe("medium");
    expect(decrypted.mood).toEqual(["calm", "happy"]);
    expect(decrypted.pain?.cramps).toBe(2);
    expect(decrypted.notes).toBe("Felt okay today.");
  });

  it("produces a unique ciphertext each time (random IV)", async () => {
    const { key } = await makeKey();
    const log: DayLog = { date: "2027-01-15", flow: "light" };
    const { ciphertext: c1 } = await encryptItem(log, key);
    const { ciphertext: c2 } = await encryptItem(log, key);
    expect(c1).not.toBe(c2);
  });

  it("vaultItemId is deterministic for same type+date+key", async () => {
    const { rawKey } = await makeKey();
    const id1 = await vaultItemId("log", "2027-01-15", rawKey);
    const id2 = await vaultItemId("log", "2027-01-15", rawKey);
    expect(id1).toBe(id2);
  });

  it("vaultItemId differs for different dates", async () => {
    const { rawKey } = await makeKey();
    const id1 = await vaultItemId("log", "2027-01-15", rawKey);
    const id2 = await vaultItemId("log", "2027-01-16", rawKey);
    expect(id1).not.toBe(id2);
  });

  it("decryption fails with wrong key", async () => {
    const { key: key1 } = await makeKey();
    const { key: key2 } = await makeKey();
    const log: DayLog = { date: "2027-01-15", flow: "heavy" };
    const { ciphertext, iv } = await encryptItem(log, key1);
    await expect(decryptItem(ciphertext, iv, key2)).rejects.toThrow();
  });
});
