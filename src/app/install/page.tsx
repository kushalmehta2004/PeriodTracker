import { APP_NAME } from "@/lib/config";

export default function InstallGuide() {
  return (
    <div
      style={{
        maxWidth: 480,
        margin: "0 auto",
        padding: "32px 20px 48px",
        color: "var(--text-primary)",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
        Install {APP_NAME}
      </h1>
      <p style={{ fontSize: 15, color: "var(--text-secondary)", marginBottom: 32 }}>
        Add this app to your Home Screen for the full experience — push notifications
        only work from the Home Screen icon.
      </p>

      <Section title="iPhone / iPad (Safari)">
        <Step n={1}>Open this link in <strong>Safari</strong> (not Chrome or Firefox).</Step>
        <Step n={2}>Tap the <strong>Share</strong> button — the box with an arrow at the bottom of the screen.</Step>
        <Step n={3}>Scroll down and tap <strong>Add to Home Screen</strong>.</Step>
        <Step n={4}>Tap <strong>Add</strong> in the top-right corner.</Step>
        <Step n={5}>Open the app <strong>from the Home Screen icon</strong> — not from Safari — to set up your account.</Step>
        <Note>Requires iOS 16.4 or later for push notifications.</Note>
      </Section>

      <Section title="Android (Chrome)">
        <Step n={1}>Open this link in <strong>Chrome</strong>.</Step>
        <Step n={2}>Tap the <strong>⋮ menu</strong> in the top-right corner.</Step>
        <Step n={3}>Tap <strong>Add to Home screen</strong>.</Step>
        <Step n={4}>Tap <strong>Add</strong>.</Step>
        <Step n={5}>Open the app from the Home Screen icon to set up your account.</Step>
      </Section>

      <div
        style={{
          marginTop: 32,
          padding: "14px 16px",
          background: "var(--surface-raised)",
          borderRadius: 12,
          fontSize: 13,
          color: "var(--text-secondary)",
          lineHeight: 1.6,
        }}
      >
        <strong style={{ color: "var(--text-primary)" }}>Important:</strong> Safari and
        the installed app keep separate storage. Always use the{" "}
        <strong>Home Screen icon</strong> — not Safari — to log in, set your vault
        passphrase and pair with your partner.
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <h2
        style={{
          fontSize: 17,
          fontWeight: 600,
          marginBottom: 12,
          color: "var(--accent)",
        }}
      >
        {title}
      </h2>
      <ol style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {children}
      </ol>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      <span
        style={{
          minWidth: 26,
          height: 26,
          borderRadius: "50%",
          background: "var(--accent-soft)",
          color: "var(--accent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 13,
          fontWeight: 700,
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        {n}
      </span>
      <span style={{ fontSize: 15, lineHeight: 1.5 }}>{children}</span>
    </li>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        marginTop: 10,
        fontSize: 13,
        color: "var(--text-secondary)",
        paddingLeft: 38,
      }}
    >
      ℹ️ {children}
    </p>
  );
}
