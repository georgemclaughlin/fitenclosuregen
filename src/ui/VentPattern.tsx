import { useState } from "react";
import { cornerRadius, cutoutWarning, faceView, openingSize, outsideFace, ventGrid } from "../cad/cutoutEdit";
import type { Cutout, GenerateResult } from "../cad/types";
import { useStore } from "../state/store";
import { formatNumber } from "./NumField";

export function VentPattern({ cutout, result, view, close }: {
  cutout: Cutout; result: GenerateResult; view: ReturnType<typeof faceView>; close: () => void;
}) {
  const [rows, setRows] = useState("1");
  const [cols, setCols] = useState("2");
  const [gap, setGap] = useState("1.6");
  const { w,h } = openingSize(cutout);
  const cells = ventGrid(cutout, Number(rows), Number(cols), Number(gap));
  const outside = cells.some(c => outsideFace(c,view));
  const warning = cells.some(c => cutoutWarning(c,result));
  const span = (count: string, size: number) => formatNumber(Number(count)*size + (Number(count)-1)*Number(gap));
  return <>
    <svg className="face-guides" aria-hidden="true">
      {cells.map((c,i) => <rect key={i} x={view.x(c.u)-w*view.scale/2} y={view.y(c.v)-h*view.scale/2}
        rx={cornerRadius(c)*view.scale} width={w*view.scale} height={h*view.scale}
        fill="#3ae2ce44" stroke={cutoutWarning(c,result) ? "#ffbe78" : "#78ffec"} strokeWidth={2} />)}
    </svg>
    <div className="connector-panel vent-settings">
      <label>Columns<input type="number" min={1} max={64} value={cols} onChange={e => setCols(e.target.value)} /></label>
      <label>Rows<input type="number" min={1} max={64} value={rows} onChange={e => setRows(e.target.value)} /></label>
      <label>Gap (mm)<input type="number" min={0.1} step={0.1} value={gap} onChange={e => setGap(e.target.value)} /></label>
    </div>
    <div className="connector-panel fit-confirm">
      {cells.length < 2 ? <span className="warning">Choose 2–64 vents and a positive gap.</span>
        : outside ? <span className="warning">Pattern extends beyond this face.</span>
        : <small>{cells.length} vents · {span(cols,w)} × {span(rows,h)} mm
          {warning ? " · Check the lid joint." : Number(gap) < 1.2 ? " · Thin web." : ""}</small>}
      <div className="tool-row">
        <button onClick={close}>Cancel</button>
        <button className="primary" disabled={cells.length < 2 || outside}
          onClick={() => useStore.getState().patternCutout(cutout.id,cells)}>Create vents</button>
      </div>
    </div>
  </>;
}
