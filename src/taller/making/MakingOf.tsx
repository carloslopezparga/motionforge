"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { BenchStage } from "../BenchStage";
import type { Skin } from "../Machine";
import { UI, TEXT } from "../content";
import { toShot, type Shot } from "../timeline";
import type { BakedHead, Follow, Lang, MachineMeta, View } from "../types";
import { useBench } from "../useBench";
import type { Row, Weights } from "./score";
import { CODE, POSE, WORDS } from "./words";

const SCRIPTS = "https://github.com/carloslopezparga/carloslopezparga/blob/main/scripts/blender";
const GUIDE = "https://github.com/carloslopezparga/motionforge/blob/main/docs/workshop.md";

type Chapter = "programa" | "forma" | "acabado" | "partitura" | "peso";

/** What the bench shows in each chapter. Without `view`, the whole machine. */
const SHOWS: Record<Chapter, { skin: Skin; moving: boolean; view?: View }> = {
  programa: { skin: "malla", moving: false, view: { azimuth: -24, elevation: 16, zoom: 1.75, target: [0.35, 0, 1.6] } },
  forma: { skin: "arcilla", moving: false, view: { azimuth: -30, elevation: 26, zoom: 1.9, target: [-2.6, 0, 1.05] } },
  acabado: { skin: "acabado", moving: false, view: { azimuth: -8, elevation: 20, zoom: 1.55, target: [1.2, 0, 1.3] } },
  partitura: { skin: "acabado", moving: true },
  peso: { skin: "acabado", moving: true },
};

const NOBODY: readonly Follow[] = [];
const COLOURS: Record<Row["id"], string> = {
  cinta: "#d9a441",
  tambor: "#f2ede6",
  bandas: "#ff7a45",
  carbon: "#a9b7c8",
  bateria: "#45cfe0",
};

/** One line of the score, as an SVG path. It breaks where a part starts again. */
const draw = (values: number[]) => {
  const all = [...values, values[0]];
  let pen = "M";
  return all
    .map((value, k) => {
      if (k > 0 && Math.abs(value - all[k - 1]) > 0.25) pen = "M";
      const step = `${pen}${k} ${(96 - value * 92).toFixed(1)}`;
      pen = "L";
      return step;
    })
    .join("");
};

type Props = {
  lang: Lang;
  machine: MachineMeta;
  head: BakedHead;
  score: Row[];
  weights: Weights;
  finishes: { name: string; color: string; roughness: number; metal: boolean }[];
};

