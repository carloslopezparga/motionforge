import type { Lang } from "../i18n/lang";

/** What the home page says. The names of the marks are the ones in the code, the same in both. */

const builder = (three: string, dom: string) => `// src/timelines/objectReveal.ts
export const buildObjectReveal = (tl, refs, { look, cues }) => {
  tl.addLabel("forma", cues.forma).addLabel("titulo", cues.titulo);

  // ${three}
  tl.from(refs.three.cameraDolly.position, { z: 4.4, ease: look.motion.camera }, 0);
  tl.from(ring.tilt.scale, { x: 0.04, y: 0.04, z: 0.04, ease: look.motion.reveal }, "forma");

  // ${dom}
  tl.from(refs.dom.words, { yPercent: 118, stagger: look.motion.stagger }, "titulo");
};`;

const web = (clock: string, scroll: string) => `// ${clock}
useGSAP(() => {
  const tl = gsap.timeline();
  buildObjectReveal(tl, refs, options);

  // ${scroll}
  // ScrollTrigger.create({ animation: tl, scrub: true });
});`;

const video = (clock: string, frame: string) => `// ${clock}
<ThreeCanvas width={1080} height={1920}>
  <FrameTimeline
    build={(tl) => buildObjectReveal(tl, refs, options)}
  >
    <ObjectReveal refs={refs} />
  </FrameTimeline>
</ThreeCanvas>
// ${frame}: tl.totalTime(frame / fps)`;

