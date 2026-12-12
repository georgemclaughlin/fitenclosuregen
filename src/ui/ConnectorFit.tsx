import { useMemo, useState } from "react";
import { cutoutWarning, faceView, outsideFace } from "../cad/cutoutEdit";
import { fitSolid, importedSolids, projectSolids } from "../cad/connectorFit";
import type { Cutout, GenerateResult } from "../cad/types";
import { useStore } from "../state/store";
import { formatNumber } from "./NumField";

export function ConnectorFit({ cutout, result, view, close }: {
  cutout: Cutout;
  result: GenerateResult;
  view: ReturnType<typeof faceView>;
  close: () => void;
}) {
  const items = useStore(s => s.items);
  const solids = useMemo(() => importedSolids(items), [items]);
  const choices = useMemo(() => projectSolids(solids, cutout.face, result.bodyOuter ?? result.outer,
    result.wallOuter ?? result.outer), [solids, cutout.face, result]);
  const [id, setId] = useState(cutout.link ? `${cutout.link.itemId}:${cutout.link.solid}` : "");
  const [follow, setFollow] = useState(!!cutout.link);
  const [gap, setGap] = useState(String(cutout.link?.gap ?? 0.3));
  const selected = choices.find(s => s.key === id) ?? choices[0];
  if (!selected) return <div className="connector-panel">No solid projects onto this face. <button onClick={close}>Close</button></div>;
  const valid = gap !== "" && Number.isFinite(Number(gap)) && Number(gap) >= 0;
  const candidate = fitSolid(cutout, selected, valid ? Number(gap) : 0);
  const warning = cutoutWarning(candidate, result);
  const outside = outsideFace(candidate, view);
  return <>
    <svg className="face-guides" aria-hidden="true">
      <g transform={`translate(${view.x(candidate.u)}, ${view.y(candidate.v)})`}>
        {[selected, candidate].map((size, i) =>
          <rect key={i} width={size.w*view.scale} height={size.h*view.scale}
            x={-size.w*view.scale/2} y={-size.h*view.scale/2}
            fill={i ? "none" : "#6099ff66"} stroke={i ? "#ffffff" : "#89c5ff"}
            strokeWidth={2} strokeDasharray={i ? "6 3" : undefined} />)}
      </g>
    </svg>
    <div className="connector-panel">
      <label>Imported solid · nearest first
        <select aria-label="Imported solid" value={selected.key} onChange={e => setId(e.target.value)}>
          {choices.map(s => <option key={s.key} value={s.key}>
            {s.label} · {formatNumber(s.w)} × {formatNumber(s.h)} mm
          </option>)}
        </select>
      </label>
      <label>Clearance per side (mm)
        <input type="number" min={0} step={0.1} value={gap} onChange={e => setGap(e.target.value)} />
      </label>
    </div>
    <div className="connector-panel fit-confirm">
      <small>{formatNumber(Math.abs(selected.depth))} mm {selected.depth < 0 ? "past" : "behind"} exterior.
        {" "}Check opening depth.</small>
      {!valid ? <span className="warning">Enter a nonnegative clearance.</span>
        : warning && <span className="warning">Opening {warning}.</span>}
      <label className="follow-solid"><input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} />
        Follow connector on this face</label>
      <div className="tool-row">
        <button onClick={close}>Cancel</button>
        <button className="primary" disabled={outside || !valid} onClick={() => {
          useStore.getState().updateCutout(cutout.id, { ...candidate,
            link: follow ? { itemId: selected.itemId, solid: selected.solid, gap: Number(gap) } : undefined,
          }, true);
          close();
        }}>Fit rectangle</button>
      </div>
    </div>
  </>;
}
