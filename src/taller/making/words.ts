import type { Lang } from "../types";
import type { Row } from "./score";

/** Lines 53 to 59 of scripts/blender/scenes/kiln.py, cut to fit, and 113 to 115 below. */
export const CODE = `kiln = st.empty((KX, 0, KZ), (0, TILT, 0))
drum = st.empty(parent=kiln)
st.cyl(R, KL, "steel", (0, 0, 0), (0, math.pi / 2, 0),
       r=0.04, n=128, parent=drum)
hot = [st.glow("#FF6A2B", 1.5, key=f"hot{i}")
       for i in range(5)]
for i in range(5):
    st.torus(R + 0.005, (0.012, 0.13, 0.006), hot[i],
             (-1.0 + i * 0.5, 0, 0), (0, math.pi / 2, 0),
             n=128, square=True, parent=drum)`;

export const POSE = `drum.rotation_euler = (t * TAU / 4, 0, 0)
for i, m in enumerate(hot):
    st.set_glow(m, 1.6 + 1.3 * math.sin(TAU * (t - i / 5)))`;

type Words = {
  titulo: string;
  resumen: string;
  entrada: string;
  indice: string;
  capitulos: { id: string; corto: string; titulo: string; texto: string }[];
  verEscena: string;
  verPose: string;
  sombra: { leyenda: string; con: string; sin: string; texto: string };
  acabados: Record<string, string>;
  partitura: { momento: string; ayuda: string; filas: Record<Row["id"], (n: number) => string> };
  pesos: { raw: string; packed: string; motion: string; loop: string; viaja: (kb: string) => string };
  pie: { titulo: string; abrir: string; guia: string; script: string };
};

