"use client";

import type { PlayerRef } from "@remotion/player";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FORMATS, FORMAT_IDS, type FormatId, type FormatMeta } from "../../../formats";
import { buildPrompt } from "../../../formats/prompt";
import type { Plantilla } from "../../../lib/plantillas";
import { FPS, SILENT_SECONDS } from "../../../remotion/schema";
import { SiteFooter } from "../../_components/SiteFooter";
import { SiteHeader } from "../../_components/SiteHeader";
import { CopyPrompt } from "../CopyPrompt";
import { GuionText } from "../GuionText";
import { Swatches } from "../Swatches";
import type { Cues } from "./cues";
import type { Tuned } from "./LookTuner";
import { LivePlayer } from "./LivePlayer";
import { Timeline } from "./timeline/Timeline";
import { useDock } from "./useDock";
import { Yours, type Own } from "./Yours";

/** leva is a development tool: only downloaded with `?ajustes=1`. */
const LookTuner = dynamic(() => import("./LookTuner"), { ssr: false });

const SIZES = {
  vertical: { width: 1080, height: 1920, label: "9:16" },
  horizontal: { width: 1920, height: 1080, label: "16:9" },
} as const;

/** Where each format's timeline is written. `revelado` was the first scene, before there were formats. */
const TIMELINE_FILES: Record<FormatId, string> = {
  revelado: "objectReveal",
  producto: "producto",
  datos: "datos",
  explotada: "explotada",
  boceto: "boceto",
  maqueta: "maqueta",
  pasos: "pasos",
};

const pad = (value: number) => String(value).padStart(2, "0");

/** Keeps the page's address in step with what is on screen, without a reload. */
const setQuery = (name: string, value: string | null) => {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(window.history.state, "", url);
};

/**
 * A format, live: the real video component inside Remotion's player, so what
 * you see (and tune) here is what `npm run reel` renders. Its ready-made
 * scripts (guiones/ with a `plantilla:` header) switch what the player shows
 * and what «Usar esta plantilla» copies.
 */
