"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { APP_NAME } from "@/lib/config";

export default function PickProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState<"tracker" | "partner" | null>(null);
  const [error, setError] = useState("");

  async function pick(role: "tracker" | "partner") {
    setLoading(role);
    setError("");
    try {
      const res = await fetch("/api/profile-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not sign in. Try again.");
        setLoading(null);
        return;
      }
      await supabase.auth.setSession({
        access_token: json.access_token,
        refresh_token: json.refresh_token,
      });
      router.replace(role === "tracker" ? "/tracker/today" : "/partner/today");
    } catch {
      setError("Network error. Check your connection.");
      setLoading(null);
    }
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 20px",
        background: "var(--bg-base)",
        gap: 32,
      }}
    >
      {/* App name */}
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "var(--accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 14px",
          }}
        >
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <circle cx="18" cy="18" r="10" fill="white" fillOpacity="0.9" />
            <circle cx="18" cy="18" r="5" fill="white" />
          </svg>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
          {APP_NAME}
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "6px 0 0" }}>
          Who are you?
        </p>
      </div>

      {/* Profile cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%", maxWidth: 340 }}>
        <ProfileCard
          emoji="🌸"
          label="Her"
          sublabel="Tracker — logs & vault"
          onClick={() => pick("tracker")}
          loading={loading === "tracker"}
          disabled={loading !== null}
        />
        <ProfileCard
          emoji="💙"
          label="Me"
          sublabel="Partner — support view"
          onClick={() => pick("partner")}
          loading={loading === "partner"}
          disabled={loading !== null}
        />
      </div>

      {error && (
        <p role="alert" style={{ fontSize: 14, color: "#c0606a", textAlign: "center", maxWidth: 320 }}>
          {error}
        </p>
      )}
    </div>
  );
}

function ProfileCard({
  emoji, label, sublabel, onClick, loading, disabled,
}: {
  emoji: string;
  label: string;
  sublabel: string;
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "20px 22px",
        borderRadius: 18,
        border: "1.5px solid var(--border)",
        background: "var(--bg-card)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled && !loading ? 0.5 : 1,
        textAlign: "left",
        transition: "transform 0.1s, box-shadow 0.1s",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}
    >
      <span style={{ fontSize: 44, lineHeight: 1 }}>{loading ? "⏳" : emoji}</span>
      <div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)" }}>{label}</div>
        <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{sublabel}</div>
      </div>
    </button>
  );
}
