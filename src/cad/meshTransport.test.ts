import { expect, it } from "vitest";
import { meshReceiver, meshSender } from "./meshTransport";
import { defaultParams, type GenerateRequest } from "./types";

it("sends unchanged imports once and invalidates reused IDs, removal, undo and worker restarts", () => {
  const send = meshSender(), receive = meshReceiver();
  const request: GenerateRequest = { params: defaultParams, cutouts: [], items: [{
    id:"part", kind:"import", rotation:[0,0,0], position:[0,0,0], aabb:{ min:[0,0,0], max:[1,1,1] },
    parts: [{ positions: new Float32Array([1,2,3]), indices: new Uint32Array() }],
  }] };
  const first = receive(send(request)).items[0];
  const edit = send(request);
  expect(edit.items[0].parts).toBeUndefined();
  expect(receive(edit).items[0]).toEqual(first);
  const replaced = receive(send(structuredClone(request)));
  expect(replaced.items[0].meshVersion).not.toBe(first.meshVersion);
  expect(receive(send(request)).items[0].meshVersion).not.toBe(first.meshVersion);
  receive(send({ ...request, items: [] }));
  expect(send(request).items[0].parts).toBe(first.parts);
  expect(meshReceiver()(meshSender()(request)).items[0]).toEqual(first);
});
