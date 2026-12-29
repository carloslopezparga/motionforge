"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { BenchStage } from "./BenchStage";
import type { MachineText } from "./content";
import { UI } from "./content";
import { codeUrl } from "./machines";
import type { Skin } from "./Machine";
import { toShot } from "./timeline";
import type { BakedHead, Lang, MachineMeta } from "./types";
import { useBench } from "./useBench";

/** The pictures go at 18 frames per second; up close, the loop reads better slower. */
const SLOWER = 1.7;
const SKINS = ["acabado", "arcilla", "malla"] as const satisfies Skin[];

type Props = {
  lang: Lang;
  machine: MachineMeta;
  head: BakedHead;
  text: MachineText;
  /** The real weight of what is being downloaded, measured when the page is built. */
  facts: { triangles: string; moving: number; kb: string };
  /** Heading, introduction and links: written by the server. */
  children: ReactNode;
};

/** `#3` at the end of the address opens the page at part 3. */
const partInAddress = (machine: MachineMeta) =>
  machine.parts[Number(window.location.hash.slice(1)) - 1]?.id ?? null;

export function Viewer({ lang, machine, head, text, facts, children }: Props) {
  const ui = UI[lang];
  const seconds = head.seconds * SLOWER;
  const range = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLOListElement>(null);

  const [skin, setSkin] = useState<Skin>("acabado");
  const [open, setOpen] = useState<string | null>(null);

  /** Writes the moment into the slider. Plain DOM: no React render per frame. */
  const report = useCallback(
    (progress: number) => {
      const el = range.current;
      if (!el) return;
      el.value = String(Math.round(progress * 1000));
      el.style.setProperty("--mf-at", `${progress * 100}%`);
      const format = (value: number) =>
        value.toLocaleString(lang === "es" ? "es-ES" : "en-GB", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
      el.setAttribute("aria-valuetext", ui.segundos(format(progress * seconds), format(seconds)));
    },
    [lang, seconds, ui],
  );

  const bench = useBench({ head, seconds, onProgress: report });
  const { rest, first, mode, live, ready, calm, playing, setPlaying, fly, seek } = bench;

  /** The view of a part, or of the whole machine. */
  const viewOf = useCallback(
    (id: string | null) => {
      const part = machine.parts.find((candidate) => candidate.id === id);
      return part ? toShot(part.view) : rest;
    },
    [machine, rest],
  );

  useEffect(() => {
    const id = partInAddress(machine);
    setOpen(id);
    first.current = viewOf(id);
  }, [machine, viewOf, first]);

  // The words of the part that has just been opened, always in sight.
  const focusOn = useRef<string | null>(null);
  useEffect(() => {
    if (focusOn.current) {
      document.getElementById(`boton-${focusOn.current}`)?.focus({ preventScroll: true });
      focusOn.current = null;
    }
    if (!open) return;
    list.current
      ?.querySelector("[data-open]")
      ?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [open, calm]);

  const show = (id: string | null) => {
    setOpen(id);
    fly(viewOf(id));
  };

  /** The same, and the address remembers it: it can be copied and shared. */
  const visit = (id: string | null) => {
    show(id);
    const number = machine.parts.findIndex((part) => part.id === id) + 1;
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", number ? `#${number}` : pathname + search);
  };

  const select = (id: string) => visit(open === id ? null : id);
  const showAll = () => visit(null);

  const showLatest = useRef(show);
  useEffect(() => {
    showLatest.current = show;
  });
  useEffect(() => {
    const onHash = () => showLatest.current(partInAddress(machine));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [machine]);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)]">
      <BenchStage
        bench={bench}
        machine={machine}
        head={head}
        skin={skin}
        className="mf-screen sticky top-0 z-10 h-[46svh] min-h-72 lg:h-svh"
        words={{ escena: ui.escena, alt: text.alt, cargando: ui.cargando }}
        onEscape={showAll}
        overlay={machine.parts.map((part, i) => (
            <div key={part.id} data-mf-anchor={part.id} className="absolute top-0 left-0">
              <button
                type="button"
                tabIndex={-1}
                className="mf-spot mf-spot-float pointer-events-auto touch-pan-y"
                data-on={open === part.id ? "" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(part.id)}
              >
                {i + 1}
              </button>
            </div>
          ))}
      >
        {live ? (
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-4 gap-y-1 px-[var(--mf-gutter)] pb-3 lg:pb-6">
            <button
              type="button"
              className="mf-tool min-w-24"
              onClick={() => setPlaying((value) => !value)}
              disabled={!ready}
            >
              {playing ? ui.parar : ui.seguir}
            </button>
            <input
              ref={range}
              type="range"
              min={0}
              max={1000}
              defaultValue={0}
              aria-label={ui.momento}
              className="mf-range min-w-32 flex-1"
              disabled={!ready}
              onChange={(event) => seek(Number(event.target.value) / 1000)}
            />
            <fieldset className="m-0 flex border-0 p-0 max-sm:hidden" disabled={!ready}>
              <legend className="sr-only">{ui.aspecto}</legend>
              {SKINS.map((name) => (
                <label key={name} className="mf-tool">
                  <input
                    type="radio"
                    name="aspecto"
                    value={name}
                    checked={skin === name}
                    onChange={() => setSkin(name)}
                    className="sr-only"
                  />
                  {ui.aspectos[name]}
                </label>
              ))}
            </fieldset>
          </div>
        ) : null}
      </BenchStage>

      <div className="border-t border-iron bg-soot px-[var(--mf-gutter)] py-10 lg:border-t-0 lg:border-l lg:px-10 lg:pt-28 lg:pb-14">
        {children}

        {mode === "photo" ? (
          <p className="m-0 mt-6 leading-relaxed text-ash">{bench.struggling ? ui.lento : ui.sin3d}</p>
        ) : null}
        {bench.struggling ? (
          <button type="button" className="mf-tool -ml-3" onClick={bench.insist}>
            {ui.insistir}
          </button>
        ) : null}

        <h2 className="m-0 mt-12 font-display text-3xl">{ui.piezas}</h2>
        <p className="m-0 mt-2 text-ash">{mode === "photo" ? ui.piezasLeer : ui.piezasPista}</p>
        <ol ref={list} className="m-0 mt-5 list-none border-b border-iron p-0">
          {machine.parts.map((part, i) => {
            const words = text.parts[part.id];
            const isOpen = open === part.id;
            const following = machine.parts.at(i + 1);
            const kind = /\.(py|tsx?|)$/.test(part.code ?? "")
              ? ui.codigo
              : /\.md$/.test(part.code ?? "")
                ? ui.documento
                : /\.json$/.test(part.code ?? "")
                  ? ui.datos
                  : ui.codigo;
            return (
              <li
                key={part.id}
                data-open={isOpen ? "" : undefined}
                className="scroll-mt-[calc(max(46svh,18rem)+0.5rem)] scroll-mb-4 border-t border-iron lg:scroll-mt-24"
              >
                <h3 className="m-0 text-lg font-semibold">
                  <button
                    id={`boton-${part.id}`}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`pieza-${part.id}`}
                    onClick={() => select(part.id)}
                    className="group flex min-h-14 w-full cursor-pointer items-center gap-4 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className={cn("mf-spot shrink-0", isOpen && "is-on")}
                    >
                      {i + 1}
                    </span>
                    <span className="underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember">
                      {words.titulo}
                    </span>
                  </button>
                </h3>
                <div id={`pieza-${part.id}`} hidden={!isOpen} className="mf-part pb-6 pl-12">
                  <p className="m-0 leading-relaxed text-ash">{words.texto}</p>
                  {part.code ? (
                    <a href={codeUrl(machine, part.code)} className="mf-link mt-1">
                      <span>
                        {kind}: <span className="font-mono text-sm">{part.code}</span>
                      </span>
                    </a>
                  ) : null}
                  {live ? (
                    <button
                      type="button"
                      className="mf-tool -ml-3 flex"
                      disabled={!ready}
                      onClick={() => {
                        focusOn.current = following?.id ?? part.id;
                        visit(following?.id ?? null);
                      }}
                    >
                      {following ? `${ui.luego}: ${text.parts[following.id].titulo}` : ui.verTodo}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
        {live ? (
          <button type="button" className="mf-tool mt-4 -ml-3" onClick={showAll} disabled={!ready}>
            {ui.verTodo}
          </button>
        ) : null}

        <p className="m-0 mt-8 text-sm leading-relaxed text-ash">{text.aviso}</p>
        <p className="m-0 mt-3 font-mono text-xs leading-relaxed text-ash tabular-nums">
          {ui.medidas(facts.triangles, facts.moving, facts.kb)}
        </p>
      </div>
    </div>
  );
}
