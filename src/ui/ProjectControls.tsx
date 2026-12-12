import { useDesignChecks } from "./useDesignChecks";
import { useEffect, useRef, useState } from "react";
import { encodeProject, projectFilename, readProjectFile } from "../project/format";
import { captureProjectSnapshot, useStore } from "../state/store";

export function ProjectControls({ autosave, focus, toggleFocus }: { autosave: string; focus: boolean; toggleFocus: () => void }) {
  const checks = useDesignChecks();
  const generating = useStore(s => s.generating);
  const result = useStore(s => s.result);
  const error = useStore(s => s.error);
  const reveal = useStore(s => s.revealPanel);
  const projectName = useStore((state) => state.projectName);
  const setProjectName = useStore((state) => state.setProjectName);
  const items = useStore((state) => state.items);
  const cutouts = useStore((state) => state.cutouts);
  const connections = useStore((state) => state.connections);
  const newProject = useStore((state) => state.newProject);
  const loadProject = useStore((state) => state.loadProject);
  const undo = useStore((state) => state.undo);
  const redo = useStore((state) => state.redo);
  const canUndo = useStore((state) => state.canUndo);
  const canRedo = useStore((state) => state.canRedo);
  const setError = useStore((state) => state.setError);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 3500);
    return () => window.clearTimeout(timer);
  }, [status]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select") || target?.isContentEditable) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [redo, undo]);

  const save = () => {
    try {
      const bytes = encodeProject(captureProjectSnapshot(useStore.getState()));
      const blob = new Blob([bytes.slice().buffer], { type: "application/vnd.dropfit.project+zip" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = projectFilename(projectName);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Project saved");
    } catch (error) {
      setError(`Project save failed: ${(error as Error).message}`);
    }
  };

  const open = async (file: File) => {
    setBusy(true);
    setError(null);
    setStatus(`Opening ${file.name}…`);
    try {
      const snapshot = await readProjectFile(file);
      loadProject(snapshot);
      setStatus(`Opened ${file.name}`);
    } catch (error) {
      setError(`Project open failed: ${(error as Error).message}`);
      setStatus("Open failed");
    } finally {
      setBusy(false);
    }
  };

  const startNew = () => {
    const hasContent = items.length > 0 || cutouts.length > 0 || connections.length > 0;
    if (hasContent && !window.confirm("Start a new project? The current project remains available through Undo and autosave.")) {
      return;
    }
    newProject();
    setStatus("New project");
  };

  return (
    <header className="project-bar">
      <div className="wordmark"><img src={`${import.meta.env.BASE_URL}favicon.svg`} width="30" height="30" alt="" />
        <span>DropFit <b>Studio</b></span>
      </div>
      <div className="project-title">
        <input aria-label="Project name" value={projectName} maxLength={120}
          onChange={event => setProjectName(event.target.value)} />
        <div role="status" title={autosave}>{status || autosave}</div>
      </div>
      <div className="project-actions">
        <button onClick={startNew}>New</button>
        <button disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? "Opening…" : "Open…"}</button>
        <button onClick={save}>Save</button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".dropfit,application/zip,application/octet-stream"
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void open(file);
          event.target.value = "";
        }}
      />
      <div className="history-actions">
        <button aria-label="Undo" title="Undo (Ctrl Z)" disabled={!canUndo} onClick={undo}>↶</button>
        <button aria-label="Redo" title="Redo (Ctrl Shift Z)" disabled={!canRedo} onClick={redo}>↷</button>
      </div>
      <div className="generation" data-state={error ? "error" : generating ? "busy" : result ? "ready" : "idle"} aria-live="polite">
        {error ? "Check design" : generating ? "Generating…" : result ? "Ready." : "Idle."}
      </div>
      <button className="panel-toggle" aria-label={focus ? "Show tools" : "Hide tools"} title={focus ? "Show tools" : "Hide tools"}
        aria-expanded={!focus} aria-controls="tools" onClick={toggleFocus}>
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="1.5" y="3" width="17" height="14" rx="2" /><path d="M12 3v14" />
        </svg>
      </button>
      <button className="primary export-action" onClick={() => reveal({ section: "Export" })}>
        Export ↓
        {checks.length > 0 && <span className="check-count" aria-label={`${checks.length} design warnings`}
          title={checks[0].message}>{checks.length}</span>}
      </button>
    </header>
  );
}
