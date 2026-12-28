import type { Metadata } from "next";
import { SiteFooter } from "../../app/_components/SiteFooter";
import { SiteHeader } from "../../app/_components/SiteHeader";
import { alternates, LOCALE, OTHER, pathOf } from "../../i18n/lang";
import { readFinishes, readMachine } from "../files";
import { MACHINES } from "../machines";
import type { Lang } from "../types";
import { MakingOf } from "./MakingOf";
import { readScore, readWeights } from "./score";
import { WORDS } from "./words";

export const makingMetadata = (lang: Lang): Metadata => ({
  title: WORDS[lang].titulo,
  description: WORDS[lang].resumen,
  alternates: alternates("comoSeHace", lang),
  openGraph: {
    type: "website",
    siteName: "MotionForge",
    locale: LOCALE[lang],
    images: [{ url: "/taller/og/kiln.jpg", width: 1200, height: 630 }],
  },
});

export function MakingPage({ lang }: { lang: Lang }) {
  const { head } = readMachine("kiln", lang);
  return (
    <div className="relative">
      <SiteHeader current="taller" lang={lang} other={pathOf("comoSeHace", OTHER[lang])} overlay="lg" />
      <main id="contenido">
        <MakingOf
          lang={lang}
          machine={{ ...MACHINES.kiln, parts: [] }}
          head={head}
          score={readScore()}
          weights={readWeights()}
          finishes={readFinishes("kiln", Object.keys(WORDS[lang].acabados))}
        />
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
