import type { Metadata } from "next";

/** The website is written in both. The videos and their scripts are in Spanish. */
export type Lang = "es" | "en";

export const OTHER: Record<Lang, Lang> = { es: "en", en: "es" };

/** Where each part of the site is in each language. What hangs from them is called the same in both. */
export const PATHS = {
  inicio: { es: "/", en: "/en" },
  galeria: { es: "/galeria", en: "/gallery" },
  taller: { es: "/taller", en: "/workshop" },
  comoSeHace: { es: "/taller/como-se-hace", en: "/workshop/making-of" },
} as const satisfies Record<string, Record<Lang, string>>;

export type Place = keyof typeof PATHS;

export const pathOf = (place: Place, lang: Lang, slug = ""): string =>
  slug ? `${PATHS[place][lang].replace(/\/$/, "")}/${slug}` : PATHS[place][lang];

/** The posters and clips of the formats carry text: there is a set for each language. */
export const mediaOf = (lang: Lang, file: string): string => `/formatos/${lang === "en" ? "en/" : ""}${file}`;

/** Tells search engines that the two pages are the same one. */
export const alternates = (place: Place, lang: Lang, slug = ""): Metadata["alternates"] => ({
  canonical: pathOf(place, lang, slug),
  languages: { es: pathOf(place, "es", slug), en: pathOf(place, "en", slug) },
});

export const LOCALE: Record<Lang, string> = { es: "es_ES", en: "en_GB" };
