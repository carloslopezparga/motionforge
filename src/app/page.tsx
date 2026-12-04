import Image from "next/image";
import Link from "next/link";
import { SceneText } from "../scenes/SceneText";
import { STYLES, STYLE_IDS } from "../styles";
import { CodeBlock } from "./_components/CodeBlock";
import { SceneStage } from "./_components/SceneStage";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";

const BUILDER = `// src/timelines/objectReveal.ts
export const buildObjectReveal = (tl, refs, { style, cues }) => {
  tl.addLabel("forma", cues.forma).addLabel("titulo", cues.titulo);

  // 3D: objetos de three.js
  tl.from(refs.three.cameraDolly.position, { z: 4.4, ease: style.motion.camera }, 0);
  tl.from(ring.tilt.scale, { x: 0.04, y: 0.04, z: 0.04, ease: style.motion.reveal }, "forma");

  // Texto: DOM normal
  tl.from(refs.dom.words, { yPercent: 118, stagger: style.motion.stagger }, "titulo");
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
    text: "Título, estilo y color se cambian desde el panel de Remotion Studio, sin tocar código.",
    command: "npm run studio",
  },
  {
    name: "Revisión",
    text: "Cuatro fotogramas clave para mirarlos con calma antes de gastar tiempo en el render.",
    command: "npm run stills -- Reel",
  },
  {
    name: "MP4",
    text: "Reel vertical de 1080 × 1920 a 30 fps, con las zonas seguras de Instagram respetadas.",
    command: "npm run reel",
  },
];

export default function Home() {
  const [lead, ...rest] = STYLE_IDS;

  return (
    <>
      <div className="relative">
        <SiteHeader overlay />
        <SceneStage styleId="forja" className="flex min-h-svh flex-col justify-end">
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
            <div data-mf="extra" className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
              <Link href="/galeria" className="mf-button">
                Ver los estilos
              </Link>
              <a href="#flujo" className="mf-link">
                Cómo se hace un reel
              </a>
            </div>
          </SceneText>
        </SceneStage>
      </div>

      <main>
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
                La escena es un componente de React Three Fiber que no sabe moverse: dibuja su
                pose final. El movimiento vive aparte, en una función que recibe una timeline de
                GSAP y la rellena.
              </p>
              <p className="m-0">
                En la web esa timeline la reproduce el reloj de GSAP, sola o atada al scroll. En
                el vídeo, Remotion la coloca en el instante exacto de cada fotograma. Mismo
                código, mismo resultado, sin animar nada dos veces.
              </p>
            </div>
          </div>

          <div className="mt-12 grid gap-px border border-iron bg-iron lg:grid-cols-2">
            <div className="lg:col-span-2">
              <CodeBlock title="La animación, una sola vez" code={BUILDER} highlight="buildObjectReveal" />
            </div>
            <CodeBlock title="src/app → sección de la web" code={WEB} highlight="buildObjectReveal" />
            <CodeBlock title="src/remotion → composición de vídeo" code={VIDEO} highlight="buildObjectReveal" />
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
                  <p className="m-0 mt-2 max-w-[36rem] leading-relaxed text-ash">{step.text}</p>
                </div>
                <code className="font-mono text-sm break-words text-bone md:text-right">
                  {step.command}
                </code>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="estilos-titulo"
          className="border-t border-iron px-[var(--mf-gutter)] py-20 lg:py-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2
              id="estilos-titulo"
              className="m-0 font-display text-5xl leading-[0.92] font-extrabold uppercase lg:text-7xl"
            >
              Tres estilos de serie
            </h2>
            <Link href="/galeria" className="mf-link">
              Abrir la galería
            </Link>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            <StyleTile id={lead} className="lg:col-span-8" sizes="(min-width: 64rem) 62vw, 100vw" priority />
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              {rest.map((id) => (
                <StyleTile key={id} id={id} sizes="(min-width: 64rem) 30vw, (min-width: 40rem) 50vw, 100vw" />
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function StyleTile({
  id,
  className,
  sizes,
  priority = false,
}: {
  id: (typeof STYLE_IDS)[number];
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  const style = STYLES[id];
  return (
    <Link href={`/galeria/${id}`} className={`group block ${className ?? ""}`}>
      <Image
        src={`/styles/${id}.jpg`}
        alt={`Fotograma del estilo ${style.nombre}`}
        width={960}
        height={540}
        sizes={sizes}
        priority={priority}
        className="block h-auto w-full border border-iron"
      />
      <span className="mt-3 flex items-baseline justify-between gap-4">
        <span className="font-display text-3xl leading-none font-bold uppercase underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-ember">
          {style.nombre}
        </span>
        <span className="font-mono text-xs text-ash">narrador {style.narradorSugerido}</span>
      </span>
    </Link>
  );
}
