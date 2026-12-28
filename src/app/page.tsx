import Image from "next/image";
import Link from "next/link";
import { FORMATS, FORMAT_IDS, type FormatId } from "../formats";
import { allPlantillas } from "../lib/plantillas";
import { SceneText } from "../scenes/SceneText";
import { CodeBlock } from "./_components/CodeBlock";
import { SceneStage } from "./_components/SceneStage";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";

const BUILDER = `// src/timelines/objectReveal.ts
export const buildObjectReveal = (tl, refs, { look, cues }) => {
  tl.addLabel("forma", cues.forma).addLabel("titulo", cues.titulo);

  // 3D: objetos de three.js
  tl.from(refs.three.cameraDolly.position, { z: 4.4, ease: look.motion.camera }, 0);
  tl.from(ring.tilt.scale, { x: 0.04, y: 0.04, z: 0.04, ease: look.motion.reveal }, "forma");

  // Texto: DOM normal
  tl.from(refs.dom.words, { yPercent: 118, stagger: look.motion.stagger }, "titulo");
};`;

const WEB = `// Web: el reloj es el de GSAP
useGSAP(() => {
  const tl = gsap.timeline();
  buildObjectReveal(tl, refs, options);

  // …o atada al scroll:
  // ScrollTrigger.create({ animation: tl, scrub: true });
});`;

const VIDEO = `// Vídeo: el reloj es el fotograma
<ThreeCanvas width={1080} height={1920}>
  <FrameTimeline
    build={(tl) => buildObjectReveal(tl, refs, options)}
  >
    <ObjectReveal refs={refs} />
  </FrameTimeline>
</ThreeCanvas>
// en cada frame: tl.totalTime(frame / fps)`;

const STEPS = [
  {
    name: "Guion",
    text: "Un archivo de texto. Marcas como [[forma]] o [[titulo]] dicen en qué palabra pasa cada cosa.",
    command: "guiones/demo.md",
  },
  {
    name: "Voz",
    text: "Qwen3-TTS en Modal lee el guion con el narrador elegido: épico, cercano o enérgico.",
    command: "npm run voz -- demo",
  },
  {
    name: "Subtítulos",
    text: "Whisper mide cuándo suena cada palabra. De ahí salen los subtítulos y los puntos de entrada de la animación.",
    command: "npm run subtitulos -- demo",
  },
  {
    name: "Escena",
    text: "Se elige un formato y la plantilla más parecida. Textos, colores y datos se cambian desde el panel de Remotion Studio, sin tocar código.",
    command: "npm run studio",
  },
  {
    name: "Revisión",
    text: "Cuatro fotogramas clave para mirarlos con calma antes de gastar tiempo en el render.",
    command: "npm run stills -- Revelado",
  },
  {
    name: "MP4",
    text: "Dos archivos por reel: un máster de 2160 × 3840 y la entrega para Instagram de 1080 × 1920, con sus zonas seguras respetadas.",
    command: "npm run reel",
  },
];

const pad = (value: number) => String(value).padStart(2, "0");

