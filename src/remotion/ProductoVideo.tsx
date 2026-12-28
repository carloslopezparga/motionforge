import { useCallback, useMemo, useRef } from "react";
import { patchLook, resolvePalette } from "../formats/palette";
import { PRODUCTO_NOTAS, producto as format } from "../formats/producto";
import { Producto, type ProductoParams } from "../scenes/Producto";
import { PRODUCTO_CUES, buildProducto, type ProductoThree } from "../timelines/producto";
import { collectSceneDom, cuesFrom } from "../timelines/shared";
import { Callout } from "./lib/Callout";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { ProductoProps } from "./schema";

/**
 * The "producto" format as a video. One component, two framings:
 *   - tall (9:16 reel): title on top, product underneath, captions above
 *     Instagram's interface;
 *   - wide (16:9): text on the left, product on the right.
 * The camera works out its own shots for each (src/scenes/Producto.tsx).
 */
export const ProductoVideo: React.FC<ProductoProps> = ({
  titulo,
  subtitulo,
  colorPrincipal,
  colorSecundario,
  fondo,
  guias,
  voz,
  ajustes,
  golpes,
  producto,
  nombre,
  eslogan,
  detalle,
  logo,
  pantalla,
  notas,
  idioma,
}) => {
  const layout = useReelLayout();
  const { tall, k, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  const params = useMemo<ProductoParams>(
    () => ({ producto, nombre, eslogan, detalle, logo, pantalla, idioma }),
    [producto, nombre, eslogan, detalle, logo, pantalla, idioma],
  );
  // The list arrives as a new array on every render: key it on its content.
  const notesKey = JSON.stringify(notas ?? []);
  const notes = useMemo(
    () =>
      (JSON.parse(notesKey) as string[])
        .map((note) => note.trim())
        .filter(Boolean)
        .slice(0, PRODUCTO_NOTAS),
    [notesKey],
  );

  const three = useRef<ProductoThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFrom(PRODUCTO_CUES, voz, golpes), [voz, golpes]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      const refs = { three: three.current, dom: collectSceneDom(overlay.current) };
      // What it moves, by name: see TIMELINE_EVENT.
      timeline.data = refs;
      buildProducto(timeline, refs, { palette, look, cues, duration });
    },
    [palette, look, cues, duration],
  );

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, params, notesKey]}
      overlay={overlay}
      scene={
        <Producto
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
      {/* Always two, so the timeline knows which is which: an empty one is not drawn. */}
      {[0, 1].map((index) =>
        notes[index] ? (
          <Callout
            key={index}
            anchor={`nota-${index}`}
            text={notes[index]}
            // The close-up leaves the product on the left; at the end the free
            // side is the left in a reel (Instagram's buttons are on the right).
            side={index === 0 ? 1 : tall ? -1 : 1}
            color={palette.text}
            accent={palette.highlight}
            backdrop={palette.background}
            k={k}
            reach={index === 0 ? (tall ? 40 : 150) : tall ? 36 : 84}
            climb={index === 0 ? 104 : tall ? 40 : 64}
            // The last note sits between the product and the right edge: in
            // both shapes it wraps instead of running out of the frame.
            width={index === 0 ? (tall ? 300 : 420) : 230}
          />
        ) : (
          <div key={index} data-mf="callout" style={{ display: "none" }} />
        ),
      )}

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
