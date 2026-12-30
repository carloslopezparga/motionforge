"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { Lang } from "../../types";
import { CODE, moment, saved, STEPS, stretches, type Exam, type Rule } from "./winner";
import { WORDS } from "./words";

const WARM = "#ff8a57";
const COLD = "#45cfe0";
const EMBER = "#d9a441";
const BONE = "#f2ede6";
const ASH = "#b5b0a8";
const LIMIT = 27;

/** One step every so many milliseconds: a day in nine seconds. */
const PACE = 62;
/** It opens with a day where who decides changes four times: Granada in October, at ten past two. */
const START = { year: 3, month: 10, step: 85 };

const RULES: Record<Rule, string> = { outside: COLD, load: EMBER, humid: WARM };

const clock = (i: number) => `${String(Math.floor(i / 6)).padStart(2, "0")}:${i % 6}0`;

/** A line through one value per step, in a box of `STEPS` by 100. */
const line = (values: number[], low: number, high: number) =>
  `M${values.map((v, i) => `${i + 0.5} ${(100 - ((v - low) / (high - low)) * 100).toFixed(1)}`).join("L")}`;

export function WinnerLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const section = useRef<HTMLElement>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [which, setWhich] = useState(START.year);
  const [month, setMonth] = useState(START.month);
  const [at, setAt] = useState(START.step);
  const [playing, setPlaying] = useState(false);

  // The days weigh as much as a picture: they come when somebody gets near.
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void import("./days.json").then(({ default: days }) => {
          if (alive) setExam(days as unknown as Exam);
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

  const running = playing && at < STEPS - 1;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setAt(at + 1), PACE);
    return () => clearTimeout(timer);
  }, [running, at]);

  const locale = lang === "es" ? "es-ES" : "en-GB";
  const number = (value: number, digits = 0) =>
    value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−");
  const percent = (value: number, digits = 0) => `${number(value * 100, digits)}${lang === "es" ? "\u00a0%" : "%"}`;

  const year = exam?.years[which];
  const day = year?.days[month];
  const known = !year?.bursts;
  const now = day ? moment(day, at, known) : null;

  const drawn = useMemo(() => {
    if (!day) return null;
    const outdoor = day.outdoor.map((v) => v / 100);
    const low = Math.floor(Math.min(10, ...outdoor) / 5) * 5;
    const high = Math.ceil(Math.max(28, ...outdoor) / 5) * 5;
    const most = Math.ceil(Math.max(...day.kw, ...day.alone) / 50) * 5;
    const every = high - low > 40 ? 20 : 10;
    return {
      low,
      high,
      most,
      degrees: Array.from({ length: 8 }, (_, i) => (Math.ceil(low / every) + i) * every).filter((v) => v <= high),
      extremes: [Math.min(...outdoor), Math.max(...outdoor)],
      outdoor: line(outdoor, low, high),
      air: line(day.air.map((v) => v / 10), low, high),
      room: line(day.room.map((v) => v / 10), low, high),
      load: line(day.load, 0, 100),
      kw: line(day.kw, 0, most * 10),
      alone: line(day.alone, 0, most * 10),
      stretches: stretches(day, known),
    };
  }, [day, known]);

  const look = (step: number) => {
    setPlaying(false);
    setAt(Math.min(STEPS - 1, Math.max(0, step)));
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    if (event.type === "pointermove" && event.buttons === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    look(Math.floor(((event.clientX - box.left) / box.width) * STEPS));
  };

  const press = () => {
    if (at === STEPS - 1) setAt(0);
    setPlaying(!running);
  };

  const part = day ? saved(day) : 0;
  const place = { "--mf-at": `${((at + 0.5) / STEPS) * 100}%`, "--t": (at + 0.5) / STEPS } as CSSProperties;
  const height = (value: number) => (drawn ? `${100 - ((value - drawn.low) / (drawn.high - drawn.low)) * 100}%` : "0%");

  return (
    <section
      ref={section}
      aria-labelledby="ganador"
      className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24"
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="ganador" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 max-w-[40rem] text-lg leading-relaxed text-ash lg:col-span-7">{words.intro}</p>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-8 lg:mt-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        {/* First on a phone: what is chosen, and the day. */}
        <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2">
          <div className="grid gap-x-10 gap-y-5">
            <Choices
              legend={words.anio}
              name="winner-year"
              value={which}
              options={(exam?.years ?? YEARS).map(({ id, bursts }, i) => [
                i,
                bursts ? words.rafagas(words.lugares[id]) : words.lugares[id],
              ])}
              onChange={setWhich}
            />
            <Choices
              legend={words.dia}
              name="winner-day"
              value={month}
              options={MONTHS.map((m) => [m, words.meses[m]])}
              onChange={setMonth}
            />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <button type="button" className="mf-button cursor-pointer" onClick={press} disabled={!day}>
              {running ? words.parar : words.pasar}
            </button>
            <p className="m-0 text-4xl leading-none font-semibold tracking-tight tabular-nums" aria-hidden="true">
              {clock(at)}
            </p>
          </div>

          {/* The charts share the hours, and the one on show is marked on all of them. */}
          <div className="mt-6" style={place}>
            <Row
              onDrag={drag}
              title={words.temperaturas}
              legend={
                <>
                  <Key color={ASH} dotted>{`${words.fuera} ${now ? `${number(now.outdoor, 1)} °C` : ""}`}</Key>
                  <Key color={COLD}>{`${words.manda} ${day ? `${number(day.air[at] / 10, 1)} °C` : ""}`}</Key>
                  <Key color={BONE}>{`${words.sala} ${day ? `${number(day.room[at] / 10, 1)} °C` : ""}`}</Key>
                  <Key color={WARM}>{`${words.limite} ${LIMIT} °C`}</Key>
                </>
              }
            >
              <Chart
                className="h-52 sm:h-60"
                label={drawn ? words.temperaturasAlt(number(drawn.extremes[0]), number(drawn.extremes[1])) : words.temperaturas}
                ticks={drawn?.degrees.map((v) => ({ at: height(v), text: `${number(v)}°` })) ?? []}
              >
                {drawn ? (
                  <>
                    <rect x="0" y="0" width={STEPS} height={height(LIMIT)} fill="#e8551a" fillOpacity="0.16" />
                    <line x1="0" x2={STEPS} y1={height(LIMIT)} y2={height(LIMIT)} stroke={WARM} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                    <path d={drawn.outdoor} fill="none" stroke={ASH} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    <path d={drawn.room} fill="none" stroke={BONE} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    <path d={drawn.air} fill="none" stroke={COLD} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                  </>
                ) : null}
              </Chart>
            </Row>

            <Row
              onDrag={drag}
              title={words.quien}
              legend={<span className="font-medium text-bone">{now ? words.reglas[now.rule] : ""}</span>}
            >
              <div className="relative h-7" aria-hidden="true">
                {drawn?.stretches.map(({ rule, from, to }) => (
                  <span
                    key={from}
                    className="mf-drawn absolute inset-y-0 flex items-center overflow-hidden border-l border-soot px-1.5 text-xs font-medium whitespace-nowrap text-soot first:border-l-0"
                    style={{ left: `${(from / STEPS) * 100}%`, width: `${((to - from) / STEPS) * 100}%`, background: RULES[rule] }}
                  >
                    {to - from >= 22 ? words.reglas[rule].split(",")[0] : ""}
                  </span>
                ))}
              </div>
            </Row>

            <Row onDrag={drag} title={words.carga} legend={<span>{now ? percent(now.load) : ""}</span>}>
              <Chart className="h-12" label={words.cargaAlt} ticks={[]}>
                {drawn ? <path d={`${drawn.load}L${STEPS} 100L0 100Z`} fill={ASH} fillOpacity="0.45" /> : null}
              </Chart>
            </Row>

            <Row
              onDrag={drag}
              title={words.luz}
              legend={
                <>
                  <Key color={COLD}>{`${words.este} ${day ? `${number(day.kw[at] / 10, 1)} kW` : ""}`}</Key>
                  <Key color={BONE}>{`${words.solo} ${day ? `${number(day.alone[at] / 10, 1)} kW` : ""}`}</Key>
                </>
              }
            >
              <Chart
                className="h-32"
                label={words.luzAlt}
                ticks={drawn ? [0, drawn.most / 2, drawn.most].map((v, i) => ({ at: `${100 - i * 50}%`, text: number(v, v % 1 ? 1 : 0) })) : []}
              >
                {drawn ? (
                  <>
                    <path d={`${drawn.kw}L${STEPS} 100L0 100Z`} fill="#1fb3c4" />
                    <path d={drawn.alone} fill="none" stroke={BONE} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  </>
                ) : null}
              </Chart>
            </Row>

          </div>

          <div className="pl-9">
            <input
              type="range"
              min={0}
              max={STEPS - 1}
              step={1}
              value={at}
              disabled={!day}
              aria-label={words.hora}
              aria-valuetext={now ? `${clock(at)}. ${words.cuenta(now, number, percent)}` : clock(at)}
              className="mf-range mf-tl-range block disabled:cursor-default disabled:opacity-40"
              style={place}
              onChange={(event) => look(Number(event.target.value))}
            />
            <div aria-hidden="true" className="flex justify-between font-mono text-xs text-ash">
              {[0, 6, 12, 18, 24].map((h) => (
                <span key={h}>{`${h}h`}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <p className="m-0 min-h-[8.5em] text-lg leading-relaxed sm:min-h-[6.5em] lg:min-h-[8.5em]">
            {now ? words.cuenta(now, number, percent) : ""}
          </p>
          <div className="mt-4 rounded-[var(--mf-radius)] border border-iron bg-coal">
            <p className="m-0 border-b border-iron px-3 py-3 text-sm text-ash sm:px-5">{words.archivo}</p>
            <pre
              translate="no"
              className="mf-code !px-3 !py-4 !text-[clamp(0.625rem,2.85vw,0.8125rem)] sm:!px-5 lg:!px-4 lg:!text-[clamp(0.6875rem,0.95vw,0.8125rem)] xl:!px-5"
            >
              <code>
                {CODE.map(({ text, on, value }, i) => {
                  const lit = now && on?.(now);
                  return (
                    <span key={i} className="flex justify-between gap-4">
                      {lit ? <mark>{text}</mark> : <span>{text || " "}</span>}
                      {now && value && (lit || !on) ? (
                        <span className={`hidden sm:inline lg:hidden xl:inline ${lit ? "text-bone" : ""}`}>
                          {`# ${value(now).toFixed(value(now) < 2 ? 2 : 1)}`}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </code>
            </pre>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-2">
          <table className="w-full border-collapse text-left tabular-nums max-[18rem]:text-xs">
            <caption className="sr-only">{`${words.este}, ${words.solo}`}</caption>
            <thead>
              <tr className="border-b border-iron text-sm text-ash">
                <td className="py-2" />
                <th scope="col" className="py-2 pl-3 text-right font-normal">
                  {words.este}
                </th>
                <th scope="col" className="py-2 pl-3 text-right font-normal">
                  {words.solo}
                </th>
              </tr>
            </thead>
            <tbody>
              {(["frio", "servidores"] as const).map((row, i) => (
                <tr key={row} className="border-b border-iron">
                  <th scope="row" className="py-2.5 font-normal text-ash">
                    {words.filas[row]}
                  </th>
                  <td className="py-2.5 pl-3 text-right font-medium whitespace-nowrap">
                    {day ? `${number(day.kwh[i * 2])} kWh` : ""}
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">{day ? `${number(day.kwh[i * 2 + 1])} kWh` : ""}</td>
                </tr>
              ))}
              <tr className="border-b border-iron">
                <th scope="row" className="py-2.5 font-normal text-ash">
                  {words.filas.dia}
                </th>
                <td colSpan={2} className="py-2.5 pl-3 text-right font-medium" style={{ color: part < 0 ? WARM : undefined }}>
                  {day ? (part < 0 ? words.mas(percent(-part, 1)) : percent(part, 1)) : ""}
                </td>
              </tr>
              <tr className="border-b border-iron">
                <th scope="row" className="py-2.5 font-normal text-ash">
                  {words.filas.anio}
                </th>
                <td colSpan={2} className="py-2.5 pl-3 text-right font-medium text-ember">
                  {year ? percent(year.saving / 100, 1) : ""}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="m-0 mt-5 max-w-[36rem] leading-relaxed text-ash">
            {`${year?.bursts ? words.rafagasAyuda : words.igualAyuda} ${words.nota}`}
          </p>
          <a href={words.motor.a} className="mf-link mt-1">
            {words.motor.texto}
          </a>
        </div>
      </div>
    </section>
  );
}

/** The ones of the exam, to have their names before the days arrive. */
const YEARS: Pick<Exam["years"][number], "id" | "bursts">[] = [
  { id: "chicago", bursts: false },
  { id: "tucson", bursts: false },
  { id: "port-angeles", bursts: false },
  { id: "granada", bursts: false },
  { id: "helsinki", bursts: false },
  { id: "tucson", bursts: true },
  { id: "helsinki", bursts: true },
];
const MONTHS = [1, 4, 7, 10];

/** A chart with its name, what it reads at that hour, and the mark of the hour. Dragging over it moves the hour. */
function Row({ title, legend, children, onDrag }: { title: string; legend: ReactNode; children: ReactNode; onDrag: (event: PointerEvent<HTMLElement>) => void }) {
  return (
    <div className="mt-6 first:mt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="m-0 font-medium">{title}</h3>
        <p className="m-0 flex flex-wrap gap-x-5 text-sm text-ash tabular-nums">{legend}</p>
      </div>
      <div className="mt-2 pl-9">
        <div className="relative cursor-ew-resize touch-pan-y" onPointerDown={onDrag} onPointerMove={onDrag}>
          {children}
          <span className="mf-playhead" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function Chart({
  className,
  label,
  ticks,
  children,
}: {
  className: string;
  label: string;
  ticks: { at: string; text: string }[];
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      <svg viewBox={`0 0 ${STEPS} 100`} preserveAspectRatio="none" role="img" aria-label={label} className="block h-full w-full overflow-visible">
        {ticks.map(({ at }) => (
          <line key={at} x1="0" x2={STEPS} y1={at} y2={at} stroke={BONE} strokeOpacity="0.14" vectorEffect="non-scaling-stroke" />
        ))}
        {children}
        <line x1="0" x2={STEPS} y1="100" y2="100" stroke={BONE} strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div aria-hidden="true" className="font-mono text-xs text-ash">
        {ticks.map(({ at, text }) => (
          <span key={at} className="absolute -left-9 w-7 -translate-y-1/2 text-right" style={{ top: at }}>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

function Key({ color, children, dotted }: { color: string; children: string; dotted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`h-0 w-5 border-t-2 ${dotted ? "border-dotted" : ""} ${color === WARM || color === COLD ? "mf-drawn" : ""}`}
        style={{ borderColor: color }}
      />
      {/* On its own: the translator of a browser wraps the texts, and this one changes. */}
      <span>{children}</span>
    </span>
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
