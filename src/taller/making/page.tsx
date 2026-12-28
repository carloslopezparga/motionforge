import type { Metadata } from "next";
import { SiteFooter } from "../../app/_components/SiteFooter";
import { SiteHeader } from "../../app/_components/SiteHeader";
import { readFinishes, readMachine } from "../files";
import { MACHINES } from "../machines";
import type { Lang } from "../types";
import { MakingOf } from "./MakingOf";
import { readScore, readWeights } from "./score";
import { WORDS } from "./words";

const WHERE = { es: "/taller/como-se-hace", en: "/workshop/making-of" } as const;

export const makingMetadata = (lang: Lang): Metadata => ({
  title: WORDS[lang].titulo,
  description: WORDS[lang].resumen,
  alternates: { canonical: WHERE[lang], languages: WHERE },
  openGraph: {
    type: "website",
    siteName: "MotionForge",
    locale: lang === "es" ? "es_ES" : "en_GB",
    images: [{ url: "/taller/og/kiln.jpg", width: 1200, height: 630 }],
  },
});

export function MakingPage({ lang }: { lang: Lang }) {
  const { head } = readMachine("kiln", lang);
  return (
    <div lang={lang} className="relative">
      <SiteHeader current="taller" lang={lang} overlay="lg" />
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
