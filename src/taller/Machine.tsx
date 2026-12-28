"use client";

import { createPortal, useLoader } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, type RefObject } from "react";
import {
  Color,
  FileLoader,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Anchor } from "../scenes/parts/Anchor";
import { createPose, type Crowd, type Light } from "./pose";
import type { Baked, Finish, Follow, MachineId } from "./types";

/**
 * Machine — one of the machines of public/taller, resting at the start of its
 * loop.
 *
 * Like every scene of the project it draws and does not move by itself: it
 * publishes a clock (`refs.current.t`, from 0 to 1) and the timeline tweens it
 * (src/taller/timeline.ts).
 */

/** What the timeline may tween. */
export type MachineClock = { t: number };

/** The finished machine, plain clay (with its shade or without it), or just its triangles. */
export type Skin = "acabado" | "arcilla" | "barro" | "malla";

/** From this many equal parts on, they are drawn in one go. */
const CROWD = 6;

type Props = {
  id: MachineId;
  skin: Skin;
  /** The moving parts here take the label `data-mf-anchor="follow-<n>"` with them. */
  follow: readonly Follow[];
  labels: RefObject<HTMLElement | null>;
  clock: RefObject<MachineClock | null>;
  /** Asks for a new frame: called whenever the clock moves. */
  onMove: () => void;
  onReady: () => void;
};

const makeFinish = (finish: Finish): MeshStandardMaterial => {
  const common = {
    color: new Color().setStyle(finish.color, SRGBColorSpace),
    roughness: finish.roughness,
    // Bare metal only shows what surrounds it, and here that is a dark room.
    metalness: (finish.metalness ?? 0) * 0.8,
  };
  const material = finish.clearcoat
    ? new MeshPhysicalMaterial({ ...common, clearcoat: finish.clearcoat, clearcoatRoughness: 0.18 })
    : new MeshStandardMaterial(common);
  if (finish.opacity !== undefined) {
    material.transparent = true;
    material.opacity = finish.opacity;
    material.depthWrite = false;
  }
  if (finish.emissive) {
    material.emissive.setStyle(finish.emissive, SRGBColorSpace);
    material.emissiveIntensity = Array.isArray(finish.glow) ? finish.glow[0] : (finish.glow ?? 1);
  }
  return material;
};

const isMesh = (object: Object3D): object is Mesh<BufferGeometry, Material> =>
  (object as Mesh).isMesh === true;

/** Takes the file apart into what the page needs: dressed, lit and with the crowds joined. */
const assemble = (source: Object3D, baked: Baked) => {
  const root = source.clone(true);
  const machine = root.getObjectByName("machine") ?? root;
  const finishes = new Map<string, MeshStandardMaterial>();
  const lights: Light[] = [];

  const dress = (mesh: Mesh<BufferGeometry, Material>) => {
    const name = mesh.material.name;
    const shaded = Boolean(mesh.geometry.getAttribute("color"));
    const key = `${name}${shaded ? "+ao" : ""}`;
    let material = finishes.get(key);
    if (!material) {
      const finish = baked.materials[name] ?? { color: "#cccccc", roughness: 0.5 };
      material = makeFinish(finish);
      material.name = name;
      material.vertexColors = shaded;
      finishes.set(key, material);
      if (Array.isArray(finish.glow)) lights.push({ material, levels: finish.glow });
    }
    mesh.material = material;
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
  };

  const meshes: Mesh<BufferGeometry, Material>[] = [];
  root.traverse((object) => {
    if (isMesh(object)) meshes.push(object);
  });
  meshes.forEach(dress);

  // Equal single parts that hang from the machine itself: a hundred beads, one draw.
  const families = new Map<string, Mesh<BufferGeometry, Material>[]>();
  for (const mesh of meshes) {
    const part = mesh.parent;
    if (!part?.name.startsWith("part") || part.parent !== machine || part.children.length !== 1) continue;
    const key = `${mesh.geometry.uuid}:${mesh.material.uuid}`;
    families.set(key, [...(families.get(key) ?? []), mesh]);
  }
  const crowds: Crowd[] = [];
  for (const family of families.values()) {
    if (family.length < CROWD) continue;
    const [first] = family;
    const crowd = new InstancedMesh(first.geometry, first.material, family.length);
    crowd.castShadow = first.castShadow;
    crowd.receiveShadow = true;
    crowd.frustumCulled = false;
    const parts = family.map((mesh) => {
      const node = mesh.parent as Object3D;
      mesh.updateMatrix();
      const local = new Matrix4().copy(mesh.matrix);
      node.remove(mesh);
      return { node, local };
    });
    machine.add(crowd);
    crowds.push({ mesh: crowd, parts });
  }

  const dressed: { mesh: Mesh<BufferGeometry, Material>; own: Material }[] = [];
  root.traverse((object) => {
    if (isMesh(object)) dressed.push({ mesh: object, own: object.material });
  });

  const nodes = new Map<string, Object3D>();
  root.traverse((object) => {
    if (object.name) nodes.set(object.name, object);
  });

  return {
    root,
    nodes,
    dressed,
    pose: createPose(baked, (name) => nodes.get(name), lights, crowds),
    dispose: () => {
      finishes.forEach((material) => material.dispose());
      crowds.forEach(({ mesh }) => mesh.dispose());
    },
  };
};

