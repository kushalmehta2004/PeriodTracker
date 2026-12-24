"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useVault } from "@/contexts/VaultContext";
import { createVault, generateRecoveryCode } from "@/lib/vault";
import type { Goal } from "@/types";

// ── Step components ──────────────────────────────────────────────────────────

function StepWelcome({ name, setName, next }: { name: string; setName: (v: string) => void; next: () => void }) {
  return (
    <div style={stepStyle}>
      <Headline>Hi! What should we call you?</Headline>
      <Sub>This is just for the app — it's private.</Sub>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        style={inputStyle}
        autoFocus
      />
      <Btn onClick={next} disabled={!name.trim()}>Continue</Btn>
    </div>
  );
}

function StepBirthYear({
  year, setYear, next, back,
}: { year: string; setYear: (v: string) => void; next: () => void; back: () => void }) {
  const y = parseInt(year);
  const valid = !year || (y >= 1960 && y <= 2010);
  return (
    <div style={stepStyle}>
      <Headline>What year were you born?</Headline>
      <Sub>Helps personalise cycle insights. Optional.</Sub>
      <input
        type="number"
        value={year}
        onChange={(e) => setYear(e.target.value)}
        placeholder="e.g. 1998"
        min={1960}
        max={2010}
        style={inputStyle}
      />
      <Btn onClick={next} disabled={!!year && !valid}>Continue</Btn>
      <BackBtn onClick={back} />
    </div>
  );
}

const GOALS: { value: Goal; label: string; desc: string }[] = [
  { value: "track", label: "Track my cycle", desc: "Log periods, symptoms and moods" },
  { value: "ttc", label: "Trying to conceive", desc: "Ovulation tracking, fertile windows" },
  { value: "pregnant", label: "Pregnant", desc: "Week-by-week updates" },
  { value: "perimenopause", label: "Perimenopause", desc: "Tracking irregular cycles and symptoms" },
];

