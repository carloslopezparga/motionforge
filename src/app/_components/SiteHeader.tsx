import Link from "next/link";
import { cn } from "../../lib/utils";

export const REPO_URL = "https://github.com/carloslopezparga/motionforge";

/**
 * `overlay` lays the header over a full-height scene (it then inherits the
 * text colour of whatever wraps it, so it also works on light styles).
 */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  return (
    <header
      className={cn(
        "z-20 flex items-center justify-between gap-6 px-[var(--mf-gutter)] py-4",
        overlay ? "absolute inset-x-0 top-0" : "border-b border-iron",
      )}
    >
      <Link
        href="/"
        className="inline-flex min-h-11 items-center font-display text-2xl font-extrabold uppercase tracking-tight"
      >
        MotionForge
      </Link>
      <nav aria-label="Principal" className="flex items-center gap-6">
        <Link href="/galeria" className="mf-link">
          Galería
        </Link>
        <a href={REPO_URL} className="mf-link">
          GitHub
        </a>
      </nav>
    </header>
  );
}
