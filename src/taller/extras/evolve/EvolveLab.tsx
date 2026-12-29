"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Lang } from "../../types";
import { evolve, GENERATIONS, START_LINE, type Generation, type Judge } from "./evolution";
import { DAYS, HIDDEN, LIMIT, MILD, run, STEPS, type Trace, type Weather } from "./hall";
import { compile, FIXED, print } from "./program";
import { WORDS } from "./words";

/** One generation every so many milliseconds. */
const PACE = 170;
/** The top of the chart of energies, in kWh. Whatever spends more stays at the edge. */
const MOST = 500;
const WARM = "#ff8a57";
const COLD = "#45cfe0";

const DAY_SETS: Record<"mild" | "hidden", { weather: Weather; power: number }> = {
  mild: { weather: MILD, power: 16 },
  hidden: { weather: HIDDEN, power: 40 },
};
type DaySet = keyof typeof DAY_SETS;

const COLDEST = 5;
const HOTTEST = 39;

/** A line through one value per step, in a box of `width` by 100. */
const line = (values: Float64Array, low: number, high: number, width = 600) => {
  const points: string[] = [];
  for (let i = 0; i < STEPS; i += 3) {
    const y = 100 - ((Math.min(high, values[i]) - low) / (high - low)) * 100;
    points.push(`${((i / (STEPS - 1)) * width).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${points.join("L")}`;
};

const level = (value: number) => 100 - ((value - COLDEST) / (HOTTEST - COLDEST)) * 100;

/** Dots as strokes of no length with round ends: they stay round whatever the box is stretched to. */
const dots = (history: Generation[], hot: boolean) =>
  history
    .flatMap(({ tried }, generation) =>
      tried
        .filter((result) => result.hot > 0 === hot)
        .map(({ energy }) => `M${(generation * 10).toFixed(0)} ${(100 - (Math.min(MOST, energy) / MOST) * 100).toFixed(1)}h.01`),
    )
    .join("");

const bestLine = (history: Generation[]) =>
  history
    .map(({ best }, i) => `${i ? "H" : "M0 "}${i ? i * 10 : ""}${i ? "V" : ""}${(100 - (Math.min(MOST, best.result.energy) / MOST) * 100).toFixed(1)}`)
    .join("");

const FIXED_RUNS: Record<DaySet, Trace> = {
  mild: run(compile(FIXED), MILD, true),
  hidden: run(compile(FIXED), HIDDEN, true),
};

function Key({ color, children, dotted }: { color: string; children: string; dotted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`h-0 w-5 border-t-2 ${dotted ? "border-dotted" : ""} ${color === WARM || color === COLD ? "mf-drawn" : ""}`}
        style={{ borderColor: color }}
      />
      {children}
    </span>
  );
}

export function EvolveLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const [seed, setSeed] = useState(1);
  const [judge, setJudge] = useState<Judge>("strict");
  const [history, setHistory] = useState<Generation[]>([START_LINE]);
  const [shown, setShown] = useState(0);
  const [reached, setReached] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [daySet, setDaySet] = useState<DaySet>("mild");
  const hall = useRef<HTMLDivElement>(null);

  const last = history.length - 1;
  const running = playing && reached < last;
  const over = last > 0 && reached === last;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setReached(reached + 1);
      setShown(reached + 1);
    }, PACE);
    return () => clearTimeout(timer);
  }, [running, reached]);

  const begin = (nextSeed: number, nextJudge: Judge) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = evolve(nextSeed, nextJudge);
    setSeed(nextSeed);
    setJudge(nextJudge);
    setHistory(next);
    setDaySet("mild");
    setReached(still ? GENERATIONS : 0);
    setShown(still ? GENERATIONS : 0);
    setPlaying(!still);
  };

  const press = () => {
    if (over) begin(seed + 1, judge);
    else if (last === 0) begin(seed, judge);
    else {
      setPlaying(!running);
      if (!running) setShown(reached);
    }
  };

  const look = (generation: number) => {
    setPlaying(false);
    setShown(Math.min(reached, Math.max(0, generation)));
  };

  const seeHidden = () => {
    setDaySet("hidden");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    hall.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    if (reached === 0 || (event.type === "pointermove" && event.buttons === 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    look(Math.round(((event.clientX - box.left) / box.width) * GENERATIONS));
  };

  const { best, since, before } = history[shown];
  const { weather, power } = DAY_SETS[daySet];
  const trace = useMemo(() => run(compile(best.program), weather, true), [best, weather]);
  const hidden = useMemo(() => run(compile(best.program), HIDDEN), [best]);
  const fixed = FIXED_RUNS[daySet];

  const seen = useMemo(() => history.slice(0, reached + 1), [history, reached]);
  const paths = useMemo(() => ({ cold: dots(seen, false), warm: dots(seen, true), best: bestLine(seen) }), [seen]);

  const locale = lang === "es" ? "es-ES" : "en-GB";
  const number = (value: number, digits = 0) =>
    value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const percent = (value: number) => `${number(value * 100)}${lang === "es" ? "\u00a0%" : "%"}`;

  const code = print(best.program);
  const old = new Set(before ? print(before.program) : code);
  const saved = 1 - trace.energy / fixed.energy;

  const rows = [
    {
      name: words.filas.energia,
      fixed: `${number(fixed.energy)} kWh`,
      now: `${number(trace.energy)} kWh`,
      extra: shown > 0 ? `${saved < 0 ? "+" : "−"}${percent(Math.abs(saved))}` : "",
    },
    { name: words.filas.media, fixed: `${number(fixed.mean, 1)} °C`, now: `${number(trace.mean, 1)} °C` },
    { name: words.filas.ventiladores, fixed: percent(fixed.fans), now: percent(trace.fans) },
    { name: words.filas.aire, fixed: percent(fixed.free), now: percent(trace.free) },
    { name: words.filas.limite, fixed: words.minutos(fixed.hot), now: words.minutos(trace.hot), bad: trace.hot > 0 },
  ];

  const verdict = !over
    ? ""
    : judge === "greedy"
      ? words.trampa(percent(1 - best.result.energy / START_LINE.best.result.energy), number(best.result.peak))
      : hidden.hot > 0
        ? words.falla(words.minutos(hidden.hot), number(hidden.peak, 1))
        : words.aguanta;

  const at = { "--mf-at": `${(shown / GENERATIONS) * 100}%` } as CSSProperties;

  return (
    <section
      aria-labelledby="evoluciona"
      className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24"
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="evoluciona" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 max-w-[40rem] text-lg leading-relaxed text-ash lg:col-span-7">{words.intro}</p>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-8 lg:mt-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-y-10">
        {/* First on a phone, so that the dots and the code are in sight when the button is pressed. */}
        <div className="min-w-0 lg:col-span-7 lg:col-start-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="m-0 font-medium">
              {words.puntos} <span className="block text-sm font-normal text-ash sm:inline">{words.puntosEje}</span>
            </h3>
            <p className="m-0 flex flex-wrap gap-x-5 text-sm text-ash">
              <Key color={COLD} dotted>
                {words.dentro}
              </Key>
              <Key color={WARM} dotted>
                {words.fuera}
              </Key>
              <Key color="#f2ede6">{words.mejor}</Key>
            </p>
          </div>
          <div className="relative mt-3 pl-9">
            <div
              className="relative h-56 cursor-ew-resize touch-pan-y sm:h-64"
              onPointerDown={drag}
              onPointerMove={drag}
            >
              <svg
                viewBox={`0 0 ${GENERATIONS * 10} 100`}
                preserveAspectRatio="none"
                role="img"
                aria-label={words.puntosAlt(shown, number(best.result.energy))}
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                {[0, 100, 200, 300, 400, 500].map((tick) => (
                  <line
                    key={tick}
                    x1="0"
                    x2={GENERATIONS * 10}
                    y1={100 - (tick / MOST) * 100}
                    y2={100 - (tick / MOST) * 100}
                    stroke="#f2ede6"
                    strokeOpacity={tick ? 0.12 : 0.5}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <path d={paths.warm} stroke={WARM} strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={paths.cold} stroke={COLD} strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={paths.best} fill="none" stroke="#f2ede6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="mf-playhead" style={at} aria-hidden="true" />
            </div>
            <div aria-hidden="true" className="font-mono text-xs text-ash">
              {[0, 100, 200, 300, 400, 500].map((tick) => (
                <span
                  key={tick}
                  className="absolute left-0 w-7 -translate-y-1/2 text-right"
                  style={{ top: `calc((100% - 2.75rem) * ${1 - tick / MOST})` }}
                >
                  {tick}
                </span>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={GENERATIONS}
              step={1}
              value={shown}
              disabled={reached === 0}
              aria-label={words.elegir}
              aria-valuetext={`${words.generacion(shown)}: ${number(best.result.energy)} kWh`}
              className="mf-range block w-full disabled:cursor-default disabled:opacity-40"
              style={at}
              onChange={(event) => look(Number(event.target.value))}
            />
          </div>
          <div aria-hidden="true" className="flex justify-between pl-9 font-mono text-xs text-ash">
            {[0, 10, 20, 30, 40].map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div className="rounded-[var(--mf-radius)] border border-iron bg-coal">
            <p className="m-0 flex flex-col justify-between gap-x-4 border-b border-iron px-3 py-3 sm:flex-row sm:items-baseline sm:px-5">
              <span className="font-medium tabular-nums">{words.generacion(shown)}</span>
              <span className="text-sm text-ash tabular-nums">{since === 0 ? words.partida : words.desde(since)}</span>
            </p>
            {/* Room for the longest program, so that nothing moves underneath. */}
            <pre translate="no" className="mf-code min-h-[calc(10lh+2rem)] !px-3 !py-4 !text-[clamp(0.6875rem,3vw,0.8125rem)] lg:!text-[clamp(0.6875rem,1.1vw,0.8125rem)] sm:!px-5">
              <code>
                {code.map((text, i) =>
                  old.has(text) ? (
                    <span key={i} className="block">
                      {text}
                    </span>
                  ) : (
                    <mark key={i} className="block">
                      {text}
                    </mark>
                  ),
                )}
              </code>
            </pre>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="mf-button cursor-pointer" onClick={press}>
              {over ? words.otra : running ? words.parar : last > 0 ? words.seguir : words.evolucionar}
            </button>
          </div>

          <fieldset className="m-0 mt-6 border-0 p-0">
            <legend className="p-0 font-medium">{words.cuenta}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["strict", "greedy"] as const).map((option) => (
                <label key={option} className="mf-choice">
                  <input
                    type="radio"
                    name="evolve-judge"
                    className="sr-only"
                    checked={judge === option}
                    onChange={() => begin(seed, option)}
                  />
                  {words.jueces[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <div role="status" className="mt-6 min-h-[8.5rem] sm:min-h-[7rem]">
            <p className="m-0 text-lg leading-relaxed">{verdict}</p>
            {over && judge === "strict" ? (
              <button type="button" className="mf-link cursor-pointer" onClick={seeHidden}>
                {words.verlos}
              </button>
            ) : null}
          </div>

          <table className="mt-2 w-full border-collapse text-left tabular-nums max-[18rem]:text-xs">
            <caption className="sr-only">{`${words.programa}, ${words.fija}`}</caption>
            <thead>
              <tr className="border-b border-iron text-sm text-ash">
                <td className="py-2" />
                <th scope="col" className="py-2 pl-3 text-right font-normal">
                  {words.fija}
                </th>
                <th scope="col" className="py-2 pl-3 text-right font-normal">
                  {words.programa}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-b border-iron">
                  <th scope="row" className="py-2.5 font-normal text-ash">
                    {row.name}
                  </th>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">{row.fixed}</td>
                  <td className="py-2.5 pl-3 text-right font-medium whitespace-nowrap" style={row.bad ? { color: WARM } : undefined}>
                    <span>{row.now}</span>
                    {row.extra ? <span className="block text-ember">{row.extra}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div ref={hall} className="min-w-0 lg:col-span-7 lg:col-start-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h3 className="m-0 font-medium">{words.sala}</h3>
            <div role="radiogroup" aria-label={words.diasQue} className="flex flex-wrap gap-2">
              {(["mild", "hidden"] as const).map((option) => (
                <label key={option} className="mf-choice">
                  <input
                    type="radio"
                    name="evolve-days"
                    className="sr-only"
                    checked={daySet === option}
                    onChange={() => setDaySet(option)}
                  />
                  {words.dias[option]}
                </label>
              ))}
            </div>
          </div>
          <div className="relative mt-3 pl-9">
            <svg
              viewBox="0 0 600 100"
              preserveAspectRatio="none"
              role="img"
              aria-label={words.salaAlt(number(Math.min(...trace.t_in)), number(trace.peak))}
              className="block h-44 w-full"
            >
              <rect x="0" y="0" width="600" height={level(LIMIT)} fill="#e8551a" fillOpacity="0.16" />
              <line x1="0" x2="600" y1={level(LIMIT)} y2={level(LIMIT)} stroke={WARM} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path
                d={line(weather.out, COLDEST, HOTTEST)}
                fill="none"
                stroke="#b5b0a8"
                strokeWidth="1.5"
                strokeDasharray="1 5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <path d={line(trace.t_in, COLDEST, HOTTEST)} fill="none" stroke="#f2ede6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <div aria-hidden="true" className="font-mono text-xs text-ash">
              {[10, 20, 30].map((tick) => (
                <span key={tick} className="absolute left-0 w-7 -translate-y-1/2 text-right" style={{ top: `${level(tick)}%` }}>
                  {tick}°
                </span>
              ))}
            </div>
          </div>
          <p className="m-0 mt-2 flex flex-wrap gap-x-5 pl-9 text-sm text-ash">
            <Key color="#f2ede6">{words.dentroSala}</Key>
            <Key color="#b5b0a8" dotted>
              {words.fueraSala}
            </Key>
            <Key color={WARM}>{`${words.limite}: ${LIMIT} °C`}</Key>
          </p>

          <h3 className="m-0 mt-6 font-medium">{words.luz}</h3>
          <div className="relative mt-3 pl-9">
            <svg viewBox="0 0 600 100" preserveAspectRatio="none" role="img" aria-label={words.luzAlt} className="block h-20 w-full">
              <path d={`${line(trace.power, 0, power)}L600 100L0 100Z`} fill="#1fb3c4" />
              <path d={line(fixed.power, 0, power)} fill="none" stroke="#f2ede6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <line x1="0" x2="600" y1="100" y2="100" stroke="#f2ede6" strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />
              {Array.from({ length: DAYS - 1 }, (_, i) => (
                <line
                  key={i}
                  x1={((i + 1) * 600) / DAYS}
                  x2={((i + 1) * 600) / DAYS}
                  y1="0"
                  y2="100"
                  stroke="#0b0b0b"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            <span aria-hidden="true" className="absolute top-0 left-0 w-8 text-right font-mono text-xs text-ash">
              <span>{power}</span>
              <br />
              kW
            </span>
          </div>
          <p className="m-0 mt-2 flex flex-wrap gap-x-5 pl-9 text-sm text-ash">
            <Key color="#1fb3c4">{words.programa}</Key>
            <Key color="#f2ede6">{words.fija}</Key>
          </p>
        </div>
      </div>

      <p className="m-0 mt-10 max-w-[48rem] text-ash">{words.nota}</p>
    </section>
  );
}
