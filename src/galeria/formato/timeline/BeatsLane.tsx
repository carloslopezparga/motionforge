"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Lang } from "../../../i18n/lang";
import { roomFor, type Beats, type Pace } from "../../../timelines/pace";
import { WORDS, seconds } from "./words";

/** How far a key takes a beat, in seconds. */
const STEPS: Record<string, number> = {
  ArrowLeft: -0.1,
  ArrowDown: -0.1,
  ArrowRight: 0.1,
  ArrowUp: 0.1,
  PageDown: -0.5,
  PageUp: 0.5,
};

/**
 * The beats of the video, over its timeline: each one is a handle to drag (or
 * to move with the arrows), and everything that hangs from it goes along. One
 * cannot get closer to the one before than the scene needs, and the ones
 * after it make way.
 */
export function BeatsLane({
  lang,
  beats,
  pace,
  duration,
  moved,
  onMove,
  onDone,
  onBack,
}: {
  lang: Lang;
  beats: Beats;
  pace: Pace<Beats>;
  /** Of the video, in seconds. */
  duration: number;
  /** Some of them is not where it was. */
  moved: boolean;
  onMove: (name: string, to: number) => void;
  /** It has been let go. */
  onDone: (name: string) => void;
  onBack: () => void;
}) {
  const words = WORDS[lang];
  const lane = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<string | null>(null);

  const move = (name: string, to: number) => {
    const [earliest, latest] = roomFor(name, beats, pace, duration);
    const next = Math.min(latest, Math.max(earliest, Math.round(to * 10) / 10));
    if (Math.abs(next - beats[name]) > 0.001) onMove(name, next);
  };
  const drag = (name: string) => (event: PointerEvent) => {
    const box = lane.current?.getBoundingClientRect();
    if (held === name && box) move(name, ((event.clientX - box.left) / box.width) * duration);
  };
  const drop = (name: string) => () => {
    if (held !== name) return;
    setHeld(null);
    onDone(name);
  };
  const onKey = (name: string) => (event: KeyboardEvent) => {
    const [earliest, latest] = roomFor(name, beats, pace, duration);
    const to =
      event.key === "Home" ? earliest : event.key === "End" ? latest : beats[name] + (STEPS[event.key] ?? NaN);
    if (Number.isNaN(to)) return;
    event.preventDefault();
    move(name, to);
  };

  return (
    <div className="mf-tl-row pt-4">
      <div className="flex min-h-11 items-center justify-between gap-x-4 sm:block sm:min-h-0">
        <h3 className="m-0 font-sans text-sm leading-none font-medium text-bone">{words.golpes}</h3>
        {moved ? (
          <button type="button" onClick={onBack} className="mf-link relative z-[1] cursor-pointer bg-soot text-xs sm:min-h-8">
            {words.golpesVolver}
          </button>
        ) : null}
      </div>
      <div ref={lane} className="mf-tl-beats">
        {Object.keys(pace.gaps).map((name) => {
          const [earliest, latest] = roomFor(name, beats, pace, duration);
          return (
            <div
              key={name}
              role="slider"
              tabIndex={0}
              aria-label={words.golpe(name)}
              aria-valuemin={Number(earliest.toFixed(2))}
              aria-valuemax={Number(latest.toFixed(2))}
              aria-valuenow={Number(beats[name].toFixed(2))}
              aria-valuetext={words.segundos(seconds(lang, beats[name]))}
              data-held={held === name || undefined}
              className="mf-tl-beat"
              style={{ left: `${(beats[name] / duration) * 100}%` }}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                setHeld(name);
              }}
              onPointerMove={drag(name)}
              onPointerUp={drop(name)}
              onPointerCancel={drop(name)}
              onKeyDown={onKey(name)}
              onKeyUp={(event) => {
                if (event.key in STEPS || event.key === "Home" || event.key === "End") onDone(name);
              }}
            >
              <i aria-hidden="true" />
              <span aria-hidden="true">{held === name ? `${seconds(lang, beats[name])} s` : name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
