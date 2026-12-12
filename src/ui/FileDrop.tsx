import { EnclosureSketch } from "./EnclosureSketch";
import { useCallback, useRef, useState } from "react";
import { loadComponent } from "../io/loaders";
import { useStore } from "../state/store";

export function FileDrop() {
  const input = useRef<HTMLInputElement>(null);
  const addPrimitive = useStore(s => s.addPrimitive);
  const addImport = useStore((s) => s.addImport);
  const setError = useStore((s) => s.setError);
  const setImporting = useStore((s) => s.setImporting);
  const [hover, setHover] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    setLoading(true);
    setImporting(`Loading ${file.name}`);
    setError(null);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const loaded = await loadComponent(file);
      addImport(loaded.name, loaded.mesh);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setImporting(null);
    }
  }, [addImport, setError, setImporting]);

  return (
    <div
      className={hover ? "start-model hover" : "start-model"}
      onDragOver={(e) => { e.preventDefault(); setHover(true); }}
      onDragLeave={() => setHover(false)}
      onDrop={(e) => {
        e.preventDefault();
        setHover(false);
        const file = e.dataTransfer.files[0];
        if (file) void handleFile(file);
      }}
    >
      <EnclosureSketch />
      <strong>{loading ? "Loading…" : "Drop a model file"}</strong>
      <div className="formats">STL · OBJ · 3MF · STEP / STP</div>
      <div className="actions">
        <button disabled={loading} className="primary" onClick={() => input.current?.click()}>Browse files</button>
        <button disabled={loading} onClick={() => addPrimitive("Sensor module", { kind: "box", size: [48, 28, 12] })}>Try a sample</button>
      </div>
      <input
        ref={input}
        type="file"
        accept=".stl,.obj,.3mf,.step,.stp"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handleFile(f);
        }}
      />
    </div>
  );
}
