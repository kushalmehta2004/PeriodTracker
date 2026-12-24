"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useVault } from "@/contexts/VaultContext";
import { supabase } from "@/lib/supabase";
import { encryptItem, decryptItem, vaultItemId, unlockWithPassphrase } from "@/lib/vault";
import { fmtDate } from "@/lib/predictions";
import {
  type DayLog, type PainSymptom,
  FLOW_LABELS, PAIN_LABELS, BODY_LABELS, DIGESTION_LABELS,
  MOOD_LABELS, DISCHARGE_LABELS, SEX_LABELS, ACTIVITY_LABELS,
} from "@/lib/log-schema";

// ── Colour per section ────────────────────────────────────────────────────────
const SECTION_COLOR: Record<string, string> = {
  flow: "#c0606a",
  pain: "#c08840",
  mood: "#b07cc6",
  body: "#6aad8e",
  digestion: "#5ba3c9",
  sleep: "#7a8cc6",
  discharge: "#c06a8e",
  sex: "#c06a8e",
  tests: "#6aadad",
  measurements: "#8aad6a",
  activity: "#adad6a",
  other: "#888",
};

// ── Date navigation helpers ───────────────────────────────────────────────────
function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function displayDate(dateStr: string): string {
  const today = fmtDate(new Date());
  if (dateStr === today) return "Today";
  if (dateStr === addDays(today, -1)) return "Yesterday";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(y, m - 1, d));
}

