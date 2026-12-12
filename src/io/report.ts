import type { ProjectSnapshot } from "../project/types";
import { aabbSize } from "../cad/bbox";
import { measurement } from "../cad/inspection";
import { baseHole } from "../cad/lidScrews";
import { postOffsets } from "../cad/mounts";
import { cornerRadius, openingSize } from "../cad/cutoutEdit";
import type { GenerateResult } from "../cad/types";
import type { PrintLayout } from "./printLayout";

const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const mm = (n: number) => Number(n.toFixed(3));
const size = (v: number[]) => v.map(mm).join(" × ");
function table(title: string, headers: string[], rows: string[][]) {
  if (!rows.length) return "";
  return `<h2>${title}</h2><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

export function assemblyReport(project: ProjectSnapshot, result: GenerateResult, layout: PrintLayout, warnings: string[]) {
  const { screws, snapFit, wall, floor, clearance } = project.params;
  const title = esc(project.name);
  const hole = screws && baseHole(screws);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>${title} · Assembly report</title><style>
    body{font:14px/1.5 system-ui;color:#172737;max-width:840px;margin:3em auto;padding:0 18px;overflow-wrap:anywhere}
    header{border-bottom:3px solid #cf8120;color:#805015;font-weight:700;letter-spacing:.08em}
    h1{font-size:26px}h2{font-size:17px;margin:1.4em 0 .4em;break-after:avoid}
    table{border-collapse:collapse;width:100%;font-size:13px}th,td{text-align:left;border-bottom:1px solid #bac7cf;padding:6px}
    tr{break-inside:avoid}li{color:#893c13}@media print{body{margin:0;padding:0;font-size:10pt}}
    </style><header>DROPFIT STUDIO · ASSEMBLY REPORT · mm</header><h1>${title}</h1>
    <p><b>Assembled XYZ</b> ${size(aabbSize(result.outer))} &nbsp; <b>On bed XYZ</b> ${size(layout.bounds.max)}</p>
    <p>Print base and lid with cavities up, 5 mm apart along ${layout.axis ? "Y" : "X"}. Check margins and supports in the slicer.
    Rotate the lid 180° around X for assembly.</p>
    <p>Wall setting ${wall} · Floor ${floor} · Clearance ${clearance} · Snap tabs ${snapFit ? "enabled" : "off"}</p>
    <h2>Lid hardware</h2>
    ${screws && hole ? `4 screws · ${screws.insert ? "4 heat-set inserts" : "unthreaded pilots"} · base holes Ø${hole.diameter} × ${hole.depth} deep
    · lid holes Ø${screws.clearance}${screws.recess ? ` · head recess Ø${screws.recess.diameter} × ${screws.recess.depth} deep` : ""}.
    Verify length and fit against your hardware.` : "No external lid screws."}
    ${table("Components", ["Part","Position XYZ","Rotation XYZ (°)","Mounts"], project.items.map(item => {
      const m = item.mounts;
      return [item.name, item.position.map(mm).join(", "), item.rotation.map(mm).join(", "),
        m ? `${postOffsets(m).length} posts Ø${m.diameter}, holes Ø${m.bore}${m.through ? " through floor" : ""}` : "—"];
    }))}
    ${table("Openings", ["Face","Center U, V","Size","Profile"],project.cutouts.map(source => {
      const c = result.linkedOpenings?.find(p => p.id === source.id) ?? source;
      const {w,h} = openingSize(c);
      return [c.face, [c.u,c.v].map(mm).join(", "), size([w,h]), c.shape === "circle" ? "Circle" :
        c.link ? "Linked rectangle" : `Rectangle · R${mm(cornerRadius(c))}`];
    }))}
    ${table("Saved measurements · fixed points", ["Name","Source","Distance","ΔX, ΔY, ΔZ"],(project.dimensions ?? []).map(d => {
      const {distance,delta} = measurement(d.a,d.b);
      return [d.label,d.parts ? "Parts" : "Shell",String(mm(distance)),delta.map(mm).join(", ")];
    }))}
    ${warnings.length ? `<h2>Review before printing</h2><ul>${warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    </html>`;
}
