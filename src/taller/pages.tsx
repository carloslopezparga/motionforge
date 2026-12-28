import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "../app/_components/SiteFooter";
import { SiteHeader } from "../app/_components/SiteHeader";
import { TEXT, UI } from "./content";
import { BacktestLab } from "./extras/backtest/BacktestLab";
import { EvolveLab } from "./extras/evolve/EvolveLab";
import { OpenDemo } from "./extras/OpenDemo";
import { QuantLab } from "./extras/QuantLab";
import { ScoreLab } from "./extras/score/ScoreLab";
import { readMachine } from "./files";
import { MACHINES, MACHINE_IDS } from "./machines";
import type { Lang, MachineMeta } from "./types";
import { Viewer } from "./Viewer";

/**
 * The two pages of the workshop, written once for both languages:
 * /taller in Spanish and /workshop in English.
 */

export const HOME: Record<Lang, string> = { es: "/taller", en: "/workshop" };
const OTHER: Record<Lang, Lang> = { es: "en", en: "es" };

const SCRIPTS = "https://github.com/carloslopezparga/carloslopezparga/tree/main/scripts/blender";

const MAKING: Record<Lang, string> = { es: "/taller/como-se-hace", en: "/workshop/making-of" };

/** What can be tried is under the machine, or somewhere else if it has its own place. */
const extraHref = (lang: Lang, slug: string, to: string) => (to.startsWith("#") ? `${HOME[lang]}/${slug}${to}` : to);

const alternates = (lang: Lang, slug = ""): Metadata["alternates"] => ({
  canonical: `${HOME[lang]}${slug}`,
  languages: { es: `${HOME.es}${slug}`, en: `${HOME.en}${slug}` },
});

export const workshopMetadata = (lang: Lang): Metadata => ({
  title: UI[lang].taller,
  description: `${UI[lang].lema} ${UI[lang].intro}`,
  alternates: alternates(lang),
  openGraph: {
    locale: lang === "es" ? "es_ES" : "en_GB",
    type: "website",
    siteName: "MotionForge",
    images: [{ url: `/taller/og/taller-${lang}.jpg`, width: 1200, height: 630 }],
  },
});

export const machineMetadata = (lang: Lang, machine: MachineMeta): Metadata => ({
  title: `${machine.nombre} · ${UI[lang].taller}`,
  description: TEXT[lang][machine.id].resumen,
  alternates: alternates(lang, `/${machine.slug}`),
  openGraph: {
    locale: lang === "es" ? "es_ES" : "en_GB",
    type: "website",
    siteName: "MotionForge",
    images: [{ url: `/taller/og/${machine.id}.jpg`, width: 1200, height: 630 }],
  },
});

