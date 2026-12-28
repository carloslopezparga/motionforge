"use client";

import { useId, type ReactNode } from "react";
import type { Colors } from "../../formats";
import type { Words } from "../words";

/** What a visitor has changed of the video on screen. Whatever is missing comes from the template. */
export type Own = { titulo?: string; subtitulo?: string; colores?: Colors };

const COLORS = ["colorPrincipal", "colorSecundario", "fondo"] as const;

const FIELD = "block w-full border border-iron bg-coal px-3 text-base text-bone hover:border-ash";

/**
 * Your own title and your three colours on the live video, without installing anything.
 * They also go into the request that «Usar esta plantilla» copies.
 */
export function Yours({
  words,
  titulo,
  subtitulo,
  colores,
  changed,
  onChange,
  onText,
  onReset,
  children,
}: {
  words: Words;
  titulo: string;
  subtitulo: string;
  colores: Colors;
  changed: boolean;
  onChange: (own: Own) => void;
  /** The text is being written: the video should rest where it can be read. */
  onText: (writing: boolean) => void;
  onReset: () => void;
  /** What can be done with it once it is yours. */
  children?: ReactNode;
}) {
  const id = useId();
  const writing = { onFocus: () => onText(true), onBlur: () => onText(false) };
  return (
    <section aria-labelledby="lo-tuyo" data-dock="" className="mt-9">
      <h2
        id="lo-tuyo"
        className="m-0 scroll-mt-[calc(34svh+1.5rem)] font-display text-3xl leading-none font-bold uppercase lg:scroll-mt-8"
      >
        {words.tuyo}
      </h2>
      <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
        {words.tuyoIntro}
      </p>
      <div className="mt-4 grid gap-4">
        <div>
          <label htmlFor={`${id}-t`} className="mb-1 block text-sm text-bone">
            {words.campos.titulo}
          </label>
          <textarea
            id={`${id}-t`}
            rows={2}
            maxLength={48}
            value={titulo}
            className={`${FIELD} resize-none py-2 leading-snug`}
            onChange={(event) => onChange({ titulo: event.target.value })}
            {...writing}
          />
        </div>
        <div>
          <label htmlFor={`${id}-s`} className="mb-1 block text-sm text-bone">
            {words.campos.subtitulo}
          </label>
          <input
            id={`${id}-s`}
            type="text"
            maxLength={80}
            value={subtitulo}
            className={`${FIELD} min-h-11`}
            onChange={(event) => onChange({ subtitulo: event.target.value })}
            {...writing}
          />
        </div>
        <fieldset className="m-0 grid grid-cols-3 gap-3 border-0 p-0">
          <legend className="sr-only">{words.campos.colores}</legend>
          {COLORS.map((key) => (
            <div key={key} className="min-w-0">
              <label htmlFor={`${id}-${key}`} className="mb-1 block text-sm text-bone">
                {words.campos[key]}
              </label>
              <input
                id={`${id}-${key}`}
                type="color"
                value={colores[key]}
                className="block h-11 w-full cursor-pointer border border-iron bg-coal p-1"
                onChange={(event) => onChange({ colores: { ...colores, [key]: event.target.value } })}
              />
              <span className="mt-1 block font-mono text-xs text-ash">{colores[key]}</span>
            </div>
          ))}
        </fieldset>
      </div>
      <button
        type="button"
        className="mf-link mt-2 cursor-pointer disabled:cursor-default disabled:text-ash disabled:no-underline"
        disabled={!changed}
        onClick={onReset}
      >
        {changed ? words.volver : words.igual}
      </button>
      {children}
    </section>
  );
}
