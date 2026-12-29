"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import type { Lang } from "../../types";
import { CASES, match, type Amount, type CaseId, type Finding, type Invoice, type Side } from "./match";
import { WORDS } from "./words";

const SIDES: Side[] = ["team", "finance"];
const AGREE = "#45cfe0";
const OPEN = "#ff8a57";

/** "3.650 €" and "3650" are the same amount; with no digits there is no amount. */
const read = (text: string): Amount => {
  const digits = text.replace(/\D/g, "").slice(0, 7);
  return digits ? Number(digits) : null;
};

export function MatchLab({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const [invoices, setInvoices] = useState<Invoice[]>(CASES.compensan);
  /** The box being typed in, with what has been typed: it is not reformatted under the cursor. */
  const [typing, setTyping] = useState<{ box: string; text: string } | null>(null);
  const { findings, open, totals, apart, sure } = match(invoices);

  const isCase = (id: CaseId) =>
    CASES[id].every((one, i) => one.team === invoices[i].team && one.finance === invoices[i].finance);
  const show = (amount: Amount) => (amount === null ? "" : words.dinero(amount));
  const turn = (one: Finding) =>
    one.is === "missing" ? words.quien[one.from] : one.is === "gap" ? words.quien.team : words.quien.differ;

  return (
    <section aria-labelledby="cuadra" className="border-t border-iron px-[var(--mf-gutter)] py-16 lg:py-24">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <h2 id="cuadra" className="m-0 font-display text-4xl lg:col-span-5 lg:text-6xl">
          {words.titulo}
        </h2>
        <div className="max-w-[40rem] lg:col-span-7">
          <p className="m-0 text-lg leading-relaxed text-ash">{words.intro}</p>
          <p className="m-0 mt-3 text-ash">{words.juguete}</p>
        </div>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-8 lg:mt-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        {/* On a phone it stays in sight while the amounts change underneath. */}
        <div className="z-10 min-w-0 bg-soot py-3 max-lg:sticky max-lg:top-0 lg:col-span-6 lg:col-start-7 lg:py-0">
          <p className="m-0 flex items-end gap-5" role="status">
            <span
              className="text-7xl leading-[0.8] font-semibold tracking-tight tabular-nums sm:text-8xl"
              style={{ color: open.length ? OPEN : AGREE }}
            >
              {open.length}
            </span>
            <span className="max-w-[26rem] text-base leading-snug text-pretty sm:text-lg">
              {open.length ? (
                <>
                  <span>{`${words.abiertas(open.length)} `}</span>
                  <span className="text-ash">{apart ? words.apart(apart) : words.iguales}</span>
                </>
              ) : (
                words.todas
              )}
            </span>
          </p>
        </div>

        <div className="min-w-0 lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <p className="m-0 font-medium" id="cuadra-casos">
            {words.casos}
          </p>
          <ul aria-labelledby="cuadra-casos" className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
            {(Object.keys(CASES) as CaseId[]).map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={isCase(id)}
                  className="mf-choice text-left aria-pressed:border-bone aria-pressed:bg-bone aria-pressed:text-soot"
                  onClick={() => {
                    setTyping(null);
                    setInvoices(CASES[id]);
                  }}
                >
                  {words.caso[id]}
                </button>
              </li>
            ))}
          </ul>

          <table className="mt-6 w-full table-fixed border-collapse text-left">
            <caption className="sr-only">{words.tabla}</caption>
            <thead>
              <tr className="text-sm text-ash">
                <th scope="col" className="w-[3.75rem] pb-2 font-normal sm:w-24">
                  {words.factura}
                </th>
                {SIDES.map((side) => (
                  <th key={side} scope="col" className="pb-2 pl-2 font-normal">
                    {words.lados[side]}
                  </th>
                ))}
                <th scope="col" className="w-9 pb-2">
                  <span className="sr-only">{words.estado}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice, i) => {
                const fine = findings[i].is === "agree";
                return (
                  <tr key={invoice.id} className="border-t border-iron">
                    <th scope="row" className="font-mono text-sm font-normal">
                      {invoice.id}
                    </th>
                    {SIDES.map((side) => {
                      const box = `${invoice.id}-${side}`;
                      return (
                        <td key={side} className="py-1.5 pl-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            aria-label={words.campo(invoice.id, words.lados[side])}
                            value={typing?.box === box ? typing.text : show(invoice[side])}
                            className="block min-h-[2.75rem] w-full border bg-coal px-2.5 text-right text-base tabular-nums hover:border-bone sm:px-4"
                            style={{ borderColor: fine ? "color-mix(in srgb, var(--color-bone) 40%, transparent)" : OPEN }}
                            onFocus={(event) => {
                              const field = event.currentTarget;
                              // The bare number has to be in the box before it is selected.
                              flushSync(() => setTyping({ box, text: String(invoice[side] ?? "") }));
                              field.select();
                            }}
                            onBlur={() => setTyping(null)}
                            onChange={(event) => {
                              const { value } = event.target;
                              setTyping({ box, text: value });
                              setInvoices((now) => now.map((one) => (one.id === invoice.id ? { ...one, [side]: read(value) } : one)));
                            }}
                          />
                        </td>
                      );
                    })}
                    <td className="text-right text-xl leading-none" style={{ color: fine ? AGREE : OPEN }}>
                      <span aria-hidden="true">{fine ? "=" : "≠"}</span>
                      <span className="sr-only">{fine ? words.coincide : words.noCoincide}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-bone">
                <th scope="row" className="py-3 text-sm font-normal text-ash">
                  {words.suma}
                </th>
                {SIDES.map((side) => (
                  <td key={side} className="py-3 pr-2.5 pl-2 text-right tabular-nums sm:pr-4">
                    {words.dinero(totals[side])}
                  </td>
                ))}
                <td className="text-right text-xl leading-none" style={{ color: apart ? OPEN : AGREE }}>
                  <span aria-hidden="true">{apart ? "≠" : "="}</span>
                  <span className="sr-only">{apart ? words.noCoincide : words.coincide}</span>
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="m-0 mt-2 text-ash">{words.pista}</p>
        </div>

        <div className="min-w-0 lg:col-span-6 lg:col-start-7">
          <h3 className="m-0 font-sans text-base font-medium">{words.preguntas}</h3>
          {open.length ? (
            <ul className="m-0 mt-2 list-none border-b border-iron p-0">
              {open.map((one) => (
                <li key={one.id} className="grid gap-x-6 border-t border-iron py-4 sm:grid-cols-[7.5rem_1fr]">
                  <p className="m-0 flex gap-x-3 sm:block">
                    <span className="block font-medium" style={{ color: OPEN }}>
                      {words.factura} {one.id}
                    </span>
                    <span className="block text-ash">{turn(one)}</span>
                  </p>
                  <p className="m-0 mt-1 max-w-[34rem] leading-relaxed sm:mt-0">{words.pregunta(one)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 mt-2 border-y border-iron py-4 text-ash">{words.nada}</p>
          )}
          <dl className="m-0 mt-5 flex justify-between gap-6">
            <dt>{words.seguro}</dt>
            <dd className="m-0 font-semibold tabular-nums" style={{ color: AGREE }}>
              {words.dinero(sure)}
            </dd>
          </dl>
        </div>
      </div>
    </section>
  );
}