export default function TrackerLog() {
  const { user } = useAuth();
  const { vault, isLocked, unlock } = useVault();
  const [today, setToday] = useState("");
  useEffect(() => { setToday(fmtDate(new Date())); }, []);

  const [date, setDate] = useState("");
  useEffect(() => { if (today) setDate(today); }, [today]);

  const [log, setLog] = useState<DayLog>({ date: "" });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [search, setSearch] = useState("");
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(["flow", "mood", "pain", "body"])
  );

  // Load existing log for the selected date
  const loadLog = useCallback(async () => {
    if (!user || !vault || !date) return;
    setLoading(true);
    try {
      const itemId = await vaultItemId("log", date, vault.rawKey);
      const { data } = await supabase
        .from("vault_items")
        .select("ciphertext, iv")
        .eq("user_id", user.id)
        .eq("item_id", itemId)
        .maybeSingle();
      if (data) {
        const decrypted = await decryptItem<DayLog>(data.ciphertext, data.iv, vault.key);
        setLog(decrypted);
      } else {
        setLog({ date });
      }
    } catch {
      setLog({ date });
    } finally {
      setLoading(false);
    }
  }, [user, vault, date]);

  useEffect(() => { loadLog(); }, [loadLog]);

  async function saveLog() {
    if (!user || !vault) return;
    setSaving(true);
    setSaved(false);
    try {
      const payload: DayLog = { ...log, date };
      const { ciphertext, iv } = await encryptItem(payload, vault.key);
      const itemId = await vaultItemId("log", date, vault.rawKey);
      await supabase.from("vault_items").upsert({
        user_id: user.id,
        item_id: itemId,
        ciphertext,
        iv,
        item_type: "day_log",
        item_date: date,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,item_id" });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  function toggleSection(key: string) {
    setOpenSections(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  function update<K extends keyof DayLog>(key: K, value: DayLog[K]) {
    setLog(prev => ({ ...prev, [key]: value }));
  }

  // ── Inline vault unlock ───────────────────────────────────────────────────────
  const [passphrase, setPassphrase] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setUnlocking(true);
    setUnlockError("");
    try {
      const { data } = await supabase
        .from("vault_keys")
        .select("salt,passphrase_iv,locked_by_passphrase")
        .eq("user_id", user.id)
        .single();
      if (!data) throw new Error("no vault");
      const { vaultKey, rawKey } = await unlockWithPassphrase(passphrase, data);
      unlock({ key: vaultKey, rawKey });
    } catch {
      setUnlockError("Wrong passphrase. Try again.");
    } finally {
      setUnlocking(false);
    }
  }

  if (!today) return <div style={{ minHeight: "100dvh", background: "var(--bg-base)" }} />;

  if (isLocked) {
    return (
      <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-base)", padding: "0 16px" }}>
        <div style={{ width: "100%", maxWidth: 360 }}>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px" }}>Unlock your vault</p>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 20px" }}>Enter your passphrase to access your encrypted log.</p>
          <form onSubmit={handleUnlock} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="password"
              value={passphrase}
              onChange={e => setPassphrase(e.target.value)}
              placeholder="Vault passphrase"
              required
              autoFocus
              autoComplete="current-password"
              style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1.5px solid var(--border)", fontSize: 16, background: "var(--bg-card)", color: "var(--text-primary)", outline: "none", boxSizing: "border-box" }}
            />
            {unlockError && <p style={{ fontSize: 13, color: "#c0606a", margin: 0 }}>{unlockError}</p>}
            <button type="submit" disabled={unlocking} style={{ padding: "14px", borderRadius: 12, border: "none", background: unlocking ? "var(--border)" : "var(--accent)", color: "white", fontSize: 16, fontWeight: 700, cursor: unlocking ? "not-allowed" : "pointer" }}>
              {unlocking ? "Unlocking…" : "Unlock"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const sections = [
    "flow", "mood", "pain", "body", "digestion",
    "sleep", "discharge", "sex", "tests", "measurements", "activity", "other",
  ];

  const sectionLabels: Record<string, string> = {
    flow: "Flow", mood: "Mood", pain: "Pain", body: "Body",
    digestion: "Digestion", sleep: "Energy & sleep", discharge: "Discharge",
    sex: "Sex & drive", tests: "Tests", measurements: "Measurements",
    activity: "Activity", other: "Other",
  };

  const filteredSections = search
    ? sections.filter(s => sectionLabels[s].toLowerCase().includes(search.toLowerCase()))
    : sections;

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-base)", paddingTop: 56, paddingBottom: 100 }}>

      {/* ── Date picker ─────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", position: "sticky", top: 56, background: "var(--bg-base)", zIndex: 10, borderBottom: "1px solid var(--border)" }}>
        <NavBtn onClick={() => setDate(d => addDays(d, -1))} label="Previous day">‹</NavBtn>
        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>
          {displayDate(date)}
        </span>
        <NavBtn onClick={() => { if (date < today) setDate(d => addDays(d, 1)); }} label="Next day" disabled={date >= today}>›</NavBtn>
      </div>

      {/* ── Search ──────────────────────────────────────────────────── */}
      <div style={{ padding: "10px 16px 0" }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search categories…"
          style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--border)", background: "var(--bg-card)", color: "var(--text-primary)", fontSize: 15, boxSizing: "border-box", outline: "none" }}
        />
      </div>

      {loading ? (
        <div style={{ padding: 32, textAlign: "center", color: "var(--text-secondary)" }}>Loading…</div>
      ) : (
        <div style={{ padding: "12px 16px 0", display: "flex", flexDirection: "column", gap: 10 }}>

          {filteredSections.includes("flow") && (
            <Section label="Flow" sectionKey="flow" open={openSections.has("flow")} onToggle={toggleSection} color={SECTION_COLOR.flow}>
              <ChipGroup
                options={Object.entries(FLOW_LABELS)}
                selected={log.flow ? [log.flow] : []}
                onToggle={v => update("flow", log.flow === v ? undefined : v as DayLog["flow"])}
                single
              />
            </Section>
          )}

          {filteredSections.includes("mood") && (
            <Section label="Mood" sectionKey="mood" open={openSections.has("mood")} onToggle={toggleSection} color={SECTION_COLOR.mood}>
              <ChipGroup
                options={Object.entries(MOOD_LABELS)}
                selected={log.mood ?? []}
                onToggle={v => {
                  const cur = log.mood ?? [];
                  update("mood", cur.includes(v as never) ? cur.filter(x => x !== v) : [...cur, v as never]);
                }}
              />
            </Section>
          )}

          {filteredSections.includes("pain") && (
            <Section label="Pain" sectionKey="pain" open={openSections.has("pain")} onToggle={toggleSection} color={SECTION_COLOR.pain}>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {Object.entries(PAIN_LABELS).map(([key, label]) => (
                  <PainRow
                    key={key}
                    label={label}
                    value={log.pain?.[key as PainSymptom]}
                    onChange={v => {
                      const cur = { ...(log.pain ?? {}) };
                      if (v === undefined) delete cur[key as PainSymptom];
                      else cur[key as PainSymptom] = v;
                      update("pain", Object.keys(cur).length ? cur : undefined);
                    }}
                  />
                ))}
              </div>
            </Section>
          )}

          {filteredSections.includes("body") && (
            <Section label="Body" sectionKey="body" open={openSections.has("body")} onToggle={toggleSection} color={SECTION_COLOR.body}>
              <ChipGroup
                options={Object.entries(BODY_LABELS)}
                selected={log.body ?? []}
                onToggle={v => {
                  const cur = log.body ?? [];
                  update("body", cur.includes(v as never) ? cur.filter(x => x !== v) : [...cur, v as never]);
                }}
              />
            </Section>
          )}

          {filteredSections.includes("digestion") && (
            <Section label="Digestion" sectionKey="digestion" open={openSections.has("digestion")} onToggle={toggleSection} color={SECTION_COLOR.digestion}>
              <ChipGroup
                options={Object.entries(DIGESTION_LABELS)}
                selected={log.digestion ?? []}
                onToggle={v => {
                  const cur = log.digestion ?? [];
                  update("digestion", cur.includes(v as never) ? cur.filter(x => x !== v) : [...cur, v as never]);
                }}
              />
            </Section>
          )}

          {filteredSections.includes("sleep") && (
            <Section label="Energy & sleep" sectionKey="sleep" open={openSections.has("sleep")} onToggle={toggleSection} color={SECTION_COLOR.sleep}>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <label style={labelStyle}>Energy level</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[1,2,3,4,5].map(n => (
                    <button key={n} onClick={() => update("energy", log.energy === n ? undefined : n as DayLog["energy"])}
                      style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: log.energy === n ? `2px solid ${SECTION_COLOR.sleep}` : "1.5px solid var(--border)", background: log.energy === n ? `${SECTION_COLOR.sleep}22` : "var(--bg-card)", color: "var(--text-primary)", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
                      {n}
                    </button>
                  ))}
                </div>
                <label style={labelStyle}>Hours slept</label>
                <input type="number" min={0} max={24} step={0.5}
                  value={log.sleepHours ?? ""}
                  onChange={e => update("sleepHours", e.target.value ? Number(e.target.value) : undefined)}
                  style={inputStyle} placeholder="e.g. 7.5" />
                <label style={labelStyle}>Sleep quality</label>
                <ChipGroup
                  options={[["poor","Poor"],["fair","Fair"],["good","Good"]]}
                  selected={log.sleepQuality ? [log.sleepQuality] : []}
                  onToggle={v => update("sleepQuality", log.sleepQuality === v ? undefined : v as DayLog["sleepQuality"])}
                  single
                />
                <ToggleChip label="Insomnia" active={!!log.insomnia} onToggle={() => update("insomnia", !log.insomnia)} />
              </div>
            </Section>
          )}

          {filteredSections.includes("discharge") && (
            <Section label="Discharge" sectionKey="discharge" open={openSections.has("discharge")} onToggle={toggleSection} color={SECTION_COLOR.discharge}>
              <ChipGroup
                options={Object.entries(DISCHARGE_LABELS)}
                selected={log.discharge ? [log.discharge] : []}
                onToggle={v => update("discharge", log.discharge === v ? undefined : v as DayLog["discharge"])}
                single
              />
            </Section>
          )}

          {filteredSections.includes("sex") && (
            <Section label="Sex & drive" sectionKey="sex" open={openSections.has("sex")} onToggle={toggleSection} color={SECTION_COLOR.sex}>
              <ChipGroup
                options={Object.entries(SEX_LABELS)}
                selected={log.sex ?? []}
                onToggle={v => {
                  const cur = log.sex ?? [];
                  update("sex", cur.includes(v as never) ? cur.filter(x => x !== v) : [...cur, v as never]);
                }}
              />
            </Section>
          )}

          {filteredSections.includes("tests") && (
            <Section label="Tests" sectionKey="tests" open={openSections.has("tests")} onToggle={toggleSection} color={SECTION_COLOR.tests}>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <label style={labelStyle}>Ovulation (LH) test</label>
                <ChipGroup
                  options={[["negative","Negative"],["positive","Positive"],["unclear","Unclear"]]}
                  selected={log.lhTest ? [log.lhTest] : []}
                  onToggle={v => update("lhTest", log.lhTest === v ? undefined : v as DayLog["lhTest"])}
                  single
                />
                <label style={labelStyle}>Pregnancy test</label>
                <ChipGroup
                  options={[["negative","Negative"],["positive","Positive"],["unclear","Unclear"]]}
                  selected={log.pregnancyTest ? [log.pregnancyTest] : []}
                  onToggle={v => update("pregnancyTest", log.pregnancyTest === v ? undefined : v as DayLog["pregnancyTest"])}
                  single
                />
              </div>
            </Section>
          )}

          {filteredSections.includes("measurements") && (
            <Section label="Measurements" sectionKey="measurements" open={openSections.has("measurements")} onToggle={toggleSection} color={SECTION_COLOR.measurements}>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <label style={labelStyle}>Basal temperature</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="number" step={0.01} min={35} max={42}
                    value={log.basalTemp ?? ""}
                    onChange={e => update("basalTemp", e.target.value ? Number(e.target.value) : undefined)}
                    style={{ ...inputStyle, flex: 1 }} placeholder="e.g. 36.5" />
                  <ChipGroup
                    options={[["C","°C"],["F","°F"]]}
                    selected={[log.tempUnit ?? "C"]}
                    onToggle={v => update("tempUnit", v as "C" | "F")}
                    single
                  />
                </div>
                <label style={labelStyle}>Weight</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="number" step={0.1} min={20} max={300}
                    value={log.weight ?? ""}
                    onChange={e => update("weight", e.target.value ? Number(e.target.value) : undefined)}
                    style={{ ...inputStyle, flex: 1 }} placeholder="e.g. 62.0" />
                  <ChipGroup
                    options={[["kg","kg"],["lb","lb"]]}
                    selected={[log.weightUnit ?? "kg"]}
                    onToggle={v => update("weightUnit", v as "kg" | "lb")}
                    single
                  />
                </div>
                <label style={labelStyle}>Water (ml)</label>
                <input type="number" min={0} max={5000} step={50}
                  value={log.waterMl ?? ""}
                  onChange={e => update("waterMl", e.target.value ? Number(e.target.value) : undefined)}
                  style={inputStyle} placeholder="e.g. 2000" />
              </div>
            </Section>
          )}

          {filteredSections.includes("activity") && (
            <Section label="Activity" sectionKey="activity" open={openSections.has("activity")} onToggle={toggleSection} color={SECTION_COLOR.activity}>
              <ChipGroup
                options={Object.entries(ACTIVITY_LABELS)}
                selected={log.activity ?? []}
                onToggle={v => {
                  const cur = log.activity ?? [];
                  update("activity", cur.includes(v as never) ? cur.filter(x => x !== v) : [...cur, v as never]);
                }}
              />
            </Section>
          )}

          {filteredSections.includes("other") && (
            <Section label="Other" sectionKey="other" open={openSections.has("other")} onToggle={toggleSection} color={SECTION_COLOR.other}>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {(["travel","stress","illness","alcohol"] as const).map(k => (
                    <ToggleChip key={k} label={k.charAt(0).toUpperCase() + k.slice(1)} active={!!log[k]} onToggle={() => update(k, !log[k])} />
                  ))}
                </div>
                <label style={labelStyle}>Private note</label>
                <textarea
                  value={log.notes ?? ""}
                  onChange={e => update("notes", e.target.value || undefined)}
                  rows={3}
                  placeholder="Just for you…"
                  style={{ ...inputStyle, resize: "none", fontFamily: "inherit" }}
                />
                <label style={labelStyle}>Custom tags (comma-separated)</label>
                <input
                  value={log.customTags?.join(", ") ?? ""}
                  onChange={e => update("customTags", e.target.value ? e.target.value.split(",").map(t => t.trim()).filter(Boolean) : undefined)}
                  style={inputStyle} placeholder="e.g. travel, work stress" />
              </div>
            </Section>
          )}

        </div>
      )}

      {/* ── Save button — fixed bottom ───────────────────────────────── */}
      <div style={{ position: "fixed", bottom: "calc(var(--tab-bar-height) + 12px)", left: 0, right: 0, padding: "0 16px", zIndex: 20 }}>
        <button
          onClick={saveLog}
          disabled={saving || isLocked}
          style={{ width: "100%", padding: "15px", borderRadius: 14, border: "none", background: saved ? "#6aad8e" : saving ? "var(--border)" : "var(--accent)", color: "white", fontSize: 16, fontWeight: 700, cursor: saving || isLocked ? "not-allowed" : "pointer", boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}
        >
          {saved ? "Saved ✓" : saving ? "Saving…" : "Save log"}
        </button>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Section({ label, sectionKey, open, onToggle, color, children }: {
  label: string; sectionKey: string; open: boolean; onToggle: (k: string) => void;
  color: string; children: React.ReactNode;
}) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
      <button onClick={() => onToggle(sectionKey)}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>{label}</span>
        </div>
        <span style={{ fontSize: 18, color: "var(--text-secondary)", lineHeight: 1 }}>{open ? "−" : "+"}</span>
      </button>
      {open && <div style={{ padding: "0 16px 16px" }}>{children}</div>}
    </div>
  );
}

function ChipGroup({ options, selected, onToggle, single }: {
  options: [string, string][];
  selected: string[];
  onToggle: (v: string) => void;
  single?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {options.map(([value, label]) => {
        const active = selected.includes(value);
        return (
          <button key={value} onClick={() => onToggle(value)}
            style={{ padding: "8px 14px", borderRadius: 20, border: active ? "2px solid var(--accent)" : "1.5px solid var(--border)", background: active ? "rgba(192,96,106,0.1)" : "var(--bg-base)", color: "var(--text-primary)", fontSize: 14, fontWeight: active ? 600 : 400, cursor: "pointer" }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ToggleChip({ label, active, onToggle }: { label: string; active: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle}
      style={{ padding: "8px 14px", borderRadius: 20, border: active ? "2px solid var(--accent)" : "1.5px solid var(--border)", background: active ? "rgba(192,96,106,0.1)" : "var(--bg-base)", color: "var(--text-primary)", fontSize: 14, fontWeight: active ? 600 : 400, cursor: "pointer" }}>
      {label}
    </button>
  );
}

function PainRow({ label, value, onChange }: { label: string; value?: 1|2|3; onChange: (v: 1|2|3|undefined) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ fontSize: 14, color: "var(--text-primary)" }}>{label}</span>
      <div style={{ display: "flex", gap: 6 }}>
        {([1,2,3] as const).map(n => (
          <button key={n} onClick={() => onChange(value === n ? undefined : n)}
            style={{ width: 36, height: 36, borderRadius: 10, border: value === n ? "2px solid #c08840" : "1.5px solid var(--border)", background: value === n ? "#c0884022" : "var(--bg-base)", color: value === n ? "#c08840" : "var(--text-secondary)", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function NavBtn({ onClick, label, children, disabled }: { onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} disabled={disabled}
      style={{ background: "none", border: "none", fontSize: 24, color: disabled ? "var(--border)" : "var(--text-secondary)", cursor: disabled ? "default" : "pointer", padding: "4px 10px", lineHeight: 1 }}>
      {children}
    </button>
  );
}

const labelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: "var(--text-secondary)",
  textTransform: "uppercase", letterSpacing: "0.05em",
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "11px 14px", borderRadius: 10,
  border: "1.5px solid var(--border)", background: "var(--bg-base)",
  color: "var(--text-primary)", fontSize: 15, outline: "none", boxSizing: "border-box",
};
