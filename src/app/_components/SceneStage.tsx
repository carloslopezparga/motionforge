"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  insistsOn3D,
  lowerQuality,
  pickDeviceTier,
  type DeviceTier,
  type RenderMode,
} from "../../lib/deviceTier";
import { isSlideshow } from "../../lib/keepUp";
import { resolvePalette } from "../../formats/palette";
import { revelado } from "../../formats/revelado";
import type { Look, Palette } from "../../formats/types";
import { cn } from "../../lib/utils";
import type { Quality } from "../../scenes/parts/PostFX";
import {
  OBJECT_REVEAL_WEB_CUES,
  OBJECT_REVEAL_WEB_SECONDS,
  buildObjectReveal,
  buildObjectRevealIdle,
  resolveObjectRevealTiming,
  type ObjectRevealThree,
} from "../../timelines/objectReveal";
import { collectSceneDom } from "../../timelines/shared";
import type { CanvasApi } from "./SceneCanvas";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** three.js, R3F, drei and postprocessing are only downloaded when needed. */
const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

/**
 * SceneStage — plays the "revelado" scene as a section of the website.
 *
 * It builds the SAME timeline the videos use (`buildObjectReveal`) and lets
 * GSAP's own clock run it, either on its own ("auto") or tied to the scroll
 * position ("scroll"). Around that it does the web-only housekeeping:
 *
 *   - picks 3D, MP4 or poster for this device before downloading anything;
 *   - loads the canvas lazily and never lets the text wait long for it;
 *   - lowers the quality when the frame rate drops;
 *   - stops rendering while the section is off screen.
 *
 * The text is whatever you pass as children. Mark what should be animated
 * with `data-mf` attributes (see src/scenes/SceneText.tsx).
 */
type Props = {
  /** The button of the ruler, and what its beats are called. */
  words: { repetir: string; golpes: Record<string, string> };
  /** Colours of the section. Defaults to the format's own. */
  palette?: Palette;
  /** Overrides the format's look. */
  look?: Look;
  /** "auto" plays on load, then idles. "scroll" scrubs with the scrollbar. */
  playback?: "auto" | "scroll";
  /** Shows the timeline ruler along the bottom edge. */
  ruler?: boolean;
  /** Lets the object lean towards the mouse (desktop only, web only). */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
};

/** How long the text waits for the canvas / the video before going ahead. */
const MAX_WAIT_MS = 3500;
/** Minimum time between two quality drops (shaders recompile in between). */
const DROP_COOLDOWN_MS = 4000;

