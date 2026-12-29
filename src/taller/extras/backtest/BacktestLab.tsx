"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Lang } from "../../types";
import {
  answer,
  gain,
  gains,
  MINUTES,
  toggle,
  TRANCHES,
  type Backtest,
  type Choice,
  type Kind,
  type Rival,
  type Tranche,
} from "./crossfilter";
import { WORDS } from "./words";

const EMBER = "#d9a441";
const ASH = "#b5b0a8";
const CASE = "https://github.com/carloslopezparga/quant-vol-stack/blob/main/docs/CASE_STUDY.md";
const NONE: ReadonlySet<number> = new Set();

/** The bars reach at least this far, so that a small gain does not look like a big one. */
const LEAST = 0.12;

const TICKS = [0, 0.25, 0.5, 0.75, 1];

export function BacktestLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const section = useRef<HTMLElement>(null);
  const [backtest, setBacktest] = useState<Backtest | null>(null);
  const [choice, setChoice] = useState<Choice>({ kind: 15, months: NONE, minutes: NONE });
  const [rival, setRival] = useState<Rival>("naive");
  /** The range of probability that is being told: 70 to 75 % to begin with. */
  const [tranche, setTranche] = useState(14);
  /** What the bar under the pointer says. */
  const [pointed, setPointed] = useState<{ group: "months" | "minutes"; text: string } | null>(null);

  // The sums weigh as much as a picture: they come when somebody gets near.
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void import("./cells.json").then(({ default: cells }) => {
          if (alive) setBacktest(cells as unknown as Backtest);
        });
      },
      { rootMargin: "1200px" },
    );
    observer.observe(element);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, []);

  const found = useMemo(() => (backtest ? answer(backtest, choice) : null), [backtest, choice]);
  const bars = useMemo(() => (backtest ? gains(backtest, choice, rival) : null), [backtest, choice, rival]);

  const locale = lang === "es" ? "es-ES" : "en-GB";
  const number = (value: number, digits = 0) =>
    value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−");
  const percent = (value: number, digits = 0) => `${number(value * 100, digits)}${lang === "es" ? "\u00a0%" : "%"}`;

  const filtered = choice.months.size > 0 || choice.minutes.size > 0;
  const better = found ? gain(found, rival) : 0;
  const minutes = MINUTES[choice.kind];
  const months = backtest?.months ?? [];
  const years = [...new Set(months.map((month) => month.slice(0, 4)))];

  return (
    <section
      ref={section}
      aria-labelledby="backtest"
      className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24"
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="backtest" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 max-w-[40rem] text-lg leading-relaxed text-ash lg:col-span-7">{words.intro}</p>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-10 lg:mt-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-span-5">
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-1">
            <Choices
              legend={words.ventana}
              name="backtest-kind"
              value={choice.kind}
              options={([15, 5] as const).map((kind) => [kind, words.ventanas[kind]])}
              onChange={(kind: Kind) => setChoice({ kind, months: choice.months, minutes: NONE })}
            />
            <Choices
              legend={words.contra}
              name="backtest-rival"
              value={rival}
              options={(["naive", "ewma"] as const).map((name) => [name, words.rivales[name]])}
              onChange={setRival}
            />
          </div>
          <p className="m-0 mt-2 text-sm leading-relaxed text-ash">{words.rivalAyuda[rival]}</p>

          <BarsTitle id="backtest-meses" pointed={pointed?.group === "months" ? pointed.text : null}>
            {words.porMes}
          </BarsTitle>
          <div role="group" aria-labelledby="backtest-meses" className="mt-2 min-h-[13.5rem] sm:min-h-[11.5rem]">
            {bars
              ? years.map((year) => (
                  <Bars
                    key={year}
                    title={year}
                    columns={12}
                    values={words.iniciales.map((_, i) => {
                      const month = months.indexOf(`${year}-${String(i + 1).padStart(2, "0")}`);
                      return month < 0 ? null : bars.months[month];
                    })}
                    all={bars.months}
                    chosen={(i) => {
                      const month = months.indexOf(`${year}-${String(i + 1).padStart(2, "0")}`);
                      return choice.months.has(month);
                    }}
                    none={choice.months.size === 0}
                    tag={(i) => words.iniciales[i]}
                    label={(i, value) =>
                      words.barra(words.mes(words.meses[i], year), percent(Math.abs(value), 1), value >= 0)
                    }
                    onPoint={(text) => setPointed(text ? { group: "months", text } : null)}
                    onPick={(i) =>
                      setChoice({
                        ...choice,
                        months: toggle(
                          choice.months,
                          months.indexOf(`${year}-${String(i + 1).padStart(2, "0")}`),
                          months.length,
                        ),
                      })
                    }
                  />
                ))
              : null}
          </div>

          <BarsTitle id="backtest-minutos" pointed={pointed?.group === "minutes" ? pointed.text : null}>
            {words.porMinuto}
          </BarsTitle>
          <div role="group" aria-labelledby="backtest-minutos" className="mt-2 min-h-[5.75rem]">
            {bars ? (
              <Bars
                columns={14}
                values={minutes.map((_, i) => bars.minutes[i])}
                all={bars.minutes}
                chosen={(i) => choice.minutes.has(minutes[i])}
                none={choice.minutes.size === 0}
                tag={(i) => String(minutes[i])}
                label={(i, value) =>
                  words.barra(words.minutoLargo(minutes[i]), percent(Math.abs(value), 1), value >= 0)
                }
                onPoint={(text) => setPointed(text ? { group: "minutes", text } : null)}
                onPick={(i) =>
                  setChoice({ ...choice, minutes: toggle(choice.minutes, minutes[i], minutes.length) })
                }
              />
            ) : null}
          </div>
          <button
            type="button"
            className="mf-link mt-1 cursor-pointer disabled:cursor-default disabled:text-ash disabled:no-underline disabled:opacity-0"
            disabled={!filtered}
            onClick={() => setChoice({ ...choice, months: NONE, minutes: NONE })}
          >
            {words.quitar}
          </button>
        </div>

        <div className="min-w-0 lg:col-span-7 lg:row-span-2">
          <div role="status" className="min-h-[9.5rem] sm:min-h-[8rem]">
            {found ? (
              <>
                <p className="m-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-5xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
                    {percent(Math.abs(better), 1)}
                  </span>
                  <span className="text-xl">{better >= 0 ? words.mejor[rival] : words.peor[rival]}</span>
                </p>
                <p className="m-0 mt-3 max-w-[40rem] leading-relaxed text-ash">
                  {words.nota(number(found.decisions), number(found.model, 4), number(found[rival], 4))}
                </p>
              </>
            ) : null}
          </div>

          <Calibration
            found={found}
            words={words}
            percent={percent}
            number={number}
            tranche={tranche}
            onTranche={setTranche}
          />
        </div>

        {/* Last on a phone; on a computer, under the filters. */}
        <div className="max-w-[36rem] border-t border-iron pt-5 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-start">
          <p className="m-0 text-lg leading-relaxed">{words.ojo}</p>
          <a href={CASE} className="mf-link mt-1">
            {words.historia}
          </a>
        </div>
      </div>
    </section>
  );
}

