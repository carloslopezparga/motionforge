import type { Lang } from "../types";

const REPORT = "/demo/job-hunt/report.html";

const WORDS = {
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
} satisfies Record<Lang, unknown>;

export function JobHuntReport({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  return (
    <section
      aria-labelledby="informe"
      className="grid gap-x-16 gap-y-10 border-t border-iron px-[var(--mf-gutter)] py-16 lg:grid-cols-12 lg:items-center lg:py-24"
    >
      <div className="lg:col-span-5">
        <h2 id="informe" className="m-0 font-display text-4xl lg:text-6xl">
          {words.titulo}
        </h2>
        <p className="m-0 mt-5 max-w-[34rem] text-lg leading-relaxed text-ash">{words.texto}</p>
        <p className="m-0 mt-2 max-w-[34rem] text-ash">{words.nota}</p>
        <p className="m-0 mt-6">
          <a href={REPORT} className="mf-button">
            {words.abrir}
          </a>
        </p>
      </div>
      <a
        href={REPORT}
        className="overflow-hidden rounded-[var(--mf-radius)] border border-iron lg:col-span-7"
      >
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet="/demo/job-hunt/report.webp" />
          <source type="image/avif" srcSet="/demo/job-hunt/report.avif" />
          <img
            src="/demo/job-hunt/report.webp"
            alt={words.alt}
            width={1200}
            height={750}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        </picture>
      </a>
    </section>
  );
}