const clay = () => new MeshStandardMaterial({ color: "#cdc6bb", roughness: 0.9 });

const SPARE = {
  arcilla: clay,
  barro: clay,
  malla: () => new MeshBasicMaterial({ color: "#d9a441", wireframe: true, transparent: true, opacity: 0.32 }),
};

export const Machine = memo(function Machine({ id, skin, follow, labels, clock, onMove, onReady }: Props) {
  const file = useLoader(GLTFLoader, `/taller/${id}.glb`, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const shadow = useLoader(TextureLoader, `/taller/${id}-base.webp`);
  const baked = useLoader(FileLoader, `/taller/${id}.json`, (loader) => {
    loader.setResponseType("json");
  }) as unknown as Baked;
  const built = useMemo(() => assemble(file.scene, baked), [file, baked]);
  useEffect(() => () => built.dispose(), [built]);

  // The clock the timeline tweens. Setting it is what places every part.
  useLayoutEffect(() => {
    let now = 0;
    const place = (t: number) => {
      now = t;
      built.pose(t);
      onMove();
    };
    place(0);
    clock.current = {
      get t() {
        return now;
      },
      set t(next: number) {
        place(next);
      },
    };
    onReady();
    return () => {
      clock.current = null;
    };
  }, [built, clock, onMove, onReady]);

  // Another skin: the same geometry with one plain material for everything.
  useLayoutEffect(() => {
    if (skin === "acabado") {
      built.dressed.forEach(({ mesh, own }) => {
        mesh.material = own;
      });
      onMove();
      return;
    }
    const plain = SPARE[skin]();
    const shaded = plain.clone();
    shaded.vertexColors = skin === "arcilla";
    built.dressed.forEach(({ mesh }) => {
      mesh.material = mesh.geometry.getAttribute("color") ? shaded : plain;
    });
    onMove();
    return () => {
      plain.dispose();
      shaded.dispose();
    };
  }, [built, skin, onMove]);

  useLayoutEffect(() => onMove(), [follow, onMove]);

  const [x0, y0, x1, y1] = baked.base;
  return (
    <group>
      <primitive object={built.root} dispose={null} />
      {follow.map((target, i) => {
        const node = typeof target === "string" ? built.nodes.get(target) : undefined;
        const label = <Anchor name={`follow-${i}`} container={labels} />;
        return node ? createPortal(label, node) : null;
      })}
      {skin === "malla" || skin === "barro" ? null : (
        <mesh
          position={[(x0 + x1) / 2, 0.003, -(y0 + y1) / 2]}
          rotation-x={-Math.PI / 2}
          renderOrder={1}
        >
          <planeGeometry args={[x1 - x0, y1 - y0]} />
          <meshBasicMaterial color="#000000" alphaMap={shadow} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
});
