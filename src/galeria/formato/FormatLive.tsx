"use client";

import type { PlayerRef } from "@remotion/player";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FormatId, FormatMeta } from "../../formats";
import { buildPrompt } from "../../formats/prompt";
import { pathOf, type Lang } from "../../i18n/lang";
import { optionAfter } from "../../lib/arrows";
import type { Plantilla } from "../../lib/plantillas";
import { FPS, SILENT_SECONDS } from "../../remotion/schema";
import { resolveTiming } from "../../timelines/pace";
import { CopyPrompt } from "../CopyPrompt";
import { GuionText } from "../GuionText";
import { Swatches } from "../Swatches";
import { WORDS } from "../words";
import { Compare, FINAL_FRAME } from "./Compare";
import type { Silent } from "./cues";
import type { Tuned } from "./LookTuner";
import { Export } from "./Export";
import { asProps, FIELDS } from "./fields";
import { FieldsForm } from "./FieldsForm";
import { LivePlayer } from "./LivePlayer";
import { Timeline } from "./timeline/Timeline";
import { fileName, readOwn, writeOwn, type Own } from "./own";
import { SendLink } from "./SendLink";
import { useDock } from "./useDock";
import { Yours } from "./Yours";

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

const TENTHS = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

const pad = (value: number) => String(value).padStart(2, "0");

type Neighbour = { id: FormatId; nombre: string };

/** Keeps the page's address in step with what is on screen, without a reload. */
const changeQuery = (change: (query: URLSearchParams) => void) => {
  const url = new URL(window.location.href);
  change(url.searchParams);
  window.history.replaceState(window.history.state, "", url);
};
const setQuery = (name: string, value: string | null) =>
  changeQuery((query) => {
    if (value === null) query.delete(name);
    else query.set(name, value);
  });

/**
 * A format, live: the real video component inside Remotion's player, so what
 * you see (and tune) here is what `npm run reel` renders. Its ready-made
 * scripts (guiones/ with a `plantilla:` header) switch what the player shows
 * and what «Usar esta plantilla» copies.
 */