export const WORDS = {
  es: {
    h1: "Una timeline.\nWeb y vídeo.",
    entrada:
      "Plantilla de motion graphics 3D. Cada escena se anima con una única timeline de GSAP que se reproduce igual en Next.js y en Remotion.",
    verFormatos: "Ver los formatos",
    comoReel: "Cómo se hace un reel",
    escena: { repetir: "Repetir", golpes: { intro: "intro", forma: "forma", titulo: "título", cierre: "cierre" } },

    formatos: "Formatos de serie",
    abrirGaleria: "Abrir la galería",
    formatosTexto:
      "Cada formato es una escena distinta, con su objeto, su cámara y su animación. Los colores y los textos son de cada vídeo, y cada uno trae plantillas listas para empezar.",
    fotograma: (name: string) => `Fotograma del formato ${name}`,
    prueba: "Escribe tu título, elige tus tres colores y el vídeo cambia delante de ti.",
    pruebaTexto: "Sin instalar nada. Cuando te guste, tu navegador te lo guarda en MP4.",
    probar: "Ponle lo tuyo",

    taller: "El taller",
    tallerTexto:
      "Cinco máquinas hechas en Blender con Python, vivas en la página: gíralas, para el tiempo y pulsa sus piezas. Cada una es un proyecto de verdad y cuenta cómo funciona. Tu propia escena de Blender entra igual.",
    entrar: "Entrar al taller",
    laminas:
      "Abrir la máquina de Quant Vol Stack: doce láminas translúcidas con forma de campana, partidas en una mitad cian y otra naranja.",

    funcion: ["Una función.", "Dos relojes."],
    funcionTexto: [
      "La escena es un componente de React Three Fiber que no sabe moverse: dibuja su pose final. El movimiento vive aparte, en una función que recibe una timeline de GSAP y la rellena.",
      "En la web esa timeline la reproduce el reloj de GSAP, sola o atada al scroll. En el vídeo, Remotion la coloca en el instante exacto de cada fotograma. Mismo código, mismo resultado, sin animar nada dos veces.",
    ],
    codigo: {
      builder: {
        title: "La animación, una sola vez",
        code: builder("3D: objetos de three.js", "Texto: DOM normal"),
      },
      web: {
        title: "src/app → sección de la web",
        code: web("Web: el reloj es el de GSAP", "…o atada al scroll:"),
      },
      video: {
        title: "src/remotion → composición de vídeo",
        code: video("Vídeo: el reloj es el fotograma", "en cada frame"),
      },
    },

    flujo: "De un guion a un MP4",
    flujoNota: null,
    pasos: [
      {
        name: "Guion",
        text: "Un archivo de texto. Marcas como [[forma]] o [[titulo]] dicen en qué palabra pasa cada cosa.",
      },
      {
        name: "Voz",
        text: "Qwen3-TTS en Modal lee el guion con el narrador elegido: épico, cercano o enérgico.",
      },
      {
        name: "Subtítulos",
        text: "Whisper mide cuándo suena cada palabra. De ahí salen los subtítulos y los puntos de entrada de la animación.",
      },
      {
        name: "Escena",
        text: "Se elige un formato y la plantilla más parecida. Textos, colores y datos se cambian desde el panel de Remotion Studio, sin tocar código.",
      },
      {
        name: "Revisión",
        text: "Cuatro fotogramas clave para mirarlos con calma antes de gastar tiempo en el render.",
      },
      {
        name: "MP4",
        text: "Dos archivos por reel: un máster de 2160 × 3840 y la entrega para Instagram de 1080 × 1920, con sus zonas seguras respetadas.",
      },
    ],
  },
  en: {
    h1: "One timeline.\nWeb and video.",
    entrada:
      "A template for 3D motion graphics. Every scene is animated with a single GSAP timeline that plays the same in Next.js and in Remotion.",
    verFormatos: "See the formats",
    comoReel: "How a reel is made",
    escena: { repetir: "Replay", golpes: { intro: "intro", forma: "shape", titulo: "title", cierre: "close" } },

    formatos: "Formats included",
    abrirGaleria: "Open the gallery",
    formatosTexto:
      "Each format is a different scene, with its own object, camera and motion. The colours and the texts belong to each video, and every format comes with templates ready to start from.",
    fotograma: (name: string) => `A frame of the format ${name}`,
    prueba: "Write your title, pick your three colours, and the video changes in front of you.",
    pruebaTexto: "Nothing to install. When you like it, your browser saves it for you as an MP4.",
    probar: "Make it yours",

    taller: "The workshop",
    tallerTexto:
      "Five machines made in Blender with Python, alive on the page: turn them, stop time and press their parts. Each one is a real project and tells how it works. Your own Blender scene goes in the same way.",
    entrar: "Enter the workshop",
    laminas:
      "Open the machine of Quant Vol Stack: twelve translucent bell-shaped slices, split into a cyan half and an orange half.",

    funcion: ["One function.", "Two clocks."],
    funcionTexto: [
      "The scene is a React Three Fiber component that does not know how to move: it draws its final pose. The motion lives apart, in a function that is handed a GSAP timeline and fills it in.",
      "On the web, GSAP's own clock plays that timeline, by itself or tied to the scroll. In the video, Remotion puts it at the exact instant of every frame. Same code, same result, and nothing is animated twice.",
    ],
    codigo: {
      builder: {
        title: "The animation, written once",
        code: builder("3D: three.js objects", "Text: ordinary DOM"),
      },
      web: {
        title: "src/app → section of the website",
        code: web("Web: the clock is GSAP's", "…or tied to the scroll:"),
      },
      video: {
        title: "src/remotion → video composition",
        code: video("Video: the clock is the frame", "at every frame"),
      },
    },

    flujo: "From a script to an MP4",
    flujoNota: "The narrators and the scripts that come with it speak Spanish.",
    pasos: [
      {
        name: "Script",
        text: "A text file. Marks such as [[forma]] or [[titulo]] say on which word each thing happens.",
      },
      {
        name: "Voice",
        text: "Qwen3-TTS, on Modal, reads the script with the narrator you choose: epic, warm or energetic.",
      },
      {
        name: "Captions",
        text: "Whisper measures when each word is said. The captions and the entry points of the animation come from there.",
      },
      {
        name: "Scene",
        text: "You pick a format and the closest template. Texts, colours and data are changed in the panel of Remotion Studio, without touching code.",
      },
      {
        name: "Review",
        text: "Four key frames, to look at them calmly before spending time on the render.",
      },
      {
        name: "MP4",
        text: "Two files per reel: a 2160 × 3840 master and the 1080 × 1920 one for Instagram, which keeps clear of what the app covers.",
      },
    ],
  },
} satisfies Record<Lang, unknown>;

/** The command of each step, in the same order. */
export const COMMANDS = [
  "guiones/demo.md",
  "npm run voz -- demo",
  "npm run subtitulos -- demo",
  "npm run studio",
  "npm run stills -- Revelado",
  "npm run reel",
];
