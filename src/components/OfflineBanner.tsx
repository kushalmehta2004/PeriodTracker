"use client";

import { useEffect, useState } from "react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        background: "var(--phase-luteal)",
        color: "#fff",
        textAlign: "center",
        fontSize: 13,
        padding: "6px 16px",
        paddingTop: "calc(6px + env(safe-area-inset-top))",
        zIndex: 200,
        fontWeight: 500,
      }}
    >
      You're offline — your logs are saved and will sync when you reconnect.
    </div>
  );
}
