import Link from "next/link";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="contenido"
        className="grid min-h-[60svh] content-center gap-6 px-[var(--mf-gutter)] py-20"
      >
        <p className="m-0 font-mono text-sm text-ash">Error 404</p>
        <h1 className="m-0 max-w-[16ch] font-display text-6xl leading-[0.9] font-extrabold lg:text-8xl">
          Este fotograma no existe
        </h1>
        <p className="m-0 max-w-[34rem] text-lg leading-relaxed text-ash">
          La página que buscas no está, o ha cambiado de sitio. Los formatos siguen en la galería.
        </p>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          <Link href="/galeria" className="mf-button">
            Ir a la galería
          </Link>
          <Link href="/" className="mf-link">
            Volver al inicio
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
