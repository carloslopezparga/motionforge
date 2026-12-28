import type { Lang } from "../types";

/** Things that run on their own in `public/demo/`, and the picture that goes in front of each one. */
const DEMOS = {
  informe: () => ({ page: "/demo/job-hunt/report.html", picture: "/demo/job-hunt/report", width: 1200, height: 750 }),
  panel: (lang: Lang) => ({
    page: `/demo/quant/panel.html?lang=${lang}`,
    picture: `/demo/quant/panel-${lang}`,
    width: 1000,
    height: 580,
  }),
};

type Demo = keyof typeof DEMOS;
type Words = Record<"titulo" | "texto" | "nota" | "abrir" | "alt", string>;

const WORDS: Record<Demo, Record<Lang, Words>> = {
  informe: {
    es: {
      titulo: "Abre un informe de verdad",
      texto:
        "Lo que escribe una ejecución, con empresas y candidato inventados: once ofertas, por qué tiene cada una su nota y, para las cinco mejores, el CV, la carta y la nota ya redactados.",
      nota: "Es un solo archivo, está en inglés y no carga nada de fuera.",
      abrir: "Abrir el informe",
      alt: "El informe en uso: once ofertas por nota; se abre una, sus siete criterios suman 93 y el sitio lo deja en 82; se copia la carta y se marcan tres comprobaciones.",
    },
    en: {
      titulo: "Open a real report",
      texto:
        "What a run writes, with made-up companies and candidate: eleven postings, why each one has its score and, for the best five, the CV, the letter and the note already drafted.",
      nota: "It is a single file, and it loads nothing from anywhere.",
      abrir: "Open the report",
      alt: "The report in use: eleven postings by score; one opens, its seven criteria add up to 93 and the place takes it to 82; the letter is copied and three checks are ticked.",
    },
  },
  panel: {
    es: {
      titulo: "Abre el panel",
      texto:
        "El simulador en marcha: cinco mercados, el libro de órdenes, lo que piensa el modelo y cada compra, dos veces por segundo. Es el panel de verdad con los datos inventados de su modo demo, en una grabación de tres minutos que vuelve a empezar.",
      nota: "Nada de lo que sale ahí es un resultado: ni los precios, ni las compras, ni las ganancias.",
      abrir: "Abrir el panel",
      alt: "El núcleo del panel: a la izquierda, lo que entra en el modelo; en el centro, un toro de hilos con un punto por mercado; a la derecha, la fórmula con los valores de ahora y lo que decide.",
    },
    en: {
      titulo: "Open the dashboard",
      texto:
        "The simulator at work: five markets, the order book, what the model thinks and every purchase, twice a second. It is the real dashboard with the made-up data of its demo mode, in a three-minute recording that starts over.",
      nota: "Nothing in there is a result: not the prices, not the purchases, not the gains.",
      abrir: "Open the dashboard",
      alt: "The core of the dashboard: on the left, what goes into the model; in the middle, a torus of threads with a dot per market; on the right, the formula with the values of now and what it decides.",
    },
  },
};

export function OpenDemo({ lang, demo }: { lang: Lang; demo: Demo }) {
  const words = WORDS[demo][lang];
  const { page, picture, width, height } = DEMOS[demo](lang);
  return (
    <section
      aria-labelledby={demo}
      className="grid gap-x-16 gap-y-10 border-t border-iron px-[var(--mf-gutter)] py-16 lg:grid-cols-12 lg:items-center lg:py-24"
    >
      <div className="lg:col-span-5">
        <h2 id={demo} className="m-0 font-display text-4xl lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 mt-5 max-w-[34rem] text-lg leading-relaxed text-ash">{words.texto}</p>
        <p className="m-0 mt-2 max-w-[34rem] text-ash">{words.nota}</p>
        <p className="m-0 mt-6">
          <a href={page} className="mf-button">
            {words.abrir}
          </a>
        </p>
      </div>
      <a href={page} className="overflow-hidden rounded-[var(--mf-radius)] border border-iron lg:col-span-7">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={`${picture}.webp`} />
          <source type="image/avif" srcSet={`${picture}.avif`} />
          <img
            src={`${picture}.webp`}
            alt={words.alt}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        </picture>
      </a>
    </section>
  );
}
