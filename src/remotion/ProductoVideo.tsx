import { useCallback, useMemo, useRef } from "react";
import { patchLook, resolvePalette } from "../formats/palette";
import { producto as format } from "../formats/producto";
import { Producto, type ProductoParams } from "../scenes/Producto";
import { PRODUCTO_CUES, buildProducto, type ProductoThree } from "../timelines/producto";
import { collectSceneDom, cuesFromVoice } from "../timelines/shared";
import { ReelShell, ReelTitle, resolveAsset, useReelLayout } from "./lib/ReelShell";
import type { ProductoProps } from "./schema";

/**
 * The "producto" format as a video. One component, two framings:
 *   - tall (9:16 reel): title on top, product underneath, captions above
 *     Instagram's interface;
 *   - wide (16:9): text on the left, product on the right.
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
  producto,
  nombre,
  eslogan,
  detalle,
  logo,
  pantalla,
}) => {
  const layout = useReelLayout();
  const { tall, duration } = layout;

  const palette = useMemo(
    () => resolvePalette({ colorPrincipal, colorSecundario, fondo }, format.colores),
    [colorPrincipal, colorSecundario, fondo],
  );
  const look = useMemo(() => patchLook(format.look, ajustes), [ajustes]);
  const params = useMemo<ProductoParams>(
    () => ({ producto, nombre, eslogan, detalle, logo, pantalla }),
    [producto, nombre, eslogan, detalle, logo, pantalla],
  );

  const three = useRef<ProductoThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFromVoice(PRODUCTO_CUES, voz?.cues), [voz]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildProducto(
        timeline,
        { three: three.current, dom: collectSceneDom(overlay.current) },
        { palette, look, cues, duration },
      );
    },
    [palette, look, cues, duration],
  );

  const placement = useMemo<[number, number]>(
    () => (tall ? [0, -0.15] : [0.44, -0.03]),
    [tall],
  );
  const fill = useMemo<[number, number]>(() => (tall ? [0.8, 0.42] : [0.36, 0.7]), [tall]);

  return (
    <ReelShell
      palette={palette}
      voz={voz}
      guias={guias}
      build={build}
      deps={[build, titulo, subtitulo, params]}
      overlay={overlay}
      scene={
        <Producto
          palette={palette}
          look={look}
          refs={three}
          placement={placement}
          fill={fill}
          quality="max"
          resolveAsset={resolveAsset}
          params={params}
        />
      }
    >
      <ReelTitle
        titulo={titulo}
        subtitulo={subtitulo}
        palette={palette}
        look={look}
        layout={layout}
        size={tall ? 132 : 140}
      />
    </ReelShell>
  );
};
