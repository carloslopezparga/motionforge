import type { Lang } from "../../types";

/** The loops of `public/taller/prophero/` and the part of the big machine that each one belongs to. */
export const SIX = [
  { file: "weekly", part: "informe", width: 640, height: 442 },
  { file: "launch", part: "lanzamientos", width: 640, height: 454 },
  { file: "match", part: "ingresos", width: 640, height: 480 },
  { file: "terms", part: "contrato", width: 640, height: 438 },
  { file: "brief", part: "direccion", width: 640, height: 472 },
  { file: "funnel", part: "captacion", width: 640, height: 474 },
] as const;

type File = (typeof SIX)[number]["file"];

export const WORDS: Record<Lang, { titulo: string; entrada: string; alt: Record<File, string> }> = {
  es: {
    titulo: "Una máquina por proyecto",
    entrada: "Lo naranja entra y lo cian sale. Al pulsar una, la pantalla de arriba abre su fila.",
    alt: {
      weekly:
        "Tres notas naranjas saltan de una en una a una máquina. Sale una carta cian, se cierra sola y entra en el buzón cuando se enciende el primer día del calendario.",
      launch:
        "Una casita en una plataforma de lanzamiento, sujeta por los cuatro brazos de una torre. Se sueltan de uno en uno y cada luz pasa de naranja a cian. Entonces la casa da un salto y se levanta un cartel con una marca de visto.",
      match:
        "Dos paneles con cinco barras cada uno. Una línea de luz los recorre y une las barras que coinciden. Una pareja no cuadra: se pone naranja y levanta una bandera hasta que las dos miden lo mismo.",
      terms:
        "Unas casitas avanzan por una cinta bajo tres brazos. Cada brazo enciende una línea del contrato que hay detrás y deja caer una moneda en la bandeja de la casa.",
      brief:
        "Tres líneas salen de una hoja larga en naranja y se posan en una página corta en cian. Una lupa las repasa de una en una y deja una marca de visto.",
      funnel:
        "Unas bolas naranjas bajan dando vueltas por un embudo de cuatro anillos y salen de color cian. Al lado, un mapa con cuatro chinchetas; una es naranja y no deja de avisar.",
    },
  },
  en: {
    titulo: "A machine per project",
    entrada: "Orange goes in and cyan comes out. Press one, and the screen above opens its row.",
    alt: {
      weekly:
        "Three orange notes jump one by one into a machine. A cyan letter comes out, closes itself and goes into the letter box when the first day of the calendar lights up.",
      launch:
        "A small house on a launch pad, held by the four arms of a tower. They let go one by one, and each lamp turns from orange to cyan. Then the house gives a jump and a sign with a tick goes up.",
      match:
        "Two boards with five bars each. A line of light goes down them and joins the bars that match. One pair does not: it turns orange and raises a flag until both bars are the same length.",
      terms:
        "Small houses go along a belt under three arms. Each arm lights up a line of the contract that stands behind, and drops a coin on the tray of the house.",
      brief:
        "Three lines leave a long sheet in orange and settle on a short page in cyan. A magnifying glass goes over them one by one and leaves a tick.",
      funnel:
        "Orange balls go round and down a funnel with four rings and come out cyan. Next to it, a map with four pins; one of them is orange and keeps calling.",
    },
  },
};
