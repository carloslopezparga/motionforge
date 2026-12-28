"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Colors } from "../formats";
import { mediaOf, pathOf, type Lang } from "../i18n/lang";
import { CopyPrompt } from "./CopyPrompt";
import { Swatches } from "./Swatches";
import { WORDS } from "./words";

export type PlantillaLink = { id: string; nombre: string; colores: Colors };

type Props = {
  lang: Lang;
  id: string;
  index: number;
  total: number;
  nombre: string;
  descripcion: string;
  cuando: string;
  prompt: string;
  /** Ready-made scripts of this format; the first one is its own example. */
  plantillas?: PlantillaLink[];
  /** Loads the poster eagerly (first row). */
  priority?: boolean;
};

/**
 * A format in the gallery. The picture is a poster until the pointer (or the
 * keyboard focus) reaches the card; then the pre-rendered preview plays. The
 * video file is not requested before that.
 *
 * With «reduce motion» the preview never starts on its own: it gets a button.
 */
export function FormatCard({
  lang,
  id,
  index,
  total,
  nombre,
  descripcion,
  cuando,
  prompt,
  plantillas = [],
  priority = false,
}: Props) {
  const words = WORDS[lang];
  const href = pathOf("galeria", lang, id);
  const video = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCalm(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const play = useCallback(() => {
    setWanted(true);
    const el = video.current;
    if (!el) return;
    void el.play().catch(() => {});
  }, []);

  const stop = useCallback(() => {
    const el = video.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setPlaying(false);
  }, []);

  // The <video> only exists once it is wanted: start it as soon as it mounts.
  useEffect(() => {
    if (wanted) void video.current?.play().catch(() => {});
  }, [wanted]);

  const hover = calm ? undefined : play;
  const leave = calm ? undefined : stop;

  return (
    <article
      aria-labelledby={`formato-${id}`}
      className="group flex flex-col border border-iron bg-coal"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") hover?.();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") leave?.();
      }}
      onFocus={hover}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) leave?.();
      }}
    >
      <div className="relative aspect-video overflow-hidden border-b border-iron bg-soot">
        {/* Already the right size and decorative next to the heading. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaOf(lang, `${id}.jpg`)}
          alt=""
          width={960}
          height={540}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {wanted ? (
          <video
            ref={video}
            src={mediaOf(lang, `${id}.mp4`)}
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setPlaying(true)}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-200"
            style={{ opacity: playing ? 1 : 0 }}
          />
        ) : null}

        <span
          aria-hidden="true"
          className="absolute top-3 left-3 bg-soot/85 px-2 py-1 font-mono text-xs text-bone tabular-nums"
        >
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>

        {/* Touch screens and «reduce motion»: the preview is asked for. */}
        <button
          type="button"
          onClick={() => (playing ? stop() : play())}
          aria-label={playing ? words.pararPrevia(nombre) : words.verPrevia(nombre)}
          className={`absolute right-3 bottom-3 min-h-11 cursor-pointer bg-soot/85 px-3 font-mono text-xs text-bone ${
            calm ? "" : "hidden pointer-coarse:block"
          }`}
        >
          {playing ? words.parar : words.ver}
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2
          id={`formato-${id}`}
          className="m-0 font-display text-4xl leading-[0.92] font-extrabold uppercase"
        >
          <Link
            href={href}
            className="underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:decoration-ember"
          >
            {nombre}
          </Link>
        </h2>
        <p className="m-0 leading-relaxed text-bone">{descripcion}</p>
        <p className="m-0 text-sm leading-relaxed text-ash">
          <span className="text-bone">{words.usalo}</span> {cuando}
        </p>

        {plantillas.length > 0 ? (
          <div className="mt-1">
            <p className="m-0 font-mono text-xs text-ash tabular-nums">
              {words.listas(String(plantillas.length).padStart(2, "0"))}
            </p>
            <ul className="m-0 mt-1.5 flex list-none flex-col p-0">
              {plantillas.map((plantilla, i) => (
                <li key={plantilla.id}>
                  <Link
                    href={i === 0 ? href : `${href}?plantilla=${plantilla.id}`}
                    className="group/plantilla flex min-h-9 items-center pointer-coarse:min-h-11 gap-2.5 text-sm text-bone"
                  >
                    <Swatches colores={plantilla.colores} className="scale-75" />
                    <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover/plantilla:decoration-ember">
                      {plantilla.nombre}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-1 pt-3">
          <CopyPrompt prompt={prompt} lang={lang} />
          <Link href={href} className="mf-link">
            {words.enDirecto}
          </Link>
        </div>
      </div>
    </article>
  );
}
