"use client";

import { Player } from "@remotion/player";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FORMATS, FORMAT_IDS, type FormatId, type FormatMeta } from "../../../formats";
import { buildPrompt } from "../../../formats/prompt";
import { FPS, SILENT_SECONDS } from "../../../remotion/schema";
import { SiteFooter } from "../../_components/SiteFooter";
import { SiteHeader } from "../../_components/SiteHeader";
import { CopyPrompt } from "../CopyPrompt";
import type { Tuned } from "./LookTuner";
import { PLAYERS } from "./players";

/** leva is a development tool: only downloaded with `?ajustes=1`. */
const LookTuner = dynamic(() => import("./LookTuner"), { ssr: false });

const SIZES = {
  vertical: { width: 1080, height: 1920, label: "9:16" },
  horizontal: { width: 1920, height: 1080, label: "16:9" },
} as const;

/**
 * A format, live: the real video component inside Remotion's player, so what
 * you see (and tune) here is what `npm run reel` renders.
 */
export function FormatLive({ formatId }: { formatId: FormatId }) {
  const format: FormatMeta = FORMATS[formatId];
  const [shape, setShape] = useState<keyof typeof SIZES>("vertical");
  const [tuning, setTuning] = useState(false);
  const [tuned, setTuned] = useState<Tuned | null>(null);

  useEffect(() => {
    setTuning(new URLSearchParams(window.location.search).has("ajustes"));
  }, []);

  const onTuned = useCallback((value: Tuned) => setTuned(value), []);

  const inputProps = useMemo(
    () => ({
      ...format.ejemplo,
      // No script: the preview plays silent, at the format's default beats.
      guion: "",
      narrador: format.narradorSugerido,
      guias: false,
      voz: null,
      ...(tuned?.colors ?? format.colores),
      ajustes: tuned?.ajustes ?? null,
    }),
    [format, tuned],
  );

  const size = SIZES[shape];
  const index = FORMAT_IDS.indexOf(formatId);
  const nextId: string = FORMAT_IDS[(index + 1) % FORMAT_IDS.length];
  const next: FormatMeta | null = nextId === formatId ? null : FORMATS[nextId as FormatId];
  const prompt = useMemo(() => buildPrompt(format), [format]);

  return (
    <>
      <SiteHeader />
      <main className="px-[var(--mf-gutter)] py-10 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div
              className="mx-auto border border-iron bg-soot"
              style={{
                // Never taller than the window, whatever the shape.
                maxWidth: `calc((100svh - 11rem) * ${size.width / size.height})`,
              }}
            >
              <Player
                key={shape}
                lazyComponent={PLAYERS[formatId]}
                inputProps={inputProps}
                durationInFrames={SILENT_SECONDS * FPS}
                fps={FPS}
                compositionWidth={size.width}
                compositionHeight={size.height}
                style={{ width: "100%", aspectRatio: `${size.width} / ${size.height}` }}
                controls
                loop
                autoPlay
                initiallyMuted
                acknowledgeRemotionLicense
              />
            </div>
            <div
              role="group"
              aria-label="Proporción del vídeo"
              className="mt-4 flex justify-center gap-2 font-mono text-sm"
            >
              {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={shape === key}
                  onClick={() => setShape(key)}
                  className={`min-h-11 cursor-pointer border px-4 ${
                    shape === key
                      ? "border-bone bg-bone text-soot"
                      : "border-iron text-bone hover:border-ash"
                  }`}
                >
                  {SIZES[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <p className="m-0 font-mono text-sm text-ash tabular-nums">
              Formato {String(index + 1).padStart(2, "0")} de{" "}
              {String(FORMAT_IDS.length).padStart(2, "0")}
            </p>
            <h1 className="m-0 mt-2 font-display text-6xl leading-[0.9] font-extrabold uppercase lg:text-7xl">
              {format.nombre}
            </h1>
            <p className="m-0 mt-4 max-w-[34rem] text-lg leading-relaxed text-bone">
              {format.descripcion}
            </p>
            <p className="m-0 mt-3 max-w-[34rem] leading-relaxed text-ash">
              <span className="text-bone">Úsalo para:</span> {format.cuando}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
              <CopyPrompt prompt={prompt} />
              {tuning ? (
                <a href={`/galeria/${formatId}`} className="mf-link">
                  Cerrar ajustes
                </a>
              ) : (
                <a href={`/galeria/${formatId}?ajustes=1`} className="mf-link">
                  Abrir ajustes
                </a>
              )}
            </div>

            <h2 className="m-0 mt-12 font-display text-3xl leading-none font-bold uppercase">
              Qué se puede cambiar
            </h2>
            <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] gap-x-6 text-sm">
              {[
                { nombre: "titulo, subtitulo", que: "Los textos del vídeo." },
                {
                  nombre: "colorPrincipal, colorSecundario, fondo",
                  que: "Los tres colores. El del texto se calcula solo.",
                },
                ...format.parametros,
              ].map((parametro) => (
                <div
                  key={parametro.nombre}
                  className="col-span-2 grid grid-cols-subgrid border-t border-iron py-2.5"
                >
                  <dt className="font-mono text-bone">{parametro.nombre}</dt>
                  <dd className="m-0 leading-relaxed text-ash">{parametro.que}</dd>
                </div>
              ))}
            </dl>

            <h2 className="m-0 mt-10 font-display text-3xl leading-none font-bold uppercase">
              Marcas del guion
            </h2>
            <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] gap-x-6 text-sm">
              {format.marcas.map((marca) => (
                <div
                  key={marca.nombre}
                  className="col-span-2 grid grid-cols-subgrid border-t border-iron py-2.5"
                >
                  <dt className="font-mono text-bone">[[{marca.nombre}]]</dt>
                  <dd className="m-0 leading-relaxed text-ash">{marca.que}</dd>
                </div>
              ))}
            </dl>

            <p className="m-0 mt-10 max-w-[34rem] leading-relaxed text-ash">
              {tuning
                ? "El panel de la esquina cambia los colores, la luz y el postprocesado en vivo. «Copiar ajustes» copia el resultado para pegarlo en la cabecera del guion o en un mensaje a Claude."
                : "Con el panel de ajustes puedes mover los colores, el bloom, el desenfoque o el grano en vivo y copiar el resultado para tu vídeo."}
            </p>

            {next ? (
              <Link href={`/galeria/${next.id}`} className="mf-link mt-4">
                Siguiente formato: {next.nombre}
              </Link>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />

      {tuning ? (
        <LookTuner colors={format.colores} look={format.look} onChange={onTuned} />
      ) : null}
    </>
  );
}
