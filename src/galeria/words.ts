import type { Lang } from "../i18n/lang";

/** Everything the gallery says, but for the formats themselves (src/formats, src/i18n/formats.ts). */
export const WORDS = {
  es: {
    titulo: "Galería de formatos",
    descripcion:
      "Los formatos de vídeo de MotionForge: cada uno es una escena 3D distinta, con su objeto, su cámara y su animación. Elige uno y copia el prompt para pedir un reel.",
    intro: [
      "Un formato es una escena entera: su objeto, su cámara, su luz y su animación. Los colores, los textos y los datos los pones tú en cada vídeo.",
      "Cada formato trae plantillas listas: vídeos completos con una marca inventada que solo piden la tuya. Pasa el ratón por una tarjeta, o pulsa «Ver», y se mueve; «Usar este formato» copia un mensaje listo para pegar en Claude Code.",
    ],
    cuenta: (formats: string, templates: string) => `${formats} formatos · ${templates} plantillas`,
    usalo: "Úsalo para:",
    listas: (n: string) => `${n} plantillas listas`,
    ver: "Ver",
    parar: "Parar",
    verPrevia: (name: string) => `Ver la vista previa de ${name}`,
    pararPrevia: (name: string) => `Parar la vista previa de ${name}`,
    enDirecto: "Abrir en directo",
    dentro: {
      titulo: "Un formato por dentro",
      texto:
        "Cuatro archivos que se llaman igual. La web y el vídeo usan los mismos, así que lo que ves aquí es lo que se renderiza. Estos son los de «Paso a paso»:",
      archivos: [
        "Los datos: cuándo usarlo, sus colores, su luz y sus parámetros.",
        "La escena, quieta en su pose final.",
        "Todo el movimiento, en una timeline de GSAP.",
        "El vídeo: dónde va cada texto.",
      ],
      enMarcha: "Ver su timeline en marcha",
    },

    usarFormato: "Usar este formato",
    usarPlantilla: "Usar esta plantilla",
    copiado: "Prompt copiado",
    copiadoAviso: "Prompt copiado. Pégalo en Claude Code.",
    manualTitulo: "Copia el mensaje",
    manualAntes: "El navegador no ha dejado copiarlo solo. Ya está seleccionado: pulsa",
    manualDespues: "en Mac) y pégalo en Claude Code.",
    mensaje: "Mensaje para Claude Code",
    cerrar: "Cerrar",

    formato: (name: string) => `Formato ${name}`,
    ruta: "Ruta",
    galeria: "Galería",
    formatoDe: (n: string, total: string) => `Formato ${n} de ${total}`,
    proporcion: "Proporción del vídeo",
    muda: (seconds: number) => `Vista previa muda · ${seconds} s`,
    golpes: "Golpes del vídeo",
    plantillas: "Plantillas listas",
    plantillasIntro:
      "Vídeos completos con su marca inventada, sus colores y su guion. Elige el más parecido al tuyo y cambia solo lo que haga falta.",
    plantillaElegida: "Plantilla que se ve en el reproductor",
    cerrarAjustes: "Cerrar ajustes",
    abrirAjustes: "Abrir ajustes",
    voz: "Lo que dice la voz",
    vozIntro: "Cada marca dice en qué palabra pasa algo en la animación.",
    vozIntroPulsa:
      "Cada marca dice en qué palabra pasa algo en la animación: púlsala y el vídeo salta a ese golpe.",
    vozDura: "Con voz, el vídeo dura lo que dure la locución.",
    cambiar: "Qué se puede cambiar",
    comunes: {
      titulo: "Texto grande del vídeo.",
      subtitulo: "Línea bajo el título. Puede ir vacía.",
      colorPrincipal: "La marca: el objeto protagonista, el brillo y la palabra que suena.",
      colorSecundario: "Piezas de apoyo y luces.",
      fondo: "El fondo. El color del texto se calcula solo.",
    },
    marcas: "Marcas del guion",
    ajustesPie: {
      dentro:
        "El panel de la esquina cambia los colores, la luz y el postprocesado en vivo. «Copiar ajustes» copia el resultado para pegarlo en la cabecera del guion o en un mensaje a Claude.",
      fuera:
        "Con el panel de ajustes (en ordenador) puedes mover los colores, el bloom, el desenfoque o el grano en vivo y copiar el resultado para tu vídeo.",
    },
    otros: "Otros formatos",
    anterior: "← Anterior",
    siguiente: "Siguiente →",

    tuyo: "Ponle lo tuyo",
    tuyoIntro: "Escribe tu título y elige tus tres colores: el vídeo cambia al momento, y te lo puedes llevar.",
    tuyoIntroPropio:
      "Escribe tu título, pon lo tuyo en la escena y elige tus tres colores: el vídeo cambia al momento, y te lo puedes llevar.",
    campos: {
      titulo: "Título",
      subtitulo: "Subtítulo",
      colores: "Colores",
      colorPrincipal: "Principal",
      colorSecundario: "Secundario",
      fondo: "Fondo",
    },
    /** What is each format's own, by the name of its parameter. */
    propios: {
      nombre: "Marca",
      eslogan: "Línea bajo la marca",
      logo: "Símbolo",
      datos: "Cifras, una por torre",
      contador: "La que se enciende",
      unidad: "Qué se cuenta",
      nota: "Nota junto a la torre",
      marca: "Marca del móvil",
      capas: "Capas, de arriba abajo",
      alto: "Medida de alto, en el dibujo",
      ancho: "Medida de ancho, en el dibujo",
      plano: "Nombre del proyecto, en la esquina del papel",
      acabado: "Acabado",
      rotulo: "Nombre en neón",
      antetitulo: "Línea sobre el título",
      direccion: "Dirección",
      lluvia: "Que llueva",
      pasos: "Pasos, en orden",
    },
    opciones: {
      ultimo: "La última",
      mayor: "La más alta",
      total: "Todas: el contador las suma",
      gota: "Gota",
      rayo: "Rayo",
      hoja: "Hoja",
      estrella: "Estrella",
      onda: "Onda",
      ninguno: "Ninguno",
      mate: "Mate",
      brillo: "Brillante",
      metal: "Metal",
    },
    filas: {
      datos: {
        una: (n: number) => `Cifra ${n}`,
        quitar: (n: number) => `Quitar la cifra ${n}`,
        otra: "Añadir una cifra",
      },
      pasos: {
        una: (n: number) => `Paso ${n}`,
        quitar: (n: number) => `Quitar el paso ${n}`,
        otra: "Añadir un paso",
      },
      capas: {
        una: (n: number) => `Capa ${n}`,
        quitar: (n: number) => `Quitar la capa ${n}`,
        otra: "Añadir una capa",
      },
    },
    nombreDe: (n: number) => `Nombre de la cifra ${n}`,
    volver: "Volver a la plantilla",
    igual: "Así viene en la plantilla",

    archivo: {
      descargar: "Descargar el vídeo",
      nota: (size: string, seconds: number) =>
        `${size}, ${seconds} segundos, sin sonido. Lo dibuja tu navegador, fotograma a fotograma, y no se sube nada. Remotion, que es quien sabe hacerlo, cuenta cada vídeo: solo recibe la dirección de esta web.`,
      dibujando: "Dibujando el vídeo",
      espera: "Deja esta pestaña a la vista: si se esconde, va mucho más despacio.",
      cancelar: "Cancelar",
      listo: (name: string, size: string) => `Hecho: ${name}, ${size}.`,
      otraVez: "Guardarlo otra vez",
      noPuede: "Este navegador no sabe hacer vídeos. Con Chrome, Edge, Firefox o Safari al día, sí.",
      fallo: "No ha podido terminarlo. Suele faltarle memoria: cierra otras pestañas y prueba otra vez, o hazlo con otro navegador.",
    },
    enlace: {
      enviar: "Enviar un enlace a este vídeo",
      nota: "Quien lo abra verá lo que has cambiado. Va dentro del enlace: aquí no se guarda nada.",
      copiado: "Enlace copiado. Pégalo donde quieras.",
      aMano: "El navegador no deja copiarlo solo. Está aquí:",
      direccion: "Enlace a este vídeo",
    },

    comparar: {
      abrir: "Compararlo con el vídeo final",
      cerrar: "Volver al vídeo",
      texto:
        "El mismo fotograma dos veces: a la izquierda, el que acaba de dibujar tu navegador; a la derecha, el del vídeo final, dibujado al doble de tamaño y con el rastro de lo que se mueve. Arrastra la barra.",
      directo: "En directo",
      final: "Vídeo final",
      cargando: "Cargando…",
      barra: "Dónde acaba el directo y empieza el vídeo final",
      cuanto: (percent: number) => `${percent} % de vídeo final`,
    },

    cargando: "Cargando el 3D…",
    sin3d:
      "Este navegador no puede mostrar el 3D en directo. Este es el ejemplo del formato, ya grabado en 16:9.",
    lento:
      "A este equipo le cuesta dibujar el 3D en directo. Este es el ejemplo del formato, ya grabado en 16:9.",
    insistir: "Dibujarlo aquí de todos modos",
  },
  en: {
    titulo: "Gallery of formats",
    descripcion:
      "The video formats of MotionForge: each one is a different 3D scene, with its own object, camera and motion. Pick one and copy the prompt to ask for a reel.",
    intro: [
      "A format is a whole scene: its object, its camera, its light and its motion. The colours, the texts and the data are yours in every video.",
      "Every format comes with ready-made templates: complete videos with a made-up brand, waiting for yours. Hover over a card, or press “Play”, and it moves; “Use this format” copies a message ready to paste into Claude Code.",
    ],
    cuenta: (formats: string, templates: string) => `${formats} formats · ${templates} templates`,
    usalo: "Use it for:",
    listas: (n: string) => `${n} ready-made templates`,
    ver: "Play",
    parar: "Stop",
    verPrevia: (name: string) => `Play the preview of ${name}`,
    pararPrevia: (name: string) => `Stop the preview of ${name}`,
    enDirecto: "Open it live",
    dentro: {
      titulo: "Inside a format",
      texto:
        "Four files that share a name. The web and the video use the same ones, so what you see here is what gets rendered. These are the ones of “Step by step”:",
      archivos: [
        "The data: when to use it, its colours, its light and its parameters.",
        "The scene, still in its final pose.",
        "All the motion, in one GSAP timeline.",
        "The video: where each text goes.",
      ],
      enMarcha: "See its timeline running",
    },

    usarFormato: "Use this format",
    usarPlantilla: "Use this template",
    copiado: "Prompt copied",
    copiadoAviso: "Prompt copied. Paste it into Claude Code.",
    manualTitulo: "Copy the message",
    manualAntes: "The browser would not copy it by itself. It is already selected: press",
    manualDespues: "on a Mac) and paste it into Claude Code.",
    mensaje: "Message for Claude Code",
    cerrar: "Close",

    formato: (name: string) => `Format: ${name}`,
    ruta: "Breadcrumb",
    galeria: "Gallery",
    formatoDe: (n: string, total: string) => `Format ${n} of ${total}`,
    proporcion: "Shape of the video",
    muda: (seconds: number) => `Silent preview · ${seconds} s`,
    golpes: "Beats of the video",
    plantillas: "Ready-made templates",
    plantillasIntro:
      "Complete videos, each with its made-up brand, its colours and its script. Pick the closest to yours and change only what you need.",
    plantillaElegida: "Template in the player",
    cerrarAjustes: "Close the controls",
    abrirAjustes: "Open the controls",
    voz: "What the voice says",
    vozIntro: "Each mark says on which word something happens in the animation.",
    vozIntroPulsa:
      "Each mark says on which word something happens in the animation: press it and the video jumps to that beat.",
    vozDura: "With a voice, the video lasts as long as the narration.",
    cambiar: "What can be changed",
    comunes: {
      titulo: "The big text of the video.",
      subtitulo: "The line under the title. It can be empty.",
      colorPrincipal: "The brand: the main object, the glow and the word being said.",
      colorSecundario: "Supporting pieces and lights.",
      fondo: "The background. The colour of the text is worked out from it.",
    },
    marcas: "Marks of the script",
    ajustesPie: {
      dentro:
        "The panel in the corner changes the colours, the light and the post-processing live. “Copy settings” copies the result, to paste into the header of the script or into a message to Claude.",
      fuera:
        "With the controls (on a computer) you can move the colours, the bloom, the blur or the grain live, and copy the result for your video.",
    },
    otros: "Other formats",
    anterior: "← Previous",
    siguiente: "Next →",

    tuyo: "Make it yours",
    tuyoIntro: "Write your title and pick your three colours: the video changes as you do, and you can take it with you.",
    tuyoIntroPropio:
      "Write your title, put your own things in the scene and pick your three colours: the video changes as you do, and you can take it with you.",
    campos: {
      titulo: "Title",
      subtitulo: "Subtitle",
      colores: "Colours",
      colorPrincipal: "Main",
      colorSecundario: "Secondary",
      fondo: "Background",
    },
    propios: {
      nombre: "Brand",
      eslogan: "Line under the brand",
      logo: "Symbol",
      datos: "Figures, one per tower",
      contador: "The one that lights up",
      unidad: "What they count",
      nota: "Note next to the tower",
      marca: "Brand of the phone",
      capas: "Layers, from the top down",
      alto: "Height, written on the drawing",
      ancho: "Width, written on the drawing",
      plano: "Name of the project, in the corner of the paper",
      acabado: "Finish",
      rotulo: "Name in neon",
      antetitulo: "Line over the title",
      direccion: "Address",
      lluvia: "Make it rain",
      pasos: "Steps, in order",
    },
    opciones: {
      ultimo: "The last one",
      mayor: "The highest",
      total: "All of them: the counter adds them up",
      gota: "Drop",
      rayo: "Bolt",
      hoja: "Leaf",
      estrella: "Star",
      onda: "Wave",
      ninguno: "None",
      mate: "Matte",
      brillo: "Glossy",
      metal: "Metal",
    },
    filas: {
      datos: {
        una: (n: number) => `Figure ${n}`,
        quitar: (n: number) => `Remove figure ${n}`,
        otra: "Add a figure",
      },
      pasos: {
        una: (n: number) => `Step ${n}`,
        quitar: (n: number) => `Remove step ${n}`,
        otra: "Add a step",
      },
      capas: {
        una: (n: number) => `Layer ${n}`,
        quitar: (n: number) => `Remove layer ${n}`,
        otra: "Add a layer",
      },
    },
    nombreDe: (n: number) => `Name of figure ${n}`,
    volver: "Back to the template",
    igual: "As it comes in the template",

    archivo: {
      descargar: "Download the video",
      nota: (size: string, seconds: number) =>
        `${size}, ${seconds} seconds, no sound. Your browser draws it, frame by frame, and nothing is uploaded. Remotion, which knows how to do it, counts each video: all it gets is the address of this site.`,
      dibujando: "Drawing the video",
      espera: "Keep this tab in sight: hidden, it goes much slower.",
      cancelar: "Cancel",
      listo: (name: string, size: string) => `Done: ${name}, ${size}.`,
      otraVez: "Save it again",
      noPuede: "This browser cannot make videos. An up-to-date Chrome, Edge, Firefox or Safari can.",
      fallo: "It could not finish. It is usually short of memory: close other tabs and try again, or use another browser.",
    },
    enlace: {
      enviar: "Send a link to this video",
      nota: "Whoever opens it sees what you have changed. It travels inside the link: nothing is stored here.",
      copiado: "Link copied. Paste it wherever you like.",
      aMano: "The browser would not copy it by itself. Here it is:",
      direccion: "Link to this video",
    },

    comparar: {
      abrir: "Compare it with the final video",
      cerrar: "Back to the video",
      texto:
        "The same frame twice: on the left, the one your browser has just drawn; on the right, the one of the final video, drawn at twice the size and with the trail of whatever moves. Drag the bar.",
      directo: "Live",
      final: "Final video",
      cargando: "Loading…",
      barra: "Where the live one ends and the final video starts",
      cuanto: (percent: number) => `${percent}% of final video`,
    },

    cargando: "Loading the 3D…",
    sin3d:
      "This browser cannot show the 3D live. This is the example of the format, already recorded in 16:9.",
    lento:
      "This device struggles to draw the 3D live. This is the example of the format, already recorded in 16:9.",
    insistir: "Draw it here anyway",
  },
} satisfies Record<Lang, unknown>;

export type Words = (typeof WORDS)[Lang];
