import type { Metadata } from "next";
import { FORMATS, FORMAT_IDS } from "../../formats";
import { buildPrompt } from "../../formats/prompt";
import { allPlantillas } from "../../lib/plantillas";
import { SiteFooter } from "../_components/SiteFooter";
import { SiteHeader } from "../_components/SiteHeader";
import { FormatCard } from "./FormatCard";

export const metadata: Metadata = {
  title: "Galería de formatos",
  description:
    "Los formatos de vídeo de MotionForge: cada uno es una escena 3D distinta, con su objeto, su cámara y su animación. Elige uno y copia el prompt para pedir un reel.",
};

export default function Galeria() {
  const plantillas = allPlantillas();
  return (
    <>
      <SiteHeader current="galeria" />
      <main id="contenido" className="px-[var(--mf-gutter)] pb-20 lg:pb-28">
        <div className="grid gap-8 py-14 lg:grid-cols-12 lg:py-20">
          <h1 className="m-0 font-display text-6xl leading-[0.9] font-extrabold uppercase lg:col-span-6 lg:text-8xl">
            Galería de formatos
          </h1>
          <div className="flex max-w-[36rem] flex-col gap-3 text-lg leading-relaxed text-ash lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="m-0">
              Un formato es una escena entera: su objeto, su cámara, su luz y su animación. Los
              colores, los textos y los datos los pones tú en cada vídeo.
            </p>
            <p className="m-0">
              Cada formato trae plantillas listas: vídeos completos con una marca inventada que solo
              piden la tuya. Pasa el ratón por una tarjeta para verla moverse; «Usar este formato»
              copia un mensaje listo para pegar en Claude Code.
            </p>
            <p className="m-0 font-mono text-sm text-bone tabular-nums">
              {String(FORMAT_IDS.length).padStart(2, "0")} formatos ·{" "}
              {String(plantillas.length).padStart(2, "0")} plantillas
            </p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {FORMAT_IDS.map((id, i) => {
            const format = FORMATS[id];
            return (
              <FormatCard
                key={id}
                id={id}
                index={i}
                total={FORMAT_IDS.length}
                nombre={format.nombre}
                descripcion={format.descripcion}
                cuando={format.cuando}
                prompt={buildPrompt(format)}
                plantillas={plantillas
                  .filter((plantilla) => plantilla.formato === id)
                  .map(({ id: plantillaId, nombre, colores }) => ({
                    id: plantillaId,
                    nombre,
                    colores,
                  }))}
                priority={i < 3}
              />
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
