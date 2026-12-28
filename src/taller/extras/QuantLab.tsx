"use client";

import { useId, useState, type CSSProperties } from "react";
import type { Lang } from "../types";
import { MINUTES, price, type Question } from "./quantModel";
import { normalPdf, tPdf } from "./student";

/** What the chart shows on each side of the price to beat, in %. */
const REACH = 0.6;
const WIDE = 720;
const HIGH = 300;
/** An example to say the percentages in dollars. Not a quote. */
const EXAMPLE = 90_000;

const START: Question = { edge: 0.05, minutes: 7, hourly: 0.5 };

const WORDS = {
  es: {
    titulo: "Ponle precio tú",
    intro:
      "Un mercado que paga 1 $ si Bitcoin cierra por encima del precio a batir. Mueve los tres mandos y el modelo te dice cuánto vale: es su fórmula, con las colas que ajustó para cada minuto. La volatilidad la pones tú; en el simulador la predice el HAR.",
    ventaja: "Distancia al precio a batir",
    encima: "por encima",
    debajo: "por debajo",
    justo: "Justo en el precio a batir",
    ejemplo: (usd: string, lado: string) => `${usd} $ ${lado}, si Bitcoin va a 90.000 $`,
    minutos: "Minutos que faltan",
    minuto: (n: number) => (n === 1 ? "1 minuto" : `${n} minutos`),
    hora: "Lo que se mueve en una hora",
    horaAyuda: "Desviación típica",
    arriba: "Arriba",
    abajo: "Abajo",
    normal: (p: string) => `Con una campana normal, igual de ancha, dirías ${p}.`,
    colas: (nu: string) => `Índice de cola: ${nu}. Cuanto más bajo, más sustos.`,
    aviso: "No es una recomendación ni mueve dinero.",
    probar: "Prueba con",
    casos: ["Un minuto y vas ganando por poco", "Catorce minutos, la misma ventaja", "Un mercado nervioso", "Muy por debajo"],
    batir: "Precio a batir",
    ahora: "Ahora",
    curva: "Línea de puntos: la campana normal",
    grafico: (up: string, down: string) =>
      `Reparto de cierres posibles: ${up} por encima del precio a batir y ${down} por debajo.`,
  },
  en: {
    titulo: "Price it yourself",
    intro:
      "A market that pays $1 if Bitcoin closes above the price to beat. Move the three controls and the model says what it is worth: this is its formula, with the tails it fitted for each minute. The volatility is up to you; in the simulator, the HAR model predicts it.",
    ventaja: "Distance to the price to beat",
    encima: "above",
    debajo: "below",
    justo: "Right at the price to beat",
    ejemplo: (usd: string, lado: string) => `$${usd} ${lado}, with Bitcoin at $90,000`,
    minutos: "Minutes left",
    minuto: (n: number) => (n === 1 ? "1 minute" : `${n} minutes`),
    hora: "How much it moves in an hour",
    horaAyuda: "Standard deviation",
    arriba: "Up",
    abajo: "Down",
    normal: (p: string) => `With a normal curve, just as wide, you would say ${p}.`,
    colas: (nu: string) => `Tail index: ${nu}. The lower, the more shocks.`,
    aviso: "It is not a recommendation, and it moves no money.",
    probar: "Try",
    casos: ["One minute left, just ahead", "Fourteen minutes, the same edge", "A nervous market", "Well below"],
    batir: "Price to beat",
    ahora: "Now",
    curva: "Dotted line: the normal curve",
    grafico: (up: string, down: string) =>
      `Spread of possible closes: ${up} above the price to beat and ${down} below it.`,
  },
} satisfies Record<Lang, unknown>;

const CASES: Question[] = [
  { edge: 0.03, minutes: 1, hourly: 0.5 },
  { edge: 0.03, minutes: 14, hourly: 0.5 },
  { edge: 0.1, minutes: 7, hourly: 1.2 },
  { edge: -0.25, minutes: 7, hourly: 0.5 },
];

const TICKS = [-0.4, -0.2, 0.2, 0.4];

const toX = (value: number) => ((value + REACH) / (2 * REACH)) * WIDE;
const at = (value: number) => `${(toX(value) / WIDE) * 100}%`;

/** The outline of a density, scaled so that `top` is as high as the chart allows. */
const outline = (density: (value: number) => number, from: number, to: number, top: number) => {
  const steps = 160;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = from + ((to - from) * i) / steps;
    return `${toX(value).toFixed(1)},${(HIGH - (density(value) / top) * (HIGH - 34)).toFixed(1)}`;
  });
};

