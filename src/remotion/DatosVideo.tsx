import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { datos as format, formatCompact, formatNumber, resolveDatos } from "../formats/datos";
import { patchLook, resolvePalette } from "../formats/palette";
import { Datos, type DatosParams } from "../scenes/Datos";
import { DATOS_CUES, buildDatos, type DatosThree, type DatosTimelineParams } from "../timelines/datos";
import { collectSceneDom, cuesFromVoice } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { DatosProps } from "./schema";

/** Each label is moved by an <Anchor> of the scene; its content hangs from that point. */
const PIN: CSSProperties = { position: "absolute", left: 0, top: 0, width: 0, height: 0 };

/** Size of the figures over the towers (px of a 1080 px frame), by how many towers share the row. */
const LABEL_SIZE = [46, 46, 46, 46, 44, 42, 38, 34, 30];

/**
 * The "datos" format as a video. One component, two framings:
 *   - tall (9:16 reel): counter and title on top, the avenue underneath;
 *   - wide (16:9): counter and title on the left, the row of towers on the right.
 *
 * All the text is DOM: the figure over each tower and the note next to the
 * highlighted one are pinned to the scene; the counter sits above the title.
 */
export const DatosVideo: React.FC<DatosProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  datos,
  etiquetas,
  unidad,
  contador,
  nota,
  idioma,
}) => {
  const layout = useReelLayout();
  const { tall, k, duration, safe } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);

  // Lists are compared by content: a new array with the same numbers must not
  // rebuild the city or the timeline.
  const dataKey = JSON.stringify([datos, contador]);
  const data = useMemo(() => resolveDatos(datos, contador), [dataKey]);
  const labelsKey = JSON.stringify(etiquetas);
  const labels = useMemo(
    () => data.values.map((_, index) => String(etiquetas[index] ?? "").trim()),
    [data, labelsKey],
  );

  const params = useMemo<DatosParams>(() => ({ datos: data.values, contador }), [data, contador]);

  const timelineParams = useMemo<DatosTimelineParams>(
    () => ({
      values: data.values,
      highlighted: data.highlighted,
      steps: data.steps,
      format: (value) => formatNumber(value, data.decimals, idioma),
      formatLabel: (value) => formatCompact(value, data.decimals, idioma),
    }),
    [data, idioma],
  );

  const three = useRef<DatosThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFromVoice(DATOS_CUES, voz?.cues), [voz]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildDatos(timeline, refs, { palette, look, cues, duration, params: timelineParams });
    },
    [palette, look, cues, duration, timelineParams],
  );

  const unit = unidad.trim();
  // A symbol (%, €, k) reads as part of the figure; a word is its caption.
  const symbol = unit.length > 0 && unit.length <= 2;
  const total = formatNumber(data.steps[data.steps.length - 1] ?? 0, data.decimals, idioma);
  const note = nota.trim();
  // The note leaves the tower towards the rest of the row, where there is room.
  const side = data.hero >= (data.values.length - 1) / 2 ? -1 : 1;

  // --- Tower labels --------------------------------------------------------------
  const longest = Math.max(...data.values.map((value) => formatCompact(value, data.decimals, idioma).length));
  const valueSize = LABEL_SIZE[data.values.length] * Math.min(1, 6 / longest) * (tall ? 0.86 : 1) * k;
  // Text over a picture: a soft dark halo, never a box.
  const halo = `0 ${2 * k}px ${14 * k}px ${palette.background}, 0 0 ${4 * k}px ${palette.background}`;

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, unit, labels, note, side]}
      overlay={overlay}
      scene={
        <Datos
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
      {data.values.map((value, index) => {
        const highlighted = data.highlighted[index];
        const size = valueSize * (highlighted && contador !== "total" ? 1.5 : 1);
        return (
          <div key={`top-${index}`} data-mf-anchor={`top-${index}`} style={PIN}>
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                transform: "translateX(-50%)",
                whiteSpace: "nowrap",
                textAlign: "center",
              }}
            >
              <div data-mf="tower-top" style={{ textShadow: halo }}>
                <div
                  style={{
                    fontFamily: "var(--font-mf-display), sans-serif",
                    fontSize: size,
                    fontWeight: 800,
                    lineHeight: 1,
                    letterSpacing: "-0.01em",
                    fontVariantNumeric: "tabular-nums",
                    color: palette.text,
                  }}
                >
                  <span data-mf="tower-value">{formatCompact(value, data.decimals, idioma)}</span>
                </div>
                {labels[index] ? (
                  <div
                    style={{
                      marginTop: 7 * k,
                      fontFamily: "var(--font-mf-mono), monospace",
                      fontSize: Math.max(17 * k, valueSize * 0.46),
                      lineHeight: 1,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      color: highlighted ? palette.highlight : palette.textMuted,
                    }}
                  >
                    {labels[index]}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}

      {note ? (
        <Callout
          anchor="note"
          text={note}
          side={side}
          color={palette.text}
          accent={palette.highlight}
          backdrop={palette.background}
          k={k}
          reach={tall ? 70 : 170}
          climb={tall ? 86 : 64}
          width={tall ? 330 : 460}
        />
      ) : null}

      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 112 : 116}
        style={{
          textShadow: `0 ${4 * k}px ${40 * k}px ${palette.background}, 0 0 ${8 * k}px ${palette.background}`,
          // In 16:9 the block hangs from the top, over the sky: the counter is
          // there from the first second and the title lands under it.
          ...(tall ? null : { justifyContent: "flex-start", paddingTop: safe.top + 56 * k }),
        }}
        lead={
          <p
            data-mf="counter"
            style={{
              margin: 0,
              marginBottom: 20 * k,
              display: "flex",
              alignItems: "baseline",
              gap: 14 * k,
              whiteSpace: "nowrap",
              color: palette.highlight,
            }}
          >
            <span
              aria-hidden
              style={{
                alignSelf: "center",
                width: 40 * k,
                height: Math.max(2, 3 * k),
                background: palette.highlight,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-mf-display), sans-serif",
                fontSize: 58 * k,
                fontWeight: 800,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span data-mf="counter-value">{total}</span>
              {symbol ? <span style={{ marginLeft: "0.06em" }}>{unit}</span> : null}
            </span>
            {unit && !symbol ? (
              <span
                style={{
                  fontFamily: "var(--font-mf-mono), monospace",
                  fontSize: 26 * k,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: palette.text,
                }}
              >
                {unit}
              </span>
            ) : null}
          </p>
        }
      />
    </ReelShell>
  );
};
