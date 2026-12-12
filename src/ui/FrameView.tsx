import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import { aabbCenter, aabbSize } from "../cad/bbox";
import type { AABB } from "../cad/types";

// Keep the current orbit when a dimension changes during editing.
export function FrameView({ bounds, request, inspection, spacing }: { bounds: AABB; request: number; inspection: boolean; spacing?: number }) {
  const invalidate = useThree(s => s.invalidate);
  const camera = useThree(s => s.camera);
  const controls = useThree(s => s.controls);
  const framed = useRef<number>();
  const previous = useRef<{ spacing?: number; center: Vector3; distance: number }>();
  useLayoutEffect(() => {
    if ((request === framed.current && previous.current?.spacing === spacing) || !(camera instanceof PerspectiveCamera)
      || !controls || !("target" in controls) || !(controls.target instanceof Vector3)) return;
    const center = new Vector3(...aabbCenter(bounds));
    const radius = Math.max(1, Math.hypot(...aabbSize(bounds)) / 2);
    const vertical = camera.fov * Math.PI / 360;
    const angle = Math.min(vertical, Math.atan(Math.tan(vertical) * camera.aspect));
    const distance = 1.15 * radius / Math.sin(angle);
    if (request === framed.current && previous.current) {
      // Follow the expanding stack without losing a manual pan, orbit or zoom.
      camera.position.sub(controls.target).multiplyScalar(distance / previous.current.distance);
      controls.target.add(center.clone().sub(previous.current.center));
      camera.position.add(controls.target);
    } else {
      if (spacing !== undefined) camera.position.set(0.8, -1, 0.47);
      else if (inspection) camera.position.set(0.08, -0.18, 1);
      else camera.position.set(1, -1, 1);
      camera.position.setLength(distance).add(center);
      controls.target.copy(center);
    }
    previous.current = { spacing, distance, center };
    camera.far = Math.max(5000, distance * 10);
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    framed.current = request;
    invalidate();
  }, [bounds, camera, controls, inspection, request, spacing, invalidate]);
  return null;
}
