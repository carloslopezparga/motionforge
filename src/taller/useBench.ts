"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { hasWebGL2, insistsOn3D } from "../lib/deviceTier";
import { FULL_EFFORT, givesUp, keepUp } from "../lib/keepUp";
import type { MachineClock } from "./Machine";
import type { StageApi } from "./Stage";
import { buildArrival, buildFlight, buildLoop, toShot, type Shot } from "./timeline";
import type { BakedHead } from "./types";

gsap.registerPlugin(useGSAP);

const LOWEST = 5;
const HIGHEST = 68;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

type Options = {
  head: BakedHead;
  /** How long a turn of the loop lasts on the page. */
  seconds: number;
  /** Called at every step of the loop, from 0 to 1. Must not change between renders. */
  onProgress: (progress: number) => void;
};

/**
 * A machine on its bench: its loop, its camera and the hand that turns it.
 * `Viewer` and `MakingOf` put different words around the same thing.
 */
export function useBench({ head, seconds, onProgress }: Options) {
  const stage = useRef<HTMLDivElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const clock = useRef<MachineClock | null>(null);
  const api = useRef<StageApi | null>(null);
  const loop = useRef<gsap.core.Timeline | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());

  const rest = useMemo<Shot>(() => toShot({ ...head.view, zoom: 1 }), [head]);
  const shot = useRef<Shot>({ ...rest });
  /** Where the camera goes when it first arrives. The whole machine, unless somebody says so before. */
  const first = useRef<Shot>(rest);
  const goal = useRef({ azimuth: rest.azimuth, elevation: rest.elevation, zoom: 1 });

  const [mode, setMode] = useState<"pending" | "3d" | "photo">("pending");
  const [ready, setReady] = useState(false);
  const [calm, setCalm] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [effort, setEffort] = useState(FULL_EFFORT);
  const [insisted, setInsisted] = useState(false);
  const struggling = givesUp(effort);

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

  // The loop of the machine and the arrival of the camera.
  const { contextSafe } = useGSAP(
    () => {
      if (!ready) return;
      const machineLoop = gsap.timeline({ repeat: -1, paused: true });
      buildLoop(machineLoop, clock.current, seconds);
      machineLoop.eventCallback("onUpdate", () => onProgress(machineLoop.progress()));
      onProgress(0);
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
    { dependencies: [ready, seconds, onProgress] },
  );

  useEffect(() => {
    if (!ready) return;
    if (playing && onScreen) loop.current?.play();
    else loop.current?.pause();
  }, [playing, onScreen, ready]);

  // A device that cannot keep up draws fewer pixels, not fewer frames; and if
  // not even so, it gets the recording. Only measured while the machine runs:
  // a stopped one draws nothing on purpose. `?modo=3d` insists.
  useEffect(() => {
    if (!ready || !playing || !onScreen || insisted || insistsOn3D()) return;
    let frames = 0;
    let since = performance.now();
    const count = () => {
      frames += 1;
      const now = performance.now();
      if (now - since < 1500) return;
      const fps = (frames * 1000) / (now - since);
      setEffort((before) => keepUp(before, fps, window.devicePixelRatio));
      frames = 0;
      since = now;
    };
    gsap.ticker.add(count);
    return () => gsap.ticker.remove(count);
  }, [ready, playing, onScreen, insisted]);

  useEffect(() => {
    if (!struggling) return;
    setMode("photo");
    setPlaying(false);
    setReady(false);
  }, [struggling]);

  /** The real one again, for whoever wants to turn it all the same. It waits, stopped: that costs nothing. */
  const insist = useCallback(() => {
    setInsisted(true);
    setEffort({ sharpness: 1, failures: 0 });
    setMode("3d");
    // The button that was pressed goes away.
    requestAnimationFrame(() => hold.current?.focus({ preventScroll: true }));
  }, []);

  /** Takes the camera to another view. */
  const fly = contextSafe((to: Shot) => {
    goal.current = { azimuth: to.azimuth, elevation: to.elevation, zoom: to.zoom };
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
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  /** Stops the machine at a moment of its loop, from 0 to 1. */
  const seek = (progress: number) => {
    setPlaying(false);
    loop.current?.pause().progress(progress);
    onProgress(progress);
  };

  return {
    stage,
    hold,
    labels,
    clock,
    api,
    rest,
    first,
    mode,
    live: mode === "3d",
    ready,
    calm,
    playing,
    setPlaying,
    sharpness: effort.sharpness,
    /** There is 3D, but this device cannot draw it: it was changed for the recording. */
    struggling,
    insist,
    onReady,
    onError,
    fly,
    seek,
    onKeyDown,
    /** On the scene, and on whatever floats over it. */
    grip: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
  };
}

export type Bench = ReturnType<typeof useBench>;
