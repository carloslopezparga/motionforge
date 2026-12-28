import type { Lang } from "./lang";
import { FORMATS, type FormatId, type FormatMeta } from "../formats";

/**
 * What the gallery says about each format, in English. The Spanish is in the
 * format itself, next to its data. Names of marks and parameters are the same
 * in both: they are what a script's header takes. `tests/english.test.ts`
 * fails if something is missing here.
 */
type Text = {
  nombre: string;
  descripcion: string;
  cuando: string;
  marcas: Record<string, string>;
  parametros: Record<string, string>;
};

export const FORMATS_EN: Record<FormatId, Text> = {
  revelado: {
    nombre: "Reveal",
    descripcion: "A red-hot core, three steel rings that assemble around it, and the title on top.",
    cuando:
      "Introducing a brand, a name or an idea without showing a product: launches, openers, announcements.",
    marcas: {
      forma: "The rings burst out of the core.",
      titulo: "The title comes in.",
      cierre: "The camera starts its last approach.",
    },
    parametros: {},
  },
  producto: {
    nombre: "Product with a label",
    descripcion:
      "A can, a box or a phone on a dark set: the lights come on, the camera climbs the label, goes round it up close and pulls back for the title while the ice falls.",
    cuando:
      "Showing a physical product or an app: launches, news, packaging, offers, brand ads.",
    marcas: {
      entra: "The set lights up and the product turns to face the camera.",
      etiqueta: "The camera goes round it to see the label or the screen up close; the first note comes out.",
      titulo: "The camera pulls back, the ice falls and the title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      producto: "What it is: lata (can), caja (box) or movil (phone).",
      nombre: "Name of the brand, printed on the label or on the screen.",
      eslogan: "Small line under the name.",
      detalle: "Small print at the foot of the label (amount, edition…).",
      logo: "Symbol: gota, rayo, hoja, estrella, onda, ninguno (drop, bolt, leaf, star, wave, none), or a picture in public/ (marcas/logo.png).",
      pantalla: "Phone only: inicio, tarjetas, panel (home, cards, dashboard), or a capture in public/ (marcas/app.png).",
      notas: "Up to two very short lines (30 letters) that come out with their leader line: the first in the close-up, the second next to the product at the end. It can be empty.",
    },
  },
  datos: {
    nombre: "Data as buildings",
    descripcion:
      "An avenue at dusk, seen from the pavement: every tower is a figure and rises to its height while a counter keeps the score. The one that matters lights up and the city answers.",
    cuando:
      "Telling a figure or how it grew: growth by year, comparisons, results, milestones. From 2 to 8 numbers.",
    marcas: {
      datos: "The towers start to rise and the counter to count.",
      destaca: "The main tower lights up, the camera goes to it and its note comes out.",
      titulo: "The camera climbs and pulls back, and the title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      datos: "The numbers, from 2 to 8: one per tower, from left to right. The tallest is the largest.",
      etiquetas: "A short text under the figure of each tower (years, names), in the same order. It can be empty.",
      unidad: "What goes after the counter: %, €, k, or a word (customers).",
      contador: "Which figure the counter ends on and which tower stands out: ultimo (the last), mayor (the largest) or total (the sum; they all do).",
      nota: "A short line next to the main tower, with its leader line: what the figure means. It can be empty.",
    },
  },
  explotada: {
    nombre: "Exploded view",
    descripcion:
      "A device lifts apart into a stack of layers; the camera glides down them up close while a note names each one, shows them all together, and the device snaps shut for the title.",
    cuando:
      "Explaining how something is made inside or what it is made of: a phone, a wearable, the layers of a product or a service.",
    marcas: {
      abre: "The layers separate and the camera pulls back to see the stack.",
      capas: "The camera starts down the stack; each layer gets its note in turn, spread out until “cierra”.",
      cierra: "All the layers can be seen with their notes; then they snap shut.",
      titulo: "The device stands up and the title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      capas: "From 3 to 6 layers, from top to bottom. Each one: nombre (18 letters), detalle, if any (28 letters), and tipo: cristal, pantalla, marco, placa, bateria, bobina or tapa (glass, screen, frame, board, battery, coil, back).",
      marca: "Name on the screen and engraved on the case. It can be empty.",
    },
  },
  boceto: {
    nombre: "From sketch to object",
    descripcion:
      "A pencil draws the object on paper; the circles of the drawing rise and turn into the object, first in clay and then in its colour, and the studio lights come on for the title.",
    cuando:
      "Telling how something is born: a product being designed, an idea that comes true, a before and after, a launch of something that does not exist yet.",
    marcas: {
      traza: "The pencil starts to draw; it ends just before “levanta”.",
      levanta: "The circles of the drawing lift off the paper and the object grows in clay.",
      color: "The colour covers it from the bottom up and the studio lights come on.",
      titulo: "The title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      objeto: "What is drawn: botella, jarron or lampara (bottle, vase, lamp).",
      acabado: "How it ends up: mate, brillo or metal (matt, gloss, metal).",
      alto: "Size written next to the height of the drawing (10 letters). It can be empty.",
      ancho: "Size written under the view from above (10 letters). It can be empty.",
      plano: "What the title block in the corner of the paper says (22 letters): the name of the project.",
    },
  },
  maqueta: {
    nombre: "A street in miniature",
    descripcion:
      "A neighbourhood at night, seen as a scale model: the camera comes down in one go from the rooftops to the pavement, in front of the corner shop, and its neon sign lights up with the name.",
    cuando:
      "Introducing a place: a shop, a neighbourhood business, an opening, an address, an event somewhere.",
    marcas: {
      barrio: "The neighbourhood from above: windows and street lamps come on.",
      baja: "The camera starts down towards the corner.",
      rotulo: "The neon sign lights up.",
      titulo: "The title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      rotulo: "The name on the neon sign of the roof (12 letters; one word is best).",
      local: "What it is: cafe, bar or tienda (shop). It changes the window and the icon.",
      lluvia: "true or false: whether it rains on the neighbourhood.",
      antetitulo: "Small line over the title: what the place is (30 letters). Empty, it does not show.",
      direccion: "Label that points at the place while the camera comes down: where it is (22 letters). Empty, it does not show.",
      horario: "Second line of that label: when it opens (30 letters).",
    },
  },
  pasos: {
    nombre: "Step by step",
    descripcion:
      "A staircase of floating treads against a concrete wall: each tread slides out of the wall when its step is named, its light washes the wall, the camera climbs with them, and at the top the goal lights up.",
    cuando:
      "Explaining a process or how something works in a few steps: a service, an app, an order, an onboarding, a roadmap. From 3 to 5 steps.",
    marcas: {
      pasos: "The treads start to come out of the wall; each one lights up with its note in turn, spread out until “meta”, and the camera climbs with them.",
      meta: "The landing at the top comes out and the goal lights up.",
      titulo: "The camera pulls back to see the whole staircase and the title comes in.",
      cierre: "The last approach begins.",
    },
    parametros: {
      pasos: "From 3 to 5 steps, in order. Each one: nombre (22 letters) and detalle, if any (30 letters).",
      antetitulo: "Small line over the title: what it is (30 letters). Empty, it does not show.",
    },
  },
};

