import { useOpenings } from "./useOpenings";
import { Html, Line } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { Mesh, Vector3 } from "three";
import { aabbCenter, aabbSize } from "../cad/bbox";
import { openingSize } from "../cad/cutoutEdit";
import { measurement } from "../cad/inspection";
import { itemLocalAabb, itemWorldAabb } from "../cad/layout";
import { screwCenters } from "../cad/lidScrews";
import { mountCenters } from "../cad/mounts";
import { faceFrame } from "../cad/shell";
import type { DesignCheck, GenerateResult, Vec3 } from "../cad/types";
import { useStore } from "../state/store";
import { formatNumber } from "./NumField";

export function surfacePoint(event: ThreeEvent<MouseEvent>, snap: boolean): Vec3 | null {
  const { object, point, face } = event;
  if (!(object instanceof Mesh) || !face || event.delta > 4 || event.nativeEvent.button !== 0) return null;
  event.stopPropagation();
  if (!snap) return point.toArray();
  const corners = [face.a, face.b, face.c].map(i =>
    new Vector3().fromBufferAttribute(object.geometry.attributes.position, i).applyMatrix4(object.matrixWorld));
  return corners.reduce((a,b) => a.distanceToSquared(point) < b.distanceToSquared(point) ? a : b).toArray();
}

export function Ruler({ points }: { points: Vec3[] }) {
  return <>
    {points.length === 2 && <>
      <Html center zIndexRange={[1, 0]} style={{ pointerEvents: "none" }}
        position={new Vector3(...points[0]).lerp(new Vector3(...points[1]), 0.5)}>
        <div className="ruler-value">{formatNumber(measurement(points[0],points[1]).distance)} mm</div>
      </Html>
      <Line points={points} lineWidth={2} color="#8affec" transparent
      depthTest={false} depthWrite={false} renderOrder={10} />
    </>}
    {points.map((p, i) => <points key={i} position={p} renderOrder={11}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array([0,0,0]), 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffcb80" size={9} sizeAttenuation={false} depthTest={false} depthWrite={false} transparent />
    </points>)}
  </>;
}

export function MeasureReadout({ points }: { points: Vec3[] }) {
  const m = points.length === 2 ? measurement(points[0], points[1]) : null;
  return <div className="readout" role="status" aria-label="Measurement">
    <span>Measure · mm</span>
    {m ? <>
      <strong>{formatNumber(m.distance)} mm</strong>
      <small>{m.delta.map((n,i) => "Δ" + "XYZ"[i] + " " + formatNumber(n)).join(" · ")}</small>
    </> : points.length ? "Pick the second point" : "Pick the first point"}
    <small>{m ? "Click to start again" : "Drag to orbit"}</small>
  </div>;
}

function Region({ center, size, axis }: { center: Vec3; size: Vec3; axis?: 0 | 1 | 2 }) {
  const rotation: Vec3 = axis === 0 ? [0,0,Math.PI/2] : axis === 2 ? [Math.PI/2,0,0] : [0,0,0];
  const radius = size[axis === 0 ? 1 : 0]/2;
  return <mesh position={center} rotation={rotation} renderOrder={8} raycast={() => null}>
    {axis === undefined ? <boxGeometry args={size} /> : <cylinderGeometry args={[radius,radius,size[axis],48]} />}
    <meshBasicMaterial color="#ff583b" transparent opacity={0.64} depthTest={false} depthWrite={false} />
  </mesh>;
}

export function CheckHighlight({ target, result }: { target: DesignCheck["target"]; result: GenerateResult }) {
  const cutouts = useOpenings();
  const items = useStore(s => s.items);
  const { screws, floor } = useStore(s => s.params);
  const wall = result.wallOuter ?? result.outer;
  if (target.kind === "parts") return null; // Highlight the component meshes themselves.
  if (target.kind === "openings") return <>{cutouts.filter(c => target.ids.includes(c.id)).map(c => {
    const f = faceFrame(c.face, result.bodyOuter ?? wall);
    const center: Vec3 = [0,0,0], size: Vec3 = [0.35,0.35,0.35];
    const { w, h } = openingSize(c);
    center[f.nAxis] = faceFrame(c.face, wall).plane;
    center[f.uAxis] = f.uMin + c.u;
    center[f.vAxis] = f.vMin + c.v;
    size[f.uAxis] = w;
    size[f.vAxis] = h;
    return <Region key={c.id} center={center} size={size} axis={c.shape === "circle" ? f.nAxis : undefined} />;
  })}</>;
  if (target.kind === "posts") {
    const part = items.find(it => it.id === target.id);
    if (!part?.mounts) return null;
    const m = part.mounts;
    const lo = wall.min[2] + floor, hi = itemWorldAabb(part).min[2];
    return <>{mountCenters(m, itemLocalAabb(part), part.rotation, part.position).map(([x,y],i) =>
      <Region key={i} center={[x,y,(lo+hi)/2]} size={[m.diameter,m.diameter,hi-lo]} axis={2} />)}</>;
  }
  if (target.kind === "floor" || target.kind === "roof") {
    const center = aabbCenter(wall), size = aabbSize(wall);
    center[2] = target.kind === "floor" ? wall.min[2] : wall.max[2];
    size[2] = 0.25;
    return <Region center={center} size={size} />;
  }
  if (!screws || !result.seam) return null;
  const split = result.seam.bottom;
  const end = target.kind === "baseBosses" ? wall.min[2] : wall.max[2];
  return <>{screwCenters(screws, wall, split).map(([x,y],i) =>
    <Region key={i} center={[x,y,(split+end)/2]} size={[screws.diameter,screws.diameter,Math.abs(split-end)]} axis={2} />)}</>;
}

export function SavedRulers({ points, parts, select }: {
  points: Vec3[]; parts: boolean; select: (points: Vec3[]) => void;
}) {
  const dimensions = useStore(s => s.dimensions);
  const setDimensions = useStore(s => s.setDimensions);
  const current = dimensions.filter(d => d.parts === parts);
  return <div className="saved-rulers">
    {points.length === 2 && <form onSubmit={event => {
      event.preventDefault();
      const input = event.currentTarget.elements.namedItem("label") as HTMLInputElement;
      setDimensions([...dimensions, { label: input.value.trim() || `Dimension ${dimensions.length+1}`,
        a: points[0], b: points[1], parts }]);
      input.value = "";
      select([]);
    }}>
      <input name="label" maxLength={64} placeholder="Dimension name" aria-label="Dimension name" />
      <button>Save dimension</button>
    </form>}
    {current.length > 0 && <details>
      <summary>Saved dimensions ({current.length})</summary>
      <small>Fixed points · recheck after edits</small>
      {current.map((d,i) => <div key={i}>
        <button onClick={() => select([d.a,d.b])}>{d.label} · {formatNumber(measurement(d.a,d.b).distance)} mm</button>
        <button aria-label={`Remove ${d.label}`} onClick={() => setDimensions(dimensions.filter(v => v !== d))}>×</button>
      </div>)}
    </details>}
  </div>;
}
