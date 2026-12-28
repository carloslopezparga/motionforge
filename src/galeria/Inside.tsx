import Link from "next/link";
import { FORMAT_IDS } from "../formats";
import { pathOf, type Lang } from "../i18n/lang";
import { WORDS } from "./words";

const CODE = "https://github.com/carloslopezparga/motionforge/blob/main/";

/** The four files of a format, with one of them as the example. */
const FILES = [
  "src/formats/pasos.ts",
  "src/scenes/Pasos.tsx",
  "src/timelines/pasos.ts",
  "src/remotion/PasosVideo.tsx",
] as const;

/** The cells the cards leave free in their last row (or a whole row, if they leave none). */
const free = (columns: number) => columns - (FORMAT_IDS.length % columns);
const SPAN_SM = ["", "sm:col-span-1", "sm:col-span-2"][free(2)];
const SPAN_XL = ["", "xl:col-span-1", "xl:col-span-2", "xl:col-span-3"][free(3)];

/** What a format is made of: it closes the last row of the gallery. */
export function Inside({ lang }: { lang: Lang }) {
  const words = WORDS[lang].dentro;
  return (
    <section
      aria-labelledby="por-dentro"
      className={`flex flex-col gap-5 border border-iron p-5 sm:p-7 ${SPAN_SM} ${SPAN_XL}`}
    >
      <h2 id="por-dentro" className="m-0 font-display text-4xl leading-[0.92] font-extrabold uppercase">
        {words.titulo}
      </h2>
      <p className="m-0 max-w-[38rem] leading-relaxed text-ash">{words.texto}</p>
      <dl className="m-0 flex flex-1 flex-col">
        {FILES.map((file, i) => (
          <div
            key={file}
            className="grid flex-1 content-center gap-x-8 gap-y-0.5 border-t border-iron py-3 xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] xl:items-baseline"
          >
            <dt>
              <a href={`${CODE}${file}`} className="mf-link">
                <span className="font-mono text-sm break-all">{file}</span>
              </a>
            </dt>
            <dd className="m-0 text-sm leading-relaxed text-ash">{words.archivos[i]}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 border-t border-iron pt-3">
        <Link href={`${pathOf("galeria", lang, "pasos")}#timeline`} className="mf-link">
          {words.enMarcha}
        </Link>
      </p>
    </section>
  );
}
