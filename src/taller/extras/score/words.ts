import type { Lang } from "../../types";
import type { Contract, Criterion, Limit, PlaceId, Posting, Reason, Sector, Workplace } from "./scoring";

type What<K extends Reason["is"]> = Extract<Reason, { is: K }> extends { what: infer W } ? W & string : never;
type LimitWhat = Extract<Limit, { is: "contract" }>["what"];

export type Words = {
  titulo: string;
  intro: string;
  persona: string;
  yai: string;
  cambios: { nombre: string; cambio: Partial<Posting> }[];
  partida: string;
  deNuevo: string;
  campos: Record<"title" | "place" | "workplace" | "contract" | "sector" | "description", string>;
  sitios: Record<PlaceId, string>;
  formas: Record<Workplace, string>;
  contratos: Record<Contract, string>;
  sectores: Record<Sector, string>;
  nota: string;
  llega: string;
  noLlega: string;
  criterios: Record<Criterion, string>;
  suma: string;
  porSitio: string;
  tope: (to: number) => string;
  puesto: { titulo: (role: string) => string; texto: (role: string) => string; nada: string };
  contrato: Record<What<"contract">, string>;
  saber: { nada: string; mas: (n: number) => string };
  sector: Record<"si" | "no", string>;
  sitio: Record<"home" | "country" | "remote" | "abroad" | "other" | "visa" | "unknown", string>;
  fechas: Record<What<"dates">, (label: string) => string>;
  presencia: Record<What<"remote">, string>;
  topes: {
    contrato: Record<LimitWhat, string>;
    fechas: (until: string) => string;
    idioma: (languages: string) => string;
    escrita: (language: string) => string;
    titulo: (word: string) => string;
    pasada: (label: string) => string;
    visado: string;
  };
};

const MODELS = {
  es: "Entrenarás modelos en Python y PyTorch, y usarás pandas, SQL y Git.",
  en: "You will train models in Python and PyTorch, and use pandas, SQL and Git.",
};
const BASE = { place: "madrid", workplace: "onsite", contract: "internship", sector: "ai_tech" } as const;
/** It asks for no language, and only somebody who reads French can apply. */
const IN_FRENCH: Partial<Posting> = {
  title: "Stage en machine learning, été 2027",
  description:
    "Nous cherchons une personne curieuse pour rejoindre notre équipe de données pendant trois mois. " +
    "Vous travaillerez avec les équipes produit et finance, vous construirez des modèles en Python et PyTorch " +
    "et vous présenterez les résultats à la direction. Nous proposons des horaires souples et une équipe qui " +
    "prend le temps d'expliquer. Vous suivez des études d'ingénieur ou de mathématiques, vous aimez les " +
    "chiffres et vous connaissez pandas, SQL et Git.",
};

/** A posting that has everything, to take things away from. */
export const FIRST: Record<Lang, Posting> = {
  es: {
    ...BASE,
    title: "Prácticas de Machine Learning, verano 2027",
    description: `Tres meses de prácticas con el equipo de datos. ${MODELS.es}`,
  },
  en: {
    ...BASE,
    title: "Machine Learning Intern, summer 2027",
    description: `A three-month internship with the data team. ${MODELS.en}`,
  },
};