export function FormatLive({
  lang,
  format,
  place,
  plantillas,
  silent,
}: {
  lang: Lang;
  /** With its texts already in that language. */
  format: FormatMeta;
  /** Where it is in the gallery, and what is on each side. */
  place: { index: number; count: number; previous: Neighbour; next: Neighbour };
  plantillas: Plantilla[];
  /** When the beats fall without a voice. */
  silent: Silent;
}) {
  const words = WORDS[lang];
  const formatId = format.id as FormatId;
  const fields = FIELDS[formatId];
  const here = pathOf("galeria", lang, formatId);
  const [shape, setShape] = useState<keyof typeof SIZES>("vertical");
  /** No live 3D here: the player shows the clip, which only exists in 16:9. */
  const [clip, setClip] = useState(false);
  const [tuning, setTuning] = useState(false);
  const [tuned, setTuned] = useState<Tuned | null>(null);
  const [plantillaId, setPlantillaId] = useState<string | null>(plantillas[0]?.id ?? null);
  /** The visitor's own title and colours. The 3D catches up when it can: typing never waits for it. */
  const [own, setOwn] = useState<Own>({});
  const shownOwn = useDeferredValue(own);
  /** They may have come in the address, in a link somebody sent. */
  const dropOwn = useCallback(() => {
    setOwn({});
    changeQuery((query) => writeOwn({}, fields, query));
  }, [fields]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setTuning(query.has("ajustes"));
    const wanted = query.get("plantilla");
    if (wanted && plantillas.some((plantilla) => plantilla.id === wanted)) setPlantillaId(wanted);
    if (query.get("formato") === "16:9") setShape("horizontal");
    setOwn(readOwn(query, fields, silent.cues));
  }, [plantillas, fields, silent]);

  // The address keeps up with what has been changed: reloading, going back or changing the language
  // loses nothing. A moment later, because a browser does not let it change with every letter.
  useEffect(() => {
    const timer = window.setTimeout(() => changeQuery((query) => writeOwn(own, fields, query)), 250);
    return () => window.clearTimeout(timer);
  }, [own, fields]);

  /** The [[mark]] the video is at. Only changes when the video gets to another one. */
  const [mark, setMark] = useState<string | null>(null);
  const player = useRef<PlayerRef>(null);
  const screen = useRef<HTMLDivElement>(null);
  /** Where the beats are: the ones that have been moved, and the others making way. */
  const cues = useMemo(
    () => resolveTiming(silent.cues, silent.pace, { cues: own.golpes, duration: SILENT_SECONDS }).cues,
    [silent, own.golpes],
  );
  const beats = useMemo(
    () => Object.entries(cues).sort(([, a], [, b]) => a - b),
    [cues],
  );
  /** Whoever draws the time: the timeline further down. */
  const clock = useRef<((seconds: number) => void) | null>(null);
  /** The frame of the final video, laid over the live one. Only of the format as it comes, and upright. */
  const [comparing, setComparing] = useState(false);
  const comparable = shape === "vertical" && !tuning;
  const finalSecond = FINAL_FRAME[formatId] / FPS;
  /** The video is at that frame: before it gets there, it still says where it was. */
  const arrived = useRef(false);
  const onTime = useCallback(
    (seconds: number) => {
      clock.current?.(seconds);
      // Anything that takes the video somewhere else ends the comparison.
      const there = Math.abs(seconds - finalSecond) < 0.5 / FPS;
      if (arrived.current && !there) setComparing(false);
      arrived.current = there;
      const past = beats.filter(([, at]) => at <= seconds + 1 / FPS);
      setMark(past.at(-1)?.[0] ?? null);
    },
    [beats, finalSecond],
  );
  /** Where the page freezes at every frame, nothing moves unless it is asked to. */
  const slowNow = useRef(false);
  const isCalm = () => slowNow.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    (writing: boolean, at = still) => {
      if (writing) {
        // In this order: a jump made while playing goes on playing afterwards.
        player.current?.seekTo(Math.round(at * FPS));
        player.current?.pause();
      } else if (!isCalm()) player.current?.play();
    },
    [still],
  );
  /** A beat is being moved: the video shows what happens there. */
  const onBeat = useCallback((name: string, to: number) => {
    setComparing(false);
    setOwn((now) => ({ ...now, golpes: { ...now.golpes, [name]: to } }));
    player.current?.seekTo(Math.round((to + 0.4) * FPS));
    player.current?.pause();
  }, []);
  /** And let go: from a moment before, to see it arrive. */
  const onBeatDone = useCallback(
    (name: string) => {
      if (!isCalm()) playFrom(Math.max(0, cues[name] - 0.8));
    },
    [cues, playFrom],
  );
  const onBeatsBack = useCallback(() => {
    setOwn((now) => {
      const rest = { ...now };
      delete rest.golpes;
      return rest;
    });
    changeQuery((query) => query.delete("golpe"));
  }, []);
  const onMark = clip ? undefined : jump;
  /** While the browser makes a file of the video, the live one waits. */
  const rest = useCallback(() => player.current?.pause(), []);
  const goOn = useCallback(() => {
    if (!isCalm()) player.current?.play();
  }, []);

  const onUnavailable = useCallback(() => setClip(true), []);
  const [slow, setSlow] = useState(false);
  /** What is on screen is the example of the format: the clip shows the same. */
  const asItComes = useRef(true);
  useEffect(() => {
    asItComes.current = Object.keys(own).length === 0 && plantillaId === (plantillas[0]?.id ?? null);
  }, [own, plantillaId, plantillas]);
  const onSlow = useCallback(() => {
    slowNow.current = true;
    setSlow(true);
    if (asItComes.current) {
      setClip(true);
      return;
    }
    // Nobody has recorded a clip with their title in it: theirs stays, standing still.
    player.current?.pause();
    player.current?.seekTo(Math.round(still * FPS));
  }, [still]);
  const onInsist = useCallback(() => setClip(false), []);
  const onTuned = useCallback((value: Tuned) => setTuned(value), []);

  const plantilla = plantillas.find((item) => item.id === plantillaId) ?? null;

  const choose = useCallback(
    (id: string) => {
      setPlantillaId(id);
      // The template brings its own texts and colours: drop what was there.
      setTuned(null);
      dropOwn();
      setQuery("plantilla", id === plantillas[0]?.id ? null : id);
      setComparing(false);
    },
    [plantillas, dropOwn],
  );
  const compare = useCallback(() => {
    // In this order: a jump made while playing goes on playing afterwards.
    player.current?.pause();
    arrived.current = player.current?.getCurrentFrame() === FINAL_FRAME[formatId];
    player.current?.seekTo(FINAL_FRAME[formatId]);
    if (plantillas[0]) choose(plantillas[0].id);
    setComparing(true);
  }, [choose, formatId, plantillas]);

  const inputProps = useMemo(() => {
    const { colores, campos, golpes, ...text } = shownOwn;
    const content: Record<string, unknown> = { ...format.ejemplo, ...plantilla?.contenido };
    return {
      ...content,
      ...text,
      ...asProps(fields, campos ?? {}, content),
      // No voice: the preview plays silent, at the format's default beats.
      guion: "",
      narrador: format.narradorSugerido,
      idioma: lang,
      guias: false,
      voz: null,
      golpes: golpes ?? null,
      ...(tuned?.colors ?? colores ?? plantilla?.colores ?? format.colores),
      ajustes: tuned?.ajustes ?? null,
    };
  }, [fields, format, lang, plantilla, tuned, shownOwn]);

  /** What the form shows: the template's, until somebody changes it. */
  const content: Record<string, unknown> = { ...format.ejemplo, ...plantilla?.contenido };
  const mine = {
    titulo: own.titulo ?? String(content.titulo ?? ""),
    subtitulo: own.subtitulo ?? String(content.subtitulo ?? ""),
    colores: own.colores ?? plantilla?.colores ?? format.colores,
  };
  const ownProps = asProps(fields, own.campos ?? {}, content);

  /** This page, with all that has been changed in it. */
  const linkToMine = useCallback(() => {
    const url = new URL(window.location.href);
    url.hash = "";
    url.searchParams.delete("ajustes");
    writeOwn(own, fields, url.searchParams);
    return url.href;
  }, [fields, own]);

  const size = SIZES[clip ? "horizontal" : shape];
  const { titulo, subtitulo, colores } = mine;
  const prompt = buildPrompt(
    format,
    plantilla ? { ...plantilla, colores, contenido: { ...plantilla.contenido, titulo, subtitulo, ...ownProps } } : undefined,
    lang,
  );

  const parametros = [
    ...Object.entries(words.comunes).map(([nombre, que]) => ({ nombre, que })),
    ...format.parametros,
  ];

  return (
    <>
      <main id="contenido" className="px-[var(--mf-gutter)] py-10 lg:py-14">
        <nav aria-label={words.ruta} className="mb-8 font-mono text-sm text-ash">
          <Link href={pathOf("galeria", lang)} className="mf-link min-h-0 text-sm">
            {words.galeria}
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
                    key={`${shape} ${clip}`}
                    lang={lang}
                    words={words}
                    formatId={formatId}
                    width={size.width}
                    height={size.height}
                    inputProps={inputProps}
                    clip={clip}
                    onUnavailable={onUnavailable}
                    slow={slow}
                    onSlow={onSlow}
                    onInsist={onInsist}
                    player={player}
                    still={still}
                    onTime={onTime}
                    small={docked}
                    ownExample={plantilla === null || plantilla.id === plantillas[0]?.id}
                  >
                    {comparing && comparable ? (
                      <Compare lang={lang} words={words.comparar} formatId={formatId} />
                    ) : null}
                  </LivePlayer>
                </div>
              </div>
            </div>
            {clip ? null : (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <div
                  role="group"
                  aria-label={words.proporcion}
                  className="flex gap-2 font-mono text-sm"
                >
                  {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={shape === key}
                      onClick={() => {
                        setShape(key);
                        setComparing(false);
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
                  {words.muda(SILENT_SECONDS)}
                </p>
                {comparable ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!comparing) compare();
                      else {
                        setComparing(false);
                        goOn();
                      }
                    }}
                    className="mf-link cursor-pointer text-sm"
                  >
                    {comparing ? words.comparar.cerrar : words.comparar.abrir}
                  </button>
                ) : null}
              </div>
            )}
            {comparing && comparable ? (
              <p role="status" className="mx-auto mb-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
                {words.comparar.texto}
              </p>
            ) : null}
            {clip ? null : (
              <ol
                aria-label={words.golpes}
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
                        {`${at.toLocaleString(lang, TENTHS)} s`}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="min-w-0 lg:col-span-5 lg:col-start-8">
            <p className="m-0 font-mono text-sm text-ash tabular-nums">
              {words.formatoDe(pad(place.index + 1), pad(place.count))}
            </p>
            <h1 className="m-0 mt-2 font-display text-[clamp(2.75rem,14.5vw,3.75rem)] leading-[0.9] font-extrabold uppercase lg:text-7xl">
              {format.nombre}
            </h1>
            <p className="m-0 mt-4 max-w-[34rem] text-lg leading-relaxed text-bone">
              {format.descripcion}
            </p>
            <p className="m-0 mt-3 max-w-[34rem] leading-relaxed text-ash">
              <span className="text-bone">{words.usalo}</span> {format.cuando}
            </p>

            {plantillas.length > 0 ? (
              <section aria-labelledby="plantillas" className="mt-9">
                <div className="flex items-baseline justify-between gap-4">
                  <h2
                    id="plantillas"
                    className="m-0 font-display text-3xl leading-none font-bold uppercase"
                  >
                    {words.plantillas}
                  </h2>
                  <span className="font-mono text-xs text-ash tabular-nums">
                    {pad(plantillas.length)}
                  </span>
                </div>
                <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
                  {words.plantillasIntro}
                </p>
                <div
                  role="radiogroup"
                  aria-label={words.plantillaElegida}
                  className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2"
                  onKeyDown={(event) => {
                    const to = optionAfter(event.key, plantillas.findIndex((item) => item.id === plantilla?.id), plantillas.length);
                    if (to === null) return;
                    event.preventDefault();
                    choose(plantillas[to].id);
                    (event.currentTarget.children[to] as HTMLElement).focus();
                  }}
                >
                  {plantillas.map((item) => {
                    const on = item.id === plantilla?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        // The group is one stop for the keyboard; inside, the arrows choose.
                        tabIndex={on ? 0 : -1}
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
                words={words}
                {...mine}
                own={
                  fields.length > 0 ? (
                    <FieldsForm
                      fields={fields}
                      words={words}
                      written={own.campos ?? {}}
                      shown={{ ...content, ...ownProps }}
                      beats={cues}
                      onChange={(part) => {
                        setComparing(false);
                        setOwn((now) => ({ ...now, campos: { ...now.campos, ...part } }));
                      }}
                      onText={onText}
                    />
                  ) : null
                }
                changed={Object.keys(own).length > 0}
                onChange={(part) => {
                  setComparing(false);
                  setOwn((now) => ({ ...now, ...part }));
                }}
                onText={onText}
                onReset={dropOwn}
              >
                <Export
                  lang={lang}
                  formatId={formatId}
                  name={fileName(own.titulo ?? "") || (plantilla?.id ?? formatId)}
                  width={size.width}
                  height={size.height}
                  inputProps={inputProps}
                  onStart={rest}
                  onEnd={goOn}
                />
                <SendLink words={words.enlace} title={titulo.replace(/\n/g, " ")} href={linkToMine} />
              </Yours>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
              <CopyPrompt
                prompt={prompt}
                lang={lang}
                label={plantilla ? words.usarPlantilla : words.usarFormato}
              />
              {tuning ? (
                <a href={here} className="mf-link">
                  {words.cerrarAjustes}
                </a>
              ) : (
                // The panel needs a mouse: hidden on touch screens.
                <span className="pointer-coarse:hidden">
                  <a
                    href={`${here}?ajustes=1${plantilla && plantilla.id !== plantillas[0]?.id ? `&plantilla=${plantilla.id}` : ""}`}
                    className="mf-link"
                  >
                    {words.abrirAjustes}
                  </a>
                </span>
              )}
            </div>
            {plantilla ? (
              <p className="m-0 mt-3 font-mono text-xs leading-relaxed break-words text-ash">
                {`guiones/${plantilla.archivo}.md · npm run reel -- ${plantilla.archivo}`}
              </p>
            ) : null}

            {plantilla && plantilla.guion.length > 0 ? (
              <section aria-labelledby="guion" data-dock="" className="mt-12">
                <h2
                  id="guion"
                  className="m-0 font-display text-3xl leading-none font-bold uppercase"
                >
                  {words.voz}
                </h2>
                <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
                  {`${clip ? words.vozIntro : words.vozIntroPulsa} ${words.vozDura}`}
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
                lang={lang}
                player={player}
                clock={clock}
                code={`https://github.com/carloslopezparga/motionforge/blob/main/src/timelines/${TIMELINE_FILES[formatId]}.ts`}
                beats={cues}
                pace={silent.pace}
                moved={own.golpes !== undefined}
                onPlayFrom={playFrom}
                onBeat={onBeat}
                onBeatDone={onBeatDone}
                onBeatsBack={onBeatsBack}
              />
            )}

            <h2 className="m-0 mt-12 font-display text-3xl leading-none font-bold uppercase">
              {words.cambiar}
            </h2>
            <SpecList
              items={parametros.map((parametro) => ({
                term: parametro.nombre,
                text: parametro.que,
              }))}
            />

            <h2 className="m-0 mt-10 font-display text-3xl leading-none font-bold uppercase">
              {words.marcas}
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
              {tuning ? words.ajustesPie.dentro : words.ajustesPie.fuera}
            </p>

            <nav
              aria-label={words.otros}
              className="mt-10 grid grid-cols-2 gap-px overflow-clip border border-iron bg-iron"
            >
              <Link
                href={pathOf("galeria", lang, place.previous.id)}
                className="group flex min-h-20 flex-col justify-center bg-soot px-4 py-3"
              >
                <span className="font-mono text-xs text-ash">{words.anterior}</span>
                <span className="mt-1 text-sm leading-snug font-medium text-bone underline decoration-transparent underline-offset-4 group-hover:decoration-ember">
                  {place.previous.nombre}
                </span>
              </Link>
              <Link
                href={pathOf("galeria", lang, place.next.id)}
                className="group flex min-h-20 flex-col items-end justify-center bg-soot px-4 py-3 text-right"
              >
                <span className="font-mono text-xs text-ash">{words.siguiente}</span>
                <span className="mt-1 text-sm leading-snug font-medium text-bone underline decoration-transparent underline-offset-4 group-hover:decoration-ember">
                  {place.next.nombre}
                </span>
              </Link>
            </nav>
          </div>
        </div>
      </main>
      {tuning ? (
        <LookTuner
          lang={lang}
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
