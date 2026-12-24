"use client";

// One-time sign-up page. Use it once to create your account, then your girlfriend's.
// After both accounts exist, disable sign-ups in Supabase:
//   Supabase dashboard → Authentication → Providers → Email → Disable sign-ups.

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { APP_NAME } from "@/lib/config";
import type { Role } from "@/types";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("tracker");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
    });

    if (signUpError || !data.user) {
      setError(signUpError?.message ?? "Sign-up failed. Sign-ups may be disabled.");
      setLoading(false);
      return;
    }

    // Create profile via RPC (security definer bypasses RLS timing issue)
    const { error: profileError } = await supabase.rpc("create_profile", {
      p_role: role,
      p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    if (profileError) {
      setError("Account created but profile failed: " + profileError.message);
      setLoading(false);
      return;
    }

    setDone(true);
    setLoading(false);
  }

  if (done) {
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
          textAlign: "center",
          gap: 16,
        }}
      >
        <div style={{ fontSize: 48 }}>✓</div>
        <h2 style={{ color: "var(--text-primary)", margin: 0 }}>Account created!</h2>
        <p style={{ color: "var(--text-secondary)", maxWidth: 320 }}>
          {role === "tracker"
            ? "Now create the partner account (go back and choose 'Partner')."
            : "Both accounts are ready. Disable sign-ups in Supabase, then sign in."}
        </p>
        <button
          onClick={() => { setDone(false); setEmail(""); setPassword(""); }}
          style={{
            padding: "12px 24px",
            borderRadius: 10,
            border: "none",
            background: "var(--accent)",
            color: "white",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Create another account
        </button>
        <button
          onClick={() => router.push("/login")}
          style={{
            padding: "12px 24px",
            borderRadius: 10,
            border: "1.5px solid var(--border)",
            background: "transparent",
            color: "var(--text-primary)",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Go to sign in
        </button>
      </div>
    );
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
      <div style={{ marginBottom: 32, textAlign: "center" }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          {APP_NAME} — Create account
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "4px 0 0" }}>
          One-time setup. Create both accounts, then disable sign-ups.
        </p>
      </div>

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
        {/* Role selector */}
        <div style={{ display: "flex", gap: 10 }}>
          {(["tracker", "partner"] as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: 10,
                border: role === r ? "2px solid var(--accent)" : "1.5px solid var(--border)",
                background: role === r ? "rgba(192,96,106,0.08)" : "var(--bg-card)",
                color: "var(--text-primary)",
                fontSize: 14,
                fontWeight: role === r ? 700 : 400,
                cursor: "pointer",
              }}
            >
              {r === "tracker" ? "Her (Tracker)" : "Him (Partner)"}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="email" style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
          <label htmlFor="password" style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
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
          }}
        >
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>
    </div>
  );
}
