import { useEffect, useId, useRef, useState } from "react";

export function NumField({ positive, nonnegative, label, value, onChange, step = 0.5 }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  positive?: boolean;
  nonnegative?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const hint = useId();
  const allowed = (n: number) => Number.isFinite(n) && (positive ? n > 0 : nonnegative ? n >= 0 : true);
  const invalid = draft !== null && (draft === "" || !allowed(Number(draft)));
  const valueRef = useRef(value);
  const holdDelayRef = useRef<number | null>(null);
  const repeatRef = useRef<number | null>(null);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  useEffect(() => () => {
    if (holdDelayRef.current !== null) window.clearTimeout(holdDelayRef.current);
    if (repeatRef.current !== null) window.clearInterval(repeatRef.current);
  }, []);
  const bump = (delta: number) => {
    const base = Number.isFinite(valueRef.current) ? valueRef.current : 0;
    const digits = Math.max(0, Math.ceil(-Math.log10(step)));
    const next = Number((base + delta).toFixed(digits + 2));
    setDraft(null);
    if (!allowed(next)) return;
    valueRef.current = next;
    onChange(next);
  };
  const stopRepeat = () => {
    if (holdDelayRef.current !== null) {
      window.clearTimeout(holdDelayRef.current);
      holdDelayRef.current = null;
    }
    if (repeatRef.current !== null) {
      window.clearInterval(repeatRef.current);
      repeatRef.current = null;
    }
  };
  const startRepeat = (delta: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    stopRepeat();
    bump(delta);
    holdDelayRef.current = window.setTimeout(() => {
      repeatRef.current = window.setInterval(() => bump(delta), 65);
    }, 350);
  };
  return (
    <div style={{ fontSize: 12, display: "grid", gridTemplateColumns: "54px 28px minmax(0, 1fr) 28px", gap: 4, alignItems: "center" }}>
      <span style={{ color: "#aaa" }}>{label}</span>
      <button
        type="button"
        style={stepBtn}
        onClick={e => { if (e.detail === 0) bump(-step); }}
        onPointerDown={startRepeat(-step)}
        onPointerUp={stopRepeat}
        onPointerCancel={stopRepeat}
        onLostPointerCapture={stopRepeat}
        onContextMenu={(event) => event.preventDefault()}
        aria-label={`${label} decrease`}
      >−</button>
      <input
        type="number"
        aria-label={label}
        step={step}
        aria-invalid={invalid}
        aria-describedby={invalid ? hint : undefined}
        value={draft ?? formatNumber(value, displayPrecision(step))}
        onBlur={() => setDraft(null)}
        onKeyDown={e => {
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          if (allowed(e.target.valueAsNumber)) onChange(e.target.valueAsNumber);
        }}
        style={{
          minWidth: 0,
          background: "var(--inset)",
          color: "#eee",
          border: "1px solid var(--line)",
          borderRadius: 3,
          padding: "5px 6px",
          fontSize: 12,
          appearance: "textfield",
          MozAppearance: "textfield",
        }}
      />
      <button
        type="button"
        style={stepBtn}
        onClick={e => { if (e.detail === 0) bump(step); }}
        onPointerDown={startRepeat(step)}
        onPointerUp={stopRepeat}
        onPointerCancel={stopRepeat}
        onLostPointerCapture={stopRepeat}
        onContextMenu={(event) => event.preventDefault()}
        aria-label={`${label} increase`}
      >+</button>
      {invalid && <span id={hint} style={{ gridColumn: "1 / -1", color: "#ffbc82" }}>
        {positive ? "Enter a number above zero." : nonnegative ? "Enter zero or more." : "Enter a number."} Last valid value retained.
      </span>}
    </div>
  );
}

function displayPrecision(step: number) {
  if (!Number.isFinite(step) || step <= 0) return 3;
  return Math.max(2, Math.min(4, Math.ceil(-Math.log10(step)) + 1));
}

export function formatNumber(value: number, precision = 3) {
  if (!Number.isFinite(value)) return "";
  if (Math.abs(value) < 10 ** -precision) return "0";
  return Number(value.toFixed(precision)).toString();
}

const stepBtn: React.CSSProperties = {
  background: "var(--control)",
  color: "#eee",
  border: "1px solid var(--line)",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 16,
  lineHeight: 1,
  minHeight: 28,
  padding: 0,
};
