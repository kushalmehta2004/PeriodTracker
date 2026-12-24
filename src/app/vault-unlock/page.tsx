"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useVault } from "@/contexts/VaultContext";
import { unlockWithPassphrase, unlockWithRecovery, relockWithPassphrase } from "@/lib/vault";

type Mode = "passphrase" | "recovery";

export default function VaultUnlockPage() {
  const { user, profile } = useAuth();
  const { unlock } = useVault();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("passphrase");
  const [passphrase, setPassphrase] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassphrase, setNewPassphrase] = useState("");
  const [confirmNew, setConfirmNew] = useState("");
  const [recoveryUnlocked, setRecoveryUnlocked] = useState<{
    key: CryptoKey; raw: ArrayBuffer;
  } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePassphrase(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await supabase
        .from("vault_keys")
        .select("salt,passphrase_iv,locked_by_passphrase")
        .eq("user_id", user.id)
        .single();
      if (!data) throw new Error("No vault found — please complete onboarding.");
      const { vaultKey, rawKey } = await unlockWithPassphrase(passphrase, data);
      unlock({ key: vaultKey, rawKey });
      router.replace(profile?.role === "tracker" ? "/tracker/today" : "/partner/today");
    } catch {
      setError("Wrong passphrase. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRecovery(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await supabase
        .from("vault_keys")
        .select("recovery_salt,recovery_iv,locked_by_recovery")
        .eq("user_id", user.id)
        .single();
      if (!data) throw new Error("No vault found.");
      const { vaultKey, rawKey } = await unlockWithRecovery(recoveryCode.replace(/\s/g, "").toUpperCase(), data);
      setRecoveryUnlocked({ key: vaultKey, raw: rawKey });
    } catch {
      setError("Wrong recovery code. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSetNewPassphrase(e: FormEvent) {
    e.preventDefault();
    if (!user || !recoveryUnlocked) return;
    if (newPassphrase !== confirmNew) { setError("Passphrases don't match."); return; }
    setLoading(true);
    setError("");
    try {
      const newLock = await relockWithPassphrase(recoveryUnlocked.key, newPassphrase);
      await supabase.from("vault_keys").update({
        salt: newLock.salt,
        rounds: newLock.rounds,
        passphrase_iv: newLock.passphrase_iv,
        locked_by_passphrase: newLock.locked_by_passphrase,
      }).eq("user_id", user.id);
      unlock({ key: recoveryUnlocked.key, rawKey: recoveryUnlocked.raw });
      router.replace(profile?.role === "tracker" ? "/tracker/today" : "/partner/today");
    } catch {
      setError("Failed to save new passphrase. Try again.");
    } finally {
      setLoading(false);
    }
  }

  // After recovery unlock — set a new passphrase
  if (recoveryUnlocked) {
    return (
      <Wrapper>
        <h2 style={titleStyle}>Set a new passphrase</h2>
        <p style={subStyle}>Your vault is unlocked. Create a new passphrase to protect it going forward.</p>
        <form onSubmit={handleSetNewPassphrase} style={formStyle}>
          <input type="password" value={newPassphrase} onChange={e => setNewPassphrase(e.target.value)}
            placeholder="New passphrase (min 8 chars)" minLength={8} required style={inputStyle} autoComplete="new-password" />
          <input type="password" value={confirmNew} onChange={e => setConfirmNew(e.target.value)}
            placeholder="Confirm new passphrase" required style={inputStyle} autoComplete="new-password" />
          {error && <ErrMsg>{error}</ErrMsg>}
          <SubmitBtn loading={loading}>Save passphrase</SubmitBtn>
        </form>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <h2 style={titleStyle}>Unlock your vault</h2>
      <p style={subStyle}>Enter your passphrase to access your encrypted data.</p>

      {/* Mode tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {(["passphrase", "recovery"] as Mode[]).map(m => (
          <button key={m} onClick={() => { setMode(m); setError(""); }}
            style={{
              flex: 1, padding: "10px", borderRadius: 8,
              border: mode === m ? "2px solid var(--accent)" : "1.5px solid var(--border)",
              background: mode === m ? "rgba(192,96,106,0.08)" : "var(--bg-card)",
              color: "var(--text-primary)", fontSize: 13, fontWeight: mode === m ? 700 : 400, cursor: "pointer",
            }}>
            {m === "passphrase" ? "Passphrase" : "Recovery code"}
          </button>
        ))}
      </div>

      {mode === "passphrase" && (
        <form onSubmit={handlePassphrase} style={formStyle}>
          <input type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)}
            placeholder="Vault passphrase" required style={inputStyle} autoFocus autoComplete="current-password" />
          {error && <ErrMsg>{error}</ErrMsg>}
          <SubmitBtn loading={loading}>Unlock</SubmitBtn>
        </form>
      )}

      {mode === "recovery" && (
        <form onSubmit={handleRecovery} style={formStyle}>
          <input type="text" value={recoveryCode} onChange={e => setRecoveryCode(e.target.value)}
            placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" required style={{ ...inputStyle, fontFamily: "monospace", letterSpacing: 1 }}
            autoCapitalize="characters" autoComplete="off" />
          <p style={{ fontSize: 12, color: "var(--text-secondary)", margin: "4px 0 0" }}>
            After unlocking with the recovery code you will be asked to set a new passphrase.
          </p>
          {error && <ErrMsg>{error}</ErrMsg>}
          <SubmitBtn loading={loading}>Unlock with recovery code</SubmitBtn>
        </form>
      )}
    </Wrapper>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: "100dvh", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: "0 16px",
      background: "var(--bg-base)",
    }}>
      <div style={{ width: "100%", maxWidth: 380 }}>{children}</div>
    </div>
  );
}

function SubmitBtn({ children, loading }: { children: React.ReactNode; loading: boolean }) {
  return (
    <button type="submit" disabled={loading} style={{
      width: "100%", padding: "14px", borderRadius: 12, border: "none",
      background: loading ? "var(--border)" : "var(--accent)", color: "white",
      fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", marginTop: 4,
    }}>
      {loading ? "Unlocking…" : children}
    </button>
  );
}

function ErrMsg({ children }: { children: React.ReactNode }) {
  return <p role="alert" style={{ fontSize: 13, color: "#c0606a", margin: "4px 0 0" }}>{children}</p>;
}

const titleStyle: React.CSSProperties = { fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" };
const subStyle: React.CSSProperties = { fontSize: 15, color: "var(--text-secondary)", margin: "0 0 20px" };
const formStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 12 };
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "12px 14px", borderRadius: 10,
  border: "1.5px solid var(--border)", fontSize: 16,
  background: "var(--bg-card)", color: "var(--text-primary)", outline: "none", boxSizing: "border-box",
};
