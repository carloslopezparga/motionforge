import { useCallback, useMemo, useRef } from "react";
import { maqueta as format } from "../formats/maqueta";
import { patchLook, resolvePalette } from "../formats/palette";
import { Maqueta, type MaquetaParams } from "../scenes/Maqueta";
import { MAQUETA_CUES, buildMaqueta, type MaquetaThree } from "../timelines/maqueta";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { MaquetaProps } from "./schema";

/**
 * The "maqueta" format as a video. One component, two framings:
 *   - tall (9:16 reel): the camera comes down in front of the shop; at the
 *     end the title on top and the shop underneath;
 *   - wide (16:9): at the end the text on the left, over the side street,
 *     and the shop on the right.
 * The camera works out its own shots for each (src/scenes/Maqueta.tsx).
 */
export const MaquetaVideo: React.FC<MaquetaProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
  rotulo,
  local,
  lluvia,
  antetitulo,
  direccion,
  horario,
}) => {
  const layout = useReelLayout();
  const { tall, k, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  const params = useMemo<MaquetaParams>(() => ({ rotulo, local, lluvia }), [rotulo, local, lluvia]);

  const three = useRef<MaquetaThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(MAQUETA_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildMaqueta(timeline, refs, { palette, look, cues, duration });
    },
    [palette, look, cues, duration],
  );

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, params, antetitulo, direccion, horario]}
      overlay={overlay}
      scene={
        <Maqueta
          palette={palette}
          look={look}
          refs={three}
          quality="max"
          resolveAsset={resolveAsset}
          params={params}
          anchors={overlay}
        />
      }
    >
      {direccion.trim() ? (
        <Callout
          anchor="direccion"
          text={direccion.trim()}
          detail={horario.trim() || undefined}
          // Wide: out to the left, over the side street. Tall: the shop fills
          // the width, so the line climbs past the sign and the text sits
          // over it, against the dark of the blocks behind.
          side={tall ? 1 : -1}
          color={palette.text}
          accent={palette.highlight}
          backdrop={palette.background}
          k={k}
          reach={tall ? 30 : 96}
          climb={tall ? 290 : 70}
          width={tall ? 420 : 460}
        />
      ) : null}
      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 132 : 140}
        lead={
          antetitulo.trim() ? (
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
              <span aria-hidden style={{ width: 40 * k, height: Math.max(2, 3 * k), background: palette.highlight }} />
              {antetitulo.trim()}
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
