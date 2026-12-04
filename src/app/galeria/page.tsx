import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { STYLES, STYLE_IDS } from "../../styles";
import { SiteFooter } from "../_components/SiteFooter";
import { SiteHeader } from "../_components/SiteHeader";

export const metadata: Metadata = {
  title: "Galería de estilos",
  description:
    "Los estilos visuales de MotionForge: paleta, materiales, luz, postprocesado y carácter del movimiento. Cada uno se puede abrir en directo.",
};

const TONE = { aces: "ACES Filmic", agx: "AgX", neutral: "Neutral" } as const;

export default function Galeria() {
  return (
    <>
      <SiteHeader />
      <main className="px-[var(--mf-gutter)]">
        <div className="grid gap-8 py-16 lg:grid-cols-12 lg:py-24">
          <h1 className="m-0 font-display text-6xl leading-[0.9] font-extrabold uppercase lg:col-span-6 lg:text-8xl">
            Galería de estilos
          </h1>
          <p className="m-0 max-w-[36rem] text-lg leading-relaxed text-ash lg:col-span-5 lg:col-start-8 lg:self-end">
            Un estilo es un archivo de datos: paleta, materiales, luces, postprocesado y el
            carácter del movimiento. La escena y la timeline son las mismas; cambia cómo se ven y
            cómo se mueven. Elige uno en Remotion Studio o copia un archivo de{" "}
            <code className="font-mono text-base text-bone">src/styles</code> para crear el tuyo.
          </p>
        </div>

        {STYLE_IDS.map((id, i) => {
          const style = STYLES[id];
          const flip = i % 2 === 1;
          const specs = [
            ["Narrador sugerido", style.narradorSugerido],
            ["Curva de color", TONE[style.post.toneMapping]],
            ["Bloom", style.post.bloom.intensity.toFixed(2)],
            ["Desenfoque", style.post.dof.bokehScale.toFixed(1)],
            ["Grano", style.post.grain.toFixed(3)],
            ["Entrada", style.motion.reveal],
          ];

          return (
            <article
              key={id}
              aria-labelledby={`estilo-${id}`}
              className="grid gap-x-10 gap-y-8 border-t border-iron py-14 lg:grid-cols-12 lg:py-20"
            >
              <div className={`relative lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
                <Image
                  src={`/styles/${id}.jpg`}
                  alt={`Fotograma 16:9 del estilo ${style.nombre}`}
                  width={960}
                  height={540}
                  sizes="(min-width: 64rem) 56vw, 100vw"
                  priority={i === 0}
                  className="block h-auto w-full border border-iron"
                />
                {/* The reel version overlaps the corner: same scene, other format. */}
                <Image
                  src={`/styles/${id}-reel.jpg`}
                  alt={`Fotograma 9:16 del estilo ${style.nombre}`}
                  width={540}
                  height={960}
                  sizes="(min-width: 64rem) 13vw, 26vw"
                  className={`absolute -bottom-6 block h-auto w-[26%] border border-iron shadow-[0_18px_40px_rgb(0_0_0/0.55)] ${
                    flip ? "left-4 lg:-left-6" : "right-4 lg:-right-6"
                  }`}
                />
              </div>

              <div className={`pt-4 lg:col-span-5 lg:pt-0 ${flip ? "lg:order-1" : ""}`}>
                <p aria-hidden="true" className="m-0 font-mono text-sm text-ash tabular-nums">
                  {String(i + 1).padStart(2, "0")} / {String(STYLE_IDS.length).padStart(2, "0")}
                </p>
                <h2
                  id={`estilo-${id}`}
                  className="m-0 mt-2 font-display text-6xl leading-[0.9] font-extrabold uppercase lg:text-7xl"
                >
                  {style.nombre}
                </h2>
                <p className="m-0 mt-4 max-w-[30rem] text-lg leading-relaxed text-ash">
                  {style.descripcion}
                </p>

                <div className="mt-6 flex items-center gap-3">
                  {[style.palette.background, style.palette.accent, style.palette.text].map(
                    (color) => (
                      <span key={color} className="flex items-center gap-2 font-mono text-xs text-ash">
                        <span
                          aria-hidden="true"
                          className="block h-6 w-6 border border-ash/40"
                          style={{ background: color }}
                        />
                        {color}
                      </span>
                    ),
                  )}
                </div>

                <dl className="m-0 mt-6 grid max-w-[26rem] grid-cols-[auto_1fr] gap-x-6 font-mono text-sm">
                  {specs.map(([term, value]) => (
                    <div key={term} className="col-span-2 grid grid-cols-subgrid border-t border-iron py-2">
                      <dt className="text-ash">{term}</dt>
                      <dd className="m-0 text-right text-bone">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
                  <Link href={`/galeria/${id}`} className="mf-button">
                    Abrir en directo
                  </Link>
                  <Link href={`/galeria/${id}?ajustes=1`} className="mf-link">
                    Abrir con ajustes
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </main>
      <SiteFooter />
    </>
  );
}
