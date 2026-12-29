"use client";

import type { PlayerRef } from "@remotion/player";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { Lang } from "../../../i18n/lang";
import { FPS, SILENT_SECONDS } from "../../../remotion/schema";
import { TIMELINE_EVENT } from "../../../remotion/lib/timelineEvent";
import type { Beats, Pace } from "../../../timelines/pace";
import { BeatsLane } from "./BeatsLane";
import { readTimeline, type Sheet, type Track } from "./read";
import { GROUPS, WORDS, easeInWords, seconds, tell, valuesInWords } from "./words";

/** Called at every frame of the video, in seconds. */
export type Clock = RefObject<((seconds: number) => void) | null>;

const TENTHS = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

const at = (value: number, duration: number) => (value / duration).toFixed(4);

/**
 * The GSAP timeline that is moving the video right now, drawn as an editor
 * would: a track for each thing that moves, the marks of the script and a
 * playhead that can be dragged. It is read from the player itself, so it is
 * never out of step with the code.
 */
export function Timeline({
  lang,
  player,
  clock,
  code,
  beats,
  pace,
  moved,
  onPlayFrom,
  onBeat,
  onBeatDone,
  onBeatsBack,
}: {
  lang: Lang;
  player: RefObject<PlayerRef | null>;
  clock: Clock;
  /** The file it is written in. */
  code: string;
  /** When each beat falls, and how close to each other they can be. */
  beats: Beats;
  pace: Pace<Beats>;
  /** Some beat is not where it was. */
  moved: boolean;
  onPlayFrom: (seconds: number) => void;
  onBeat: (name: string, to: number) => void;
  onBeatDone: (name: string) => void;
  onBeatsBack: () => void;
}) {
  const words = WORDS[lang];
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const beat = useRef<HTMLSpanElement>(null);

  // The video builds its timeline when it starts, and again when a text or a colour changes.
  useEffect(() => {
    const onTimeline = (event: WindowEventMap[typeof TIMELINE_EVENT]) =>
      setSheet(readTimeline(event.detail, SILENT_SECONDS));
    window.addEventListener(TIMELINE_EVENT, onTimeline);
    return () => window.removeEventListener(TIMELINE_EVENT, onTimeline);
  }, []);

  // A new timeline can also mean a new player: the other shape of the video.
  useEffect(() => {
    const current = player.current;
    if (!sheet || !current) return;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    setPlaying(current.isPlaying());
    current.addEventListener("play", onPlay);
    current.addEventListener("pause", onPause);
    return () => {
      current.removeEventListener("play", onPlay);
      current.removeEventListener("pause", onPause);
    };
  }, [sheet, player]);

  const duration = sheet?.duration ?? 0;
  const marks = useMemo(() => sheet?.marks.filter((mark) => mark.name !== "intro") ?? [], [sheet]);

  // Thirty times a second: straight to the page, without React. Out of sight, not at all.
  useEffect(() => {
    const element = box.current;
    if (!element || !duration) return;
    let seen = false;
    const show = (time: number) => {
      if (!seen) return;
      element.style.setProperty("--t", at(Math.min(time, duration), duration));
      const mark = marks.filter((one) => one.at <= time + 1 / FPS).at(-1)?.name;
      if (now.current) now.current.textContent = `${time.toLocaleString(lang, TENTHS)} s`;
      if (beat.current) beat.current.textContent = mark ?? "";
      if (range.current) {
        range.current.value = String(Math.round(time * FPS));
        range.current.setAttribute("aria-valuetext", `${words.segundos(seconds(lang, time))}${mark ? `, ${mark}` : ""}`);
      }
    };
    clock.current = show;
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      show((player.current?.getCurrentFrame() ?? 0) / FPS);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clock.current = null;
    };
  }, [clock, duration, lang, marks, player, words]);

  /** While the playhead is held the video waits; let go, it goes on if it was playing. */
  const resume = useRef(false);
  const hold = () => {
    resume.current = player.current?.isPlaying() ?? false;
  };
  const release = () => {
    if (resume.current) player.current?.play();
    resume.current = false;
  };
  const seek = (frame: number) => {
    player.current?.seekTo(frame);
    // After the jump: one made while playing goes on playing.
    player.current?.pause();
  };

  return (
    <section aria-labelledby="timeline" data-dock="" className="mt-12">
      <h2
        id="timeline"
        className="m-0 scroll-mt-[calc(34svh+1.5rem)] font-display text-3xl leading-none font-bold uppercase lg:scroll-mt-8"
      >
        {words.titulo}
      </h2>
      <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
        {sheet ? (
          <>
            <strong className="font-medium text-bone">{words.movimientos(sheet.moves)}</strong>
            <span>{words.entrada(seconds(lang, duration))}</span>
          </>
        ) : (
          words.antes
        )}
      </p>
      {sheet ? (
        <div ref={box} className="mf-tl mt-5" style={{ "--t": 0 } as CSSProperties}>
          <div className="mf-tl-row">
            <div className="flex items-center gap-x-3 font-mono text-xs text-bone tabular-nums">
              <button type="button" className="mf-tool" onClick={() => player.current?.toggle()}>
                {playing ? words.parar : words.seguir}
              </button>
              <span ref={now} className="min-w-10">
                {(0).toLocaleString(lang, TENTHS)} s
              </span>
              {/* The last mark it has gone past: each dashed line is one. */}
              <span ref={beat} className="text-ember" />
            </div>
            <input
              ref={range}
              type="range"
              min={0}
              max={Math.round(duration * FPS) - 1}
              defaultValue={0}
              aria-label={words.momento}
              className="mf-range mf-tl-range"
              onPointerDown={hold}
              onPointerUp={release}
              onPointerCancel={release}
              onChange={(event) => seek(Number(event.target.value))}
            />
          </div>
          <div className="relative">
            <BeatsLane
              lang={lang}
              beats={beats}
              pace={pace}
              duration={duration}
              moved={moved}
              onMove={onBeat}
              onDone={onBeatDone}
              onBack={onBeatsBack}
            />
            <div aria-hidden="true" className="mf-tl-over">
              {marks.map((mark) => (
                <i key={mark.name} style={{ left: `${(mark.at / duration) * 100}%` }} />
              ))}
              <b />
            </div>
            {GROUPS.map((group) => {
              const tracks = sheet.tracks.filter((track) => track.group === group);
              return tracks.length ? (
                <section key={group}>
                  <h3 className="m-0 pt-5 pb-1.5 font-sans text-sm leading-none font-medium text-bone">
                    {words.grupos[group]}
                  </h3>
                  <ul className="m-0 list-none border-b border-iron p-0">
                    {tracks.map((track) => {
                      const id = `${group}-${track.name}`;
                      return (
                        <TrackRow
                          key={id}
                          lang={lang}
                          track={track}
                          duration={duration}
                          curves={sheet.curves}
                          open={open === id}
                          onToggle={() => {
                            setOpen(open === id ? null : id);
                            if (open !== id) onPlayFrom(track.moves[0].at);
                          }}
                        />
                      );
                    })}
                  </ul>
                </section>
              ) : null;
            })}
          </div>
          <p className="m-0 mt-5 max-w-[34rem] text-sm leading-relaxed text-ash">{words.golpesTexto}</p>
          <a href={code} className="mf-link mt-1">
            {words.codigo}
          </a>
        </div>
      ) : null}
    </section>
  );
}

