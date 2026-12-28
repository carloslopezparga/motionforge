"use client";

import { useId } from "react";
import type { Colors } from "../../../formats";

/** What a visitor has changed of the video on screen. Whatever is missing comes from the template. */
export type Own = { titulo?: string; subtitulo?: string; colores?: Colors };

const COLORS = [
  { key: "colorPrincipal", label: "Principal" },
  { key: "colorSecundario", label: "Secundario" },
  { key: "fondo", label: "Fondo" },
] as const;

const FIELD = "block w-full border border-iron bg-coal px-3 text-base text-bone hover:border-ash";

/**
 * Your own title and your three colours on the live video, without installing anything.
 * They also go into the request that «Usar esta plantilla» copies.
 */
export function Yours({
  titulo,
  subtitulo,
  colores,
  changed,
  onChange,
  onText,
  onReset,
}: {
  titulo: string;
  subtitulo: string;
  colores: Colors;
  changed: boolean;
  onChange: (own: Own) => void;
  /** The text is being written: the video should rest where it can be read. */
  onText: (writing: boolean) => void;
  onReset: () => void;
}) {
  const id = useId();
  const writing = { onFocus: () => onText(true), onBlur: () => onText(false) };
  return (
    <section aria-labelledby="lo-tuyo" data-dock="" className="mt-9">
      <h2
        id="lo-tuyo"
        className="m-0 scroll-mt-[calc(34svh+1.5rem)] font-display text-3xl leading-none font-bold uppercase lg:scroll-mt-8"
      >
        Ponle lo tuyo
      </h2>
      <p className="m-0 mt-3 max-w-[34rem] text-sm leading-relaxed text-ash">
        Escribe tu título y elige tus tres colores: el vídeo cambia al momento.
      </p>
      <div className="mt-4 grid gap-4">
        <div>
          <label htmlFor={`${id}-t`} className="mb-1 block text-sm text-bone">
            Título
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
            Subtítulo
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
          <legend className="sr-only">Colores</legend>
          {COLORS.map(({ key, label }) => (
            <div key={key} className="min-w-0">
              <label htmlFor={`${id}-${key}`} className="mb-1 block text-sm text-bone">
                {label}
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
        {changed ? "Volver a la plantilla" : "Así viene en la plantilla"}
      </button>
    </section>
  );
}
