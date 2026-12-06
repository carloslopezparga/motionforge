"use client";

import { memo, useLayoutEffect, useRef, type ReactNode } from "react";
import { Color, Object3D, type InstancedMesh } from "three";

/**
 * A clock the timeline owns and the scene draws itself from: traffic, dust in
 * the air, a blinking beacon, the sparks of a burst. Whoever needs to follow
 * it subscribes; setting `time` tells them all.
 *
 * Nothing here advances by itself. The timeline tweens `time` (see `addClock`
 * in src/timelines/shared.ts), so second 3.2 always looks the same, in any
 * order and in every sub-frame of the motion blur.
 */
export type Clock = {
  time: number;
  /** Calls `listener` now and on every change. Returns how to stop. */
  subscribe: (listener: (time: number) => void) => () => void;
};

export const createClock = (rest = 0): Clock => {
  const listeners = new Set<(time: number) => void>();
  let current = rest;
  return {
    get time() {
      return current;
    },
    set time(next: number) {
      current = next;
      for (const listener of listeners) listener(next);
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(current);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/**
 * Where instance `index` is at `time`. Fill `object` (position, rotation,
 * scale; a scale of 0 hides it) and, for a field with `colored`, `color`.
 * It must depend on its arguments alone: seed any variety from `index`.
 */
export type Place = (index: number, time: number, object: Object3D, color: Color) => void;

type Props = {
  count: number;
  clock: Clock;
  place: Place;
  /** Each instance has its own colour (set in `place`). Above 1 it blooms. */
  colored?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Geometry and material, as children of the instanced mesh. */
  children: ReactNode;
};

const dummy = new Object3D();
const tint = new Color();

/**
 * Many copies of one small thing, each placed by a function of time: cars on
 * an avenue, motes in the air, drops, sparks. One draw call however many.
 */
export const Field = memo(function Field({
  count,
  clock,
  place,
  colored = false,
  castShadow = false,
  receiveShadow = false,
  children,
}: Props) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    return clock.subscribe((time) => {
      for (let index = 0; index < count; index++) {
        dummy.position.set(0, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        tint.setScalar(1);
        place(index, time, dummy, tint);
        dummy.updateMatrix();
        instanced.setMatrixAt(index, dummy.matrix);
        if (colored) instanced.setColorAt(index, tint);
      }
      instanced.instanceMatrix.needsUpdate = true;
      if (colored && instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    });
  }, [clock, count, place, colored]);

  return (
    <instancedMesh
      key={count}
      ref={mesh}
      args={[undefined, undefined, count]}
      frustumCulled={false}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      {children}
    </instancedMesh>
  );
});
