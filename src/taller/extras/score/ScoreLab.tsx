"use client";

import { useId, useState, type ReactNode } from "react";
import type { Lang } from "../../types";
import { CRITERIA, ENOUGH, scorePosting, type Posting } from "./scoring";
import { FIRST, sayLimit, sayReason, WORDS } from "./words";

/** What the most valuable criterion can give. */
const LONGEST = 20;
const FIELD =
  "block w-full border border-[color-mix(in_srgb,var(--color-bone)_40%,transparent)] bg-coal px-4 text-base text-bone hover:border-bone";

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm text-ash">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

function Choose<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label}>
      {(id) => (
        <select
          id={id}
          value={value}
          className={`${FIELD} min-h-[2.75rem] cursor-pointer`}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {(Object.keys(options) as T[]).map((key) => (
            <option key={key} value={key}>
              {options[key]}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function ScoreLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const first = FIRST[lang];
  const [posting, setPosting] = useState<Posting>(first);
  const change = (part: Partial<Posting>) => setPosting((now) => ({ ...now, ...part }));
  const same = (other: Posting) => (Object.keys(other) as (keyof Posting)[]).every((key) => other[key] === posting[key]);

  const { score, raw, multiplier, parts, limits } = scorePosting(posting);
  const number = (value: number, digits = 0) =>
    value.toLocaleString(lang === "es" ? "es-ES" : "en-GB", { maximumFractionDigits: digits });
  // The strictest one is the one that counts; the rest are told too.
  const byLimit = [...limits].sort((a, b) => a.to - b.to);
  const [strictest] = byLimit;
  const enough = score >= ENOUGH;
  const verdict = enough
    ? words.llega
    : strictest && score === strictest.to
      ? `${words.tope(strictest.to)}: ${sayLimit(lang, words, strictest)}.`
      : words.noLlega;

  return (
    <section aria-labelledby="puntua" className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="puntua" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <div className="max-w-[40rem] lg:col-span-7">
          <p className="m-0 text-lg leading-relaxed text-ash">{words.intro}</p>
          <p className="m-0 mt-3 text-ash">{words.persona}</p>
        </div>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-8 lg:mt-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        {/* On a phone it stays in sight while the posting changes underneath. */}
        <div className="z-10 min-w-0 bg-soot py-3 max-lg:sticky max-lg:top-0 lg:col-span-7 lg:col-start-6 lg:py-0">
          <p className="m-0 flex items-end gap-5" role="status">
            <span className="sr-only">{words.nota}:</span>
            <span
              className="text-7xl leading-[0.8] font-semibold tracking-tight tabular-nums sm:text-8xl"
              style={{ color: enough ? "#45cfe0" : "#ff8a57" }}
            >
              {score}
            </span>
            <span className="max-w-[22rem] text-base leading-snug sm:text-lg">{verdict}</span>
          </p>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <p className="m-0 font-medium">{words.yai}</p>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
            {words.cambios.map(({ nombre, cambio }) => {
              const next = { ...first, ...cambio };
              return (
                <li key={nombre}>
                  <button
                    type="button"
                    aria-pressed={same(next)}
                    className="mf-choice text-left aria-pressed:border-bone aria-pressed:bg-bone aria-pressed:text-soot"
                    onClick={() => setPosting(same(next) ? first : next)}
                  >
                    {nombre}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="mf-link mt-1 cursor-pointer disabled:cursor-default disabled:text-ash disabled:no-underline"
            disabled={same(first)}
            onClick={() => setPosting(first)}
          >
            {same(first) ? words.partida : words.deNuevo}
          </button>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label={words.campos.title}>
                {(id) => (
                  <input
                    id={id}
                    type="text"
                    maxLength={120}
                    value={posting.title}
                    className={`${FIELD} min-h-[2.75rem]`}
                    onChange={(event) => change({ title: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <Choose
              label={words.campos.place}
              value={posting.place}
              options={words.sitios}
              onChange={(place) => change({ place })}
            />
            <Choose
              label={words.campos.workplace}
              value={posting.workplace}
              options={words.formas}
              onChange={(workplace) => change({ workplace })}
            />
            <Choose
              label={words.campos.contract}
              value={posting.contract}
              options={words.contratos}
              onChange={(contract) => change({ contract })}
            />
            <Choose
              label={words.campos.sector}
              value={posting.sector}
              options={words.sectores}
              onChange={(sector) => change({ sector })}
            />
            <div className="sm:col-span-2">
              <Field label={words.campos.description}>
                {(id) => (
                  <textarea
                    id={id}
                    rows={6}
                    maxLength={4000}
                    value={posting.description}
                    className={`${FIELD} py-3 leading-relaxed`}
                    onChange={(event) => change({ description: event.target.value })}
                  />
                )}
              </Field>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7 lg:col-start-6">
          <dl className="m-0">
            {CRITERIA.map((name) => {
              const { points, most, reason } = parts[name];
              return (
                <div key={name} className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-iron py-3">
                  <dt>
                    <span className="font-medium">{words.criterios[name]}</span>{" "}
                    <span className="block text-ash sm:inline sm:pl-2">{sayReason(words, reason)}</span>
                  </dt>
                  <dd className="m-0 text-right font-mono text-sm tabular-nums">
                    <span>{number(points, 1)}</span>
                    <span className="text-ash">{` / ${number(most, 1)}`}</span>
                  </dd>
                  <dd aria-hidden="true" className="col-span-2 m-0 mt-2">
                    {/* The track is as long as what the criterion can give, so that the seven can be compared. */}
                    <span className="mf-drawn block h-1 bg-iron" style={{ width: `${(most / LONGEST) * 100}%` }}>
                      <span
                        className="block h-full bg-[#1fb3c4] transition-[width] duration-300"
                        style={{ width: `${(points / most) * 100}%` }}
                      />
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
          <dl className="m-0 mt-5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
            <dt>{words.suma}</dt>
            <dd className="m-0 text-right font-mono text-sm tabular-nums">{number(raw, 1)}</dd>
            <dt>{words.porSitio}</dt>
            <dd className="m-0 text-right font-mono text-sm tabular-nums">{`× ${number(multiplier, 2)}`}</dd>
          </dl>
          {byLimit.length > 0 ? (
            <ul className="m-0 mt-2 list-none p-0">
              {byLimit.map((limit, i) => (
                <li key={limit.is} className={i === 0 ? "mt-2" : "mt-2 text-ash"}>
                  <strong className="font-semibold" style={i === 0 ? { color: "#ff8a57" } : undefined}>
                    {`${words.tope(limit.to)}:`}
                  </strong>
                  <span>{` ${sayLimit(lang, words, limit)}.`}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
