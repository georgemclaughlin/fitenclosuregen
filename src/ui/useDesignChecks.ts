import { useOpenings } from "./useOpenings";
import type { DesignCheck } from "../cad/types";
import { useMemo } from "react";
import { cutoutWarning } from "../cad/cutoutEdit";
import { useStore } from "../state/store";

export function useDesignChecks() {
  const result = useStore(s => s.result);
  const items = useStore(s => s.items);
  const cutouts = useOpenings();
  const busy = useStore(s => s.generating || s.importing);
  return useMemo(() => {
    if (!result || busy) return [];
    const names = new Map(items.map((item, i) => [item.id, `${item.name} (#${i+1})`]));
    const messages = (result.collisions ?? []).map<DesignCheck>(({ a, b, approximate }) => ({
      target: { kind: "parts", ids: [a, b] },
      message: approximate
        ? `Check ${names.get(a)} and ${names.get(b)}. Imported solid bounds overlap.`
        : `${names.get(a)} and ${names.get(b)} overlap. Move one part or adjust its size.`,
    }));
    messages.push(...result.warnings ?? []);
    cutouts.forEach((c, i) => {
      const warning = cutoutWarning(c, result);
      if (warning) messages.push({ message: `Cutout ${i+1} ${warning}.`, target: { kind: "openings", ids: [c.id] } });
    });
    return messages;
  }, [items, cutouts, result, busy]);
}
