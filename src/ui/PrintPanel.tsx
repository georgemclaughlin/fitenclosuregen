import { assemblyReport } from "../io/report";
import { useState } from "react";
import { aabbSize } from "../cad/bbox";
import { useDesignChecks } from "./useDesignChecks";
import { combineLayout, standaloneLid, type PrintLayout } from "../io/printLayout";
import { downloadBlob, downloadStl } from "../io/exporters";
import { encode3mf } from "../io/threeMf";
import { projectFilename } from "../project/format";
import { captureProjectSnapshot, useStore } from "../state/store";

export function dimensions(size: number[]) {
  return size.map(n => Number(n.toFixed(2))).join(" × ") + " mm";
}

export function PrintPanel({ layout, axis, setAxis }: {
  layout: PrintLayout | null;
  axis: 0 | 1;
  setAxis: (axis: 0 | 1) => void;
}) {
  const name = useStore(s => s.projectName);
  const result = useStore(s => s.result);
  const reveal = useStore(s => s.revealPanel);
  const active = useStore(s => s.sidebarTarget?.check);
  const checks = useDesignChecks();
  const [bed, setBed] = useState(["220", "220"]);
  const [failure, setFailure] = useState("");
  const size = layout?.bounds.max;
  const valid = bed.every(v => Number(v) > 0 && Number.isFinite(Number(v)));
  const fits = size && bed.every((v, i) => size[i] <= Number(v) + 1e-5);
  const save = async (action: () => void | Promise<void>) => {
    setFailure("");
    try { await action(); }
    catch (error) { setFailure(`Export failed. ${(error as Error).message}`); }
  };
  return (
    <div className="print-panel">
      {layout && result && <>
        <div>Assembled <strong>{dimensions(aabbSize(result.outer))}</strong></div>
        <div>On bed <strong>{dimensions(layout.bounds.max)}</strong></div>
        <div className="print-row">
          <span>Arrange</span>
          <button aria-pressed={axis === 0} onClick={() => setAxis(0)}>Across X</button>
          <button aria-pressed={axis === 1} onClick={() => setAxis(1)}>Along Y</button>
        </div>
        <div className="print-row">
          <span>Bed (mm)</span>
          {bed.map((value, i) => (
            <label key={i}>{i ? "Y" : "X"} <input aria-label={i ? "Bed depth" : "Bed width"}
              type="number" min="0" step="any" value={value}
              onChange={e => setBed(bed.map((n, j) => i === j ? e.target.value : n))} /></label>
          ))}
        </div>
        <div aria-live="polite" className={valid && fits ? "fit" : "warning"}>
          {!valid ? "Enter positive bed dimensions." : fits ? "Fits bed footprint before margins." :
            "Exceeds bed footprint. Try the other axis or print separately."}
        </div>
        {checks.length > 0 && <div className="design-checks" role="status">
          <b>Check before printing · {checks.length}</b>
          <ul>{checks.map((check, i) => <li key={i}>
            {check.message}
            <button aria-pressed={active?.message === check.message}
              onClick={() => reveal({ section: "Export", check: active?.message === check.message ? undefined : check })}>
              {active?.message === check.message ? "Clear highlight" : "Show in 3D"}
            </button>
          </li>)}</ul>
        </div>}
        <div>Both cavities face up with a 5 mm gap.</div>
      </>}
      <button className="primary" disabled={!layout} onClick={() => layout && save(() => {
        const bytes = encode3mf(layout, name);
        downloadBlob(new Blob([bytes.slice().buffer], { type: "model/3mf" }), projectFilename(name).replace(/\.dropfit$/, ".3mf"));
      })}>Download 3MF</button>
      <button disabled={!layout} onClick={() => layout && save(() => downloadStl(combineLayout(layout), "enclosure-combined.stl"))}>Download combined.stl</button>
      <button disabled={!layout} onClick={() => layout && result && save(() => downloadStl(result.base, "enclosure-base.stl"))}>Download base.stl</button>
      <button disabled={!layout} onClick={() => layout && result && save(() => downloadStl(standaloneLid(result.lid), "enclosure-lid.stl"))}>Download lid.stl</button>
      <button disabled={!layout} onClick={() => layout && result && save(() => {
        const warnings = checks.map(check => check.message);
        if (!valid || !fits) warnings.push("Review bed dimensions before printing.");
        const html = assemblyReport(captureProjectSnapshot(useStore.getState()), result, layout, warnings);
        downloadBlob(new Blob([html], { type: "text/html" }), projectFilename(name).replace(/\.dropfit$/, "-assembly.html"));
      })}>Download assembly report</button>
      {failure && <div role="alert" className="warning">{failure}</div>}
    </div>
  );
}
