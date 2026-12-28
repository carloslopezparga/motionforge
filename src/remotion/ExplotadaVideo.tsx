import { useCallback, useMemo, useRef } from "react";
import { CAPAS_MAX, explotada as format, type Capa } from "../formats/explotada";
import { patchLook, resolvePalette } from "../formats/palette";
import { Explotada, type ExplotadaParams } from "../scenes/Explotada";
import { EXPLOTADA_CUES, buildExplotada, type ExplotadaThree } from "../timelines/explotada";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { ExplotadaProps } from "./schema";

/**
 * The "explotada" format as a video. One component, two framings:
 *   - tall (9:16 reel): the stack on the left, its notes on the right; at the
 *     end the title on top and the device underneath;
 *   - wide (16:9): the stack left of centre with its notes beside it; at the
 *     end the text on the left and the device on the right.
 * The camera works out its own shots for each (src/scenes/Explotada.tsx).
 */
export const ExplotadaVideo: React.FC<ExplotadaProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
  capas,
  marca,
  idioma,
}) => {
  const layout = useReelLayout();
  const { tall, k, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  // The list arrives as a new array on every render: key it on its content.
  const layersKey = JSON.stringify(capas ?? []);
  const params = useMemo<ExplotadaParams>(
    () => ({ capas: (JSON.parse(layersKey) as Capa[]).slice(0, CAPAS_MAX), marca, idioma }),
    [layersKey, marca, idioma],
  );

  const three = useRef<ExplotadaThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(EXPLOTADA_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildExplotada(timeline, refs, { palette, look, cues, duration });
    },
    [palette, look, cues, duration],
  );

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, params]}
      overlay={overlay}
      scene={
        <Explotada
          palette={palette}
          look={look}
          refs={three}
          quality="max"
          resolveAsset={resolveAsset}
          anchors={overlay}
          params={params}
        />
      }
    >
      {/* One note per layer, in the same order: the timeline pairs them up. */}
      {params.capas.map((capa, index) => (
        <Callout
          key={`${index}-${capa.nombre}`}
          anchor={`capa-${index}`}
          text={capa.nombre}
          detail={capa.detalle?.trim() || undefined}
          side={1}
          color={palette.text}
          accent={palette.highlight}
          backdrop={palette.background}
          k={k}
          reach={tall ? 44 : 84}
          climb={tall ? 20 : 26}
          width={tall ? 250 : 430}
        />
      ))}

      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 132 : 140}
        style={{
          textShadow: `0 ${4 * k}px ${40 * k}px ${palette.background}, 0 0 ${8 * k}px ${palette.background}`,
        }}
      />
    </ReelShell>
  );
};
