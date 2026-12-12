import { baseHole, defaultScrews } from "../cad/lidScrews";
import type { LidScrews } from "../cad/types";
import { useStore } from "../state/store";
import { NumField, formatNumber } from "./NumField";

function ScrewSection({ screws }: { screws: LidScrews }) {
  const result = useStore(s => s.result);
  if (!result?.seam) return <small style={{ minHeight: 116, display: "grid", alignContent: "center" }}>
    The cross-section appears when the enclosure can be generated.
  </small>;
  const split = result.seam.bottom;
  const base = split - result.outer.min[2];
  const lid = result.outer.max[2] - split;
  const hole = baseHole(screws);
  const scale = Math.min(104 / (base + lid), 100 / screws.diameter);
  const y = 6 + lid * scale;
  const width = screws.diameter * scale;
  const bore = (diameter: number, top: number, depth: number) =>
    <rect x={62 - diameter*scale/2} y={top} width={diameter*scale} height={depth*scale} fill="var(--inset)" />;
  return (
    <svg viewBox="0 0 264 116" role="img" aria-label="Screw boss cross-section">
      <rect x={62-width/2} y={6} width={width} height={lid*scale} fill="#80c796" />
      <rect x={62-width/2} y={y+1} width={width} height={base*scale} fill="#d68d54" />
      {bore(screws.clearance, 6, lid)}
      {screws.recess && bore(screws.recess.diameter, 6, screws.recess.depth)}
      {bore(hole.diameter, y+1, hole.depth)}
      <path d="M62 2V114" stroke="#a4afbd" strokeDasharray="4 3" />
      <g fontSize="11" fill="currentColor">
        <text x="128" y="23" fill="#9cd9ad">Lid · {formatNumber(lid)} mm</text>
        <text x="128" y="40">{formatNumber(lid - (screws.recess?.depth ?? 0))} mm under head</text>
        <text x="128" y="74" fill="#ffbd81">Base · {formatNumber(base)} mm</text>
        <text x="128" y="91">{formatNumber(base - hole.depth)} mm below hole</text>
      </g>
    </svg>
  );
}

export function ScrewEditor() {
  const screws = useStore(s => s.params.screws);
  const setParam = useStore(s => s.setParam);
  const change = (patch: Partial<LidScrews>) => screws && setParam("screws", { ...screws, ...patch });
  const field = (label: string, value: number, onChange: (v: number) => void) =>
    <NumField key={label} positive label={label} step={0.1} value={value} onChange={onChange} />;
  const insert = screws?.insert;
  const recess = screws?.recess;
  return (
    <div className="mount-editor">
      <label>
        <input type="checkbox" checked={!!screws}
          onChange={e => setParam("screws", e.target.checked ? defaultScrews : undefined)} />
        Lid screws
      </label>
      {screws && <>
        <small>Four external bosses. Choose the pair of walls to extend. All dimensions in mm.</small>
        <div className="tool-row">
          {(["x", "y"] as const).map(side =>
            <button key={side} aria-pressed={screws.sides === side}
              onClick={() => change({ sides: side })}>±{side.toUpperCase()} walls</button>)}
        </div>
        <ScrewSection screws={screws} />
        {field("Boss Ø", screws.diameter, diameter => change({ diameter }))}
        {field("Lid Ø", screws.clearance, clearance => change({ clearance }))}
        <label><input type="checkbox" checked={!!insert}
          onChange={e => change({ insert: e.target.checked ? { diameter: 4.2, depth: 5 } : undefined })} />
          Heat-set insert pockets</label>
        {insert ? <>
          {field("Insert Ø", insert.diameter, diameter => change({ insert: { ...insert, diameter } }))}
          {field("Pocket", insert.depth, depth => change({ insert: { ...insert, depth } }))}
          <small>Use the insert maker’s hole diameter and depth. The straight pocket starts at the seam.</small>
        </> : <>
          {field("Pilot Ø", screws.pilot, pilot => change({ pilot }))}
          {field("Depth", screws.depth, depth => change({ depth }))}
          <small>Pilot depth starts at the base seam.</small>
        </>}
        <label><input type="checkbox" checked={!!recess}
          onChange={e => change({ recess: e.target.checked ? { diameter: 6, depth: 2 } : undefined })} />
          Recess screw heads</label>
        {recess && <>
          {field("Head Ø", recess.diameter, diameter => change({ recess: { ...recess, diameter } }))}
          {field("Recess", recess.depth, depth => change({ recess: { ...recess, depth } }))}
          <small>Flat-bottomed recess from the lid exterior. Include clearance for the head.</small>
        </>}
        <button onClick={() => setParam("screws", defaultScrews)}>Reset screws</button>
      </>}
    </div>
  );
}
