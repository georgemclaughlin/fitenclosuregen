import { useMemo } from "react";
import { useStore } from "../state/store";

export function useOpenings() {
  const cutouts = useStore(s => s.cutouts);
  const linked = useStore(s => s.result?.linkedOpenings);
  return useMemo(() => linked?.length ? cutouts.map(c => c.link ?
    linked.find(p => p.id === c.id && p.face === c.face && p.link?.gap === c.link?.gap) ?? c : c) : cutouts,
  [cutouts, linked]);
}
