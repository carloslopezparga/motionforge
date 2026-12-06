import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { datos as format, formatCompact, formatNumber, resolveDatos } from "../formats/datos";
import { patchLook, resolvePalette } from "../formats/palette";
import { Datos, type DatosParams } from "../scenes/Datos";
import { DATOS_CUES, buildDatos, type DatosThree, type DatosTimelineParams } from "../timelines/datos";
import { collectSceneDom, cuesFromVoice } from "../timelines/shared";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { DatosProps } from "./schema";

/** Each label is moved by an <Anchor> of the scene; its content hangs from that point. */
const PIN: CSSProperties = { position: "absolute", left: 0, top: 0, width: 0, height: 0 };

/** Size of the figures over the towers (px of a 1080 px frame), by how many towers share the row. */
const LABEL_SIZE = [34, 34, 34, 34, 34, 32, 29, 26, 23];

/**
 * The "datos" format as a video. One component, two framings:
 *   - tall (9:16 reel): counter and title on top, the city underneath;
 *   - wide (16:9): counter and title on the left, the city on the right.
 *
 * All the text is DOM: the counter sits above the title, and the labels of
 * the towers are pinned to them by the scene.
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
}) => {
  const layout = useReelLayout();
  const { tall, k, duration, width, safe } = layout;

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

  const params = useMemo<DatosParams>(
    () => ({
      datos: data.values,
      contador,
      closeUp: tall
        ? { zoom: 2.2, width: 0.82, height: 0.4, lift: 0.18 }
        : { zoom: 2, width: 0.46, height: 0.62, lift: 0.16 },
    }),
    [data, contador, tall],
  );

  const timelineParams = useMemo<DatosTimelineParams>(
    () => ({
      values: data.values,
      highlighted: data.highlighted,
      steps: data.steps,
      format: (value) => formatNumber(value, data.decimals),
      formatLabel: (value) => formatCompact(value, data.decimals),
    }),
    [data],
  );

  const three = useRef<DatosThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFromVoice(DATOS_CUES, voz?.cues), [voz]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildDatos(
        timeline,
        { three: three.current, dom: collectSceneDom(overlay.current) },
        { palette, look, cues, duration, params: timelineParams },
      );
    },
    [palette, look, cues, duration, timelineParams],
  );

  const placement = useMemo<[number, number]>(() => (tall ? [0, -0.11] : [0.44, -0.08]), [tall]);
  const fill = useMemo<[number, number]>(() => (tall ? [0.78, 0.26] : [0.4, 0.5]), [tall]);

  // --- Counter -------------------------------------------------------------------
  const unit = unidad.trim();
  // A symbol (%, €, k) reads as part of the figure; a word is its caption.
  const symbol = unit.length > 0 && unit.length <= 2;
  const total = formatNumber(data.steps[data.steps.length - 1] ?? 0, data.decimals);
  const room = tall ? width - safe.left - safe.right : 820 * k;
  // Widths in em of the display face, on the generous side.
  const ems = total.length * 0.5 + (symbol ? 0.1 + unit.length * 0.42 : unit ? 0.14 + unit.length * 0.19 : 0);
  const counterSize = Math.min((tall ? 190 : 216) * k, room / Math.max(1, ems));

  // --- Tower labels --------------------------------------------------------------
  const longest = Math.max(...data.values.map((value) => formatCompact(value, data.decimals).length));
  const valueSize = LABEL_SIZE[data.values.length] * Math.min(1, 6 / longest) * k;
  const halo = `0 0 ${6 * k}px ${palette.background}, 0 0 ${2 * k}px ${palette.background}`;

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, unit, labels]}
      overlay={overlay}
      scene={
        <Datos
          palette={palette}
          look={look}
          refs={three}
          placement={placement}
          fill={fill}
          quality="max"
          resolveAsset={resolveAsset}
          anchors={overlay}
          params={params}
        />
      }
    >
      {data.values.map((value, index) => (
        <div key={`top-${index}`} data-mf-anchor={`top-${index}`} style={PIN}>
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              transform: "translateX(-50%)",
              whiteSpace: "nowrap",
            }}
          >
            <div
              data-mf="tower-top"
              style={{
                fontFamily: "var(--font-mf-sans), sans-serif",
                fontSize: valueSize * (data.highlighted[index] ? 1.14 : 1),
                fontWeight: 600,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
                color: data.highlighted[index] ? palette.highlight : palette.text,
                textShadow: halo,
              }}
            >
              <span data-mf="tower-value">{formatCompact(value, data.decimals)}</span>
            </div>
          </div>
        </div>
      ))}

      {labels.map((label, index) =>
        label ? (
          <div key={`base-${index}`} data-mf-anchor={`base-${index}`} style={PIN}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                transform: "translateX(-50%)",
                whiteSpace: "nowrap",
              }}
            >
              <div
                data-mf="tower-base"
                style={{
                  fontFamily: "var(--font-mf-mono), monospace",
                  fontSize: Math.min(24 * k, valueSize * 0.82),
                  lineHeight: 1,
                  textTransform: "uppercase",
                  color: palette.textMuted,
                  textShadow: halo,
                }}
              >
                {label}
              </div>
            </div>
          </div>
        ) : (
          // Keeps the labels in step with their towers when one has no text.
          <div key={`base-${index}`} data-mf="tower-base" hidden />
        ),
      )}

      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 112 : 124}
        lead={
          <p
            data-mf="counter"
            style={{
              margin: 0,
              marginBottom: 18 * k,
              fontFamily: "var(--font-mf-display), sans-serif",
              fontSize: counterSize,
              fontWeight: 800,
              lineHeight: 0.86,
              letterSpacing: "-0.01em",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
              color: palette.highlight,
            }}
          >
            <span data-mf="counter-value">{total}</span>
            {unit ? (
              <span
                style={
                  symbol
                    ? { fontSize: "0.62em", marginLeft: "0.08em" }
                    : {
                        fontSize: "0.3em",
                        marginLeft: "0.42em",
                        fontWeight: 700,
                        letterSpacing: "0.02em",
                        textTransform: "uppercase",
                        color: palette.text,
                      }
                }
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
