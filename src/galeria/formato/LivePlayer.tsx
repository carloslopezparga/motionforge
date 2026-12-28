"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { FormatId } from "../../formats";
import { mediaOf, type Lang } from "../../i18n/lang";
import { hasWebGL2 } from "../../lib/deviceTier";
import { FPS, SILENT_SECONDS } from "../../remotion/schema";
import { FIRST_DRAW_EVENT } from "../../scenes/parts/drawEvent";
import { PLAYERS } from "./players";

type Props = {
  lang: Lang;
  words: { cargando: string; sin3d: string };
  formatId: FormatId;
  width: number;
  height: number;
  inputProps: Record<string, unknown>;
  /** The player shows the format's own example, the one its poster shows. */
  ownExample: boolean;
  /** Show the pre-rendered clip instead of the live scene. */
  clip: boolean;
  /** Called when the live scene cannot run here: the caller sets `clip`. */
  onUnavailable: () => void;
  /** To jump from outside. */
  player: RefObject<PlayerRef | null>;
  /** Second to rest at for whoever asks for less motion. */
  still: number;
  /** Called at every frame, in seconds. Must not change between renders. */
  onTime: (seconds: number) => void;
  /** Docked on a phone: no room for the controls. A tap on it plays and stops it. */
  small: boolean;
  /** Something laid over the picture. Meanwhile the video has no controls of its own. */
  children?: ReactNode;
};

/**
 * The live video with something to look at from the first moment: the format's
 * poster covers the player until the scene has drawn its first frame. Where
 * the 3D cannot run (no WebGL, or it failed to start) the pre-rendered clip
 * takes its place. `?modo=video` forces the clip, as on the home page.
 */
export function LivePlayer({
  lang,
  words,
  formatId,
  width,
  height,
  inputProps,
  ownExample,
  clip,
  onUnavailable,
  player,
  still,
  onTime,
  small,
  children,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  /** Decided on the client: the server only sends the poster. */
  const [live, setLive] = useState(false);
  const [calm, setCalm] = useState(false);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("modo") === "video";
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (forced || !hasWebGL2()) onUnavailable();
    else setLive(true);
  }, [onUnavailable]);

  useEffect(() => {
    const current = player.current;
    if (!live || !current) return;
    const onFrame = (event: { detail: { frame: number } }) => onTime(event.detail.frame / FPS);
    onTime(current.getCurrentFrame() / FPS);
    current.addEventListener("frameupdate", onFrame);
    return () => current.removeEventListener("frameupdate", onFrame);
  }, [live, player, onTime]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onDraw = () => setDrawn(true);
    el.addEventListener(FIRST_DRAW_EVENT, onDraw);
    return () => el.removeEventListener(FIRST_DRAW_EVENT, onDraw);
  }, []);

  // Out of sight it waits, and it goes on when it comes back.
  useEffect(() => {
    const el = box.current;
    if (!live || !el) return;
    let waiting = false;
    const observer = new IntersectionObserver(([entry]) => {
      const current = player.current;
      if (!current) return;
      if (!entry.isIntersecting) {
        waiting = current.isPlaying();
        current.pause();
      } else if (waiting) {
        waiting = false;
        current.play();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [live, player]);

  const errorFallback = useCallback(() => <Failed onFail={onUnavailable} />, [onUnavailable]);

  const tall = height > width;

  if (clip) {
    return (
      <figure className="m-0">
        {/* Silent and decorative: the text next to it describes the format. */}
        <video
          src={mediaOf(lang, `${formatId}.mp4`)}
          poster={mediaOf(lang, `${formatId}.jpg`)}
          controls
          loop
          muted
          playsInline
          preload="metadata"
          className="block aspect-video w-full"
        />
        <figcaption className="border-t border-iron px-4 py-3 text-sm leading-relaxed text-ash">
          {words.sin3d}
        </figcaption>
      </figure>
    );
  }

  return (
    <div
      ref={box}
      className="relative overflow-hidden"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {live ? (
        <Player
          ref={player}
          lazyComponent={PLAYERS[formatId]}
          inputProps={inputProps}
          durationInFrames={SILENT_SECONDS * FPS}
          fps={FPS}
          compositionWidth={width}
          compositionHeight={height}
          style={{ width: "100%", aspectRatio: `${width} / ${height}` }}
          errorFallback={errorFallback}
          controls={!small && !children}
          clickToPlay={!children}
          // Left on, the play button grabs the focus every time the video starts
          // or stops, even from somebody writing. It is a button: the space bar works on it anyway.
          spaceKeyToPlayOrPause={false}
          loop
          autoPlay={!calm}
          initialFrame={calm ? Math.round(still * FPS) : 0}
          initiallyMuted
          acknowledgeRemotionLicense
        />
      ) : null}

      <div
        aria-hidden={drawn}
        className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 motion-reduce:transition-none"
        style={{ opacity: drawn ? 0 : 1 }}
      >
        {/* Already the right size: next/image adds nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaOf(lang, `${formatId}${tall ? "-reel" : ""}.jpg`)}
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover"
          // Another template has its own brand and colours: only hint at it.
          style={ownExample ? undefined : { filter: "blur(28px)", transform: "scale(1.15)" }}
        />
        <p
          role="status"
          className="absolute top-3 left-3 m-0 bg-soot/85 px-3 py-2 font-mono text-xs text-bone"
        >
          {drawn ? "" : words.cargando}
        </p>
      </div>
      {children}
    </div>
  );
}

/** Rendered by the player in place of its warning sign when the scene throws. */
function Failed({ onFail }: { onFail: () => void }) {
  useEffect(() => onFail(), [onFail]);
  return null;
}
