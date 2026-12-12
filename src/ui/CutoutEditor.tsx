import { VentPattern } from "./VentPattern";
import { useOpenings } from "./useOpenings";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { Matrix4, Quaternion, Vector3 } from "three";
import { aabbCenter, aabbSize } from "../cad/bbox";
import { cornerRadius, cutoutWarning, dragCutout, faceView, openingSize, type CutoutHandle } from "../cad/cutoutEdit";
import type { Cutout, GenerateResult } from "../cad/types";
import { useStore } from "../state/store";
import { ConnectorFit } from "./ConnectorFit";
import { SnapStep } from "./SnapStep";

type EditorProps = { cutout: Cutout; result: GenerateResult };

export function FaceCamera({ cutout, result }: EditorProps) {
  const size = useThree(s => s.size);
  const f = faceView(cutout.face, result, size.width, size.height);
  const right = new Vector3().setComponent(f.uAxis, f.sign);
  const up = new Vector3().setComponent(f.vAxis, 1);
  const normal = new Vector3().setComponent(f.nAxis, f.outward);
  const basis = new Matrix4().makeBasis(right, up, normal);
  const distance = Math.hypot(...aabbSize(result.outer)) + 10;
  const position = new Vector3(...aabbCenter(result.outer)).addScaledVector(normal, distance);
  return <OrthographicCamera makeDefault zoom={f.scale} far={2 * distance}
    position={position} quaternion={new Quaternion().setFromRotationMatrix(basis)} />;
}

type Drag = { pointer: number; x: number; y: number; handle: CutoutHandle };
const mm = (n: number) => Number(n.toFixed(2));

