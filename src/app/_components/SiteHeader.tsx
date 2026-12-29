import Link from "next/link";
import { OTHER, pathOf, type Lang } from "../../i18n/lang";
import { cn } from "../../lib/utils";
import { LanguageLink } from "./LanguageLink";

export const REPO_URL = "https://github.com/carloslopezparga/motionforge";

const NAV = [
  { id: "galeria", label: { es: "Galería", en: "Gallery" } },
  { id: "taller", label: { es: "Taller", en: "Workshop" } },
  { id: "flujo", label: { es: "Cómo funciona", en: "How it works" } },
] as const;

type NavId = (typeof NAV)[number]["id"];

const hrefOf = (id: NavId, lang: Lang) =>
  id === "flujo" ? `${pathOf("inicio", lang)}#flujo` : pathOf(id, lang);

const WORDS = {
  es: { skip: "Saltar al contenido", nav: "Principal", name: "Español", short: "ES" },
  en: { skip: "Skip to content", nav: "Main", name: "English", short: "EN" },
} as const satisfies Record<Lang, unknown>;

/**
 * `overlay` lays the header over a full-height scene (it then inherits the
 * text colour of whatever wraps it, so it also works on light styles).
 * `current` marks the section the page belongs to. `other` is this same page
 * in the other language.
 */
export function SiteHeader({
  lang,
  other,
  overlay = false,
  current,
}: {
  lang: Lang;
  other: string;
  overlay?: boolean | "lg";
  current?: NavId;
}) {
  const language = OTHER[lang];
  return (
    <>
      <a
        href="#contenido"
        className="mf-button fixed top-3 left-3 z-50 -translate-y-24 focus-visible:translate-y-0"
      >
        {WORDS[lang].skip}
      </a>
      <header
        className={cn(
          "z-20 flex flex-wrap items-center justify-between gap-x-3 px-[var(--mf-gutter)] py-4 sm:gap-x-6",
          overlay === true && "absolute inset-x-0 top-0",
          // Over the scene on a computer, above it on a phone. There the menu ends where the
          // text of the side panel does, clear of the line between the two.
          overlay === "lg" && "lg:absolute lg:inset-x-0 lg:top-0 lg:pr-10",
          !overlay && "border-b border-iron",
        )}
      >
        {/* Not fetched beforehand: the home page brings its own typefaces, and few go back to it. */}
        <Link
          href={pathOf("inicio", lang)}
          prefetch={false}
          className="inline-flex min-h-11 shrink-0 items-center font-display text-base font-extrabold whitespace-nowrap uppercase tracking-tight min-[22rem]:text-xl sm:text-2xl"
        >
          MotionForge
        </Link>
        <nav aria-label={WORDS[lang].nav} className="flex flex-wrap items-center gap-x-3 sm:gap-x-6">
          {NAV.map((item) => (
            // The wrapper hides the secondary link on phones: `.mf-link` sets
            // its own display, which a utility on the link could not undo.
            <span key={item.id} className={item.id === "flujo" ? "max-md:hidden" : undefined}>
              <Link
                href={hrefOf(item.id, lang)}
                prefetch={item.id === "flujo" ? false : undefined}
                aria-current={current === item.id ? "page" : undefined}
                className="mf-link aria-[current=page]:decoration-ember"
              >
                {item.label[lang]}
              </Link>
            </span>
          ))}
          {/* On a phone the footer has it: little else fits here. */}
          <span className="max-sm:hidden">
            <a href={REPO_URL} className="mf-link">
              GitHub
            </a>
          </span>
          <LanguageLink href={other} prefetch={false} hrefLang={language} lang={language} className="mf-link">
            <span aria-hidden="true" className="md:hidden">
              {WORDS[language].short}
            </span>
            <span className="max-md:sr-only">{WORDS[language].name}</span>
          </LanguageLink>
        </nav>
      </header>
    </>
  );
}
