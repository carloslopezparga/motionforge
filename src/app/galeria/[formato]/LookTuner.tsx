"use client";

import { button, useControls } from "leva";
import { useEffect, useMemo, useRef } from "react";
import type { Colors, Look, LookPatch } from "../../../formats/types";

const EASES = [
  "expo.out",
  "power2.out",
  "power3.out",
  "power4.out",
  "back.out(1.6)",
  "elastic.out(1, 0.6)",
  "circ.out",
];

export type Tuned = { colors: Colors; ajustes: LookPatch };

/**
 * Live controls (leva) for the three colours of a video and for the look of
 * the format. Development aid: only downloaded with `?ajustes=1`.
 *
 * It never animates anything itself: it hands back props, the video
 * re-renders with them and its timeline is rebuilt with the new values.
 * «Copiar ajustes» copies exactly those props, ready for a script header,
 * a `--props` file or a message to Claude.
 */
export default function LookTuner({
  colors,
  look,
  onChange,
}: {
  colors: Colors;
  look: Look;
  onChange: (tuned: Tuned) => void;
}) {
  const latest = useRef<Tuned>({ colors, ajustes: {} });

  const color = useControls("Colores", {
    principal: colors.colorPrincipal,
    secundario: colors.colorSecundario,
    fondo: colors.fondo,
  });

  const light = useControls("Luz", {
    entorno: { value: look.lighting.environmentIntensity, min: 0, max: 3, step: 0.05 },
  });

  const post = useControls("Postprocesado", {
    bloom: { value: look.post.bloom.intensity, min: 0, max: 4, step: 0.05 },
    umbral: { value: look.post.bloom.threshold, min: 0, max: 2, step: 0.05 },
    radio: { value: look.post.bloom.radius, min: 0, max: 1, step: 0.01 },
    desenfoque: { value: look.post.dof.bokehScale, min: 0, max: 10, step: 0.1 },
    foco: { value: look.post.dof.focusRange, min: 0.2, max: 8, step: 0.1 },
    grano: { value: look.post.grain, min: 0, max: 0.12, step: 0.005 },
    vineta: { value: look.post.vignette?.darkness ?? 0, min: 0, max: 1, step: 0.02 },
  });

  const motion = useControls("Movimiento", {
    entrada: { value: look.motion.reveal, options: EASES },
    escalonado: { value: look.motion.stagger, min: 0, max: 0.3, step: 0.005 },
  });

  useControls({
    "Copiar ajustes": button(() => {
      const { colors: current, ajustes } = latest.current;
      void navigator.clipboard.writeText(JSON.stringify({ ...current, ajustes }, null, 2));
    }),
  });

  // leva returns fresh objects on every render: compare by value.
  const key = JSON.stringify([color, light, post, motion]);
  const tuned = useMemo<Tuned>(
    () => ({
      colors: {
        colorPrincipal: color.principal,
        colorSecundario: color.secundario,
        fondo: color.fondo,
      },
      ajustes: {
        lighting: { environmentIntensity: light.entorno },
        post: {
          bloom: { intensity: post.bloom, threshold: post.umbral, radius: post.radio },
          dof: { bokehScale: post.desenfoque, focusRange: post.foco },
          grain: post.grano,
          vignette:
            post.vineta > 0
              ? { offset: look.post.vignette?.offset ?? 0.28, darkness: post.vineta }
              : null,
        },
        motion: { reveal: motion.entrada, stagger: motion.escalonado },
      },
    }),
    // `key` stands for the four control groups (leva returns fresh objects).
    [key, look],
  );

  useEffect(() => {
    latest.current = tuned;
    onChange(tuned);
  }, [tuned, onChange]);

  return null;
}