export function MakingOf({ lang, machine, head, score, weights, finishes }: Props) {
  const words = WORDS[lang];
  const ui = UI[lang];
  const home = lang === "es" ? "/taller" : "/workshop";
  const locale = lang === "es" ? "es-ES" : "en-GB";
  const kb = (value: number) => `${value.toLocaleString(locale, { useGrouping: "always" })} kB`;

  const [chapter, setChapter] = useState<Chapter>("programa");
  const [shade, setShade] = useState(true);
  const [voice, setVoice] = useState<Row["id"] | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const chapters = useRef<HTMLDivElement>(null);

  const onProgress = useCallback((progress: number) => {
    sheet.current?.style.setProperty("--mf-at", `${progress * 100}%`);
    if (range.current) range.current.value = String(Math.round(progress * 1000));
  }, []);
  // Slower than on its own page: here the score has to be read.
  const bench = useBench({ head, seconds: head.seconds * 2.4, onProgress });
  const { rest, first, ready, live, calm, playing, setPlaying, fly, seek } = bench;

  const viewOf = (name: Chapter): Shot => {
    const { view } = SHOWS[name];
    return view ? toShot(view) : rest;
  };

  /** The chapter that is being read decides what the bench shows. */
  const open = (name: Chapter) => {
    setChapter(name);
    setPlaying(SHOWS[name].moving && !calm);
    if (name !== "partitura") setVoice(null);
    // The page can be opened at any chapter: the camera arrives straight at its view.
    if (ready) fly(viewOf(name));
    else first.current = viewOf(name);
  };
  const latest = useRef({ open, chapter });
  useEffect(() => {
    latest.current = { open, chapter };
  });

  useEffect(() => {
    first.current = toShot(SHOWS.programa.view as View);
  }, [first]);

  // A stopped machine waits at the start; the loop would leave it anywhere.
  useEffect(() => {
    if (ready) setPlaying(SHOWS[latest.current.chapter].moving && !calm);
  }, [ready, calm, setPlaying]);

  useEffect(() => {
    let waiting = 0;
    const read = () => {
      waiting = 0;
      const line = window.innerHeight * (window.innerWidth < 1024 ? 0.74 : 0.55);
      const sections = [...(chapters.current?.querySelectorAll<HTMLElement>("[data-chapter]") ?? [])];
      const current = sections.filter((el) => el.getBoundingClientRect().top < line).at(-1) ?? sections[0];
      const name = current?.dataset.chapter as Chapter | undefined;
      if (name && name !== latest.current.chapter) latest.current.open(name);
    };
    const onScroll = () => {
      if (!waiting) waiting = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(waiting);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const { skin } = SHOWS[chapter];
  const row = score.find(({ id }) => id === voice);

  const inside: Record<Chapter, ReactNode> = {
    programa: (
      <>
        <pre className="mf-code mt-6" tabIndex={0}>
          <code>{CODE}</code>
        </pre>
        <p className="m-0 mt-6 leading-relaxed text-ash">{words.verPose}</p>
        <pre className="mf-code mt-4" tabIndex={0}>
          <code>{POSE}</code>
        </pre>
        <a href={`${SCRIPTS}/scenes/kiln.py`} className="mf-link mt-3">
          {words.verEscena}
        </a>
      </>
    ),
    forma: (
      <>
        {live ? (
          <fieldset className="m-0 mt-5 border-0 p-0" disabled={!ready}>
            <legend className="sr-only">{words.sombra.leyenda}</legend>
            <div className="flex flex-wrap gap-2">
              {[true, false].map((on) => (
                <label key={String(on)} className="mf-choice">
                  <input
                    type="radio"
                    name="sombra"
                    checked={shade === on}
                    onChange={() => setShade(on)}
                    className="sr-only"
                  />
                  {on ? words.sombra.con : words.sombra.sin}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <p className="m-0 mt-5 leading-relaxed text-ash">{words.sombra.texto}</p>
      </>
    ),
    acabado: (
      <ul className="m-0 mt-6 grid list-none grid-cols-2 gap-x-6 gap-y-4 p-0 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {finishes.map(({ name, color, roughness, metal }) => (
          <li key={name} className="flex items-center gap-3">
            <i
              aria-hidden="true"
              className="h-11 w-11 shrink-0 rounded-full border border-iron"
              style={{
                background: `radial-gradient(circle at 34% 28%, #fff ${metal ? 4 : 0}%, transparent ${Math.round(18 + (1 - roughness) * 34)}%), radial-gradient(circle at 60% 70%, transparent 40%, rgb(0 0 0 / 0.45)), ${color}`,
              }}
            />
            <span className="leading-tight">{words.acabados[name]}</span>
          </li>
        ))}
      </ul>
    ),
    partitura: (
      <div ref={sheet} className="mt-6">
        <ol className="m-0 list-none border-b border-iron p-0">
          {score.map(({ id, lines }) => (
            <li key={id} className="border-t border-iron">
              <button
                type="button"
                aria-pressed={voice === id}
                onClick={() => setVoice(voice === id ? null : id)}
                className={cn(
                  "group block w-full cursor-pointer py-3 text-left",
                  voice && voice !== id && "opacity-60",
                )}
              >
                <span className="flex items-baseline gap-2">
                  <i aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLOURS[id] }} />
                  <span className="underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-ember group-aria-pressed:decoration-ember">
                    {words.partitura.filas[id](lines.length)}
                  </span>
                </span>
                <span aria-hidden="true" className="relative mt-2 block h-14">
                  <svg viewBox="0 0 60 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                    {lines.map((values, i) => (
                      <path
                        key={i}
                        d={draw(values)}
                        fill="none"
                        stroke={COLOURS[id]}
                        strokeWidth={voice === id ? 2.4 : 1.6}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </svg>
                  <i className="mf-playhead" />
                </span>
              </button>
            </li>
          ))}
        </ol>
        {live ? (
          <div className="mt-2 flex items-center gap-4">
            <input
              ref={range}
              type="range"
              min={0}
              max={1000}
              defaultValue={0}
              aria-label={words.partitura.momento}
              className="mf-range flex-1"
              disabled={!ready}
              onChange={(event) => seek(Number(event.target.value) / 1000)}
            />
            <button
              type="button"
              className="mf-tool"
              disabled={!ready}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? ui.parar : ui.seguir}
            </button>
          </div>
        ) : null}
        <p className="m-0 text-sm text-ash">{live ? words.partitura.ayuda : null}</p>
      </div>
    ),
    peso: (
      <dl className="m-0 mt-6 grid gap-5">
        {(
          [
            [words.pesos.raw, weights.raw, "#8b8579", null],
            [words.pesos.packed, weights.packed, "#45cfe0", null],
            [words.pesos.motion, weights.motion, "#45cfe0", words.pesos.viaja(String(weights.motionSent))],
            [words.pesos.loop, weights.loop, "#8b8579", null],
          ] as const
        ).map(([label, value, colour, note]) => (
          <div key={label}>
            <dt className="flex items-baseline justify-between gap-4">
              <span>{label}</span>
            </dt>
            <dd className="m-0 mt-1.5 flex items-center gap-3">
              <i
                aria-hidden="true"
                className="h-3 min-w-0.5 rounded-r-[3px]"
                style={{ width: `${(value / weights.raw) * 74}%`, background: colour }}
              />
              <span className="font-mono text-sm whitespace-nowrap tabular-nums">
                {kb(value)}
                {note ? <span className="text-ash">, {note}</span> : null}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    ),
  };

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <BenchStage
        bench={bench}
        machine={machine}
        head={head}
        skin={skin === "arcilla" && !shade ? "barro" : skin}
        follow={row?.follow ?? NOBODY}
        className="sticky top-0 z-10 h-[42svh] min-h-64 lg:h-svh"
        words={{ escena: ui.escena, alt: TEXT[lang].kiln.alt, cargando: ui.cargando }}
        overlay={row?.follow.map((_, i) => (
          <div key={`${row.id}-${i}`} data-mf-anchor={`follow-${i}`} className="absolute top-0 left-0">
            <i className="mf-ring" />
          </div>
        ))}
      />

      <div className="border-t border-iron bg-soot px-[var(--mf-gutter)] lg:border-t-0 lg:border-l lg:px-14">
        <div className="pt-10 pb-6 lg:pt-32">
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-6">
            <Link href={home} className="mf-link">
              {ui.todas}
            </Link>
            <Link
              href={lang === "es" ? "/workshop/making-of" : "/taller/como-se-hace"}
              hrefLang={lang === "es" ? "en" : "es"}
              lang={lang === "es" ? "en" : "es"}
              className="mf-link"
            >
              {ui.otroIdioma}
            </Link>
          </p>
          <h1 className="m-0 mt-6 font-display text-[clamp(2.5rem,11vw,4.5rem)] leading-[0.95]">{words.titulo}</h1>
          <p className="m-0 mt-6 max-w-[34rem] text-lg leading-relaxed">
            {bench.mode === "photo" ? `${words.resumen} ${ui.sin3d}` : words.entrada}
          </p>
          <nav aria-label={words.indice}>
            <ol className="m-0 mt-5 flex list-none flex-wrap gap-x-6 p-0">
              {words.capitulos.map(({ id, corto }, i) => (
                <li key={id}>
                  <a href={`#${id}`} className="mf-link" aria-current={chapter === id ? "step" : undefined}>
                    {i + 1}. {corto}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div ref={chapters}>
          {words.capitulos.map(({ id, titulo, texto }) => (
            <section
              key={id}
              id={id}
              data-chapter={id}
              aria-labelledby={`t-${id}`}
              className="scroll-mt-[calc(max(42svh,16rem)-1px)] border-t border-iron py-14 lg:min-h-[78svh] lg:scroll-mt-0 lg:py-24"
            >
              <h2 id={`t-${id}`} className="m-0 font-display text-3xl leading-tight lg:text-5xl">
                {titulo}
              </h2>
              <p className="m-0 mt-5 max-w-[36rem] text-lg leading-relaxed text-ash">{texto}</p>
              {inside[id as Chapter]}
            </section>
          ))}
        </div>

        <section aria-labelledby="t-tuya" className="border-t border-iron py-14 lg:py-24">
          <h2 id="t-tuya" className="m-0 font-display text-3xl leading-tight lg:text-5xl">
            {words.pie.titulo}
          </h2>
          <ul className="m-0 mt-4 list-none p-0">
            <li>
              <a href={GUIDE} className="mf-link">
                {words.pie.guia}
              </a>
            </li>
            <li>
              <a href={`${SCRIPTS}/web.py`} className="mf-link">
                {words.pie.script}
              </a>
            </li>
            <li>
              <Link href={`${home}/${machine.slug}`} className="mf-link">
                {words.pie.abrir}
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
