"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useVault } from "@/contexts/VaultContext";
import { APP_NAME } from "@/lib/config";

export default function SettingsPage() {
  const { user, profile, signOut } = useAuth();
  const { lock } = useVault();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [showDeleteFlow, setShowDeleteFlow] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    lock();
    await signOut();
    router.replace("/login");
  }

  async function handleDeleteAccount() {
    if (confirmDelete !== "delete my account") {
      setError('Type "delete my account" exactly to confirm.');
      return;
    }
    if (!user) return;
    setDeleting(true);
    setError("");
    try {
      // Delete all user data — cascade will handle vault_keys, vault_items, onboarding_data, profiles
      const { error: deleteError } = await supabase.rpc("delete_own_account");
      if (deleteError) throw deleteError;
      lock();
      await signOut();
      router.replace("/login");
    } catch (err) {
      // Fallback: sign out even if delete failed
      setError("Account deletion failed. Please try again or contact support.");
      setDeleting(false);
    }
  }

  const isTracker = profile?.role === "tracker";

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "var(--bg-base)",
        padding: "0 0 80px",
      }}
    >
      {/* Header */}
      <div style={{ padding: "16px 16px 0", display: "flex", alignItems: "center", gap: 12 }}>
        <button
          onClick={() => router.back()}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--text-primary)", padding: 4 }}
          aria-label="Go back"
        >
          ←
        </button>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
          Settings
        </h1>
      </div>

      <div style={{ padding: "24px 16px", maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
        {/* Account section */}
        <Section title="Account">
          <InfoRow label="Email" value={user?.email ?? "—"} />
          <InfoRow label="Role" value={profile?.role === "tracker" ? "Tracker (her)" : "Partner (him)"} />
          <InfoRow label="Name" value={profile?.display_name ?? "—"} />
        </Section>

        {/* Vault section — tracker only */}
        {isTracker && (
          <Section title="Vault">
            <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 12px" }}>
              Your health logs are encrypted on this device with AES-256. Only you can read them.
            </p>
            <ActionBtn onClick={() => router.push("/vault-unlock")}>
              Change vault passphrase
            </ActionBtn>
          </Section>
        )}

        {/* App section */}
        <Section title="App">
          {isTracker && (
            <ActionBtn onClick={() => lock()}>
              Lock vault now
            </ActionBtn>
          )}
          <ActionBtn onClick={handleSignOut}>
            Sign out
          </ActionBtn>
        </Section>

        {/* Danger zone */}
        <Section title="Danger zone">
          {!showDeleteFlow ? (
            <ActionBtn
              onClick={() => setShowDeleteFlow(true)}
              variant="danger"
            >
              Delete my account
            </ActionBtn>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <p style={{ fontSize: 14, color: "#c0606a", margin: 0 }}>
                This permanently deletes your account and all your data. This cannot be undone.
              </p>
              <input
                value={confirmDelete}
                onChange={e => setConfirmDelete(e.target.value)}
                placeholder='Type "delete my account" to confirm'
                style={{
                  padding: "10px 12px", borderRadius: 8, border: "1.5px solid #c0606a",
                  fontSize: 14, background: "var(--bg-card)", color: "var(--text-primary)", outline: "none",
                }}
              />
              {error && <p role="alert" style={{ fontSize: 13, color: "#c0606a", margin: 0 }}>{error}</p>}
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => { setShowDeleteFlow(false); setConfirmDelete(""); setError(""); }}
                  style={{
                    flex: 1, padding: "10px", borderRadius: 8, border: "1.5px solid var(--border)",
                    background: "transparent", color: "var(--text-primary)", fontSize: 14, cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleting}
                  style={{
                    flex: 1, padding: "10px", borderRadius: 8, border: "none",
                    background: deleting ? "var(--border)" : "#c0606a", color: "white",
                    fontSize: 14, fontWeight: 700, cursor: deleting ? "not-allowed" : "pointer",
                  }}
                >
                  {deleting ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          )}
        </Section>

        <p style={{ fontSize: 12, color: "var(--text-secondary)", textAlign: "center" }}>
          {APP_NAME} · Everything stays private · $0 forever
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: 0.8, margin: "0 0 10px" }}>
        {title}
      </p>
      <div style={{ background: "var(--bg-card)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
      <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>{label}</span>
      <span style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>{value}</span>
    </div>
  );
}

function ActionBtn({ children, onClick, variant = "default" }: {
  children: React.ReactNode; onClick: () => void; variant?: "default" | "danger";
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", padding: "14px 16px", border: "none", background: "transparent",
        textAlign: "left", fontSize: 15, cursor: "pointer",
        color: variant === "danger" ? "#c0606a" : "var(--accent)",
        fontWeight: 500, borderBottom: "1px solid var(--border)",
      }}
    >
      {children}
    </button>
  );
}