export const WORDS: Record<Lang, Words> = {
  es: {
    titulo: "Puntúa tú una oferta",
    intro:
      "Cambia lo que quieras de esta oferta y mira qué nota le pone. Son las reglas de Job Hunt Copilot: siete criterios que suman 100, un ajuste por el sitio y unos límites que nada se salta.",
    persona:
      "Quien busca es inventado: Alex quiere prácticas de datos, quant, banca o consultoría, y mejor en Madrid. Hasta mayo de 2027 solo puede en remoto; desde junio, donde sea. Habla español e inglés.",
    yai: "¿Y si…?",
    partida: "La oferta de partida",
    deNuevo: "Volver a la oferta de partida",
    cambios: [
      { nombre: "es en Nueva York", cambio: { place: "newyork" } },
      { nombre: "es en Berlín, en remoto", cambio: { place: "berlin", workplace: "remote" } },
      { nombre: "empieza en enero", cambio: { title: "Prácticas de Machine Learning, enero 2027" } },
      {
        nombre: "piden alemán",
        cambio: { description: `${FIRST.es.description} Imprescindible nivel fluido de alemán.` },
      },
      { nombre: "está escrita en francés", cambio: IN_FRENCH },
      {
        nombre: "es a jornada completa",
        cambio: {
          title: "Ingeniero de Machine Learning",
          contract: "full_time",
          description: `Un puesto fijo en el equipo de datos. ${MODELS.es}`,
        },
      },
      {
        nombre: "es para un sénior",
        cambio: {
          title: "Senior Machine Learning Engineer",
          contract: "unknown",
          description: `Te unirás al equipo de datos. ${MODELS.es} Pedimos 5 años de experiencia.`,
        },
      },
    ],
    campos: {
      title: "Título",
      place: "Sitio",
      workplace: "Cómo se trabaja",
      contract: "Contrato",
      sector: "Sector",
      description: "Descripción",
    },
    sitios: {
      madrid: "Madrid",
      barcelona: "Barcelona",
      berlin: "Berlín",
      zurich: "Zúrich",
      london: "Londres",
      newyork: "Nueva York",
      none: "No lo dice",
    },
    formas: { onsite: "En persona", hybrid: "Híbrido", remote: "En remoto" },
    contratos: { internship: "Prácticas", full_time: "Jornada completa", unknown: "No lo dice" },
    sectores: {
      ai_tech: "IA y tecnología",
      quant_trading: "Trading cuantitativo",
      investment_banking: "Banca de inversión",
      consulting: "Consultoría",
      fintech: "Fintech",
      retail: "Comercio",
    },
    nota: "Nota",
    llega: "Llega a 65: se preparan el CV, la carta y la nota.",
    noLlega: "No llega a 65: se queda en la lista, con sus porqués.",
    criterios: {
      role: "Puesto",
      contract: "Contrato",
      location: "Sitio",
      skills: "Conocimientos",
      sector: "Sector",
      dates: "Fechas",
      remote: "Presencia",
    },
    suma: "Suma de los siete",
    porSitio: "Ajuste por el sitio",
    tope: (to) => `No pasa de ${to}`,
    puesto: {
      titulo: (role) => `Está en el título: «${role}»`,
      texto: (role) => `Solo en la descripción: «${role}»`,
      nada: "Ninguno de los que busca",
    },
    contrato: {
      internship: "Son prácticas",
      "full-time": "Jornada completa",
      "new-grad": "Para recién graduados",
      experience: "Pide experiencia",
      mentions: "Menciona unas prácticas, sin más",
      "looks-full": "Parece jornada completa",
      unclear: "No se sabe",
    },
    saber: { nada: "Ninguno en común", mas: (n) => ` y ${n} más` },
    sector: { si: "Le interesa", no: "No le interesa" },
    sitio: {
      home: "El que prefiere",
      country: "En España",
      remote: "En remoto",
      abroad: "Fuera, sin visado",
      other: "Fuera",
      visa: "Hace falta visado",
      unknown: "No dice dónde",
    },
    fechas: {
      none: () => "No las dice",
      past: (label) => `«${label}» ya pasó`,
      outside: (label) => `«${label}» no le encaja`,
      fits: (label) => `«${label}» le encaja`,
    },
    presencia: {
      remote: "En remoto",
      "no-window": "No hay fechas que valgan",
      "on-site": "Puede ir en persona",
      "needs-remote": "En esas fechas solo puede en remoto",
    },
    topes: {
      contrato: {
        "full-time": "es a jornada completa y busca prácticas",
        "new-grad": "es para graduados y busca prácticas",
        experience: "pide experiencia y busca prácticas",
        "no-sign": "nada dice que sean prácticas",
      },
      fechas: (until) => `hay que ir en persona y hasta el ${until} solo puede en remoto`,
      idioma: (languages) => `pide ${languages} y no llega a un B2`,
      escrita: (language) => `está escrita en ${language} y no llega a un B2`,
      titulo: (word) => `el título dice «${word}»`,
      pasada: (label) => `«${label}» ya pasó`,
      visado: "hace falta un visado que no tiene",
    },
  },
  en: {
    titulo: "Score a posting yourself",
    intro:
      "Change anything in this posting and see the score it gets. These are the rules of Job Hunt Copilot: seven criteria that add up to 100, an adjustment for the place, and limits that nothing can jump over.",
    persona:
      "The candidate is made up: Alex wants an internship in data, quant, banking or consulting, and Madrid if possible. Until May 2027 only remote work is possible; from June, anywhere. Alex speaks Spanish and English.",
    yai: "What if…?",
    partida: "The posting it starts from",
    deNuevo: "Back to the first posting",
    cambios: [
      { nombre: "it is in New York", cambio: { place: "newyork" } },
      { nombre: "it is in Berlin, remote", cambio: { place: "berlin", workplace: "remote" } },
      { nombre: "it starts in January", cambio: { title: "Machine Learning Intern, January 2027" } },
      { nombre: "it asks for German", cambio: { description: `${FIRST.en.description} Fluent German is required.` } },
      { nombre: "it is written in French", cambio: IN_FRENCH },
      {
        nombre: "it is full-time",
        cambio: {
          title: "Machine Learning Engineer",
          contract: "full_time",
          description: `A permanent job in the data team. ${MODELS.en}`,
        },
      },
      {
        nombre: "it is for a senior",
        cambio: {
          title: "Senior Machine Learning Engineer",
          contract: "unknown",
          description: `You will join the data team. ${MODELS.en} We ask for 5 years of experience.`,
        },
      },
    ],
    campos: {
      title: "Title",
      place: "Place",
      workplace: "Way of working",
      contract: "Contract",
      sector: "Sector",
      description: "Description",
    },
    sitios: {
      madrid: "Madrid",
      barcelona: "Barcelona",
      berlin: "Berlin",
      zurich: "Zurich",
      london: "London",
      newyork: "New York",
      none: "Not stated",
    },
    formas: { onsite: "On site", hybrid: "Hybrid", remote: "Remote" },
    contratos: { internship: "Internship", full_time: "Full-time", unknown: "Not stated" },
    sectores: {
      ai_tech: "AI and technology",
      quant_trading: "Quant trading",
      investment_banking: "Investment banking",
      consulting: "Consulting",
      fintech: "Fintech",
      retail: "Retail",
    },
    nota: "Score",
    llega: "It reaches 65: the CV, the letter and the note get drafted.",
    noLlega: "It does not reach 65: it stays on the list, with its reasons.",
    criterios: {
      role: "Role",
      contract: "Contract",
      location: "Place",
      skills: "Skills",
      sector: "Sector",
      dates: "Dates",
      remote: "Attendance",
    },
    suma: "Sum of the seven",
    porSitio: "Adjustment for the place",
    tope: (to) => `No higher than ${to}`,
    puesto: {
      titulo: (role) => `In the title: “${role}”`,
      texto: (role) => `Only in the description: “${role}”`,
      nada: "None of the ones Alex wants",
    },
    contrato: {
      internship: "It is an internship",
      "full-time": "Full-time",
      "new-grad": "For new graduates",
      experience: "Asks for experience",
      mentions: "Mentions an internship, no more",
      "looks-full": "It looks full-time",
      unclear: "Not stated",
    },
    saber: { nada: "None in common", mas: (n) => ` and ${n} more` },
    sector: { si: "Of interest", no: "Not of interest" },
    sitio: {
      home: "The favourite one",
      country: "In Spain",
      remote: "Remote",
      abroad: "Abroad, no visa needed",
      other: "Abroad",
      visa: "A visa is needed",
      unknown: "Not stated",
    },
    fechas: {
      none: () => "Not stated",
      past: (label) => `“${label}” is over`,
      outside: (label) => `“${label}” does not fit`,
      fits: (label) => `“${label}” fits`,
    },
    presencia: {
      remote: "Remote",
      "no-window": "No dates that work",
      "on-site": "Alex can be there",
      "needs-remote": "Only remote work is possible then",
    },
    topes: {
      contrato: {
        "full-time": "it is full-time, and Alex wants an internship",
        "new-grad": "it is for graduates, and Alex wants an internship",
        experience: "it asks for experience, and Alex wants an internship",
        "no-sign": "nothing says that it is an internship",
      },
      fechas: (until) => `it is on site, and until ${until} only remote work is possible`,
      idioma: (languages) => `it asks for ${languages}, and Alex is below B2`,
      escrita: (language) => `it is written in ${language}, and Alex is below B2`,
      titulo: (word) => `the title says “${word}”`,
      pasada: (label) => `“${label}” is over`,
      visado: "a visa is needed, and Alex has none",
    },
  },
};

