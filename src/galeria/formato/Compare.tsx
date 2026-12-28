"use client";

import { useState, type CSSProperties } from "react";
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
 * The whole picture is the handle: it is a slider, so the keyboard works too.
 */
export function Compare({ lang, words, formatId }: { lang: Lang; words: Words["comparar"]; formatId: FormatId }) {
  const [at, setAt] = useState(50);
  const [ready, setReady] = useState(false);
  return (
    <div className="mf-compare" style={{ "--at": `${at}%` } as CSSProperties}>
      {/* Already the right size: next/image adds nothing here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mediaOf(lang, `${formatId}-final.webp`)}
        alt=""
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
