import type { Lang } from "../../types";
import type { Moment } from "./winner";

type Say = (value: number, digits?: number) => string;

const ENGINE = "https://github.com/carloslopezparga/coolevolve/blob/main/engine";

export const WORDS = {
  es: {
    titulo: "El ganador, línea a línea",
    intro:
      "El programa que mejor llevó el frío en la primera tanda de CoolEvolve son 18 líneas, y las escribió Claude. Estos son días de su examen, simulados en EnergyPlus. Mueve la hora y mira qué líneas deciden en ese momento.",
    anio: "Año del examen",
    lugares: {
      chicago: "Chicago",
      tucson: "Tucson",
      "port-angeles": "Port Angeles",
      granada: "Granada",
      helsinki: "Helsinki",
    },
    rafagas: (place: string) => `${place}, a ráfagas`,
    rafagasAyuda: "La carga de los servidores llega a ráfagas y ningún día se parece al anterior.",
    igualAyuda: "La carga de los servidores se repite cada día.",
    dia: "Día",
    meses: { 1: "15 de enero", 4: "15 de abril", 7: "15 de julio", 10: "15 de octubre" } as Record<number, string>,
    hora: "Hora del día",
    pasar: "Pasar el día",
    parar: "Parar",
    archivo: "winner.py, sin sus comentarios",
    temperaturas: "Temperaturas",
    temperaturasAlt: (low: string, high: string) =>
      `Temperatura fuera, del aire que manda el programa y de la sala más caliente durante el día. Fuera va de ${low} a ${high} °C.`,
    fuera: "Fuera",
    manda: "Aire que manda",
    sala: "La sala más caliente",
    limite: "Límite",
    quien: "Quién decide el aire",
    reglas: { outside: "Fuera", load: "La carga", humid: "La carga, por la humedad" },
    carga: "Carga de los servidores",
    cargaAlt: "Carga de los servidores durante el día.",
    luz: "Electricidad para enfriar",
    luzAlt: "Potencia de la refrigeración durante el día con este programa, frente a la del edificio solo.",
    este: "Este programa",
    solo: "El edificio solo",
    filas: {
      frio: "Frío",
      servidores: "Servidores",
      dia: "Ahorro del día, contándolo todo",
      anio: "Ahorro del año entero",
    },
    mas: (percent: string) => `gasta un ${percent} más`,
    nota: "Es una simulación, y de un solo edificio.",
    motor: { texto: "Cómo se midió y lo que no demuestra", a: `${ENGINE}/README.es.md#la-primera-tanda` },
    cuenta: (m: Moment, n: Say, percent: Say) => {
      const fuera = `Fuera hay ${n(m.outdoor, 1)} °C`;
      const tope = m.known
        ? `Con un ${percent(m.coming)} a la vista, las salas no aguantan un aire por encima de ${n(m.warmest, 1)} °C.`
        : `Como nunca se repite, el programa espera la peor: las salas no aguantarían un aire por encima de ${n(m.warmest, 1)} °C.`;
      if (m.rule === "outside")
        return m.outdoor + 1.5 < 12
          ? `${fuera}: con el aire de fuera basta. Lo pide tan frío como se puede, a 12 °C.`
          : `${fuera} y está seco: sigue al aire de fuera y pide ${n(m.air, 1)} °C, un grado y medio más.`;
      const antes = m.known && m.coming > m.load + 0.02 ? ` La carga subirá dentro de poco, como ayer: se prepara ya.` : "";
      return m.rule === "humid"
        ? `Fuera el aire es húmedo, con el rocío a ${n(m.dew, 1)} °C: no le sirve. Decide la carga. ${tope}${antes}`
        : `${fuera}. El tope lo pone la carga. ${tope}${antes}`;
    },
  },
  en: {
    titulo: "The winner, line by line",
    intro:
      "The program that ran the cooling best in CoolEvolve's first run is 18 lines long, and Claude wrote them. These are days of its exam, simulated in EnergyPlus. Move the hour and see which lines decide at that moment.",
    anio: "Year of the exam",
    lugares: {
      chicago: "Chicago",
      tucson: "Tucson",
      "port-angeles": "Port Angeles",
      granada: "Granada",
      helsinki: "Helsinki",
    },
    rafagas: (place: string) => `${place}, in bursts`,
    rafagasAyuda: "The load of the servers comes in bursts, and no day is like the one before.",
    igualAyuda: "The load of the servers is the same every day.",
    dia: "Day",
    meses: { 1: "15 January", 4: "15 April", 7: "15 July", 10: "15 October" } as Record<number, string>,
    hora: "Hour of the day",
    pasar: "Play the day",
    parar: "Stop",
    archivo: "winner.py, without its comments",
    temperaturas: "Temperatures",
    temperaturasAlt: (low: string, high: string) =>
      `Temperature outside, of the air that the program sends and of the warmest room during the day. Outside it goes from ${low} to ${high} °C.`,
    fuera: "Outside",
    manda: "Air it sends",
    sala: "The warmest room",
    limite: "Limit",
    quien: "Who decides the air",
    reglas: { outside: "Outside", load: "The load", humid: "The load, as it is humid" },
    carga: "Load of the servers",
    cargaAlt: "Load of the servers during the day.",
    luz: "Electricity for cooling",
    luzAlt: "Power of the cooling during the day with this program, next to that of the building by itself.",
    este: "This program",
    solo: "The building alone",
    filas: {
      frio: "Cooling",
      servidores: "Servers",
      dia: "Saved that day, counting everything",
      anio: "Saved in the whole year",
    },
    mas: (percent: string) => `uses ${percent} more`,
    nota: "It is a simulation, and of one building.",
    motor: { texto: "How it was measured, and what it does not show", a: `${ENGINE}/README.md#the-first-run` },
    cuenta: (m: Moment, n: Say, percent: Say) => {
      const outside = `It is ${n(m.outdoor, 1)} °C outside`;
      const most = m.known
        ? `With ${percent(m.coming)} in sight, the rooms cannot take air above ${n(m.warmest, 1)} °C.`
        : `It never repeats itself, so the program expects the worst: the rooms could not take air above ${n(m.warmest, 1)} °C.`;
      if (m.rule === "outside")
        return m.outdoor + 1.5 < 12
          ? `${outside}: the air from outside is enough. It asks for it as cold as it can, at 12 °C.`
          : `${outside}, and dry: it follows the air outside and asks for ${n(m.air, 1)} °C, a degree and a half more.`;
      const soon = m.known && m.coming > m.load + 0.02 ? ` The load is about to go up, like yesterday: it gets ready now.` : "";
      return m.rule === "humid"
        ? `The air outside is humid, with a dew point of ${n(m.dew, 1)} °C: it is no use. The load decides. ${most}${soon}`
        : `${outside}. The load sets the limit. ${most}${soon}`;
    },
  },
} satisfies Record<Lang, unknown>;