const CODES: Record<string, string> = {
  English: "en", Spanish: "es", French: "fr", German: "de", Italian: "it", Portuguese: "pt", Dutch: "nl", Catalan: "ca",
  Polish: "pl", Swedish: "sv", Danish: "da", Norwegian: "no", Finnish: "fi", Russian: "ru", Czech: "cs", Greek: "el",
  Romanian: "ro", Turkish: "tr", Arabic: "ar", Chinese: "zh", Japanese: "ja", Korean: "ko", Hindi: "hi",
};

const list = (lang: Lang, names: string[], type: "conjunction" | "disjunction" = "conjunction") =>
  new Intl.ListFormat(lang === "es" ? "es" : "en-GB", { type }).format(names);
const nameOf = (lang: Lang, language: string) =>
  new Intl.DisplayNames(lang === "es" ? "es" : "en-GB", { type: "language" }).of(CODES[language]) ?? language;

export const sayReason = (words: Words, reason: Reason): string => {
  switch (reason.is) {
    case "role":
      return reason.where === "title" ? words.puesto.titulo(reason.role) : words.puesto.texto(reason.role);
    case "no-role":
      return words.puesto.nada;
    case "contract":
      return words.contrato[reason.what];
    case "skills": {
      const { found } = reason;
      if (found.length === 0) return words.saber.nada;
      return found.slice(0, 4).join(", ") + (found.length > 4 ? words.saber.mas(found.length - 4) : "");
    }
    case "sector":
      return reason.fits ? words.sector.si : words.sector.no;
    case "location":
      return words.sitio[(reason.level ?? (reason.tier === "visa" ? "visa" : "unknown")) as keyof Words["sitio"]];
    case "dates":
      return words.fechas[reason.what](reason.label);
    case "remote":
      return words.presencia[reason.what];
  }
};

export const sayLimit = (lang: Lang, words: Words, limit: Limit): string => {
  switch (limit.is) {
    case "contract":
      return words.topes.contrato[limit.what];
    case "availability":
      return words.topes.fechas(
        new Date(`${limit.until}T12:00:00Z`).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }),
      );
    case "language": {
      const groups = limit.missing.map((group) => group.map((language) => nameOf(lang, language)));
      return words.topes.idioma(list(lang, groups.map((names) => list(lang, names, "disjunction"))));
    }
    case "written":
      return words.topes.escrita(nameOf(lang, limit.language));
    case "title":
      return words.topes.titulo(limit.word);
    case "stale":
      return words.topes.pasada(limit.label);
    case "visa":
      return words.topes.visado;
  }
};
