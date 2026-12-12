import { useStore } from "../state/store";

export function SnapStep({ rotation = false }: { rotation?: boolean }) {
  const kind = rotation ? "rotateStep" : "moveStep";
  const step = useStore(s => s[kind]);
  const setStep = useStore(s => s.setStep);
  return (
    <label className="snap-step">
      Snap
      <select aria-label={rotation ? "Rotation snap" : "Movement snap"}
        value={step} onChange={e => setStep(kind, Number(e.target.value))}>
        {(rotation ? [1, 5, 15, 30, 45, 90] : [0.1, 0.25, 0.5, 1, 2, 5]).map(n =>
          <option key={n} value={n}>{n}{rotation ? "°" : " mm"}</option>)}
      </select>
    </label>
  );
}
