import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "../../app/_components/SiteFooter";
import { SiteHeader } from "../../app/_components/SiteHeader";
import { alternates, LOCALE, OTHER, pathOf } from "../../i18n/lang";
import { TEXT, UI } from "../content";
import { BacktestLab } from "../extras/backtest/BacktestLab";
import { EvolveLab } from "../extras/evolve/EvolveLab";
import { MatchLab } from "../extras/match/MatchLab";
import { OpenDemo } from "../extras/OpenDemo";
import { ProjectLoops } from "../extras/projects/ProjectLoops";
import { QuantLab } from "../extras/QuantLab";
import { ScoreLab } from "../extras/score/ScoreLab";
import { WinnerLab } from "../extras/winner/WinnerLab";
import { readMachine } from "../files";
import { MACHINES, MACHINE_IDS, nameOf } from "../machines";
import type { Lang, MachineMeta } from "../types";
import { Viewer } from "../Viewer";

/**
 * The page of a machine, in both languages. Apart from the index, which would
 * otherwise make everybody download what can be tried in each one.
 */

export const machineMetadata = (lang: Lang, machine: MachineMeta): Metadata => ({
  title: `${nameOf(machine, lang)} · ${UI[lang].taller}`,
  description: TEXT[lang][machine.id].resumen,
  alternates: alternates("taller", lang, machine.slug),
  openGraph: {
    locale: LOCALE[lang],
    type: "website",
    siteName: "MotionForge",
    images: [{ url: `/taller/og/${machine.id}.jpg`, width: 1200, height: 630 }],
  },
});

export function MachinePage({ lang, machine }: { lang: Lang; machine: MachineMeta }) {
  const ui = UI[lang];
  const text = TEXT[lang][machine.id];
  const { head, facts } = readMachine(machine.id, lang);
  const at = MACHINE_IDS.indexOf(machine.id);
  const next = MACHINES[MACHINE_IDS[(at + 1) % MACHINE_IDS.length]];
  const before = MACHINES[MACHINE_IDS[(at + MACHINE_IDS.length - 1) % MACHINE_IDS.length]];

  return (
    <div className="relative">
      <SiteHeader
        current="taller"
        lang={lang}
        other={pathOf("taller", OTHER[lang], machine.slug)}
        overlay="lg"
      />
      <main id="contenido">
        <Viewer lang={lang} machine={machine} head={head} text={text} facts={facts}>
          <p className="m-0">
            <Link href={pathOf("taller", lang)} className="mf-link">
              {ui.todas}
            </Link>
          </p>
          <h1 className="m-0 mt-6 font-display text-[clamp(1.75rem,11.5vw,3.25rem)] leading-[0.98]">{nameOf(machine, lang)}</h1>
          <p className="m-0 mt-5 text-lg leading-relaxed text-bone">{text.entrada}</p>
          <p className="m-0 mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
            <a href={machine.repo ?? machine.home} className="mf-button">
              {machine.repo ? ui.repo : ui.perfil}
            </a>
            {ui.extra[machine.id].map(({ a, texto }) => (
              <a key={a} href={a} className="mf-link">
                {texto}
              </a>
            ))}
            {machine.web ? (
              <a href={machine.web[lang]} className="mf-link">
                {machine.web[lang].startsWith("/") ? ui.galeria : ui.web}
              </a>
            ) : null}
          </p>
        </Viewer>
        {machine.id === "racks" ? <WinnerLab lang={lang} /> : null}
        {machine.id === "racks" ? <EvolveLab lang={lang} /> : null}
        {machine.id === "slices" ? <QuantLab lang={lang} /> : null}
        {machine.id === "slices" ? <BacktestLab lang={lang} /> : null}
        {machine.id === "slices" ? <OpenDemo lang={lang} demo="panel" /> : null}
        {machine.id === "sorter" ? <ScoreLab lang={lang} /> : null}
        {machine.id === "sorter" ? <OpenDemo lang={lang} demo="informe" /> : null}
        {machine.id === "sheets" ? <ProjectLoops lang={lang} /> : null}
        {machine.id === "sheets" ? <MatchLab lang={lang} /> : null}
        <nav
          aria-label={ui.taller}
          className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-iron px-[var(--mf-gutter)] py-10"
        >
          {[
            { to: before, label: ui.anterior },
            { to: next, label: ui.siguiente },
          ].map(({ to, label }, i) => (
            <Link key={label} href={pathOf("taller", lang, to.slug)} className={`group ${i ? "text-right" : ""}`}>
              <span className="block text-sm text-ash">{label}</span>
              <span className="mt-1 block font-display text-2xl underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember lg:text-3xl">
                {nameOf(to, lang)}
              </span>
            </Link>
          ))}
        </nav>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