export default function Home() {
  const plantillas = allPlantillas();
  return (
    <>
      <div className="relative">
        <SiteHeader overlay />
        {/* The hero carries the page's <h1>, so it belongs inside <main>. */}
        <main id="contenido">
          <SceneStage className="flex min-h-svh flex-col justify-end">
            <SceneText
              as="h1"
              title={"Una timeline.\nWeb y vídeo."}
              subtitle="Plantilla de motion graphics 3D. Cada escena se anima con una única timeline de GSAP que se reproduce igual en Next.js y en Remotion."
              uppercase
              weight={800}
              className="px-[var(--mf-gutter)] pt-28 pb-9 lg:max-w-[58%]"
              titleClassName="m-0 text-[clamp(3.25rem,8.6vw,8.25rem)]"
              subtitleClassName="mt-5 mb-0 max-w-[34rem] text-lg leading-relaxed text-[var(--mf-stage-muted)] lg:text-xl"
            >
              <div
                data-mf="extra"
                className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2"
              >
                <Link href="/galeria" className="mf-button">
                  Ver los formatos
                </Link>
                <a href="#flujo" className="mf-link">
                  Cómo se hace un reel
                </a>
              </div>
            </SceneText>
          </SceneStage>

          <section
            aria-labelledby="formatos-titulo"
            className="border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2
                id="formatos-titulo"
                className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:text-7xl"
              >
                Formatos de serie
              </h2>
              <Link href="/galeria" className="mf-link">
                Abrir la galería
              </Link>
            </div>
            <p className="m-0 mt-5 max-w-[38rem] text-lg leading-relaxed text-ash">
              Cada formato es una escena distinta, con su objeto, su cámara y su
              animación. Los colores y los textos son de cada vídeo, y cada uno
              trae plantillas listas para empezar.
            </p>
            <p className="m-0 mt-3 font-mono text-sm text-bone tabular-nums">
              {pad(FORMAT_IDS.length)} formatos · {pad(plantillas.length)}{" "}
              plantillas
            </p>

            <ul className="m-0 mt-12 grid list-none gap-x-6 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {FORMAT_IDS.map((id, i) => (
                <li key={id}>
                  <FormatTile
                    id={id}
                    priority={i < 3}
                    plantillas={
                      plantillas.filter((plantilla) => plantilla.formato === id)
                        .length
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
          <section
            aria-labelledby="taller-titulo"
            className="grid gap-x-12 gap-y-10 border-t border-iron px-[var(--mf-gutter)] py-20 lg:grid-cols-12 lg:items-center lg:py-28"
          >
            <div className="lg:col-span-5">
              <h2 id="taller-titulo" className="m-0 font-display text-5xl leading-[0.92] lg:text-7xl">
                El taller
              </h2>
              <p className="m-0 mt-5 max-w-[34rem] text-lg leading-relaxed text-ash">
                Cinco máquinas hechas en Blender con Python, vivas en la página:
                gíralas, para el tiempo y pulsa sus piezas. Cada una es un proyecto
                de verdad y cuenta cómo funciona. Tu propia escena de Blender entra
                igual.
              </p>
              <p className="m-0 mt-4">
                <Link href="/taller" className="mf-button">
                  Entrar al taller
                </Link>
              </p>
            </div>
            <Link
              href="/taller/quant-vol-stack"
              className="overflow-hidden rounded-[var(--mf-radius)] bg-[#0d1117] p-4 sm:p-8 lg:col-span-7"
            >
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet="/taller/slices.webp" />
                <source type="image/avif" srcSet="/taller/slices.avif" />
                <img
                  src="/taller/slices.webp"
                  alt="Abrir la máquina de Quant Vol Stack: doce láminas translúcidas con forma de campana, partidas en una mitad cian y otra naranja."
                  width={960}
                  height={434}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
              </picture>
            </Link>
          </section>

          <section
            aria-labelledby="una-funcion"
            className="border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <div className="grid gap-8 lg:grid-cols-12">
              <h2
                id="una-funcion"
                className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:col-span-5 lg:text-7xl"
              >
                Una función.
                <br />
                Dos relojes.
              </h2>
              <div className="flex max-w-[38rem] flex-col gap-4 text-lg leading-relaxed text-ash lg:col-span-6 lg:col-start-7">
                <p className="m-0">
                  La escena es un componente de React Three Fiber que no sabe
                  moverse: dibuja su pose final. El movimiento vive aparte, en
                  una función que recibe una timeline de GSAP y la rellena.
                </p>
                <p className="m-0">
                  En la web esa timeline la reproduce el reloj de GSAP, sola o
                  atada al scroll. En el vídeo, Remotion la coloca en el
                  instante exacto de cada fotograma. Mismo código, mismo
                  resultado, sin animar nada dos veces.
                </p>
              </div>
            </div>

            <div className="mt-12 grid gap-px border border-iron bg-iron lg:grid-cols-2">
              <div className="lg:col-span-2">
                <CodeBlock
                  title="La animación, una sola vez"
                  code={BUILDER}
                  highlight="buildObjectReveal"
                />
              </div>
              <CodeBlock
                title="src/app → sección de la web"
                code={WEB}
                highlight="buildObjectReveal"
              />
              <CodeBlock
                title="src/remotion → composición de vídeo"
                code={VIDEO}
                highlight="buildObjectReveal"
              />
            </div>
          </section>

          <section
            id="flujo"
            aria-labelledby="flujo-titulo"
            className="scroll-mt-6 border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
          >
            <h2
              id="flujo-titulo"
              className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:text-7xl"
            >
              De un guion a un MP4
            </h2>
            <ol className="m-0 mt-12 list-none p-0">
              {STEPS.map((step, i) => (
                <li
                  key={step.name}
                  className="grid gap-x-8 gap-y-2 border-t border-iron py-6 md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,19rem)] md:items-baseline"
                >
                  <span
                    aria-hidden="true"
                    className="font-display text-4xl leading-none font-extrabold text-ember tabular-nums"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="m-0 font-display text-3xl leading-none font-bold uppercase">
                      {step.name}
                    </h3>
                    <p className="m-0 mt-2 max-w-[36rem] leading-relaxed text-ash">
                      {step.text}
                    </p>
                  </div>
                  <code className="font-mono text-sm break-words text-bone md:text-right">
                    {step.command}
                  </code>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>

      <SiteFooter />
    </>
  );
}

function FormatTile({
  id,
  priority = false,
  plantillas,
}: {
  id: FormatId;
  priority?: boolean;
  plantillas: number;
}) {
  const format = FORMATS[id];
  return (
    <Link href={`/galeria/${id}`} className="group block">
      <Image
        src={`/formatos/${id}.jpg`}
        alt={`Fotograma del formato ${format.nombre}`}
        width={960}
        height={540}
        sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 46vw, 100vw"
        priority={priority}
        className="block h-auto w-full border border-iron bg-coal"
      />
      <span className="mt-3 block font-display text-3xl leading-none font-bold uppercase underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember">
        {format.nombre}
      </span>
      <span className="mt-2 block max-w-[30rem] text-sm leading-relaxed text-ash">
        {format.descripcion}
      </span>
      {plantillas > 0 ? (
        <span className="mt-2 block font-mono text-xs text-ash tabular-nums">
          {pad(plantillas)} plantillas listas
        </span>
      ) : null}
    </Link>
  );
}
