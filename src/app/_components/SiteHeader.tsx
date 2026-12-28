import Link from "next/link";
import { cn } from "../../lib/utils";

export const REPO_URL = "https://github.com/carloslopezparga/motionforge";

/** The site is in Spanish; only the workshop has an English side. */
type Lang = "es" | "en";

const NAV = [
  { id: "galeria", href: { es: "/galeria", en: "/galeria" }, label: { es: "Galería", en: "Gallery" } },
  { id: "taller", href: { es: "/taller", en: "/workshop" }, label: { es: "Taller", en: "Workshop" } },
  { id: "flujo", href: { es: "/#flujo", en: "/#flujo" }, label: { es: "Cómo funciona", en: "How it works" } },
] as const;

const WORDS = {
  es: { skip: "Saltar al contenido", nav: "Principal" },
  en: { skip: "Skip to content", nav: "Main" },
} as const;

/**
 * `overlay` lays the header over a full-height scene (it then inherits the
 * text colour of whatever wraps it, so it also works on light styles).
 * `current` marks the section the page belongs to.
 */
export function SiteHeader({
  overlay = false,
  current,
  lang = "es",
}: {
  overlay?: boolean | "lg";
  current?: (typeof NAV)[number]["id"];
  lang?: Lang;
}) {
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
          "z-20 flex items-center justify-between gap-4 px-[var(--mf-gutter)] py-4 sm:gap-6",
          overlay === true && "absolute inset-x-0 top-0",
          // Over the scene on a computer, above it on a phone.
          overlay === "lg" && "lg:absolute lg:inset-x-0 lg:top-0",
          !overlay && "border-b border-iron",
        )}
      >
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center font-display text-2xl font-extrabold whitespace-nowrap uppercase tracking-tight"
        >
          MotionForge
        </Link>
        <nav aria-label={WORDS[lang].nav} className="flex items-center gap-x-4 sm:gap-x-6">
          {NAV.map((item) => (
            // The wrapper hides the secondary link on phones: `.mf-link` sets
            // its own display, which a utility on the link could not undo.
            <span key={item.id} className={item.id === "flujo" ? "max-md:hidden" : undefined}>
              <Link
                href={item.href[lang]}
                aria-current={current === item.id ? "page" : undefined}
                className="mf-link aria-[current=page]:decoration-ember"
              >
                {item.label[lang]}
              </Link>
            </span>
          ))}
          {/* On a phone the footer has it: three words are all that fits here. */}
          <span className="max-sm:hidden">
            <a href={REPO_URL} className="mf-link">
              GitHub
            </a>
          </span>
        </nav>
      </header>
    </>
  );
}
