import { Matrix4, type InstancedMesh, type Material, type Object3D } from "three";
import type { Baked, Track } from "./types";

/**
 * Places a machine at a moment of its loop.
 *
 * `pose(t)` depends on `t` alone (0 is the start of the loop, 1 the start of
 * the next one), like everything a timeline drives in this project: the same
 * `t` gives the same picture, forwards, backwards or out of order.
 */

type Channel = { values: Float32Array; size: 3 | 4; moving: boolean };

type Part = {
  node: Object3D;
  p: Channel | null;
  q: Channel | null;
  s: Channel | null;
  seen: Uint8Array | null;
  /** Frames after which it starts again somewhere else (a belt, a turning gear). */
  jumps: Uint8Array;
};

export type Light = { material: Material & { emissiveIntensity: number }; levels: number[] };

/** Many equal parts drawn at once. `parts[i]` places the copy number i; all hang from the machine itself. */
export type Crowd = { mesh: InstancedMesh; parts: { node: Object3D; local: Matrix4 }[] };

const channel = (raw: number[] | undefined, size: 3 | 4, unit: number): Channel | null =>
  raw
    ? { values: Float32Array.from(raw, (v) => v / unit), size, moving: raw.length > size }
    : null;

const stepSize = (c: Channel, from: number, to: number) => {
  let sum = 0;
  if (c.size === 4) {
    for (let i = 0; i < 4; i++) sum += c.values[from * 4 + i] * c.values[to * 4 + i];
    return 2 * Math.acos(Math.min(1, Math.abs(sum)));
  }
  for (let i = 0; i < 3; i++) sum += (c.values[from * 3 + i] - c.values[to * 3 + i]) ** 2;
  return Math.sqrt(sum);
};

/**
 * The loop closes because things repeat themselves: a sleeper that leaves the
 * rail is replaced by the next one, a gear that turns one tooth looks the same.
 * Between those two frames there is no way in between, so they are marked here
 * and `pose` lets the part go on as it was going instead.
 */
const findJumps = (channels: (Channel | null)[], frames: number) => {
  const jumps = new Uint8Array(frames);
  for (const c of channels) {
    if (!c?.moving) continue;
    const steps = Array.from({ length: frames }, (_, k) => stepSize(c, k, (k + 1) % frames));
    const usual = [...steps].sort((a, b) => a - b)[Math.floor(frames / 2)];
    steps.forEach((step, k) => {
      if (step > 0.25 && step > usual * 5) jumps[k] = 1;
    });
  }
  return jumps;
};

const out = [0, 0, 0, 0];

/** Value of a channel `a` of the way from frame `k` to the next one. */
const read = (c: Channel, k: number, a: number, frames: number, jump: boolean) => {
  const { values, size } = c;
  if (!c.moving) {
    for (let i = 0; i < size; i++) out[i] = values[i];
    return out;
  }
  // Over a jump: from the previous frame, one step further than this one.
  const from = jump ? ((k + frames - 1) % frames) * size : k * size;
  const to = jump ? k * size : ((k + 1) % frames) * size;
  const w = jump ? 1 + a : a;
  let same = 1;
  if (size === 4) {
    let dot = 0;
    for (let i = 0; i < 4; i++) dot += values[from + i] * values[to + i];
    if (dot < 0) same = -1;
  }
  for (let i = 0; i < size; i++) out[i] = values[from + i] + (same * values[to + i] - values[from + i]) * w;
  return out;
};

export const createPose = (
  baked: Baked,
  find: (name: string) => Object3D | undefined,
  lights: Light[],
  crowds: Crowd[],
) => {
  const { frames } = baked;
  const parts: Part[] = [];
  for (const [name, track] of Object.entries(baked.parts) as [string, Track][]) {
    const node = find(name);
    if (!node) continue;
    const p = channel(track.p, 3, 1000);
    const q = channel(track.q, 4, 10000);
    const s = channel(track.s, 3, 1000);
    parts.push({
      node,
      p,
      q,
      s,
      seen: track.v ? Uint8Array.from(track.v, Number) : null,
      jumps: findJumps([p, q], frames),
    });
  }

  return (t: number) => {
    const f = (((t % 1) + 1) % 1) * frames;
    const k = Math.floor(f) % frames;
    const a = f - Math.floor(f);
    const nearest = a < 0.5 ? k : (k + 1) % frames;

    for (const part of parts) {
      const { node, p, q, s, seen } = part;
      node.visible = !seen || seen[nearest] === 1;
      if (!node.visible) continue;
      const jump = part.jumps[k] === 1;
      if (p) {
        read(p, k, a, frames, jump);
        node.position.set(out[0], out[1], out[2]);
      }
      if (q) {
        read(q, k, a, frames, jump);
        node.quaternion.set(out[0], out[1], out[2], out[3]).normalize();
      }
      if (s) {
        read(s, k, a, frames, false);
        node.scale.set(out[0], out[1], out[2]);
      }
    }

    for (const { material, levels } of lights) {
      const next = levels[(k + 1) % frames];
      material.emissiveIntensity = levels[k] + (next - levels[k]) * a;
    }

    for (const { mesh, parts: copies } of crowds) {
      let count = 0;
      for (const { node, local } of copies) {
        if (!node.visible) continue;
        mesh.setMatrixAt(count, scratch(node, local));
        count += 1;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
};

const work = new Matrix4();
const scratch = (node: Object3D, local: Matrix4) => {
  node.updateMatrix();
  return work.multiplyMatrices(node.matrix, local);
};
