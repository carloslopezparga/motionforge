"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SceneText } from "../../../scenes/SceneText";
import { STYLES, STYLE_IDS, type StyleId } from "../../../styles";
import type { SceneStyle } from "../../../styles/types";
import { SceneStage } from "../../_components/SceneStage";
import { SiteFooter } from "../../_components/SiteFooter";
import { SiteHeader } from "../../_components/SiteHeader";

/** leva is a development tool: only downloaded with `?ajustes=1`. */
const StyleTuner = dynamic(() => import("./StyleTuner"), { ssr: false });

/**
 * A style, live. The timeline is tied to the scrollbar here (the home page
 * plays the same one on its own), so you can stop on any instant and look.
 */
export function StylePreview({ styleId }: { styleId: StyleId }) {
  const base = STYLES[styleId];
  const [style, setStyle] = useState<SceneStyle>(base);
  const [tuning, setTuning] = useState(false);

  useEffect(() => {
    setTuning(new URLSearchParams(window.location.search).has("ajustes"));
  }, []);

  const index = STYLE_IDS.indexOf(styleId);
  const next = STYLE_IDS[(index + 1) % STYLE_IDS.length];

  return (
    <>
      <div className="relative" style={{ color: style.palette.text }}>
        <SiteHeader overlay />
        <SceneStage
          styleId={styleId}
          style={style}
          playback="scroll"
          className="flex min-h-svh flex-col justify-end"
        >
          <SceneText
            as="h1"
            title={style.nombre}
            subtitle={style.descripcion}
            uppercase={style.type.uppercase}
            weight={style.type.weight}
            tracking={style.type.tracking}
            className="px-[var(--mf-gutter)] pt-28 pb-9 lg:max-w-[52%]"
            titleClassName="m-0 text-[clamp(4rem,13vw,12rem)]"
            subtitleClassName="mt-4 mb-0 max-w-[32rem] text-lg leading-relaxed text-[var(--mf-stage-muted)] lg:text-xl"
          >
            <p data-mf="extra" className="m-0 mt-6 font-mono text-sm">
              Desplaza la página para recorrer la timeline
            </p>
          </SceneText>
        </SceneStage>
      </div>

      <main className="px-[var(--mf-gutter)] py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase">
              Usarlo en un vídeo
            </h2>
            <p className="m-0 mt-4 max-w-[34rem] text-lg leading-relaxed text-ash">
              Abre Remotion Studio con <code className="font-mono text-base text-bone">npm run studio</code>,
              entra en la composición <strong className="font-semibold text-bone">Reel</strong> y
              elige <strong className="font-semibold text-bone">{styleId}</strong> en el campo{" "}
              <em>estilo</em> del panel derecho. El color principal se puede cambiar ahí mismo.
            </p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase">
              Retocarlo
            </h2>
            <p className="m-0 mt-4 max-w-[34rem] text-lg leading-relaxed text-ash">
              {tuning
                ? "El panel de la esquina cambia el estilo en vivo. Cuando te guste, pulsa «Copiar ajustes» y pega el resultado en "
                : "Con el panel de ajustes puedes mover bloom, desenfoque, grano o color en vivo y copiar el resultado a "}
              <code className="font-mono text-base text-bone">src/styles/{styleId}.ts</code>.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
              {tuning ? (
                <a href={`/galeria/${styleId}`} className="mf-link">
                  Cerrar ajustes
                </a>
              ) : (
                <a href={`/galeria/${styleId}?ajustes=1`} className="mf-button">
                  Abrir ajustes
                </a>
              )}
              <Link href={`/galeria/${next}`} className="mf-link">
                Siguiente estilo: {STYLES[next].nombre}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />

      {tuning ? <StyleTuner base={base} onChange={setStyle} /> : null}
    </>
  );
}