/** The loop of a machine, or its picture for whoever asks for less motion. */
function Loop({ machine, lazy }: { machine: MachineMeta; lazy: boolean }) {
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/taller/${machine.id}.webp`} />
      <source type="image/avif" srcSet={`/taller/${machine.id}.avif`} />
      <img
        src={`/taller/${machine.id}.webp`}
        alt=""
        width={960}
        height={480}
        loading={lazy ? "lazy" : "eager"}
        decoding="async"
        className="h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </picture>
  );
}

export function WorkshopPage({ lang }: { lang: Lang }) {
  const ui = UI[lang];
  return (
    <div lang={lang}>
      <SiteHeader current="taller" lang={lang} />
      <main id="contenido" className="px-[var(--mf-gutter)] pb-20 lg:pb-28">
        <div className="grid gap-8 py-14 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <h1 className="m-0 font-display text-6xl leading-[0.9] lg:text-8xl">{ui.taller}</h1>
            <p className="m-0 mt-6 max-w-[24ch] font-display text-2xl leading-tight text-bone lg:text-3xl">
              {ui.lema}
            </p>
          </div>
          <div className="flex max-w-[36rem] flex-col items-start gap-3 text-lg leading-relaxed text-ash lg:col-span-5 lg:self-end">
            <p className="m-0">{ui.intro}</p>
            <Link href={HOME[OTHER[lang]]} hrefLang={OTHER[lang]} lang={OTHER[lang]} className="mf-link text-bone">
              {ui.otroIdioma}
            </Link>
          </div>
        </div>

        <ul className="m-0 grid list-none gap-x-6 gap-y-14 p-0 md:grid-cols-2">
          {MACHINE_IDS.map((id, i) => {
            const machine = MACHINES[id];
            return (
              <li
                key={id}
                className={`group relative grid content-start gap-x-10 gap-y-4 ${i === 0 ? "md:col-span-2 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-center" : ""}`}
              >
                <div className="overflow-hidden rounded-[var(--mf-radius)] bg-[#0d1117] p-4 sm:p-6">
                  <Loop machine={machine} lazy={i > 0} />
                </div>
                <div>
                  <h2 className="m-0 font-display text-3xl lg:text-4xl">
                    {/* The whole card is the link, except for what can be tried. */}
                    <Link href={`${HOME[lang]}/${machine.slug}`} className="after:absolute after:inset-0">
                      {machine.nombre}
                    </Link>
                  </h2>
                  <p className="m-0 mt-2 max-w-[34rem] leading-relaxed text-ash">{TEXT[lang][id].resumen}</p>
                  <p className="m-0 mt-1 flex flex-wrap gap-x-6">
                    <span className="mf-link decoration-ember">{ui.abrir}</span>
                    {ui.extra[id].map(({ a, texto }) => (
                      <Link key={a} href={extraHref(lang, machine.slug, a)} className="mf-link relative">
                        {texto}
                      </Link>
                    ))}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <section aria-labelledby="como" className="mt-24 grid gap-6 border-t border-iron pt-10 lg:grid-cols-12">
          <h2 id="como" className="m-0 font-display text-4xl lg:col-span-5 lg:text-5xl">
            {ui.como}
          </h2>
          <div className="max-w-[38rem] text-lg leading-relaxed text-ash lg:col-span-6 lg:col-start-7">
            <p className="m-0">{ui.comoTexto}</p>
            <p className="m-0 mt-3">{ui.deQuien}</p>
            <p className="m-0 mt-2 flex flex-wrap gap-x-6 text-bone">
              <Link href={MAKING[lang]} className="mf-link">
                {ui.comoPasos}
              </Link>
              <a href={SCRIPTS} className="mf-link">
                {ui.comoEnlace}
              </a>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}

export function MachinePage({ lang, machine }: { lang: Lang; machine: MachineMeta }) {
  const ui = UI[lang];
  const text = TEXT[lang][machine.id];
  const { head, facts } = readMachine(machine.id, lang);
  const at = MACHINE_IDS.indexOf(machine.id);
  const next = MACHINES[MACHINE_IDS[(at + 1) % MACHINE_IDS.length]];
  const before = MACHINES[MACHINE_IDS[(at + MACHINE_IDS.length - 1) % MACHINE_IDS.length]];
  const other = OTHER[lang];

  return (
    <div lang={lang} className="relative">
      <SiteHeader current="taller" lang={lang} overlay="lg" />
      <main id="contenido">
        <Viewer lang={lang} machine={machine} head={head} text={text} facts={facts}>
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-6">
            <Link href={HOME[lang]} className="mf-link">
              {ui.todas}
            </Link>
            <Link href={`${HOME[other]}/${machine.slug}`} hrefLang={other} lang={other} className="mf-link">
              {ui.otroIdioma}
            </Link>
          </p>
          <h1 className="m-0 mt-6 font-display text-[clamp(2.5rem,11.5vw,3.25rem)] leading-[0.98]">{machine.nombre}</h1>
          <p className="m-0 mt-5 text-lg leading-relaxed text-bone">{text.entrada}</p>
          <p className="m-0 mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
            <a href={machine.repo} className="mf-button">
              {ui.repo}
            </a>
            {ui.extra[machine.id].map(({ a, texto }) => (
              <a key={a} href={a} className="mf-link">
                {texto}
              </a>
            ))}
            {machine.web ? (
              <a href={machine.web} className="mf-link">
                {machine.web.startsWith("/") ? ui.galeria : ui.web}
              </a>
            ) : null}
          </p>
        </Viewer>
        {machine.id === "racks" ? <EvolveLab lang={lang} /> : null}
        {machine.id === "slices" ? <QuantLab lang={lang} /> : null}
        {machine.id === "slices" ? <BacktestLab lang={lang} /> : null}
        {machine.id === "slices" ? <OpenDemo lang={lang} demo="panel" /> : null}
        {machine.id === "sorter" ? <ScoreLab lang={lang} /> : null}
        {machine.id === "sorter" ? <OpenDemo lang={lang} demo="informe" /> : null}
        <nav
          aria-label={ui.taller}
          className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-iron px-[var(--mf-gutter)] py-10"
        >
          {[
            { to: before, label: ui.anterior },
            { to: next, label: ui.siguiente },
          ].map(({ to, label }, i) => (
            <Link key={label} href={`${HOME[lang]}/${to.slug}`} className={`group ${i ? "text-right" : ""}`}>
              <span className="block text-sm text-ash">{label}</span>
              <span className="mt-1 block font-display text-2xl underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember lg:text-3xl">
                {to.nombre}
              </span>
            </Link>
          ))}
        </nav>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
