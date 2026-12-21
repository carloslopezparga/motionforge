import Link from "next/link";
import { cn } from "../../lib/utils";

export const REPO_URL = "https://github.com/carloslopezparga/motionforge";

const NAV = [
  { id: "galeria", href: "/galeria", label: "Galería" },
  { id: "flujo", href: "/#flujo", label: "Cómo funciona" },
] as const;

/**
 * `overlay` lays the header over a full-height scene (it then inherits the
 * text colour of whatever wraps it, so it also works on light styles).
 * `current` marks the section the page belongs to.
 */
export function SiteHeader({
  overlay = false,
  current,
}: {
  overlay?: boolean;
  current?: (typeof NAV)[number]["id"];
}) {
  return (
    <>
      <a
        href="#contenido"
        className="mf-button fixed top-3 left-3 z-50 -translate-y-24 focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <header
        className={cn(
          "z-20 flex items-center justify-between gap-6 px-[var(--mf-gutter)] py-4",
          overlay ? "absolute inset-x-0 top-0" : "border-b border-iron",
        )}
      >
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center font-display text-2xl font-extrabold whitespace-nowrap uppercase tracking-tight"
        >
          MotionForge
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-x-6">
          {NAV.map((item) => (
            // The wrapper hides the secondary link on phones: `.mf-link` sets
            // its own display, which a utility on the link could not undo.
            <span key={item.id} className={item.id === "flujo" ? "max-sm:hidden" : undefined}>
              <Link
                href={item.href}
                aria-current={current === item.id ? "page" : undefined}
                className="mf-link aria-[current=page]:decoration-ember"
              >
                {item.label}
              </Link>
            </span>
          ))}
          <a href={REPO_URL} className="mf-link">
            GitHub
          </a>
        </nav>
      </header>
    </>
  );
}
