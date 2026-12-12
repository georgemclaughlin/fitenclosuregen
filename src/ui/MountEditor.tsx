import { itemLocalAabb } from "../cad/layout";
import { aabbSize } from "../cad/bbox";
import { defaultMounts, mountError, postOffsets } from "../cad/mounts";
import type { Item } from "../cad/types";
import { useStore } from "../state/store";
import { NumField } from "./NumField";

const dimensions = [
  ["pitchX", "Pitch X"], ["pitchY", "Pitch Y"],
  ["offsetX", "Offset X"], ["offsetY", "Offset Y"],
  ["height", "Min lift"], ["diameter", "Post Ø"], ["bore", "Hole Ø"],
] as const;

export function MountEditor({ item }: { item: Item }) {
  const setMounts = useStore(s => s.setMounts);
  const m = item.mounts;
  const box = itemLocalAabb(item);
  const [width, depth] = aabbSize(box);
  const posts = m ? postOffsets(m) : [];
  const error = m && mountError(m, box, item.rotation);
  const pad = Math.max(width, depth) * 0.06;
  return (
    <div className="mount-editor">
      <label>
        <input type="checkbox" checked={!!m}
          onChange={e => setMounts(item.id, e.target.checked ? defaultMounts(box) : undefined)} />
        PCB standoffs
      </label>
      {m && <>
        <svg role="img" aria-label={m.posts ? "Custom posts seen from above" : "Four posts seen from above in board coordinates"}
          viewBox={`${-width/2-pad} ${-depth/2-pad} ${width+2*pad} ${depth+2*pad}`}>
          <rect x={-width/2} y={-depth/2} width={width} height={depth} rx={pad/2} fill="#173c39" stroke="#5cc7b9" strokeWidth={pad/12} />
          <path d={`M ${-width/2} 0 h ${width} M 0 ${-depth/2} v ${depth}`} stroke="#54938a" strokeWidth={pad/16} strokeDasharray={pad/3} />
          {posts.map(([x,y],i) => (
            <g key={i} transform={`translate(${x} ${-y})`}>
              <circle r={m.diameter/2} fill={error ? "#ff9075" : "#ffbf69"} />
              <circle r={m.bore/2} fill="#10151b" />
              {m.posts && <text x={m.diameter/2} y={-m.diameter/3} fill="white" fontSize={pad*0.85}>{i+1}</text>}
            </g>
          ))}
        </svg>
        <small>Top view · mm · X right, Y up. Offsets start at the part center.</small>
        <label><input type="checkbox" checked={!!m.posts}
          onChange={e => setMounts(item.id, { ...m, posts: e.target.checked ? posts : undefined })} />
          Independent posts</label>
        {m.posts && <>
          {posts.map((point,i) => <div className="post-fields" key={i}>
            <button disabled={posts.length === 1} aria-label={`Remove post ${i+1}`}
              onClick={() => setMounts(item.id, { ...m, posts: posts.filter((_,j) => j !== i) })}>×</button>
            {point.map((v,k) => <NumField key={k} label={`P${i+1} ${k ? "Y" : "X"}`} value={v} step={0.1}
              onChange={value => {
                const next = [...posts];
                next[i] = [...point];
                next[i][k] = value;
                setMounts(item.id,{ ...m, posts: next },`post-${i}-${k}`);
              }} />)}
          </div>)}
          <button disabled={posts.length >= 32} onClick={() =>
            setMounts(item.id, { ...m, posts: [...posts, [0,0]] })}>Add post at center</button>
          <small>Turning off independent posts restores the rectangular pattern.</small>
        </>}
        {dimensions.slice(m.posts ? 4 : 0).map(([key, label]) => (
          <NumField key={key} label={label} value={m[key]} step={0.1} positive={!key.startsWith("offset")}
            onChange={value => setMounts(item.id, { ...m, [key]: value }, key)} />
        ))}
        <label><input type="checkbox" checked={m.through}
          onChange={e => setMounts(item.id, { ...m, through: e.target.checked })} />
          Drill through floor
        </label>
        <small>Posts meet the lowest point of the model. Check the pattern against your board before printing.</small>
        {error && <div role="alert" className="warning">{error}</div>}
        <button onClick={() => setMounts(item.id, defaultMounts(box))}>Reset pattern</button>
      </>}
    </div>
  );
}
