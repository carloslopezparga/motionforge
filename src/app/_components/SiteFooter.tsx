import { REPO_URL } from "./SiteHeader";

export function SiteFooter() {
  return (
    <footer className="border-t border-iron px-[var(--mf-gutter)] py-10 text-sm leading-relaxed text-ash">
      <div className="grid gap-6 md:grid-cols-12">
        <p className="md:col-span-5">
          MotionForge es una plantilla de código abierto con licencia MIT.{" "}
          <a href={REPO_URL} className="text-bone underline underline-offset-4">
            Código en GitHub
          </a>
          . Hecha por{" "}
          <a
            href="https://github.com/carloslopezparga"
            className="text-bone underline underline-offset-4"
          >
            Carlos López Parga
          </a>
          .
        </p>
        <p className="md:col-span-6 md:col-start-7">
          Los vídeos se renderizan con Remotion, que tiene su propia licencia: gratis para
          particulares y equipos de hasta 3 personas; las empresas más grandes necesitan una{" "}
          <a
            href="https://www.remotion.dev/docs/license"
            className="text-bone underline underline-offset-4"
          >
            licencia de empresa
          </a>
          . Tipografías Syne, Instrument Sans, Big Shoulders Display e IBM Plex (SIL Open Font
          License).
        </p>
      </div>
    </footer>
  );
}
