import { useCallback, useMemo, useRef } from "react";
import { patchLook, resolvePalette } from "../formats/palette";
import { PASOS_MAX, pasos as format, type Paso } from "../formats/pasos";
import { Pasos, type PasosParams } from "../scenes/Pasos";
import { PASOS_CUES, buildPasos, type PasosThree } from "../timelines/pasos";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import {
  ReelShell,
  ReelTitle,
  resolveAsset,
  useReelLayout,
} from "./lib/ReelShell";
import type { PasosProps } from "./schema";

/**
 * The "pasos" format as a video. One component, two framings:
 *   - tall (9:16 reel): the camera climbs beside the stair with each note on
 *     the wall to the left of its tread; at the end the title on top and the
 *     whole stair underneath;
 *   - wide (16:9): the same climb; at the end the text on the left and the
 *     stair rising on the right.
 * The camera works out its own shots for each (src/scenes/Pasos.tsx).
 */
export const PasosVideo: React.FC<PasosProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
  pasos,
  antetitulo,
}) => {
  const layout = useReelLayout();
  const { tall, k, duration } = layout;

  const palette = useMemo(
    () =>
      resolvePalette(
        { colorPrincipal, colorSecundario, fondo },
        format.colores,
      ),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  // The list arrives as a new array on every render: key it on its content.
  const stepsKey = JSON.stringify(pasos ?? []);
  const steps = useMemo(
    () => (JSON.parse(stepsKey) as Paso[]).slice(0, PASOS_MAX),
    [stepsKey],
  );
  const params = useMemo<PasosParams>(
    () => ({ count: steps.length }),
    [steps.length],
  );

  const three = useRef<PasosThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(PASOS_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildPasos(timeline, refs, { palette, look, cues, duration });
    },
    [palette, look, cues, duration],
  );
  const lead = (antetitulo ?? "").trim();

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, params, stepsKey, lead]}
      overlay={overlay}
      scene={
        <Pasos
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
      {/* One note per step, in the same order: the timeline pairs them up.
          They leave each tread to the left, over the wall. */}
      {steps.map((paso, index) => (
        <Callout
          key={`${index}-${paso.nombre}`}
          anchor={`paso-${index}`}
          text={paso.nombre}
          detail={paso.detalle?.trim() || undefined}
          side={-1}
          color={palette.text}
          accent={palette.highlight}
          backdrop={palette.background}
          k={k}
          reach={tall ? 70 : 110}
          climb={tall ? 70 : 60}
          width={tall ? 300 : 420}
        />
      ))}

      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 132 : 140}
        lead={
          lead ? (
            <p
              data-mf="antetitulo"
              style={{
                margin: 0,
                marginBottom: 22 * k,
                display: "flex",
                alignItems: "center",
                gap: 14 * k,
                fontFamily: "var(--font-mf-mono), monospace",
                fontSize: 26 * k,
                fontWeight: 600,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                color: palette.highlight,
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 40 * k,
                  height: Math.max(2, 3 * k),
                  background: palette.highlight,
                }}
              />
              {lead}
            </p>
          ) : undefined
        }
        style={{
          textShadow: `0 ${4 * k}px ${40 * k}px ${palette.background}, 0 0 ${8 * k}px ${palette.background}`,
        }}
      />
    </ReelShell>
  );
};
