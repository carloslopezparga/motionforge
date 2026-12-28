import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CodeBlock } from "../app/_components/CodeBlock";
import { SceneStage } from "../app/_components/SceneStage";
import { SiteFooter } from "../app/_components/SiteFooter";
import { SiteHeader } from "../app/_components/SiteHeader";
import { FORMAT_IDS, type FormatId } from "../formats";
import { WORDS as GALLERY } from "../galeria/words";
import { formatIn } from "../i18n/formats";
import { alternates, mediaOf, OTHER, pathOf, type Lang } from "../i18n/lang";
import { allPlantillas } from "../lib/plantillas";
import { SceneText } from "../scenes/SceneText";
<<<<<<< HEAD
=======
import { display, sans } from "./fonts";
>>>>>>> claude/ronda-5-english
import { COMMANDS, WORDS } from "./words";

/** The home page, written once for both languages: / in Spanish and /en in English. */

/** Its title and description are the ones of the whole site (src/app/site.ts). */
export const homeMetadata = (lang: Lang): Metadata => ({ alternates: alternates("inicio", lang) });

/** The cells the formats leave free in their last row. */
const free = (columns: number) => columns - (FORMAT_IDS.length % columns);
const SPAN_SM = ["", "", "sm:col-span-2"][free(2)];
const SPAN_LG = ["", "lg:col-span-1", "lg:col-span-2 lg:pl-6", "lg:col-span-3"][free(3)];

const pad = (value: number) => String(value).padStart(2, "0");

