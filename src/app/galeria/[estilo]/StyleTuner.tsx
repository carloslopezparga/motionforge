"use client";

import { button, useControls } from "leva";
import { useEffect, useMemo, useRef } from "react";
import type { SceneStyle } from "../../../styles/types";

const EASES = [
  "expo.out",
  "power2.out",
  "power3.out",
  "power4.out",
  "back.out(1.6)",
  "elastic.out(1, 0.6)",
  "circ.out",
];

/**
 * Live controls for a style (leva). Development aid only: nothing here ships
 * to visitors unless they open /galeria/<estilo>?ajustes=1.
 *
 * It never animates anything itself: it produces a new style object, the
 * scene re-reads it and the timeline is rebuilt with the new values.
 */
export default function StyleTuner({
  base,
  onChange,
}: {
  base: SceneStyle;
  onChange: (style: SceneStyle) => void;
}) {
  const latest = useRef(base);

  const color = useControls("Color", {
    acento: base.palette.accent,
    fondo: base.palette.background,
  });

  const material = useControls("Material", {
    nucleoReposo: { value: base.material.core.emissiveRest, min: 0, max: 4, step: 0.05 },
    nucleoPico: { value: base.material.core.emissivePeak, min: 0, max: 10, step: 0.1 },
    rugosidad: { value: base.material.core.roughness, min: 0, max: 1, step: 0.01 },
    luzInterior: { value: base.material.innerLight, min: 0, max: 60, step: 1 },
    chispas: { value: base.material.sparks.intensity, min: 0, max: 12, step: 0.1 },
    entorno: { value: base.lighting.environmentIntensity, min: 0, max: 3, step: 0.05 },
  });

  const post = useControls("Postprocesado", {
    bloom: { value: base.post.bloom.intensity, min: 0, max: 4, step: 0.05 },
    umbral: { value: base.post.bloom.threshold, min: 0, max: 2, step: 0.05 },
    radio: { value: base.post.bloom.radius, min: 0, max: 1, step: 0.01 },
    desenfoque: { value: base.post.dof.bokehScale, min: 0, max: 10, step: 0.1 },
    foco: { value: base.post.dof.focusRange, min: 0.2, max: 8, step: 0.1 },
    grano: { value: base.post.grain, min: 0, max: 0.2, step: 0.005 },
  });

  const motion = useControls("Movimiento", {
    entrada: { value: base.motion.reveal, options: EASES },
    escalonado: { value: base.motion.stagger, min: 0, max: 0.3, step: 0.005 },
    golpeBloom: { value: base.motion.bloomHit, min: 1, max: 6, step: 0.1 },
    vueltas: { value: base.motion.turns, min: 0, max: 3, step: 0.05 },
  });

  useControls({
    "Copiar ajustes": button(() => {
      void navigator.clipboard.writeText(JSON.stringify(latest.current, null, 2));
    }),
  });

  // leva returns fresh objects on every render: compare by value.
  const key = JSON.stringify([color, material, post, motion]);
  const tuned = useMemo<SceneStyle>(
    () => ({
      ...base,
      palette: { ...base.palette, accent: color.acento, background: color.fondo },
      material: {
        ...base.material,
        core: {
          ...base.material.core,
          emissiveRest: material.nucleoReposo,
          emissivePeak: material.nucleoPico,
          roughness: material.rugosidad,
        },
        sparks: { ...base.material.sparks, intensity: material.chispas },
        innerLight: material.luzInterior,
      },
      lighting: { ...base.lighting, environmentIntensity: material.entorno },
      post: {
        ...base.post,
        bloom: {
          ...base.post.bloom,
          intensity: post.bloom,
          threshold: post.umbral,
          radius: post.radio,
        },
        dof: { bokehScale: post.desenfoque, focusRange: post.foco },
        grain: post.grano,
      },
      motion: {
        ...base.motion,
        reveal: motion.entrada,
        stagger: motion.escalonado,
        bloomHit: motion.golpeBloom,
        turns: motion.vueltas,
      },
    }),
    // `key` stands for the four control groups (leva returns fresh objects).
    [base, key],
  );

  useEffect(() => {
    latest.current = tuned;
    onChange(tuned);
  }, [tuned, onChange]);

  return null;
}