/** The names of the templates (guiones/<id>.md). What they say and show is in Spanish. */
export const TEMPLATES_EN: Record<string, string> = {
  demo: "MotionForge",
  "revelado-estudio": "A brand on a light background",
  "revelado-podcast": "A podcast premiere",
  producto: "A can of soda",
  "producto-app": "An app on a phone",
  "producto-caja": "A box of cosmetics",
  datos: "Growth by year",
  "datos-porcentaje": "Results in per cent",
  "datos-total": "Several shops added up",
  explotada: "Inside a phone",
  "explotada-reacondicionado": "A refurbished phone",
  "explotada-servicio": "The layers of a service",
  boceto: "A flask being designed",
  "boceto-jarron": "A vase on a light background",
  "boceto-lampara": "A metal lamp",
  maqueta: "A café at night",
  "maqueta-bar": "A cocktail bar",
  "maqueta-tienda": "A neighbourhood shop",
  pasos: "A service in 4 steps",
  "pasos-app": "An app in 3 steps (light)",
};

/** A format with its texts in that language. */
export const formatIn = (lang: Lang, id: FormatId): FormatMeta => {
  const format = FORMATS[id];
  if (lang === "es") return format;
  const { marcas, parametros, ...text } = FORMATS_EN[id];
  return {
    ...format,
    ...text,
    marcas: format.marcas.map((marca) => ({ ...marca, que: marcas[marca.nombre] ?? marca.que })),
    parametros: format.parametros.map((one) => ({ ...one, que: parametros[one.nombre] ?? one.que })),
  };
};

export const templateName = (lang: Lang, template: { id: string; nombre: string }): string =>
  lang === "es" ? template.nombre : (TEMPLATES_EN[template.id] ?? template.nombre);
