import fs from "node:fs";
import path from "node:path";
import type { Baked, BakedHead, Lang, MachineId } from "./types";

/**
 * Reads the files of a machine when the page is built (server only): what the
 * viewer needs before downloading anything, and the figures shown under it.
 */

type Gltf = {
  nodes: { mesh?: number }[];
  meshes: { primitives: { indices: number }[] }[];
  accessors: { count: number }[];
};

const folder = path.join(process.cwd(), "public", "taller");

/** Triangles on screen: a mesh used by a hundred parts counts a hundred times. */
const countTriangles = (glb: Buffer) => {
  const length = glb.readUInt32LE(12);
  const { nodes, meshes, accessors } = JSON.parse(
    glb.subarray(20, 20 + length).toString("utf8"),
  ) as Gltf;
  const perMesh = meshes.map(({ primitives }) =>
    primitives.reduce((sum, { indices }) => sum + accessors[indices].count / 3, 0),
  );
  return nodes.reduce((sum, { mesh }) => sum + (mesh === undefined ? 0 : perMesh[mesh]), 0);
};

export const readMachine = (id: MachineId, lang: Lang) => {
  const glb = fs.readFileSync(path.join(folder, `${id}.glb`));
  const raw = fs.readFileSync(path.join(folder, `${id}.json`), "utf8");
  const { frames, seconds, view, base, parts } = JSON.parse(raw) as BakedHead & {
    parts: Record<string, unknown>;
  };
  const head: BakedHead = { frames, seconds, view, base };
  const locale = lang === "es" ? "es-ES" : "en-GB";
  const facts = {
    triangles: Math.round(countTriangles(glb)).toLocaleString(locale, { useGrouping: "always" }),
    moving: Object.keys(parts).length,
    kb: Math.round((glb.length + raw.length) / 1000).toLocaleString(locale),
  };
  return { head, facts };
};

/** Some finishes of a machine, to paint their samples. */
export const readFinishes = (id: MachineId, names: string[]) => {
  const { materials } = JSON.parse(fs.readFileSync(path.join(folder, `${id}.json`), "utf8")) as Baked;
  return names.map((name) => {
    const { color, roughness, metalness } = materials[name];
    return { name, color, roughness, metal: (metalness ?? 0) > 0.5 };
  });
};