export function FormatLive({
  formatId,
  plantillas,
  cues,
}: {
  formatId: FormatId;
  plantillas: Plantilla[];
  cues: Cues;
}) {
  const format: FormatMeta = FORMATS[formatId];
  const [shape, setShape] = useState<keyof typeof SIZES>("vertical");
  /** No live 3D here: the player shows the clip, which only exists in 16:9. */
  const [clip, setClip] = useState(false);
  const [tuning, setTuning] = useState(false);
  const [tuned, setTuned] = useState<Tuned | null>(null);
  const [plantillaId, setPlantillaId] = useState<string | null>(plantillas[0]?.id ?? null);
  /** The visitor's own title and colours. The 3D catches up when it can: typing never waits for it. */
  const [own, setOwn] = useState<Own>({});
  const shownOwn = useDeferredValue(own);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setTuning(query.has("ajustes"));
    const wanted = query.get("plantilla");
    if (wanted && plantillas.some((plantilla) => plantilla.id === wanted)) setPlantillaId(wanted);
    if (query.get("formato") === "16:9") setShape("horizontal");
  }, [plantillas]);

  /** The [[mark]] the video is at. Only changes when the video gets to another one. */
  const [mark, setMark] = useState<string | null>(null);
  const player = useRef<PlayerRef>(null);
  const screen = useRef<HTMLDivElement>(null);
  const beats = useMemo(
    () => Object.entries(cues).sort(([, a], [, b]) => a - b),
    [cues],
  );
  /** Whoever draws the time: the timeline further down. */
  const clock = useRef<((seconds: number) => void) | null>(null);
  const onTime = useCallback(
    (seconds: number) => {
      clock.current?.(seconds);
      const past = beats.filter(([, at]) => at <= seconds + 1 / FPS);
      setMark(past.at(-1)?.[0] ?? null);
    },
    [beats],
  );
  const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const docked = useDock(screen, !clip);
  const playFrom = useCallback((seconds: number) => {
    player.current?.seekTo(Math.round(seconds * FPS));
    if (!isCalm()) player.current?.play();
  }, []);
  /** Takes the video to the word where a mark falls. */
  const jump = useCallback(
    (name: string) => {
      playFrom(cues[name]);
      const box = screen.current?.getBoundingClientRect();
      // From the end of a long page on a phone, the video is out of sight.
      if (!docked && box && (box.bottom < box.height * 0.5 || box.top > window.innerHeight * 0.6)) {
        screen.current?.scrollIntoView({ block: "start", behavior: isCalm() ? "auto" : "smooth" });
      }
    },
    [cues, docked, playFrom],
  );
  /** While somebody writes, the video waits with the title in place. */
  const still = (cues.titulo ?? 0) + 1.2;
  const onText = useCallback(
    (writing: boolean) => {
      if (writing) {
        // In this order: a jump made while playing goes on playing afterwards.
        player.current?.seekTo(Math.round(still * FPS));
        player.current?.pause();
      } else if (!isCalm()) player.current?.play();
    },
    [still],
  );
  const onMark = clip ? undefined : jump;

  const onUnavailable = useCallback(() => setClip(true), []);
  const onTuned = useCallback((value: Tuned) => setTuned(value), []);

  const plantilla = plantillas.find((item) => item.id === plantillaId) ?? null;

  const choose = useCallback(
    (id: string) => {
      setPlantillaId(id);
      // The template brings its own texts and colours: drop what was there.
      setTuned(null);
      setOwn({});
      setQuery("plantilla", id === plantillas[0]?.id ? null : id);
    },
    [plantillas],
  );

  const inputProps = useMemo(() => {
    const { colores, ...text } = shownOwn;
    return {
      ...format.ejemplo,
      ...plantilla?.contenido,
      ...text,
      // No voice: the preview plays silent, at the format's default beats.
      guion: "",
      narrador: format.narradorSugerido,
      guias: false,
      voz: null,
      ...(tuned?.colors ?? colores ?? plantilla?.colores ?? format.colores),
      ajustes: tuned?.ajustes ?? null,
    };
  }, [format, plantilla, tuned, shownOwn]);

  /** What the form shows: the template's, until somebody changes it. */
  const content: Record<string, unknown> = { ...format.ejemplo, ...plantilla?.contenido };
  const mine = {
    titulo: own.titulo ?? String(content.titulo ?? ""),
    subtitulo: own.subtitulo ?? String(content.subtitulo ?? ""),
    colores: own.colores ?? plantilla?.colores ?? format.colores,
  };

  const size = SIZES[clip ? "horizontal" : shape];
  const index = FORMAT_IDS.indexOf(formatId);
  const count = FORMAT_IDS.length;
  const previous = FORMATS[FORMAT_IDS[(index - 1 + count) % count]];
  const next = FORMATS[FORMAT_IDS[(index + 1) % count]];
  const { titulo, subtitulo, colores } = mine;
  const prompt = buildPrompt(
    format,
    plantilla ? { ...plantilla, colores, contenido: { ...plantilla.contenido, titulo, subtitulo } } : undefined,
  );

  const parametros = [
    { nombre: "titulo", que: "Texto grande del vídeo." },
    { nombre: "subtitulo", que: "Línea bajo el título. Puede ir vacía." },
    {
      nombre: "colorPrincipal",
      que: "La marca: el objeto protagonista, el brillo y la palabra que suena.",
    },
    { nombre: "colorSecundario", que: "Piezas de apoyo y luces." },
    { nombre: "fondo", que: "El fondo. El color del texto se calcula solo." },
    ...format.parametros,
  ];

  return (
    <>
      <SiteHeader current="galeria" />
      <main id="contenido" className="px-[var(--mf-gutter)] py-10 lg:py-14">
        <nav aria-label="Ruta" className="mb-8 font-mono text-sm text-ash">
          <Link href="/galeria" className="mf-link min-h-0 text-sm">
            Galería
          </Link>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <span aria-current="page" className="text-bone">
            {format.nombre}
          </span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* The player stays in view while the specs scroll past it. */}
          <div className="lg:sticky lg:top-6 lg:col-span-6 lg:self-start">
            <div
              ref={screen}
              className="mx-auto scroll-mt-4 border border-iron bg-soot"
              style={{
                // Never taller than the window, whatever the shape.
                maxWidth: `calc((100svh - 10rem) * ${size.width / size.height})`,
                // Keeps its place while the video is docked. The clip has a caption under it.
                aspectRatio: clip ? undefined : `${size.width} / ${size.height}`,
              }}
            >
              <div className={docked ? "mf-dock" : undefined}>
                <div
                  className="mx-auto"
                  style={docked ? { maxWidth: `calc(34svh * ${size.width / size.height})` } : undefined}
                >
                  <LivePlayer
                    key={shape}
                    formatId={formatId}
                    width={size.width}
                    height={size.height}
                    inputProps={inputProps}
                    clip={clip}
                    onUnavailable={onUnavailable}
                    player={player}
                    still={still}
                    onTime={onTime}
                    small={docked}
                    ownExample={plantilla === null || plantilla.id === plantillas[0]?.id}
                  />
                </div>
              </div>
            </div>
            {clip ? null : (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <div
                  role="group"
                  aria-label="Proporción del vídeo"
                  className="flex gap-2 font-mono text-sm"
                >
                  {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={shape === key}
                      onClick={() => {
                        setShape(key);
                        setQuery("formato", key === "horizontal" ? "16:9" : null);
                      }}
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
                <p className="m-0 font-mono text-xs text-ash">
                  Vista previa muda · {SILENT_SECONDS} s
                </p>
              </div>
            )}
            {clip ? null : (
              <ol
                aria-label="Golpes del vídeo"
                className="m-0 mt-4 flex list-none flex-wrap justify-center gap-x-1 p-0"
              >
                {beats.map(([name, at]) => (
                  <li key={name}>
                    <button
                      type="button"
                      aria-current={mark === name ? "true" : undefined}
                      onClick={() => jump(name)}
                      className="mf-beat"
                    >
                      {name}
                      <span className="block text-ash">
                        {at.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="min-w-0 lg:col-span-5 lg:col-start-8">
            <p className="m-0 font-mono text-sm text-ash tabular-nums">
              Formato {pad(index + 1)} de {pad(count)}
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

            {plantillas.length > 0 ? (
              <section aria-labelledby="plantillas" className="mt-9">
                <div className="flex items-baseline justify-between gap-4">
                  <h2
                    id="plantillas"
                    className="m-0 font-display text-3xl leading-none font-bold uppercase"
                  >
                    Plantillas listas
                  </h2>
                  <span className="font-mono text-xs text-ash tabular-nums">
                    {pad(plantillas.length)}
                  </span>
                </div>
                <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
                  Vídeos completos con su marca inventada, sus colores y su guion. Elige el más
                  parecido al tuyo y cambia solo lo que haga falta.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Plantilla que se ve en el reproductor"
                  className="mt-4 grid gap-2 sm:grid-cols-2"
                >
                  {plantillas.map((item) => {
                    const on = item.id === plantilla?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => choose(item.id)}
                        className={`flex min-h-14 cursor-pointer items-center gap-3 border px-3 py-2.5 text-left transition-colors ${
                          on ? "border-ember bg-coal" : "border-iron hover:border-ash"
                        }`}
                      >
                        <Swatches colores={item.colores} />
                        <span className="min-w-0">
                          <span className="block text-sm leading-snug font-medium text-bone">
                            {item.nombre}
                          </span>
                          <span className="block truncate font-mono text-xs text-ash">
                            {String(item.contenido.titulo ?? "").replace(/\n/g, " ")}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {clip ? null : (
              <Yours
                {...mine}
                changed={Object.keys(own).length > 0}
                onChange={(part) => setOwn((now) => ({ ...now, ...part }))}
                onText={onText}
                onReset={() => setOwn({})}
              />
            )}

            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
              <CopyPrompt
                prompt={prompt}
                label={plantilla ? "Usar esta plantilla" : "Usar este formato"}
              />
              {tuning ? (
                <a href={`/galeria/${formatId}`} className="mf-link">
                  Cerrar ajustes
                </a>
              ) : (
                // The panel needs a mouse: hidden on touch screens.
                <span className="pointer-coarse:hidden">
                  <a
                    href={`/galeria/${formatId}?ajustes=1${plantilla && plantilla.id !== plantillas[0]?.id ? `&plantilla=${plantilla.id}` : ""}`}
                    className="mf-link"
                  >
                    Abrir ajustes
                  </a>
                </span>
              )}
            </div>
            {plantilla ? (
              <p className="m-0 mt-3 font-mono text-xs leading-relaxed break-words text-ash">
                guiones/{plantilla.id}.md · npm run reel -- {plantilla.id}
              </p>
            ) : null}

            {plantilla && plantilla.guion.length > 0 ? (
              <section aria-labelledby="guion" data-dock="" className="mt-12">
                <h2
                  id="guion"
                  className="m-0 font-display text-3xl leading-none font-bold uppercase"
                >
                  Lo que dice la voz
                </h2>
                <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
                  {clip
                    ? "Cada marca dice en qué palabra pasa algo en la animación."
                    : "Cada marca dice en qué palabra pasa algo en la animación: púlsala y el vídeo salta a ese golpe."}{" "}
                  Con voz, el vídeo dura lo que dure la locución.
                </p>
                <GuionText
                  guion={plantilla.guion}
                  className="mt-5"
                  current={mark}
                  onMark={onMark}
                />
              </section>
            ) : null}

            {clip ? null : (
              <Timeline
                player={player}
                clock={clock}
                code={`https://github.com/carloslopezparga/motionforge/blob/main/src/timelines/${TIMELINE_FILES[formatId]}.ts`}
                onPlayFrom={playFrom}
              />
            )}

            <h2 className="m-0 mt-12 font-display text-3xl leading-none font-bold uppercase">
              Qué se puede cambiar
            </h2>
            <SpecList
              items={parametros.map((parametro) => ({
                term: parametro.nombre,
                text: parametro.que,
              }))}
            />

            <h2 className="m-0 mt-10 font-display text-3xl leading-none font-bold uppercase">
              Marcas del guion
            </h2>
            <SpecList
              items={format.marcas.map((marca) => ({
                term: marca.nombre,
                shown: onMark ? (
                  <button
                    type="button"
                    aria-current={mark === marca.nombre ? "true" : undefined}
                    onClick={() => onMark(marca.nombre)}
                    className="mf-mark -ml-[0.4rem]"
                  >
                    [[{marca.nombre}]]
                  </button>
                ) : (
                  `[[${marca.nombre}]]`
                ),
                text: marca.que,
              }))}
            />

            <p className="m-0 mt-10 max-w-[34rem] leading-relaxed text-ash">
              {tuning
                ? "El panel de la esquina cambia los colores, la luz y el postprocesado en vivo. «Copiar ajustes» copia el resultado para pegarlo en la cabecera del guion o en un mensaje a Claude."
                : "Con el panel de ajustes (en ordenador) puedes mover los colores, el bloom, el desenfoque o el grano en vivo y copiar el resultado para tu vídeo."}
            </p>

            <nav
              aria-label="Otros formatos"
              className="mt-10 grid grid-cols-2 gap-px overflow-clip border border-iron bg-iron"
            >
              <Link
                href={`/galeria/${previous.id}`}
                className="group flex min-h-20 flex-col justify-center bg-soot px-4 py-3"
              >
                <span className="font-mono text-xs text-ash">← Anterior</span>
                <span className="mt-1 text-sm leading-snug font-medium text-bone underline decoration-transparent underline-offset-4 group-hover:decoration-ember">
                  {previous.nombre}
                </span>
              </Link>
              <Link
                href={`/galeria/${next.id}`}
                className="group flex min-h-20 flex-col items-end justify-center bg-soot px-4 py-3 text-right"
              >
                <span className="font-mono text-xs text-ash">Siguiente →</span>
                <span className="mt-1 text-sm leading-snug font-medium text-bone underline decoration-transparent underline-offset-4 group-hover:decoration-ember">
                  {next.nombre}
                </span>
              </Link>
            </nav>
          </div>
        </div>
      </main>
      <SiteFooter />

      {tuning ? (
        <LookTuner
          colors={plantilla?.colores ?? format.colores}
          look={format.look}
          onChange={onTuned}
        />
      ) : null}
    </>
  );
}

/**
 * Name and explanation, one row each. The name sits on its own line on narrow
 * screens and in a fixed column from `sm`, so long names never squeeze the text.
 */
function SpecList({ items }: { items: { term: string; shown?: ReactNode; text: string }[] }) {
  return (
    <dl className="m-0 mt-4 text-sm">
      {items.map((item) => (
        <div
          key={item.term}
          className="grid gap-x-6 gap-y-1 border-t border-iron py-2.5 sm:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)]"
        >
          <dt className="font-mono break-words text-bone">{item.shown ?? item.term}</dt>
          <dd className="m-0 leading-relaxed text-ash">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}