function StepGoal({ goal, setGoal, next, back }: { goal: Goal | null; setGoal: (g: Goal) => void; next: () => void; back: () => void }) {
  return (
    <div style={stepStyle}>
      <Headline>What brings you here?</Headline>
      <Sub>You can change this later in Settings.</Sub>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
        {GOALS.map((g) => (
          <button
            key={g.value}
            onClick={() => setGoal(g.value)}
            style={{
              padding: "14px 16px",
              borderRadius: 12,
              border: goal === g.value ? "2px solid var(--accent)" : "1.5px solid var(--border)",
              background: goal === g.value ? "rgba(192,96,106,0.08)" : "var(--bg-card)",
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{g.label}</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{g.desc}</div>
          </button>
        ))}
      </div>
      <Btn onClick={next} disabled={!goal} style={{ marginTop: 8 }}>Continue</Btn>
      <BackBtn onClick={back} />
    </div>
  );
}

const BC_OPTIONS = [
  "None", "Condom", "Pill", "Patch", "Ring",
  "Hormonal IUD", "Copper IUD", "Implant", "Injection", "Other",
];

function StepBirthControl({ bc, setBc, next, back }: { bc: string | null; setBc: (v: string) => void; next: () => void; back: () => void }) {
  return (
    <div style={stepStyle}>
      <Headline>Birth control method?</Headline>
      <Sub>Helps interpret your cycle. Optional — tap Skip to skip.</Sub>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, width: "100%" }}>
        {BC_OPTIONS.map((o) => (
          <button
            key={o}
            onClick={() => setBc(o)}
            style={{
              padding: "10px 14px",
              borderRadius: 20,
              border: bc === o ? "2px solid var(--accent)" : "1.5px solid var(--border)",
              background: bc === o ? "rgba(192,96,106,0.08)" : "var(--bg-card)",
              fontSize: 14,
              color: "var(--text-primary)",
              cursor: "pointer",
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <Btn onClick={next} style={{ marginTop: 8 }}>Continue</Btn>
      <button onClick={next} style={skipStyle}>Skip</button>
      <BackBtn onClick={back} />
    </div>
  );
}

function StepVaultPassphrase({
  passphrase, setPassphrase, confirm, setConfirm, recoveryCode, next, back,
}: {
  passphrase: string; setPassphrase: (v: string) => void;
  confirm: string; setConfirm: (v: string) => void;
  recoveryCode: string;
  next: () => void; back: () => void;
}) {
  const match = passphrase && confirm && passphrase === confirm;
  const tooShort = passphrase.length > 0 && passphrase.length < 8;
  return (
    <div style={stepStyle}>
      <Headline>Create your vault passphrase</Headline>
      <Sub>
        Your health logs are encrypted on this device before being uploaded.
        Only someone with this passphrase can read them.
      </Sub>
      <div style={infoBox}>
        Your passphrase is <strong>never sent to the server</strong>. If you forget it,
        you can recover your vault with the recovery code shown in the next step.
      </div>
      <input
        type="password"
        value={passphrase}
        onChange={(e) => setPassphrase(e.target.value)}
        placeholder="Vault passphrase (min 8 characters)"
        style={inputStyle}
        autoComplete="new-password"
      />
      <input
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Confirm passphrase"
        style={{ ...inputStyle, marginTop: 8 }}
        autoComplete="new-password"
      />
      {tooShort && <ErrMsg>Too short — use at least 8 characters.</ErrMsg>}
      {confirm && !match && <ErrMsg>Passphrases don&apos;t match.</ErrMsg>}
      <Btn onClick={next} disabled={!match || tooShort} style={{ marginTop: 8 }}>
        Create vault
      </Btn>
      <BackBtn onClick={back} />
    </div>
  );
}

function StepRecoveryCode({ recoveryCode, next }: { recoveryCode: string; next: () => void }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(recoveryCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <div style={stepStyle}>
      <Headline>Save your recovery code</Headline>
      <Sub>
        If you ever forget your vault passphrase, this code lets you unlock your data.
        Write it down and keep it somewhere safe — it won&apos;t be shown again.
      </Sub>
      <div
        style={{
          background: "var(--bg-card)",
          border: "1.5px solid var(--border)",
          borderRadius: 12,
          padding: "16px",
          fontFamily: "monospace",
          fontSize: 18,
          letterSpacing: 2,
          color: "var(--text-primary)",
          textAlign: "center",
          wordBreak: "break-all",
          width: "100%",
        }}
      >
        {recoveryCode}
      </div>
      <button onClick={copy} style={skipStyle}>
        {copied ? "Copied!" : "Copy to clipboard"}
      </button>
      <div style={infoBox}>
        ⚠️ If you lose both your passphrase and this code, your vault data cannot be recovered.
      </div>
      <Btn onClick={next}>I&apos;ve saved it</Btn>
    </div>
  );
}

function StepDone({ name }: { name: string }) {
  return (
    <div style={{ ...stepStyle, alignItems: "center", textAlign: "center" }}>
      <div style={{ fontSize: 64, marginBottom: 8 }}>🌸</div>
      <Headline>All set, {name || "you"}!</Headline>
      <Sub>Your vault is ready. Your data is encrypted and only you can read it.</Sub>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function TrackerOnboarding() {
  const { user, refreshProfile } = useAuth();
  const { unlock } = useVault();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [bc, setBc] = useState<string | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  useEffect(() => { setRecoveryCode(generateRecoveryCode()); }, []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const totalSteps = 6;

  async function finish() {
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      // Create vault
      const vaultData = await createVault(passphrase, recoveryCode);

      // Write to Supabase in parallel
      await Promise.all([
        supabase.from("profiles").upsert({
          user_id: user.id,
          role: "tracker",
          display_name: name.trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        supabase.from("onboarding_data").upsert({
          user_id: user.id,
          birth_year: birthYear ? parseInt(birthYear) : null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          goal,
          birth_control: bc,
          onboarding_complete: true,
        }),
        supabase.from("vault_keys").upsert({
          user_id: user.id,
          salt: vaultData.salt,
          rounds: vaultData.rounds,
          passphrase_iv: vaultData.passphrase_iv,
          locked_by_passphrase: vaultData.locked_by_passphrase,
          recovery_salt: vaultData.recovery_salt,
          recovery_iv: vaultData.recovery_iv,
          locked_by_recovery: vaultData.locked_by_recovery,
        }),
      ]);

      // Unlock vault in memory
      unlock({ key: vaultData.vaultKey, rawKey: vaultData.rawKey });

      setStep(totalSteps); // done screen
      await refreshProfile();
      setTimeout(() => router.replace("/tracker/today"), 2000);
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const progress = Math.round((step / totalSteps) * 100);

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "var(--bg-base)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      {/* Progress bar */}
      {step < totalSteps && (
        <div style={{ width: "100%", maxWidth: 480, padding: "16px 16px 0" }}>
          <div
            style={{
              height: 4,
              borderRadius: 2,
              background: "var(--border)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: "var(--accent)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", margin: "6px 0 0" }}>
            Step {step + 1} of {totalSteps}
          </p>
        </div>
      )}

      <div style={{ width: "100%", maxWidth: 480, padding: "16px" }}>
        {error && (
          <p role="alert" style={{ color: "#c0606a", fontSize: 14, marginBottom: 12 }}>
            {error}
          </p>
        )}
        {saving && (
          <p style={{ color: "var(--text-secondary)", fontSize: 14, textAlign: "center" }}>
            Setting up your vault…
          </p>
        )}

        {step === 0 && <StepWelcome name={name} setName={setName} next={() => setStep(1)} />}
        {step === 1 && (
          <StepBirthYear year={birthYear} setYear={setBirthYear} next={() => setStep(2)} back={() => setStep(0)} />
        )}
        {step === 2 && (
          <StepGoal goal={goal} setGoal={setGoal} next={() => setStep(3)} back={() => setStep(1)} />
        )}
        {step === 3 && (
          <StepBirthControl bc={bc} setBc={setBc} next={() => setStep(4)} back={() => setStep(2)} />
        )}
        {step === 4 && (
          <StepVaultPassphrase
            passphrase={passphrase}
            setPassphrase={setPassphrase}
            confirm={confirmPassphrase}
            setConfirm={setConfirmPassphrase}
            recoveryCode={recoveryCode}
            next={() => setStep(5)}
            back={() => setStep(3)}
          />
        )}
        {step === 5 && (
          <StepRecoveryCode recoveryCode={recoveryCode} next={finish} />
        )}
        {step === totalSteps && <StepDone name={name} />}
      </div>
    </div>
  );
}

// ── Shared mini-components ───────────────────────────────────────────────────

function Headline({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" }}>
      {children}
    </h2>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: "0 0 20px" }}>
      {children}
    </p>
  );
}

function Btn({
  children, onClick, disabled, style,
}: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; style?: React.CSSProperties }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%",
        padding: "14px",
        borderRadius: 12,
        border: "none",
        background: disabled ? "var(--border)" : "var(--accent)",
        color: "white",
        fontSize: 16,
        fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        marginTop: 8,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} style={skipStyle}>
      ← Back
    </button>
  );
}

function ErrMsg({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" style={{ fontSize: 13, color: "#c0606a", margin: "4px 0 0" }}>
      {children}
    </p>
  );
}

const stepStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 0,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1.5px solid var(--border)",
  fontSize: 16,
  background: "var(--bg-card)",
  color: "var(--text-primary)",
  outline: "none",
  boxSizing: "border-box",
};

const skipStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--text-secondary)",
  fontSize: 14,
  cursor: "pointer",
  padding: "10px 0",
  textDecoration: "underline",
};

const infoBox: React.CSSProperties = {
  background: "rgba(192,96,106,0.07)",
  border: "1px solid rgba(192,96,106,0.2)",
  borderRadius: 10,
  padding: "12px 14px",
  fontSize: 13,
  color: "var(--text-secondary)",
  margin: "0 0 16px",
  lineHeight: 1.5,
};