export function HomePage({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const plantillas = allPlantillas(lang);
  return (
<<<<<<< HEAD
    <>
=======
    <div className={`${display.variable} ${sans.variable}`}>
>>>>>>> claude/ronda-5-english
      <div className="relative">
        <SiteHeader overlay lang={lang} other={pathOf("inicio", OTHER[lang])} />
        {/* The hero carries the page's <h1>, so it belongs inside <main>. */}
        <main id="contenido">
          <SceneStage words={words.escena} className="flex min-h-svh flex-col justify-end">
            <SceneText
              as="h1"
              title={words.h1}
              subtitle={words.entrada}
              uppercase
              weight={800}
              className="px-[var(--mf-gutter)] pt-28 pb-9 lg:max-w-[58%]"
              titleClassName="m-0 text-[clamp(3.25rem,8.6vw,8.25rem)]"
              subtitleClassName="mt-5 mb-0 max-w-[34rem] text-lg leading-relaxed text-[var(--mf-stage-muted)] lg:text-xl"
            >
              <div
                data-mf="extra"
                className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2"
              >
                <Link href={pathOf("galeria", lang)} className="mf-button">
                  {words.verFormatos}
                </Link>
                <a href="#flujo" className="mf-link">
                  {words.comoReel}
                </a>
              </div>
            </SceneText>
          </SceneStage>

          <section
            aria-labelledby="formatos-titulo"
            className="border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2
                id="formatos-titulo"
                className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:text-7xl"
              >
                {words.formatos}
              </h2>
              <Link href={pathOf("galeria", lang)} className="mf-link">
                {words.abrirGaleria}
              </Link>
            </div>
            <p className="m-0 mt-5 max-w-[38rem] text-lg leading-relaxed text-ash">
              {words.formatosTexto}
            </p>
            <p className="m-0 mt-3 font-mono text-sm text-bone tabular-nums">
              {GALLERY[lang].cuenta(pad(FORMAT_IDS.length), pad(plantillas.length))}
            </p>

            <ul className="m-0 mt-12 grid list-none gap-x-6 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {FORMAT_IDS.map((id, i) => (
                <li key={id}>
                  <FormatTile
                    lang={lang}
                    id={id}
                    priority={i < 3}
                    plantillas={
                      plantillas.filter((plantilla) => plantilla.formato === id)
                        .length
                    }
                  />
                </li>
              ))}
              {/* The last row has room left: an invitation to try one. */}
              <li className={`flex flex-col items-start justify-center gap-4 ${SPAN_SM} ${SPAN_LG}`}>
                <p className="m-0 max-w-[22ch] font-display text-3xl leading-[1.05] font-bold lg:text-5xl">
                  {words.prueba}
                </p>
                <p className="m-0 max-w-[34rem] leading-relaxed text-ash">{words.pruebaTexto}</p>
                <Link href={`${pathOf("galeria", lang, "producto")}#lo-tuyo`} className="mf-button">
                  {words.probar}
                </Link>
              </li>
            </ul>
          </section>
          <section
            aria-labelledby="taller-titulo"
            className="grid gap-x-12 gap-y-10 border-t border-iron px-[var(--mf-gutter)] py-20 lg:grid-cols-12 lg:items-center lg:py-28"
          >
            <div className="lg:col-span-5">
              <h2 id="taller-titulo" className="m-0 font-display text-5xl leading-[0.92] lg:text-7xl">
                {words.taller}
              </h2>
              <p className="m-0 mt-5 max-w-[34rem] text-lg leading-relaxed text-ash">
                {words.tallerTexto}
              </p>
              <p className="m-0 mt-4">
                <Link href={pathOf("taller", lang)} className="mf-button">
                  {words.entrar}
                </Link>
              </p>
            </div>
            <Link
              href={pathOf("taller", lang, "quant-vol-stack")}
              className="overflow-hidden rounded-[var(--mf-radius)] bg-[#0d1117] p-4 sm:p-8 lg:col-span-7"
            >
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet="/taller/slices.webp" />
                <source type="image/avif" srcSet="/taller/slices.avif" />
                <img
                  src="/taller/slices.webp"
                  alt={words.laminas}
                  width={960}
                  height={434}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
              </picture>
            </Link>
          </section>

          <section
            aria-labelledby="una-funcion"
            className="border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <div className="grid gap-8 lg:grid-cols-12">
              <h2
                id="una-funcion"
                className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:col-span-5 lg:text-7xl"
              >
                {words.funcion[0]}
                <br />
                {words.funcion[1]}
              </h2>
              <div className="flex max-w-[38rem] flex-col gap-4 text-lg leading-relaxed text-ash lg:col-span-6 lg:col-start-7">
                {words.funcionTexto.map((text) => (
                  <p key={text} className="m-0">
                    {text}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-12 grid gap-px border border-iron bg-iron lg:grid-cols-2">
              <div className="lg:col-span-2">
                <CodeBlock {...words.codigo.builder} highlight="buildObjectReveal" />
              </div>
              <CodeBlock {...words.codigo.web} highlight="buildObjectReveal" />
              <CodeBlock {...words.codigo.video} highlight="buildObjectReveal" />
            </div>
          </section>

          <section
            id="flujo"
            aria-labelledby="flujo-titulo"
            className="scroll-mt-6 border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <h2
              id="flujo-titulo"
              className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:text-7xl"
            >
              {words.flujo}
            </h2>
            {words.flujoNota ? (
              <p className="m-0 mt-5 max-w-[38rem] text-lg leading-relaxed text-ash">{words.flujoNota}</p>
            ) : null}
            <ol className="m-0 mt-12 list-none p-0">
              {words.pasos.map((step, i) => (
                <li
                  key={step.name}
                  className="grid gap-x-8 gap-y-2 border-t border-iron py-6 md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,19rem)] md:items-baseline"
                >
                  <span
                    aria-hidden="true"
                    className="font-display text-4xl leading-none font-extrabold text-ember tabular-nums"
                  >
                    {pad(i + 1)}
                  </span>
                  <div>
                    <h3 className="m-0 font-display text-3xl leading-none font-bold uppercase">
                      {step.name}
                    </h3>
                    <p className="m-0 mt-2 max-w-[36rem] leading-relaxed text-ash">
                      {step.text}
                    </p>
                  </div>
                  <code className="font-mono text-sm break-words text-bone md:text-right">
                    {COMMANDS[i]}
                  </code>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>

      <SiteFooter lang={lang} />
<<<<<<< HEAD
    </>
=======
    </div>
>>>>>>> claude/ronda-5-english
  );
}

function FormatTile({
  lang,
  id,
  priority = false,
  plantillas,
}: {
  lang: Lang;
  id: FormatId;
  priority?: boolean;
  plantillas: number;
}) {
  const format = formatIn(lang, id);
  return (
    <Link href={pathOf("galeria", lang, id)} className="group block">
      <Image
        src={mediaOf(lang, `${id}.jpg`)}
        alt={WORDS[lang].fotograma(format.nombre)}
        width={960}
        height={540}
        sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 46vw, 100vw"
        priority={priority}
        className="block h-auto w-full border border-iron bg-coal"
      />
      <span className="mt-3 block font-display text-3xl leading-none font-bold uppercase underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember">
        {format.nombre}
      </span>
      <span className="mt-2 block max-w-[30rem] text-sm leading-relaxed text-ash">
        {format.descripcion}
      </span>
      {plantillas > 0 ? (
        <span className="mt-2 block font-mono text-xs text-ash tabular-nums">
          {GALLERY[lang].listas(pad(plantillas))}
        </span>
      ) : null}
    </Link>
  );
}