type ControlProps = {
  label: string;
  hint: string;
  shown: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function Control({ label, hint, shown, value, min, max, step, onChange }: ControlProps) {
  const id = useId();
  const filled = { "--mf-at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-ember tabular-nums">
          {shown}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        aria-describedby={`${id}-hint`}
        style={filled}
        className="mf-range w-full"
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <p id={`${id}-hint`} className="m-0 text-sm text-ash">
        {hint}
      </p>
    </div>
  );
}

export function QuantLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const [question, setQuestion] = useState(START);
  const { edge, minutes, hourly } = question;
  const answer = price(question);

  const locale = lang === "es" ? "es-ES" : "en-GB";
  const unit = lang === "es" ? "\u00a0%" : "%";
  const number = (value: number, digits: number) =>
    value
      .toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
      .replace("-", "−");
  const percent = (value: number, digits = 0) => `${number(value, digits)}${unit}`;
  // Never 100 %: there is always a tail.
  const chance = (value: number) =>
    percent(Math.min(99.9, Math.max(0.1, value * 100)), value > 0.99 || value < 0.01 ? 1 : 0);

  const change = (part: Partial<Question>) => setQuestion((now) => ({ ...now, ...part }));

  const student = (value: number) => tPdf((value - edge) / answer.scale, answer.nu) / answer.scale;
  const normal = (value: number) => normalPdf((value - edge) / answer.spread) / answer.spread;
  const top = student(edge);
  const down = outline(student, -REACH, 0, top);
  const up = outline(student, 0, REACH, top);
  const bell = outline(normal, -REACH, REACH, top);
  const middle = toX(0);

  return (
    <section
      aria-labelledby="precio"
      className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24"
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="precio" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 max-w-[40rem] text-lg leading-relaxed text-ash lg:col-span-7">{words.intro}</p>
      </div>

      <div className="mt-10 grid gap-x-16 lg:mt-12 lg:grid-cols-12">
        {/* On a phone it stays in sight while the controls move underneath. */}
        <div className="z-10 bg-soot pb-2 max-lg:sticky max-lg:top-0 lg:col-span-7 lg:col-start-6">
          <div className="flex items-end justify-between gap-6 pt-3 lg:pt-0">
            <p className="m-0">
              <span className="block text-lg text-[#ff8a57]">{words.abajo}</span>
              <span className="block text-5xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
                {chance(1 - answer.up)}
              </span>
            </p>
            <p className="m-0 text-right">
              <span className="block text-lg text-[#45cfe0]">{words.arriba}</span>
              <output className="block text-5xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
                {chance(answer.up)}
              </output>
            </p>
          </div>

          <div className="relative mt-6 lg:mt-8">
            <span
              aria-hidden="true"
              className="absolute top-0 -translate-x-1/2 font-mono text-xs text-ember"
              style={{ left: at(edge) }}
            >
              {words.ahora}
            </span>
            <svg
              viewBox={`0 0 ${WIDE} ${HIGH}`}
              role="img"
              aria-label={words.grafico(chance(answer.up), chance(1 - answer.up))}
              className="block h-44 w-full sm:h-72"
              preserveAspectRatio="none"
            >
              <polygon points={`0,${HIGH} ${down.join(" ")} ${middle},${HIGH}`} fill="#e8551a" />
              <polygon points={`${middle},${HIGH} ${up.join(" ")} ${WIDE},${HIGH}`} fill="#1fb3c4" />
              <polyline
                points={bell.join(" ")}
                fill="none"
                stroke="#f2ede6"
                strokeWidth="2"
                strokeDasharray="1 6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <line x1={middle} x2={middle} y1="0" y2={HIGH} stroke="#0b0b0b" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <line x1="0" x2={WIDE} y1={HIGH} y2={HIGH} stroke="#f2ede6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <div aria-hidden="true" className="relative h-8 font-mono text-xs text-ash">
              {TICKS.map((tick) => (
                <span
                  key={tick}
                  className="absolute top-2 -translate-x-1/2 max-sm:hidden"
                  style={{ left: at(tick) }}
                >
                  {tick > 0 ? "+" : ""}
                  {percent(tick, 1)}
                </span>
              ))}
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-bone">{words.batir}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid content-start gap-8 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <Control
            label={words.ventaja}
            shown={`${edge > 0 ? "+" : ""}${percent(edge, 2)}`}
            hint={
              edge === 0
                ? words.justo
                : words.ejemplo(
                    number(Math.abs(edge / 100) * EXAMPLE, 0),
                    edge > 0 ? words.encima : words.debajo,
                  )
            }
            value={edge}
            min={-0.4}
            max={0.4}
            step={0.01}
            onChange={(value) => change({ edge: value })}
          />
          <Control
            label={words.minutos}
            shown={words.minuto(minutes)}
            hint={words.colas(number(answer.nu, 2))}
            value={minutes}
            min={MINUTES.min}
            max={MINUTES.max}
            step={1}
            onChange={(value) => change({ minutes: value })}
          />
          <Control
            label={words.hora}
            shown={percent(hourly, 2)}
            hint={words.horaAyuda}
            value={hourly}
            min={0.2}
            max={1.2}
            step={0.05}
            onChange={(value) => change({ hourly: value })}
          />
          <div>
            <p className="m-0 font-medium">{words.probar}</p>
            <ul className="m-0 mt-1 list-none p-0">
              {CASES.map((example, i) => (
                <li key={words.casos[i]}>
                  <button
                    type="button"
                    className="mf-link cursor-pointer text-left"
                    onClick={() => setQuestion(example)}
                  >
                    {words.casos[i]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 lg:col-span-7 lg:col-start-6 lg:mt-4">
          <p className="m-0 text-lg leading-relaxed">{words.normal(chance(answer.upNormal))}</p>
          <p className="m-0 mt-2 text-sm leading-relaxed text-ash">
            {words.curva}. {words.aviso}
          </p>
        </div>
      </div>
    </section>
  );
}
