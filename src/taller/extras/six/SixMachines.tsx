import { TEXT } from "../../content";
import { MACHINES } from "../../machines";
import type { Lang } from "../../types";
import { SIX, WORDS } from "./words";

/**
 * PropHero, under its machine: a small one for each project, the same loops as the profile on GitHub.
 * Each picture is a link to the part of the big one that tells that project (`#2`), which opens by itself.
 */
export function SixMachines({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  const parts = MACHINES.sheets.parts;
  return (
    <section aria-labelledby="una-por-proyecto" className="border-t border-iron px-[var(--mf-gutter)] py-14 lg:py-20">
      <h2 id="una-por-proyecto" className="m-0 font-display text-4xl lg:text-5xl">
        {words.titulo}
      </h2>
      <p className="m-0 mt-4 max-w-[38rem] text-lg leading-relaxed text-ash">{words.entrada}</p>
      <ul className="m-0 mt-10 grid list-none gap-x-6 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {SIX.map(({ file, part, width, height }) => (
          <li key={file}>
            <a href={`#${parts.findIndex(({ id }) => id === part) + 1}`} className="group block">
              <span className="flex aspect-[4/3] items-center overflow-hidden rounded-[var(--mf-radius)] bg-[#0d1117] p-3 sm:p-4">
                <picture className="w-full">
                  <source media="(prefers-reduced-motion: reduce)" srcSet={`/taller/prophero/${file}.webp`} />
                  <source type="image/avif" srcSet={`/taller/prophero/${file}.avif`} />
                  <img
                    src={`/taller/prophero/${file}.webp`}
                    alt={words.alt[file]}
                    width={width}
                    height={height}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </picture>
              </span>
              <span className="mt-4 block font-display text-xl underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember lg:text-2xl">
                {TEXT[lang].sheets.parts[part].titulo}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
