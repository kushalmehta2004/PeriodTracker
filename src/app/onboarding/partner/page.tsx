"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export default function PartnerOnboarding() {
  const { user, refreshProfile } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      await Promise.all([
        supabase.from("profiles").upsert({
          user_id: user.id,
          role: "partner",
          display_name: name.trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        supabase.from("onboarding_data").upsert({
          user_id: user.id,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          onboarding_complete: true,
        }),
      ]);
      await refreshProfile();
      router.replace("/partner/today");
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setSaving(false);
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
        padding: "0 16px",
        background: "var(--bg-base)",
      }}
    >
      <div style={{ marginBottom: 24, textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>💙</div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: "12px 0 6px" }}>
          Welcome, partner
        </h1>
        <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: 0, maxWidth: 320 }}>
          This app will help you understand and support your partner&apos;s cycle.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ width: "100%", maxWidth: 360, display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label
            htmlFor="name"
            style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}
          >
            What should we call you?
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoFocus
            style={{
              padding: "12px 14px",
              borderRadius: 10,
              border: "1.5px solid var(--border)",
              fontSize: 16,
              background: "var(--bg-card)",
              color: "var(--text-primary)",
              outline: "none",
            }}
          />
        </div>

        {error && (
          <p role="alert" style={{ fontSize: 14, color: "#c0606a", margin: 0 }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || !name.trim()}
          style={{
            padding: "14px",
            borderRadius: 12,
            border: "none",
            background: saving || !name.trim() ? "var(--border)" : "var(--accent)",
            color: "white",
            fontSize: 16,
            fontWeight: 700,
            cursor: saving || !name.trim() ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "Setting up…" : "Get started"}
        </button>
      </form>
    </div>
  );
}
