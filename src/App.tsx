import "./ui/workspace.css";
import { printLayout } from "./io/printLayout";
import { useMemo, useState, useEffect } from "react";
import { Viewer } from "./ui/Viewer";
import { ProjectControls } from "./ui/ProjectControls";
import { Sidebar } from "./ui/Sidebar";
import { FileDrop } from "./ui/FileDrop";
import { useStore } from "./state/store";
import { generate, GenerationSupersededError } from "./cad/manifoldClient";
import { primitiveAabb } from "./cad/presets";
import type { ItemRequest } from "./cad/types";
import { useProjectPersistence } from "./project/useProjectPersistence";

export function App() {
  const [focus, setFocus] = useState(false);
  const target = useStore(s => s.sidebarTarget);
  useEffect(() => { if (target) setFocus(false); }, [target]);
  const [axis, setAxis] = useState<0 | 1>(0);
  const result = useStore(s => s.result);
  const busy = useStore(s => s.generating || s.importing);
  const layout = useMemo(() => result ? printLayout(result.base, result.lid, axis) : null, [result, axis]);
  const { ready: projectReady, autosave } = useProjectPersistence();
  const items = useStore((s) => s.items);
  const params = useStore((s) => s.params);
  const cutouts = useStore((s) => s.cutouts);
  const connections = useStore((s) => s.connections);
  const setResult = useStore((s) => s.setResult);
  const setGenerating = useStore((s) => s.setGenerating);
  const setError = useStore((s) => s.setError);

  useEffect(() => {
    if (!projectReady) {
      setGenerating(false);
      return;
    }
    if (items.length === 0) {
      setResult(null);
      setGenerating(false);
      return;
    }
    setGenerating(true);
    let cancelled = false;
    const t = setTimeout(async () => {
      setError(null);
      try {
        const reqItems: ItemRequest[] = items.map((it) => {
          if (it.kind === "import") {
            return {
              id: it.id,
              kind: "import",
              mounts: it.mounts,
              position: it.position,
              rotation: it.rotation,
              aabb: it.mesh.aabb,
              parts: it.mesh.parts.length ? it.mesh.parts : [it.mesh],
              meshVersion: it.meshVersion,
              flushFace: it.flushFace,
              fitClearance: it.fitClearance,
            };
          }
          return {
            id: it.id,
            kind: "primitive",
            mounts: it.mounts,
            position: it.position,
            rotation: it.rotation,
            aabb: primitiveAabb(it.primitive),
            primitive: it.primitive,
            flushFace: it.flushFace,
            fitClearance: it.fitClearance,
          };
        });
        const res = await generate({ items: reqItems, params, cutouts, connections });
        if (!res.base.indices.length || !res.lid.indices.length) throw new Error("Empty base or lid. Check dimensions and cutouts.");
        if (!cancelled) setResult(res);
      } catch (e) {
        if (!cancelled && !(e instanceof GenerationSupersededError)) {
          setResult(null);
          setError((e as Error).message);
        }
      } finally {
        if (!cancelled) setGenerating(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [projectReady, items, params, cutouts, connections, setResult, setGenerating, setError]);

  return (
    <div className={focus ? "app-shell focused" : "app-shell"}>
      <ProjectControls autosave={autosave} focus={focus} toggleFocus={() => setFocus(v => !v)} />
      <div className="viewer-pane">
        <Viewer layout={layout} />
        {projectReady && items.length === 0 && <FileDrop />}
      </div>
      <Sidebar layout={busy ? null : layout} axis={axis} setAxis={setAxis} />
    </div>
  );
}