/** Of the tallest list, eleven rings, each one still gets its own line. */
const thickness = (items: number) => (items === 1 ? 10 : items <= 3 ? 6 : items <= 6 ? 4 : 2);

function TrackRow({
  lang,
  track,
  duration,
  curves,
  open,
  onToggle,
}: {
  lang: Lang;
  track: Track;
  duration: number;
  curves: Sheet["curves"];
  open: boolean;
  onToggle: () => void;
}) {
  const thick = thickness(track.items);
  const step = thick + (thick > 2 ? 2 : 1);
  const name = track.name.split(".");
  return (
    <li className="border-t border-iron">
      <button type="button" aria-expanded={open} onClick={onToggle} className="mf-tl-row mf-tl-track">
        <span className="mf-tl-name">
          {name.map((word, i) => (
            <span key={i}>
              {i ? "." : ""}
              {i ? <wbr /> : null}
              {word}
            </span>
          ))}
          {track.items > 1 ? <span className="text-ash">{` ×${track.items}`}</span> : null}
        </span>
        <span
          aria-hidden="true"
          className="mf-tl-lane"
          style={{ height: `${track.items * step - (step - thick)}px` }}
        >
          {track.moves.map((move, i) => (
            <i
              key={i}
              style={
                {
                  "--a": at(move.at, duration),
                  "--b": at(move.until, duration),
                  top: `${move.item * step}px`,
                  height: `${thick}px`,
                } as CSSProperties
              }
            />
          ))}
          {track.stops?.map((stop, i) => (
            <b key={i} style={{ left: `${Math.min(1, stop / duration) * 100}%` }} />
          ))}
        </span>
      </button>
      {open ? <Detail lang={lang} track={track} curves={curves} /> : null}
    </li>
  );
}

/** At most this many different movements are told one by one. */
const TOLD = 6;

function Detail({ lang, track, curves }: { lang: Lang; track: Track; curves: Sheet["curves"] }) {
  const words = WORDS[lang];
  const told = tell(lang, track);
  return (
    <div className="relative z-10 bg-soot pt-1 pb-5 text-sm leading-relaxed text-ash">
      {track.stops ? (
        <p className="m-0 mb-3">{words.planos(track.stops.length)}</p>
      ) : null}
      <ul className="m-0 grid list-none gap-4 p-0">
        {told.slice(0, TOLD).map((move, i) => (
          <li key={i} className="flex gap-4">
            <Curve points={curves[move.ease]} />
            <div className="min-w-0">
              <p className="m-0 font-mono text-xs leading-relaxed text-bone tabular-nums">{move.when}</p>
              {valuesInWords(lang, track, move.values).map((value) => (
                <p key={value.names} className="m-0 font-mono text-xs leading-relaxed tabular-nums">
                  <span>{`${value.names} `}</span>
                  <span className="text-bone">{value.change}</span>
                </p>
              ))}
              <p className="m-0 text-xs leading-relaxed">
                <span className="font-mono">{move.ease}</span>
                <span>{`: ${easeInWords(lang, move.ease)}`}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      {told.length > TOLD ? (
        <p className="m-0 mt-3 text-xs">{words.mas(told.length - TOLD)}</p>
      ) : null}
    </div>
  );
}

/** The ease as a drawing: time to the right, how much of the way is done upwards. */
function Curve({ points }: { points?: number[] }) {
  if (!points) return null;
  const [low, high] = [Math.min(0, ...points), Math.max(1, ...points)];
  const y = (value: number) => 38 - ((value - low) / (high - low)) * 36;
  return (
    <svg viewBox="0 0 56 40" width="56" height="40" aria-hidden="true" className="mt-0.5 shrink-0">
      <path d={`M0 ${y(0)}H56M0 ${y(1)}H56`} stroke="var(--color-iron)" />
      <polyline
        points={points.map((value, i) => `${((i / (points.length - 1)) * 56).toFixed(1)},${y(value).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--color-ember)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
