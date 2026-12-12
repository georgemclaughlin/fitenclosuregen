import { useState, type ReactNode } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { faceFrame } from "../cad/shell";
import { pickFace, type FacePick } from "../cad/facePick";
import type { Cutout, GenerateResult, Vec3 } from "../cad/types";
import { useStore } from "../state/store";

export function FacePicker({ result, shape, children }: {
  result: GenerateResult; shape: Cutout["shape"]; children: ReactNode;
}) {
  const [hover, setHover] = useState<FacePick | null>(null);
  const body = result.bodyOuter ?? result.outer;
  const wall = result.wallOuter ?? result.outer;
  function hit(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    if (!e.face) return null;
    return pickFace(e.point.toArray(), e.face.normal.toArray(), body, wall, shape);
  }
  const position: Vec3 = [0, 0, 0];
  const size: Vec3 = [0.08, 0.08, 0.08];
  let rotation: Vec3 = [Math.PI / 2, 0, 0];
  if (hover) {
    const f = faceFrame(hover.face, body);
    position[f.nAxis] = faceFrame(hover.face, wall).plane + 0.05 * f.outward;
    position[f.uAxis] = f.uMin + hover.u;
    position[f.vAxis] = f.vMin + hover.v;
    size[f.uAxis] = hover.w;
    size[f.vAxis] = hover.h;
    if (f.nAxis === 0) rotation = [0, 0, Math.PI / 2];
    if (f.nAxis === 1) rotation = [0, 0, 0];
  }
  return <>
    <group onPointerMove={e => setHover(hit(e))} onPointerOut={() => setHover(null)}
      onClick={e => {
        if (e.delta > 4 || e.nativeEvent.button !== 0) return;
        const pick = hit(e);
        if (pick) useStore.getState().addCutout({ ...pick, id: crypto.randomUUID() });
      }}>
      {children}
    </group>
    {hover && <mesh position={position} rotation={hover.shape === "circle" ? rotation : [0, 0, 0]} raycast={() => null}>
      {hover.shape === "circle" ? <cylinderGeometry args={[hover.w/2, hover.w/2, 0.08, 48]} /> : <boxGeometry args={size} />}
      <meshBasicMaterial color="#57ffdf" transparent opacity={0.85} />
    </mesh>}
  </>;
}