function Choices<Value extends string | number>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: Value;
  options: [Value, string][];
  onChange: (value: Value) => void;
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="p-0 font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label key={option} className="mf-choice">
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function BarsTitle({ id, pointed, children }: { id: string; pointed: string | null; children: string }) {
  return (
    <div className="mt-7 flex min-h-[3.25rem] flex-col justify-end sm:min-h-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <h3 id={id} className="m-0 font-medium">
        {children}
      </h3>
      {/* The buttons already say it to whoever cannot see them. */}
      <span aria-hidden="true" className="min-h-[1.25rem] text-right text-sm text-ember tabular-nums">
        {pointed}
      </span>
    </div>
  );
}

/** A row of bars that are also buttons: how much better the model is there, and whether it counts. */
function Bars({
  title,
  columns,
  values,
  all,
  chosen,
  none,
  tag,
  label,
  onPoint,
  onPick,
}: {
  title?: string;
  columns: number;
  values: (number | null)[];
  /** Every bar of the group, also those of other rows: they share the scale. */
  all: number[];
  chosen: (i: number) => boolean;
  /** Nothing chosen: all of them count. */
  none: boolean;
  tag: (i: number) => string;
  label: (i: number, value: number) => string;
  onPoint: (text: string | null) => void;
  onPick: (i: number) => void;
}) {
  const high = Math.max(LEAST, ...all);
  const low = Math.min(0, ...all);
  const height = (value: number) => `${(Math.abs(value) / (high - low)) * 100}%`;
  const zero = `${(-low / (high - low)) * 100}%`;
  return (
    <div className="gap-2 sm:flex sm:items-end">
      {title ? (
        <span className="block w-9 shrink-0 font-mono text-xs text-ash tabular-nums sm:pb-1.5">{title}</span>
      ) : null}
      {/* On a phone the bars go a little into the margin: 24 px is the least a finger needs. */}
      <div className="grid min-w-0 flex-1 max-sm:-mx-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {values.map((value, i) =>
          value === null ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              aria-pressed={!none && chosen(i)}
              aria-label={label(i, value)}
              onPointerEnter={() => onPoint(label(i, value))}
              onPointerLeave={() => onPoint(null)}
              onFocus={() => onPoint(label(i, value))}
              onBlur={() => onPoint(null)}
              onClick={() => onPick(i)}
              className="mf-bar"
              data-on={none || chosen(i) ? "" : undefined}
            >
              <span aria-hidden="true" className="relative block h-14">
                <i style={value >= 0 ? { bottom: zero, height: height(value) } : { top: `calc(100% - ${zero})`, height: height(value) }} data-worse={value < 0 ? "" : undefined} />
                <b style={{ bottom: zero }} />
              </span>
              <span aria-hidden="true">{tag(i)}</span>
            </button>
          ),
        )}
      </div>
    </div>
  );
}

