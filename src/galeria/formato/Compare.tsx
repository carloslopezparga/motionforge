"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import type { FormatId } from "../../formats";
import { mediaOf, type Lang } from "../../i18n/lang";
import type { Words } from "../words";
import final from "./final.json";

/** The frame of the final video that each format keeps: the title, halfway in. */
export const FINAL_FRAME: Record<FormatId, number> = final;

/**
 * The same frame twice: under it, the live scene, just drawn by this browser;
 * over it, the one `npm run reel` makes at final quality. The bar uncovers one
 * or the other, and nothing should jump when it goes by.
 *
 * The whole picture is the handle. For the keyboard and for screen readers
 * there is a slider under it, which a finger does not use: on an iPhone it only
 * answers when it is taken by its thumb.
 */
export function Compare({ lang, words, formatId }: { lang: Lang; words: Words["comparar"]; formatId: FormatId }) {
  const [at, setAt] = useState(50);
  const [ready, setReady] = useState(false);
  const slide = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setAt(Math.min(100, Math.max(0, ((event.clientX - left) / width) * 100)));
  };
  return (
    <div
      className="mf-compare"
      style={{ "--at": `${at}%` } as CSSProperties}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        slide(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) slide(event);
      }}
    >
      {/* Already the right size: next/image adds nothing here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mediaOf(lang, `${formatId}-final.webp`)}
        alt=""
        draggable={false}
        onLoad={() => setReady(true)}
        style={{ visibility: ready ? "visible" : "hidden" }}
      />
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={at}
        aria-label={words.barra}
        aria-valuetext={words.cuanto(Math.round(100 - at))}
        onChange={(event) => setAt(Number(event.target.value))}
      />
      <span aria-hidden="true" className="mf-compare-bar" />
      <span aria-hidden="true" className="left-3">
        {words.directo}
      </span>
      <span aria-hidden="true" className="right-3">
        {ready ? words.final : words.cargando}
      </span>
    </div>
  );
}
