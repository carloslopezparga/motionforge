import type { Lang } from "../../i18n/lang";
import { REPO_URL } from "./SiteHeader";

const link = "text-bone underline underline-offset-4";

const OWNER = (
  <a href="https://github.com/carloslopezparga" className={link}>
    Carlos López Parga
  </a>
);

export function SiteFooter({ lang }: { lang: Lang }) {
  return (
    <footer className="border-t border-iron px-[var(--mf-gutter)] py-10 text-sm leading-relaxed text-ash">
      <div className="grid gap-6 md:grid-cols-12">
        {lang === "es" ? (
          <>
            <p className="md:col-span-5">
              MotionForge es una plantilla de código abierto con licencia MIT.{" "}
              <a href={REPO_URL} className={link}>
                Código en GitHub
              </a>
              . Hecha por {OWNER}.
            </p>
            <p className="md:col-span-6 md:col-start-7">
              Los vídeos se renderizan con Remotion, que tiene su propia licencia: gratis para
              particulares y equipos de hasta 3 personas; las empresas más grandes necesitan una{" "}
              <a href="https://www.remotion.dev/docs/license" className={link}>
                licencia de empresa
              </a>
              . Tipografías Syne, Instrument Sans, Big Shoulders Display e IBM Plex (SIL Open Font
              License).
            </p>
          </>
        ) : (
          <>
            <p className="md:col-span-5">
              MotionForge is an open-source template under the MIT licence.{" "}
              <a href={REPO_URL} className={link}>
                Code on GitHub
              </a>
              . Made by {OWNER}.
            </p>
            <p className="md:col-span-6 md:col-start-7">
              Videos are rendered with Remotion, which has its own licence: free for individuals and
              teams of up to 3 people; larger companies need a{" "}
              <a href="https://www.remotion.dev/docs/license" className={link}>
                company licence
              </a>
              . Typefaces: Syne, Instrument Sans, Big Shoulders Display and IBM Plex (SIL Open Font
              License).
            </p>
          </>
        )}
      </div>
    </footer>
  );
}