type Words = (typeof WORDS)[Lang];

function Calibration({
  found,
  words,
  percent,
  number,
  tranche,
  onTranche,
}: {
  found: ReturnType<typeof answer> | null;
  words: Words;
  percent: (value: number, digits?: number) => string;
  number: (value: number, digits?: number) => string;
  tranche: number;
  onTranche: (tranche: number) => void;
}) {
  const from = percent(tranche / TRANCHES);
  const to = percent((tranche + 1) / TRANCHES);
  const said = found?.tranches.model[tranche];
  const simple = found?.tranches.naive[tranche];
  const most = Math.max(1, ...(found?.tranches.model.map((one) => one.decisions) ?? []));
  const at = { "--mf-at": `calc(0.75rem + (100% - 1.5rem) * ${tranche / (TRANCHES - 1)})` } as CSSProperties;

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 className="m-0 font-medium">{words.pregunta}</h3>
        <p className="m-0 flex flex-wrap gap-x-5 text-sm text-ash">
          <Key>
            <span className="mf-drawn size-2.5 rounded-full" style={{ background: EMBER }} />
            {words.claves.modelo}
          </Key>
          <Key>
            <span className="size-2.5 rounded-full border-[1.5px]" style={{ borderColor: ASH }} />
            {words.claves.simple}
          </Key>
          <Key>
            <span className="w-5 border-t border-dashed" style={{ borderColor: ASH }} />
            {words.claves.perfecto}
          </Key>
        </p>
      </div>

      <div className="relative mt-4 pl-12">
        <div
          className="mf-calibration"
          role="img"
          aria-label={words.grafico(number(found?.decisions ?? 0))}
          onPointerMove={(event) => {
            if (event.pointerType === "touch" && event.buttons === 0) return;
            pick(event, onTranche);
          }}
          onPointerDown={(event) => pick(event, onTranche)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
            {TICKS.map((tick) => (
              <path
                key={tick}
                d={`M0 ${tick * 100}H100M${tick * 100} 0V100`}
                stroke="#f2ede6"
                strokeOpacity={tick === 0 || tick === 1 ? 0.3 : 0.1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d="M0 100L100 0" stroke={ASH} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
          </svg>
          {TICKS.map((tick) => (
            <span
              key={tick}
              aria-hidden="true"
              className="absolute right-full mr-3 -translate-y-1/2 font-mono text-xs whitespace-nowrap text-ash"
              style={{ top: `${(1 - tick) * 100}%` }}
            >
              {percent(tick)}
            </span>
          ))}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 bg-bone/8"
            style={{ left: `${(tranche / TRANCHES) * 100}%`, width: `${100 / TRANCHES}%` }}
          />
          {found?.tranches.naive.map((one, i) =>
            one.decisions ? <Dot key={i} one={one} most={most} on={i === tranche} hollow /> : null,
          )}
          {found?.tranches.model.map((one, i) =>
            one.decisions ? <Dot key={i} one={one} most={most} on={i === tranche} /> : null,
          )}
          <span className="absolute top-2 left-3 text-xs text-ash" aria-hidden="true">
            {words.paso} ↑
          </span>
          <span className="absolute right-3 bottom-2 text-xs text-ash" aria-hidden="true">
            {words.dijo} →
          </span>
        </div>
        <div aria-hidden="true" className="relative mt-1.5 h-4 font-mono text-xs text-ash">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute"
              style={{ left: `${tick * 100}%`, transform: `translateX(-${tick * 100}%)` }}
            >
              {percent(tick)}
            </span>
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={TRANCHES - 1}
          value={tranche}
          aria-label={words.tramo}
          aria-valuetext={`${from}–${to}`}
          className="mf-range mf-calibration-range"
          style={at}
          onChange={(event) => onTranche(Number(event.target.value))}
        />
      </div>

      <div role="status" className="min-h-[7rem] sm:min-h-[5.5rem]">
        {said ? (
          said.decisions ? (
            <>
              <p className="m-0 text-xl leading-snug">{words.frase(from, to, percent(said.happened))}</p>
              <p className="m-0 mt-1 text-ash">
                {simple?.decisions
                  ? words.detalle(number(said.decisions), percent(simple.happened))
                  : words.detalleSolo(number(said.decisions))}
              </p>
            </>
          ) : (
            <p className="m-0 text-xl leading-snug">{words.vacio(from, to)}</p>
          )
        ) : null}
      </div>

      <p className="m-0 mt-2 text-sm leading-relaxed text-ash">{words.margen}</p>
      {found ? (
        <details className="mt-2">
          <summary className="mf-link cursor-pointer">{words.numeros}</summary>
          <table className="mt-2 w-full max-w-[34rem] border-collapse text-right text-sm tabular-nums">
            <thead>
              <tr className="border-b border-iron text-ash">
                <th scope="col" className="py-2 text-left font-normal">
                  {words.tabla.tramo}
                </th>
                <th scope="col" className="py-2 pl-3 font-normal">
                  {words.tabla.paso}
                </th>
                <th scope="col" className="py-2 pl-3 font-normal">
                  {words.tabla.simple}
                </th>
                <th scope="col" className="py-2 pl-3 font-normal">
                  {words.tabla.decisiones}
                </th>
              </tr>
            </thead>
            <tbody>
              {found.tranches.model.map((one, i) => (
                <tr key={i} className="border-b border-iron">
                  <th scope="row" className="py-1.5 text-left font-normal whitespace-nowrap">
                    {percent(i / TRANCHES)}–{percent((i + 1) / TRANCHES)}
                  </th>
                  <td className="py-1.5 pl-3">{one.decisions ? percent(one.happened, 1) : "–"}</td>
                  <td className="py-1.5 pl-3 text-ash">
                    {found.tranches.naive[i].decisions ? percent(found.tranches.naive[i].happened, 1) : "–"}
                  </td>
                  <td className="py-1.5 pl-3 text-ash">{number(one.decisions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ) : null}
    </div>
  );
}

const pick = (event: React.PointerEvent<HTMLElement>, onTranche: (tranche: number) => void) => {
  const box = event.currentTarget.getBoundingClientRect();
  const share = (event.clientX - box.left) / box.width;
  onTranche(Math.min(TRANCHES - 1, Math.max(0, Math.floor(share * TRANCHES))));
};

function Key({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-2 whitespace-nowrap">{children}</span>;
}

/** As big as the decisions behind it. */
function Dot({ one, most, on, hollow }: { one: Tranche; most: number; on: boolean; hollow?: boolean }) {
  const size = `${(7 + 13 * Math.sqrt(one.decisions / most)).toFixed(1)}px`;
  const left = `${one.said * 100}%`;
  return (
    <>
      {hollow ? null : (
        <span
          aria-hidden="true"
          className="absolute w-px -translate-x-1/2 bg-ember/60"
          style={{ left, bottom: `${one.low * 100}%`, height: `${(one.high - one.low) * 100}%` }}
        />
      )}
      <span
        aria-hidden="true"
        className="mf-drawn absolute -translate-x-1/2 translate-y-1/2 rounded-full"
        style={{
          left,
          bottom: `${one.happened * 100}%`,
          width: size,
          height: size,
          ...(hollow
            ? { border: `1.5px solid ${ASH}` }
            : { background: EMBER, boxShadow: on ? "0 0 0 2px #0b0b0b, 0 0 0 4px #f2ede6" : "0 0 0 1.5px #0b0b0b" }),
        }}
      />
    </>
  );
}
