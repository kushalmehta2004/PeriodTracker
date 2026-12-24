"use client";

// The vault key lives only in memory — it is never stored to disk or localStorage.
// When the tab closes or the app relocks, the key is gone and the user must re-enter
// their passphrase.

import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import type { UnlockedVault } from "@/types";

const AUTO_LOCK_MS = 15 * 60 * 1000; // 15 minutes of inactivity

interface VaultState {
  vault: UnlockedVault | null;
  unlock: (v: UnlockedVault) => void;
  lock: () => void;
  isLocked: boolean;
}

const VaultContext = createContext<VaultState>({
  vault: null,
  unlock: () => {},
  lock: () => {},
  isLocked: true,
});

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [vault, setVault] = useState<UnlockedVault | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lock = useCallback(() => {
    setVault(null);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(lock, AUTO_LOCK_MS);
  }, [lock]);

  const unlock = useCallback(
    (v: UnlockedVault) => {
      setVault(v);
      resetTimer();
    },
    [resetTimer]
  );

  // Reset inactivity timer on user interaction
  useEffect(() => {
    if (!vault) return;
    const events = ["pointerdown", "keydown", "touchstart"];
    const handler = () => resetTimer();
    events.forEach((e) => window.addEventListener(e, handler, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, handler));
  }, [vault, resetTimer]);

  return (
    <VaultContext.Provider value={{ vault, unlock, lock, isLocked: vault === null }}>
      {children}
    </VaultContext.Provider>
  );
}

export const useVault = () => useContext(VaultContext);