export function CutoutEditor({ cutout, result }: EditorProps) {
  const overlay = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [panel, setPanel] = useState<"fit" | "vents" | null>(null);
  const hasImport = useStore(s => s.items.some(it => it.kind === "import"));
  const [draft, setDraft] = useState<Cutout | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const reveal = useStore(s => s.revealPanel);
  const update = useStore(s => s.updateCutout);
  const step = useStore(s => s.moveStep);
  const cutouts = useOpenings();
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(overlay.current!);
    return () => observer.disconnect();
  }, []);
  function cancel() {
    drag.current = null;
    setDraft(null);
  }
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drag.current) cancel();
      else if (panel) setPanel(null);
      else reveal(null);
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
    };
  }, [reveal, panel]);
  useLayoutEffect(cancel, [cutout, size]);
  const c = draft ?? cutout;
  const f = faceView(c.face, result, size.width, size.height);
  const { w, h } = openingSize(c);
  const x = f.x(c.u), y = f.y(c.v);
  const width = w * f.scale, height = h * f.scale;
  const warning = cutoutWarning(c, result);
  const seam = f.vAxis === 2 && result.seam;
  const faceLeft = Math.min(f.x(0), f.x(f.uSize));
  const faceWidth = f.scale * f.uSize;
  const commit = (next: Cutout) => {
    if (next.u !== cutout.u || next.v !== cutout.v || next.w !== cutout.w || next.h !== cutout.h)
      update(cutout.id, next, true);
  };
  function candidate(e: React.PointerEvent, start: Drag) {
    const dx = (e.clientX - start.x) / f.scale;
    const dy = (start.y - e.clientY) / f.scale;
    return dragCutout(cutout, start.handle, start.handle === "move" ? dx * f.sign : dx, dy, step, f);
  }
  function handle(kind: CutoutHandle, label: string, left: number, top: number, icon: string) {
    return <button key={kind} aria-label={label} title={label + " · Drag or use arrow keys"}
      className={`face-handle ${kind}`} style={{ left, top }}
      onPointerDown={e => {
        if (drag.current || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, handle: kind };
      }}
      onPointerMove={e => {
        const start = drag.current;
        if (start?.pointer === e.pointerId) setDraft(candidate(e, start));
      }}
      onPointerUp={e => {
        const start = drag.current;
        if (start?.pointer !== e.pointerId) return;
        const next = candidate(e, start);
        cancel();
        commit(next);
      }}
      onLostPointerCapture={cancel}
      onKeyDown={e => {
        if (drag.current || !e.key.startsWith("Arrow")) return;
        e.preventDefault();
        const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
        const dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
        const delta = step * (e.shiftKey ? 10 : 1);
        commit(dragCutout(cutout, kind, kind === "move" ? dx * f.sign * delta : dx * delta / 2,
          kind === "move" ? dy * delta : dy * delta / 2, step, f));
      }}>{icon}</button>;
  }
  return (
    <div ref={overlay} className="face-editor" role="group" aria-label="Cutout editor">
      {panel === "fit" ? <ConnectorFit cutout={cutout} result={result} view={f} close={() => setPanel(null)} />
        : panel === "vents" ? <VentPattern cutout={cutout} result={result} view={f} close={() => setPanel(null)} /> : <>
        <div className="face-toolbar">
          <strong>{c.face.toUpperCase()} face</strong>
          {c.link ? <button onClick={() => update(c.id, { ...c, link: undefined }, true)}>Unlink</button> : <>
          <SnapStep />
          <button aria-label="Center opening" onClick={() => commit({ ...c, u: f.uSize/2, v: f.vSize/2 })}>Center</button>
          <button onClick={() => setPanel("vents")}>Vents</button>
          </>}
          {hasImport && <button onClick={() => setPanel("fit")}>Fit part</button>}
          <button className="primary" onClick={() => reveal(null)}>Done</button>
        </div>
        {size.width > 0 && <>
          <svg className="face-guides" aria-hidden="true">
            <rect x={faceLeft} y={f.y(f.vSize)} width={faceWidth} height={f.vSize*f.scale}
              stroke="#c2d9ea99" fill="none" strokeDasharray="6 4" />
            {seam && <rect x={faceLeft} y={f.y(seam.top - f.vMin)}
              width={faceWidth} height={Math.max(0, seam.top - seam.bottom)*f.scale}
              fill="#ffbc6730" stroke="#ffd293" strokeDasharray="4 5" />}
            <path d={`M${faceLeft},${y} h${faceWidth} M${x},${f.y(0)} v${-f.vSize*f.scale}`}
              stroke="#f7ffffb0" strokeDasharray="3 4" />
            <rect x={x-width/2} y={y-height/2} width={width} height={height}
              rx={cornerRadius(c) * f.scale}
              stroke={warning ? "#ffbe78" : "#78ffec"} strokeWidth="2" fill="#3ae2ce44" />
          </svg>
          {cutouts.map(other => other.face === c.face && other.id !== c.id &&
            <button className="face-handle other" key={other.id} aria-label={`Select cutout at ${mm(other.u)}, ${mm(other.v)}`}
              style={{ left: f.x(other.u), top: f.y(other.v) }}
              onClick={() => reveal({ section: "Cutouts", cutoutId: other.id })}>+</button>)}
          {!c.link && <>
          {handle("move", "Move opening", x, y, "✥")}
          {c.shape === "circle"
            ? handle("diameter", "Change diameter", x + Math.max(35, width/2), y, "↔")
            : <>
              {handle("width", "Change width", x + Math.max(35, width/2), y, "↔")}
              {handle("height", "Change height", x, y - Math.max(35, height/2), "↕")}
            </>}
          </>}
        </>}
        <div className="face-stats" aria-live="polite">
          <strong>{c.shape === "circle" ? `Ø ${mm(w)}` : `${mm(w)} × ${mm(h)}`} mm</strong>
          <span>U {mm(c.u)} · V {mm(c.v)} mm</span>
          <small>{warning ? `Opening ${warning}.` : `Face ${mm(f.uSize)} × ${mm(f.vSize)} mm · U ${f.sign > 0 ? "→" : "←"} · V ↑`}</small>
        </div>
      </>}
    </div>
  );
}
