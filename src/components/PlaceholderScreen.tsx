interface Props {
  title: string;
  description?: string;
}

export function PlaceholderScreen({ title, description }: Props) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60dvh",
        padding: "32px 24px",
        gap: 12,
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: "var(--accent-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <span style={{ fontSize: 28 }}>🌸</span>
      </div>
      <h1
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: "var(--text-primary)",
        }}
      >
        {title}
      </h1>
      {description && (
        <p style={{ fontSize: 15, color: "var(--text-secondary)", maxWidth: 280 }}>
          {description}
        </p>
      )}
      <p
        style={{
          fontSize: 13,
          color: "var(--text-secondary)",
          marginTop: 8,
          padding: "6px 14px",
          background: "var(--surface-raised)",
          borderRadius: 20,
        }}
      >
        Coming in a later phase
      </p>
    </div>
  );
}
