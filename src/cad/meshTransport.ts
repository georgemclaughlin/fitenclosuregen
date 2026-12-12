import type { GenerateRequest, MeshData } from "./types";

// Requests run serially. Keep only the imports from the most recent request,
// and resend a solid whenever its immutable mesh array changes (including undo).
export function meshSender() {
  let last = new Map<string, MeshData[]>();
  return (request: GenerateRequest): GenerateRequest => {
    const current = new Map<string, MeshData[]>();
    const items = request.items.map(item => {
      if (item.kind !== "import" || !item.parts) return item;
      current.set(item.id, item.parts);
      return last.get(item.id) === item.parts ? { ...item, parts: undefined } : item;
    });
    last = current;
    return { ...request, items };
  };
}

export function meshReceiver() {
  let last = new Map<string, { parts: MeshData[]; meshVersion: number }>();
  let revision = 0;
  return (request: GenerateRequest): GenerateRequest => {
    const current = new Map<string, { parts: MeshData[]; meshVersion: number }>();
    const items = request.items.map(item => {
      if (item.kind !== "import") return item;
      const entry = item.parts ? { parts: item.parts, meshVersion: ++revision } : last.get(item.id);
      if (!entry) throw new Error("The CAD worker needs the imported mesh. Retry the edit.");
      current.set(item.id, entry);
      return { ...item, ...entry };
    });
    last = current;
    return { ...request, items };
  };
}
