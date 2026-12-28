import { useCallback, useMemo, useRef } from "react";
import { boceto as format } from "../formats/boceto";
import { patchLook, resolvePalette } from "../formats/palette";
import { Boceto, type BocetoParams } from "../scenes/Boceto";
import { BOCETO_CUES, buildBoceto, type BocetoThree } from "../timelines/boceto";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { BocetoProps } from "./schema";

/** What the note next to the drawing says of the sizes. */
const SIZES = {
  es: { both: "alto × ancho", height: "de alto", width: "de ancho" },
  en: { both: "height × width", height: "tall", width: "wide" },
} satisfies Record<BocetoProps["idioma"], unknown>;

/**
 * The "boceto" format as a video. One component, two framings:
 *   - tall (9:16 reel): the sheet fills the frame while it is drawn; at the
 *     end the title on top and the object underneath;
 *   - wide (16:9): the sheet in the middle of the desk; at the end the text
 *     on the left and the object on the right.
 * The camera works out its own shots for each (src/scenes/Boceto.tsx).
 */
export const BocetoVideo: React.FC<BocetoProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
  objeto,
  acabado,
  alto,
  ancho,
  plano,
  idioma,
}) => {
  const words = SIZES[idioma];
  const layout = useReelLayout();
  const { tall, k, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  const params = useMemo<BocetoParams>(
    () => ({ objeto, acabado, alto, ancho, plano }),
    [objeto, acabado, alto, ancho, plano],
  );

  const medidas = useMemo(() => {
    const sizes = [alto.trim(), ancho.trim()];
    return {
      text: sizes.filter(Boolean).join(" × "),
      detail: sizes[0] && sizes[1] ? words.both : sizes[0] ? words.height : words.width,
    };
  }, [alto, ancho, words]);

  const three = useRef<BocetoThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(BOCETO_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildBoceto(timeline, refs, { palette, look, cues, duration });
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
        <Boceto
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
      {/* The measurements written on the drawing, read again on the object. */}
      {medidas.text ? (
        <Callout
          anchor="medidas"
          text={medidas.text}
          detail={medidas.detail}
          side={1}
          color={palette.text}
          accent={palette.highlight}
          backdrop={palette.background}
          k={k}
          reach={tall ? 48 : 90}
          climb={tall ? 26 : 30}
          width={tall ? 300 : 420}
        />
      ) : null}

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
