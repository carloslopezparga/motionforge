import { useCallback, useMemo, useRef } from "react";
import { patchLook, resolvePalette } from "../formats/palette";
import { revelado } from "../formats/revelado";
import { ObjectReveal } from "../scenes/ObjectReveal";
import {
  OBJECT_REVEAL_CUES,
  buildObjectReveal,
  type ObjectRevealThree,
} from "../timelines/objectReveal";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { ReveladoProps } from "./schema";

/**
 * The "revelado" format as a video. One component, two framings:
 *   - tall (9:16 reel): title on top, object in the middle, captions above
 *     Instagram's interface;
 *   - wide (16:9): text on the left, object on the right.
 */
export const ObjectRevealVideo: React.FC<ReveladoProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
}) => {
  const layout = useReelLayout();
  const { tall, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, revelado.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(revelado.look, ajustes), [ajustes]);

  const three = useRef<ObjectRevealThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(OBJECT_REVEAL_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildObjectReveal(timeline, refs, { palette, look, cues, duration });
    },
    [palette, look, cues, duration],
  );

  const placement = useMemo<[number, number]>(
    () => (tall ? [0, -0.06] : [0.43, 0.02]),
    [tall],
  );
  const fill = useMemo<[number, number]>(() => (tall ? [0.62, 0.36] : [0.36, 0.62]), [tall]);

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo]}
      overlay={overlay}
      scene={
        <ObjectReveal
          palette={palette}
          look={look}
          refs={three}
          placement={placement}
          fill={fill}
          quality="max"
          resolveAsset={resolveAsset}
        />
      }
    >
      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
      />
    </ReelShell>
  );
};