export const WORDS: Record<Lang, Words> = {
  es: {
    titulo: "Cómo se hace una máquina",
    resumen: "De un programa de Python a una máquina viva en la página, paso a paso y con ella delante.",
    entrada:
      "Esta es la de Oleacarb. La tienes siempre delante: gírala cuando quieras y mira cómo cambia en cada paso.",
    indice: "Los pasos",
    capitulos: [
      {
        id: "programa",
        corto: "Se escribe",
        titulo: "Se escribe",
        texto:
          "No se modela a mano. La escena entera son 124 líneas de Python que colocan cajas, cilindros, bolas y engranajes con sus medidas. Este trozo hace el tambor del horno y sus cinco bandas al rojo.",
      },
      {
        id: "forma",
        corto: "Sin color",
        titulo: "Se mira sin color",
        texto: "Con un solo material se ve si la forma aguanta. Y se nota lo que hace la sombra de los rincones: quítala y las piezas dejan de tocarse.",
      },
      {
        id: "acabado",
        corto: "Se viste",
        titulo: "Se viste",
        texto:
          "Cada superficie dice de qué está hecha: color, cuánto brilla y si es metal. Son los mismos acabados que usa Blender para las imágenes del perfil. Aquí la luz la pone el navegador.",
      },
      {
        id: "partitura",
        corto: "Se apunta",
        titulo: "Se apunta el movimiento",
        texto:
          "La escena se coloca en los 60 fotogramas de su bucle y se escribe qué cambia: dónde está cada pieza y cuánto brilla cada luz. Sale una partitura de 27 voces. Pulsa una fila y verás quién la toca.",
      },
      {
        id: "peso",
        corto: "Se encoge",
        titulo: "Y se encoge",
        texto:
          "Lo que no se mueve se junta en una pieza por material y la geometría se comprime. Una máquina que se gira pesa lo que una foto grande.",
      },
    ],
    verEscena: "Ver el archivo entero",
    verPose: "La función que da el movimiento también es corta. Esto gira el tambor y hace latir las bandas:",
    sombra: {
      leyenda: "Sombra de los rincones",
      con: "Con sombra",
      sin: "Sin sombra",
      texto:
        "Se calcula una vez, antes de publicar: desde cada punto salen un centenar de rayos y se cuenta cuántos chocan cerca. El resultado viaja en los propios vértices, así que tu móvil no calcula nada.",
    },
    acabados: {
      bone: "Hueso",
      steel: "Acero",
      brass: "Latón",
      slate: "Pizarra",
      graphite: "Grafito",
      rubber: "Goma",
      pit: "Hueso de aceituna",
      carbon: "Carbón",
    },
    partitura: {
      momento: "Momento del bucle",
      ayuda: "Arrastra para llevar la máquina a un instante.",
      filas: {
        cinta: (n) => `La cinta, ${n} tramos que suben`,
        tambor: () => "El tambor, un cuarto de vuelta",
        bandas: (n) => `Las bandas al rojo, ${n} luces`,
        carbon: (n) => `El carbón, ${n} trozos que caen`,
        bateria: (n) => `La batería, ${n} niveles de carga`,
      },
    },
    pesos: {
      raw: "Geometría, según sale de Blender",
      packed: "La misma, comprimida",
      motion: "Todo el movimiento",
      loop: "El bucle, en imagen: pesa menos, pero no se gira",
      viaja: (kb) => `${kb} kB al viajar`,
    },
    pie: {
      titulo: "Ahora, la tuya",
      abrir: "Abrir la máquina de Oleacarb",
      guia: "Cómo traer tu propia escena",
      script: "El programa que exporta",
    },
  },
  en: {
    titulo: "How a machine is made",
    resumen: "From a Python program to a machine alive in the page, step by step and with it in front of you.",
    entrada:
      "This is the one of Oleacarb. It is always in front of you: turn it whenever you like and see how it changes at each step.",
    indice: "The steps",
    capitulos: [
      {
        id: "programa",
        corto: "Written",
        titulo: "It is written",
        texto:
          "It is not modelled by hand. The whole scene is 124 lines of Python that place boxes, cylinders, balls and gears with their sizes. This piece makes the drum of the kiln and its five red-hot bands.",
      },
      {
        id: "forma",
        corto: "No colour",
        titulo: "It is looked at without colour",
        texto: "In a single material you can see whether the shape holds. And what the shade of the corners does: take it away and the parts stop touching.",
      },
      {
        id: "acabado",
        corto: "Dressed",
        titulo: "It gets dressed",
        texto:
          "Each surface says what it is made of: its colour, how much it shines and whether it is metal. They are the finishes Blender uses for the pictures of the profile. Here the light is up to the browser.",
      },
      {
        id: "partitura",
        corto: "Scored",
        titulo: "Its motion is written down",
        texto:
          "The scene is posed at the 60 frames of its loop and whatever changes is noted: where each part is and how much each light glows. Out comes a score for 27 voices. Click a row to see who plays it.",
      },
      {
        id: "peso",
        corto: "Shrunk",
        titulo: "And it shrinks",
        texto:
          "Whatever stays still is joined into one piece per material, and the geometry is compressed. A machine that turns weighs as much as a large photo.",
      },
    ],
    verEscena: "See the whole file",
    verPose: "The function that gives the motion is short too. This turns the drum and makes the bands pulse:",
    sombra: {
      leyenda: "Shade of the corners",
      con: "With shade",
      sin: "Without shade",
      texto:
        "It is worked out once, before publishing: around a hundred rays leave each point, and the ones that hit something nearby are counted. The result travels in the vertices themselves, so your phone works out nothing.",
    },
    acabados: {
      bone: "Bone",
      steel: "Steel",
      brass: "Brass",
      slate: "Slate",
      graphite: "Graphite",
      rubber: "Rubber",
      pit: "Olive pit",
      carbon: "Carbon",
    },
    partitura: {
      momento: "Moment of the loop",
      ayuda: "Drag to take the machine to one instant.",
      filas: {
        cinta: (n) => `The belt, ${n} stretches going up`,
        tambor: () => "The drum, a quarter of a turn",
        bandas: (n) => `The red-hot bands, ${n} lights`,
        carbon: (n) => `The carbon, ${n} falling pieces`,
        bateria: (n) => `The battery, ${n} levels of charge`,
      },
    },
    pesos: {
      raw: "Geometry, as it leaves Blender",
      packed: "The same, compressed",
      motion: "All of the motion",
      loop: "The loop, as a picture: lighter, but it does not turn",
      viaja: (kb) => `${kb} kB when sent`,
    },
    pie: {
      titulo: "Now, yours",
      abrir: "Open the machine of Oleacarb",
      guia: "How to bring in a scene of yours",
      script: "The program that exports it",
    },
  },
};
