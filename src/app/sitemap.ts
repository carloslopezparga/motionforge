import type { MetadataRoute } from "next";
import { FORMAT_IDS } from "../formats";
import { pathOf, type Lang, type Place } from "../i18n/lang";
import { MACHINES, MACHINE_IDS } from "../taller/machines";
import { SITE_URL } from "./site";

const LANGS: Lang[] = ["es", "en"];

/** Every page in both languages, each one saying where the other is. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [Place, string?][] = [
    ["inicio"],
    ["galeria"],
    ...FORMAT_IDS.map((id): [Place, string] => ["galeria", id]),
    ["taller"],
    ...MACHINE_IDS.map((id): [Place, string] => ["taller", MACHINES[id].slug]),
    ["comoSeHace"],
  ];
  return pages.flatMap(([place, slug]) => {
    const urls = Object.fromEntries(LANGS.map((lang) => [lang, new URL(pathOf(place, lang, slug), SITE_URL).href]));
    return LANGS.map((lang) => ({ url: urls[lang], alternates: { languages: urls } }));
  });
}
