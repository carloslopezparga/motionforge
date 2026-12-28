"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { hasWebGL2 } from "../lib/deviceTier";
import { cn } from "../lib/utils";
import type { MachineText } from "./content";
import { UI } from "./content";
import { codeUrl } from "./machines";
import type { MachineClock, Skin } from "./Machine";
import type { StageApi } from "./Stage";
import { buildArrival, buildFlight, buildLoop, toShot, type Shot } from "./timeline";
import type { BakedHead, Lang, MachineMeta } from "./types";

gsap.registerPlugin(useGSAP);

/** three.js is only downloaded when there is something to draw with it. */
const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** The pictures go at 18 frames per second; up close, the loop reads better slower. */
const SLOWER = 1.7;
/** Under this, it draws fewer pixels. A phone saving battery stays at 30 on purpose. */
const SLOW_FPS = 26;
const LOWEST = 5;
const HIGHEST = 68;
const SKINS: Skin[] = ["acabado", "arcilla", "malla"];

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

class StageBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** `#3` at the end of the address opens the page at part 3. */
const partInAddress = (machine: MachineMeta) =>
  machine.parts[Number(window.location.hash.slice(1)) - 1]?.id ?? null;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function Viewer({ lang, machine, head, text, facts, children }: Props) {
  const ui = UI[lang];
  const seconds = head.seconds * SLOWER;

  const stage = useRef<HTMLDivElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const clock = useRef<MachineClock | null>(null);
  const api = useRef<StageApi | null>(null);
  const loop = useRef<gsap.core.Timeline | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());

  const rest = useMemo<Shot>(
    () => toShot({ ...head.view, zoom: 1 }),
    [head],
  );
  const shot = useRef<Shot>({ ...rest });
  /** Where the camera goes when it first arrives: the whole machine, or the part in the address. */
  const first = useRef<Shot>(rest);

  const [mode, setMode] = useState<"pending" | "3d" | "photo">("pending");
  const [ready, setReady] = useState(false);
  const [calm, setCalm] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [skin, setSkin] = useState<Skin>("acabado");
  const [open, setOpen] = useState<string | null>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [sharpness, setSharpness] = useState(2);

  // What this browser can do. Runs once, on the client.
  useEffect(() => {
    setMode(hasWebGL2() ? "3d" : "photo");
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCalm(query.matches);
    update();
    setPlaying(!query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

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
  }, [machine, viewOf]);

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

  // Nothing moves where nobody can see it.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let near = true;
    const update = () => setOnScreen(near && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setMode("photo"), []);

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

  // The loop of the machine and the arrival of the camera.
  const { contextSafe } = useGSAP(
    () => {
      if (!ready) return;
      const machineLoop = gsap.timeline({ repeat: -1, paused: true });
      buildLoop(machineLoop, clock.current, seconds);
      machineLoop.eventCallback("onUpdate", () => report(machineLoop.progress()));
      loop.current = machineLoop;

      const look = () => api.current?.look(shot.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        Object.assign(shot.current, first.current);
        look();
      } else {
        const arrival = gsap.timeline({ onUpdate: look });
        buildArrival(arrival, shot.current, first.current);
      }
      return () => {
        loop.current = null;
      };
    },
    { dependencies: [ready, rest, seconds, report] },
  );

  useEffect(() => {
    if (!ready) return;
    if (playing && onScreen) loop.current?.play();
    else loop.current?.pause();
  }, [playing, onScreen, ready]);

  // A device that cannot keep up draws fewer pixels, not fewer frames. Only
  // measured while the machine runs: a stopped one draws nothing on purpose.
  useEffect(() => {
    if (!ready || !playing || !onScreen) return;
    let frames = 0;
    let since = performance.now();
    const count = () => {
      frames += 1;
      const now = performance.now();
      if (now - since < 1500) return;
      if ((frames * 1000) / (now - since) < SLOW_FPS) setSharpness((value) => Math.max(1, value - 0.5));
      frames = 0;
      since = now;
    };
    gsap.ticker.add(count);
    return () => gsap.ticker.remove(count);
  }, [ready, playing, onScreen]);

  const fly = contextSafe((to: Shot) => {
    gsap.killTweensOf(shot.current);
    const look = () => api.current?.look(shot.current);
    if (calm) {
      Object.assign(shot.current, to);
      look();
      return;
    }
    const flight = gsap.timeline({ onUpdate: look });
    buildFlight(flight, shot.current, to);
  });

  /** The camera follows the hand, and arrives a moment later. */
  const nudge = contextSafe((change: Partial<Shot>) => {
    gsap.to(shot.current, {
      ...change,
      duration: calm ? 0 : 0.5,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => api.current?.look(shot.current),
    });
  });

  const goal = useRef({ azimuth: rest.azimuth, elevation: rest.elevation, zoom: 1 });
  const show = (id: string | null) => {
    const to = viewOf(id);
    goal.current = { azimuth: to.azimuth, elevation: to.elevation, zoom: to.zoom };
    setOpen(id);
    fly(to);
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

  const turn = (azimuth: number, elevation: number, factor = 1) => {
    // Start from where the camera is, not from where it was going to.
    const { current } = goal;
    current.azimuth += azimuth;
    current.elevation = clamp(current.elevation + elevation, LOWEST, HIGHEST);
    current.zoom = clamp(current.zoom * factor, 0.75, 4);
    nudge({ ...current });
  };

  const spread = () => {
    const [a, b] = [...fingers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.currentTarget === hold.current) hold.current.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const { azimuth, elevation, zoom } = shot.current;
    goal.current = { azimuth, elevation, zoom };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const before = fingers.current.get(event.pointerId);
    if (!before || !hold.current) return;
    // A finger on a number is a click until it moves, or until there is another one.
    if (!hold.current.hasPointerCapture(event.pointerId)) {
      const moved = Math.hypot(event.clientX - before.x, event.clientY - before.y);
      if (moved < 5 && fingers.current.size < 2) return;
      hold.current.setPointerCapture(event.pointerId);
    }
    const apart = spread();
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.current.size >= 2) {
      const now = spread();
      if (apart > 0 && now > 0) turn(0, 0, now / apart);
      return;
    }
    const wide = hold.current.clientWidth;
    turn((-(event.clientX - before.x) / wide) * 210, ((event.clientY - before.y) / wide) * 130);
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    fingers.current.delete(event.pointerId);
  };

  /** On the scene, and on the numbers that float over it. */
  const grip = {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };

  // Zoom with the pinch of a trackpad (a wheel event with ctrl). A plain wheel
  // keeps scrolling the page. React's own listener cannot prevent the default.
  const zoomBy = useRef(turn);
  useEffect(() => {
    zoomBy.current = turn;
  });
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      zoomBy.current(0, 0, Math.exp(-event.deltaY * 0.01));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => turn(15, 0),
      ArrowRight: () => turn(-15, 0),
      ArrowUp: () => turn(0, 8),
      ArrowDown: () => turn(0, -8),
      "+": () => turn(0, 0, 1.25),
      "-": () => turn(0, 0, 0.8),
      Escape: showAll,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  const seek = (value: number) => {
    setPlaying(false);
    loop.current?.pause().progress(value / 1000);
    report(value / 1000);
  };

  const live = mode === "3d";

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)]">
      <div
        ref={stage}
        className="mf-bench sticky top-0 z-10 h-[46svh] min-h-72 lg:h-svh"
        data-mode={mode}
      >
        <div
          ref={hold}
          role="group"
          aria-label={live ? ui.escena : text.alt}
          tabIndex={live ? 0 : undefined}
          className={cn(
            "mf-hold absolute inset-0",
            live && "cursor-grab touch-pan-y active:cursor-grabbing",
          )}
          {...(live ? grip : {})}
          onKeyDown={live ? onKeyDown : undefined}
        >
          {/* The picture of the machine holds the place until the real one is there.
              Without 3D it stays, and it moves: it is the loop, as Blender drew it. */}
          <picture>
            {mode === "photo" && !calm ? (
              <source type="image/avif" srcSet={`/taller/${machine.id}.avif`} />
            ) : null}
            <img
              src={`/taller/${machine.id}.webp`}
              alt={live ? "" : text.alt}
              width={960}
              height={480}
              className={cn(
                "absolute inset-x-0 top-1/2 mx-auto w-full max-w-4xl -translate-y-1/2 px-6 transition-opacity duration-500",
                mode === "photo" && "mf-loop",
              )}
              style={{ opacity: ready && live ? 0 : 1 }}
            />
          </picture>
          {live ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 transition-opacity duration-500"
              style={{ opacity: ready ? 1 : 0 }}
            >
              <StageBoundary onError={onError}>
                <Stage
                  machine={machine}
                  head={head}
                  sharpness={sharpness}
                  skin={skin}
                  clock={clock}
                  api={api}
                  labels={labels}
                  onReady={onReady}
                />
              </StageBoundary>
            </div>
          ) : null}
        </div>

        <div className="mf-veil" aria-hidden="true" />

        {/* The same buttons are in the list, with words: these are only for the pointer. */}
        <div
          ref={labels}
          aria-hidden="true"
          {...grip}
          className={cn(
            "pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          {machine.parts.map((part, i) => (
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
        </div>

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
              onChange={(event) => seek(Number(event.target.value))}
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
        <p role="status" className="sr-only">
          {live && !ready ? ui.cargando : ""}
        </p>
      </div>

      <div className="border-t border-iron bg-soot px-[var(--mf-gutter)] py-10 lg:border-t-0 lg:border-l lg:px-10 lg:pt-28 lg:pb-14">
        {children}

        {mode === "photo" ? <p className="m-0 mt-6 leading-relaxed text-ash">{ui.sin3d}</p> : null}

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
