import { useEffect, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { Euler, Group, Line, MathUtils, Mesh, Vector3 } from "three";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { aabbCenter } from "../cad/bbox";
import { itemLocalAabb } from "../cad/layout";
import type { Item, Vec3 } from "../cad/types";
import { useStore } from "../state/store";

export type HandleMode = "translate" | "rotate";

/** Preview the transform on the scene object. Only the completed gesture enters history. */
export function PartHandles({ item, pivot, mode }: {
  item: Item; pivot: RefObject<Group>; mode: HandleMode;
}) {
  const { camera, gl, scene, invalidate, controls: orbit } = useThree();
  const moveStep = useStore(s => s.moveStep);
  const rotateStep = useStore(s => s.rotateStep);
  useEffect(() => {
    const object = pivot.current;
    if (!object || !orbit || !("enabled" in orbit)) return;
    const element = gl.domElement;
    const handles = new TransformControls(camera, element);
    handles.setMode(mode);
    if (mode === "rotate" && item.mounts) {
      handles.showX = false;
      handles.showY = false;
    }
    handles.setSize(0.85);
    handles.setTranslationSnap(moveStep);
    handles.setRotationSnap(MathUtils.degToRad(rotateStep));
    handles.attach(object);
    scene.add(handles.getHelper());
    const redraw = () => invalidate();
    handles.addEventListener("change", redraw);
    redraw();
    const origin = object.position.clone();
    const initialRotation = object.quaternion.clone();
    const center = new Vector3(...aabbCenter(itemLocalAabb(item)));
    const restore = () => {
      object.position.copy(origin);
      object.quaternion.copy(initialRotation);
      orbit.enabled = true;
      redraw();
    };
    const cancel = () => {
      if (!handles.dragging) return;
      handles.dragging = false;
      handles.axis = null;
      restore();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    handles.addEventListener("mouseDown", () => { orbit.enabled = false; });
    handles.addEventListener("mouseUp", () => {
      orbit.enabled = true;
      if (object.position.distanceToSquared(origin) < 1e-12 && object.quaternion.angleTo(initialRotation) < 1e-6) {
        restore();
        return;
      }
      // The editor rotates about the part center. CAD stores a translation
      // after rotation around the original mesh origin.
      const position = object.position.clone().sub(center.clone().applyQuaternion(object.quaternion));
      const euler = new Euler().setFromQuaternion(object.quaternion, "ZYX");
      const angles: Vec3 = [euler.x, euler.y, euler.z];
      const rotation = mode === "translate" ? item.rotation
        : angles.map(a => Number(MathUtils.radToDeg(a).toFixed(6))) as Vec3;
      useStore.getState().transformItem(item.id, position.toArray().map(n => Number(n.toFixed(6))) as Vec3, rotation);
    });
    element.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      element.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
      handles.removeEventListener("change", redraw);
      scene.remove(handles.getHelper());
      redraw();
      handles.detach();
      // Three r169's dispose calls traverse on the controls instead of the helper.
      handles.disconnect();
      handles.getHelper().traverse(child => {
        if (!(child instanceof Mesh || child instanceof Line)) return;
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) material.dispose();
      });
    };
  }, [camera, gl, scene, invalidate, orbit, item, mode, pivot, moveStep, rotateStep]);
  return null;
}
