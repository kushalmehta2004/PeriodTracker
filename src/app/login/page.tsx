"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { APP_NAME } from "@/lib/config";

export default function LoginPage() {
  const { signIn, profile, onboarding } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await signIn(email.trim().toLowerCase(), password);
    if (error) {
      setError("Wrong email or password. Please try again.");
      setLoading(false);
      return;
    }
    // Auth state change will re-render; redirect here as fallback
    router.replace("/");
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
      {/* Logo area */}
      <div style={{ marginBottom: 32, textAlign: "center" }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "var(--accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 12px",
          }}
        >
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <circle cx="18" cy="18" r="10" fill="white" fillOpacity="0.9" />
            <circle cx="18" cy="18" r="5" fill="white" />
          </svg>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          {APP_NAME}
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "4px 0 0" }}>
          Your private cycle tracker
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: 360,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label
            htmlFor="email"
            style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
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

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label
            htmlFor="password"
            style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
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
          <p
            role="alert"
            style={{
              fontSize: 14,
              color: "#c0606a",
              margin: 0,
              padding: "10px 14px",
              background: "rgba(192,96,106,0.08)",
              borderRadius: 8,
            }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "14px",
            borderRadius: 12,
            border: "none",
            background: loading ? "var(--border)" : "var(--accent)",
            color: "white",
            fontSize: 16,
            fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
            marginTop: 4,
          }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
