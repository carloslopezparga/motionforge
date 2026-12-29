import type { Lang } from "../../types";
import type { CaseId, Finding, Side } from "./match";

const euros = (locale: string) => {
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" });
  return (amount: number) => format.format(amount);
};
const [es, en] = [euros("es-ES"), euros("en-GB")];

export const WORDS = {
  es: {
    titulo: "Cuadra dos hojas",
    intro:
      "Es la idea del cuadro de ingresos: cruzar las facturas de una en una, y no por el total. Cambia cualquier importe, o bórralo, y mira qué avisa.",
    juguete: "Las facturas son inventadas y aquí no hay nada del código de la empresa.",
    casos: "Cosas que pasan",
    caso: {
      compensan: "Dos errores que se compensan",
      bailadas: "Dos cifras bailadas",
      falta: "Una sin emitir",
      coinciden: "Todo coincide",
    } satisfies Record<CaseId, string>,
    tabla: "Importe de cada factura en la hoja del equipo y en Finanzas",
    factura: "Factura",
    lados: { team: "El equipo", finance: "Finanzas" } satisfies Record<Side, string>,
    campo: (id: number, side: string) => `Factura ${id}, ${side}`,
    estado: "Estado",
    coincide: "Coincide",
    noCoincide: "No coincide",
    suma: "Suma",
    pista: "Corrige un importe y su aviso se cierra solo.",
    abiertas: (n: number) => (n === 1 ? "factura no coincide." : "facturas no coinciden."),
    todas: "avisos. Las dos coinciden, factura a factura.",
    iguales: "Las sumas son iguales: mirando solo el total, nadie lo habría visto.",
    apart: (by: number) => `Entre las sumas hay ${es(by)}, pero la suma no dice de dónde salen.`,
    preguntas: "Lo que pregunta, y a quién le toca",
    nada: "Nada que preguntar.",
    pregunta: (one: Finding): string =>
      one.is === "differ"
        ? `El equipo tiene ${es(one.team)} y Finanzas ${es(one.finance)}: ${es(one.by)} de diferencia.${
            one.swapped ? " Parece que hay dos cifras bailadas." : ""
          } ¿Cuál es el bueno?`
        : one.is === "missing"
          ? one.from === "finance"
            ? `El equipo tiene ${es(one.amount)} y Finanzas no la tiene. ¿Se ha emitido ya?`
            : `Finanzas tiene ${es(one.amount)} y el equipo no la tiene. ¿De qué venta es?`
          : one.is === "gap"
            ? "Nadie ha puesto el importe. Es un hueco, no un cero: contarlo como cero daría un total redondo y falso."
            : "",
    quien: { differ: "A los dos", team: "Al equipo", finance: "A Finanzas" },
    seguro: "Lo que las dos dan por bueno",
    dinero: es,
  },
  en: {
    titulo: "Match two sheets",
    intro:
      "This is the idea behind the revenue dashboard: matching invoices one by one, and not by the total. Change any amount, or delete it, and see what it says.",
    juguete: "The invoices are made up, and none of the company's code is here.",
    casos: "Things that happen",
    caso: {
      compensan: "Two mistakes that cancel out",
      bailadas: "Two digits swapped",
      falta: "One not sent yet",
      coinciden: "Everything agrees",
    } satisfies Record<CaseId, string>,
    tabla: "Amount of each invoice in the team's sheet and in Finance",
    factura: "Invoice",
    lados: { team: "The team", finance: "Finance" } satisfies Record<Side, string>,
    campo: (id: number, side: string) => `Invoice ${id}, ${side}`,
    estado: "State",
    coincide: "Agrees",
    noCoincide: "Does not agree",
    suma: "Sum",
    pista: "Correct an amount and its alert closes itself.",
    abiertas: (n: number) => (n === 1 ? "invoice does not agree." : "invoices do not agree."),
    todas: "alerts. The two agree, invoice by invoice.",
    iguales: "The sums are the same: looking at the total alone, nobody would have seen it.",
    apart: (by: number) => `The sums are ${en(by)} apart, but a sum does not say where that comes from.`,
    preguntas: "What it asks, and whose turn it is",
    nada: "Nothing to ask.",
    pregunta: (one: Finding): string =>
      one.is === "differ"
        ? `The team has ${en(one.team)} and Finance has ${en(one.finance)}: ${en(one.by)} apart.${
            one.swapped ? " Two digits look swapped." : ""
          } Which one is right?`
        : one.is === "missing"
          ? one.from === "finance"
            ? `The team has ${en(one.amount)} and Finance does not have it. Has it been sent yet?`
            : `Finance has ${en(one.amount)} and the team does not have it. Which sale is it for?`
          : one.is === "gap"
            ? "Nobody has written the amount. It is a gap, not a zero: counting it as zero would give a neat total, and a false one."
            : "",
    quien: { differ: "For both", team: "For the team", finance: "For Finance" },
    seguro: "What both take as good",
    dinero: en,
  },
} satisfies Record<Lang, unknown>;