const formatClock = (seconds: number) => {
  const whole = Math.floor(seconds);
  const hundredths = Math.floor((seconds - whole) * 100);
  return `00:${String(whole).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
};

/** WebGL can fail to start (blocked GPU, lost context): fall back quietly. */
class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }> {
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

const DEFAULT_PALETTE = resolvePalette({}, revelado.colores);

export function SceneStage({
  words,
  palette = DEFAULT_PALETTE,
  look = revelado.look,
  playback = "auto",
  ruler = true,
  interactive = true,
  className,
  children,
}: Props) {
  const root = useRef<HTMLElement>(null);
  const three = useRef<ObjectRevealThree | null>(null);
  const api = useRef<CanvasApi | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const rulerEl = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);

  const player = useRef<{
    main: gsap.core.Timeline;
    idle: gsap.core.Timeline | null;
  } | null>(null);
  /** Playhead positions, so a rebuild (quality change) continues seamlessly. */
  const resume = useRef({ main: 0, idle: 0 });
  const lastDrop = useRef(0);
  const dropsAtLowest = useRef(0);
  const visibleNow = useRef(true);

  const [tier, setTier] = useState<DeviceTier | null>(null);
  const [mode, setMode] = useState<RenderMode | null>(null);
  const [quality, setQuality] = useState<Quality>("medium");
  const [portrait, setPortrait] = useState(false);
  /** Bumped every time the canvas hands over a fresh set of objects. */
  const [readyTick, setReadyTick] = useState(0);
  const [mediaStarted, setMediaStarted] = useState(false);
  const [waited, setWaited] = useState(false);
  const [visible, setVisible] = useState(true);
  /** `?t=2.5` in the URL: hold the timeline at that second (for reviewing). */
  const [frozenAt, setFrozenAt] = useState<number | null>(null);

  // 1. Decide what this device gets. Runs once, on the client.
  useEffect(() => {
    const picked = pickDeviceTier();
    setTier(picked);
    setMode(picked.mode);
    setQuality(picked.quality);
    setPortrait(window.matchMedia("(orientation: portrait)").matches);
    const t = new URLSearchParams(window.location.search).get("t");
    if (t !== null && Number.isFinite(Number(t))) setFrozenAt(Math.max(0, Number(t)));
  }, []);

  // 2. Don't render what nobody can see.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        update();
      },
      { rootMargin: "120px" },
    );
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // 3. The text never waits forever for the picture.
  useEffect(() => {
    if (mode !== "3d" && mode !== "video") return;
    const timer = window.setTimeout(() => setWaited(true), MAX_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const onReady = useCallback(() => setReadyTick((tick) => tick + 1), []);

  const qualityNow = useRef(quality);
  useEffect(() => {
    qualityNow.current = quality;
  }, [quality]);

  const onDecline = useCallback((measures: readonly number[]) => {
    const now = performance.now();
    if (now - lastDrop.current < DROP_COOLDOWN_MS) return;
    lastDrop.current = now;
    const insists = insistsOn3D();
    const lower = lowerQuality(qualityNow.current);
    // No graphics card: another two steps down would only be ten more seconds of slideshow.
    const hopeless = !insists && isSlideshow(measures);
    if (lower && !hopeless) {
      setQuality(lower);
      return;
    }
    // Already at the lowest quality and still struggling: stop using WebGL.
    dropsAtLowest.current += 1;
    if (hopeless || (dropsAtLowest.current >= 2 && !insists)) {
      const introDone = (player.current?.main.progress() ?? 0) >= 1;
      setMode(introDone ? "poster" : "video");
      setWaited(true); // the words go on: they were already moving
    }
  }, []);

  const onCanvasError = useCallback(() => setMode("video"), []);

  const { cues, duration } = useMemo(
    () =>
      resolveObjectRevealTiming({
        cues: OBJECT_REVEAL_WEB_CUES,
        duration: OBJECT_REVEAL_WEB_SECONDS,
      }),
    [],
  );
  const beats = useMemo(
    () => [
      { name: "intro", at: 0 },
      { name: "forma", at: cues.forma },
      { name: "titulo", at: cues.titulo },
      { name: "cierre", at: cues.cierre },
    ],
    [cues],
  );

  /** Writes the playhead into the ruler. Plain DOM: no React render per frame. */
  const report = useCallback(
    (time: number) => {
      const el = rulerEl.current;
      if (!el) return;
      el.style.setProperty("--mf-progress", String(Math.min(1, time / duration)));
      if (clock.current) clock.current.textContent = formatClock(Math.min(time, duration));
      beats.forEach((beat, i) => {
        const tick = ticks.current[i];
        if (tick) tick.toggleAttribute("data-on", time >= beat.at);
      });
    },
    [beats, duration],
  );

  const canvasReady = readyTick > 0;
  const armed =
    mode === "poster" ||
    (mode === "3d" && (canvasReady || waited)) ||
    (mode === "video" && (mediaStarted || waited));

  // 4. The timeline. Same builder as the videos; here GSAP's clock drives it.
  useGSAP(
    () => {
      const el = root.current;
      if (!el || !mode || !armed) return;

      // From here on the timeline owns the text: stop hiding it with CSS.
      el.removeAttribute("data-mf-pending");

      if (mode === "poster") {
        // A still image of the final state; the text simply is where it ends.
        report(duration);
        return;
      }

      const refs = {
        three: mode === "3d" ? three.current : null,
        dom: collectSceneDom(el),
      };

      const main = gsap.timeline({ paused: true });
      buildObjectReveal(main, refs, {
        palette,
        look,
        cues: OBJECT_REVEAL_WEB_CUES,
        duration,
      });
      main.eventCallback("onUpdate", () => report(main.time()));

      if (frozenAt !== null) {
        // Review mode: a still of the web version, like `remotion still`.
        main.totalTime(Math.min(frozenAt, duration));
        report(main.time());
        player.current = { main, idle: null };
        return () => {
          player.current = null;
        };
      }

      if (playback === "scroll") {
        ScrollTrigger.create({
          animation: main,
          trigger: el,
          start: "top top",
          end: "+=240%",
          pin: true,
          scrub: 0.6,
          // Lower the pixel ratio while the user is dragging the scrollbar.
          onUpdate: () => api.current?.regress(),
        });
        player.current = { main, idle: null };
        return () => {
          player.current = null;
        };
      }

      const idle = gsap.timeline({ paused: true });
      buildObjectRevealIdle(idle, refs);
      main.eventCallback("onComplete", () => {
        idle.play();
      });

      // Continue where the previous build stopped (0 on the first one).
      main.totalTime(resume.current.main);
      if (resume.current.idle > 0) idle.totalTime(resume.current.idle);
      report(main.time());

      player.current = { main, idle };
      if (visibleNow.current) {
        if (main.progress() < 1) main.play();
        else idle.play();
      }

      return () => {
        resume.current = { main: main.totalTime(), idle: idle.totalTime() };
        player.current = null;
      };
    },
    {
      scope: root,
      dependencies: [mode, armed, readyTick, palette, look, playback, duration, report, frozenAt],
      revertOnUpdate: true,
    },
  );

  // 5. Pause the clock too while hidden (the canvas pauses via `active`).
  useEffect(() => {
    visibleNow.current = visible;
    const current = player.current;
    if (!current?.idle) return;
    if (!visible) {
      current.main.pause();
      current.idle.pause();
    } else if (current.main.progress() < 1) {
      current.main.play();
    } else {
      current.idle.play();
    }
  }, [visible]);

  const replay = useCallback(() => {
    const current = player.current;
    if (!current) return;
    current.idle?.pause(0);
    current.main.restart();
    if (video.current) {
      video.current.currentTime = 0;
      void video.current.play().catch(() => {});
    }
  }, []);

  const orientation = portrait ? "tall" : "wide";
  const mediaPosition = portrait ? "50% 33%" : "71% 47%";
  const vars = {
    "--mf-stage-bg": palette.background,
    "--mf-stage-text": palette.text,
    "--mf-stage-muted": palette.textMuted,
    "--mf-stage-accent": palette.primary,
  } as CSSProperties;

  return (
    <section
      ref={root}
      data-mf-pending=""
      data-mode={mode ?? "pending"}
      className={cn("mf-stage relative isolate overflow-hidden", className)}
      style={vars}
    >
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {mode === "3d" ? (
          <div
            className="h-full w-full transition-opacity duration-500"
            style={{ opacity: canvasReady ? 1 : 0 }}
          >
            <CanvasBoundary onError={onCanvasError}>
              <SceneCanvas
                palette={palette}
                look={look}
                refs={three}
                onReady={onReady}
                quality={quality}
                interactive={interactive && Boolean(tier?.finePointer) && playback === "auto"}
                api={api}
                active={visible}
                onDecline={onDecline}
              />
            </CanvasBoundary>
          </div>
        ) : null}

        {mode === "video" ? (
          <video
            ref={video}
            className="h-full w-full object-cover"
            style={{ objectPosition: mediaPosition }}
            src={`/fallback/hero-${orientation}.mp4`}
            muted
            playsInline
            autoPlay
            preload="auto"
            onLoadedMetadata={(event) => {
              // After the 3D has given up half way, it goes on from where the words are.
              const at = player.current?.main.time() ?? 0;
              if (at > 0.1) event.currentTarget.currentTime = at;
            }}
            onPlaying={() => setMediaStarted(true)}
            onError={() => setMode("poster")}
          />
        ) : null}

        {mode === "poster" ? (
          // Decorative, already the right size: next/image adds nothing here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="h-full w-full object-cover"
            style={{ objectPosition: mediaPosition }}
            src={`/fallback/hero-${orientation}.jpg`}
            alt=""
          />
        ) : null}

        {/* Keeps the text readable wherever the object ends up behind it. */}
        <div className="mf-scrim absolute inset-0" />
      </div>

      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          style={{ objectPosition: "71% 47%" }}
          src="/fallback/hero-wide.jpg"
          alt=""
        />
      </noscript>

      {children}

      {ruler ? (
        <div className="mf-ruler" ref={rulerEl}>
          <div className="mf-ruler-track" aria-hidden="true">
            <div className="mf-ruler-fill" />
            {beats.map((beat, i) => (
              <span
                key={beat.name}
                ref={(node) => {
                  ticks.current[i] = node;
                }}
                className="mf-ruler-tick"
                style={{ left: `${(beat.at / duration) * 100}%` }}
              >
                <span>{words.golpes[beat.name]}</span>
              </span>
            ))}
          </div>
          <span ref={clock} className="mf-ruler-clock" aria-hidden="true">
            00:00.00
          </span>
          {playback === "auto" && mode !== "poster" && frozenAt === null ? (
            <button type="button" className="mf-ruler-replay" onClick={replay}>
              {words.repetir}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
