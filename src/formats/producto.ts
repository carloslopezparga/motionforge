import type { FormatMeta } from "./types";

/** The objects the "producto" format can show. */
export const PRODUCTOS = ["lata", "caja", "movil"] as const;
export type ProductoKind = (typeof PRODUCTOS)[number];

/** How many notes a video may carry, and how long each may be. */
export const PRODUCTO_NOTAS = 2;
export const PRODUCTO_NOTA_MAX = 30;

/**
 * Producto con etiqueta — a can, a box or a phone waits in a dark studio,
 * lit from behind by two tubes of light; the studio comes on as it turns to
 * face the camera, which climbs its label, goes round for a close look and
 * pulls back while ice drops in around it and the title arrives.
 */
export const producto: FormatMeta = {
  id: "producto",
  nombre: "Producto con etiqueta",
  descripcion:
    "Una lata, una caja o un móvil en un plató oscuro: se encienden las luces, la cámara sube por la etiqueta, la rodea de cerca y se aleja para el título mientras cae el hielo.",
  cuando:
    "Enseñar un producto físico o una app: lanzamientos, novedades, packaging, ofertas, anuncios de marca.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#2f6df6",
    colorSecundario: "#ffd84a",
    fondo: "#0d1a3a",
  },

  look: {
    lighting: {
      // The lights that matter are real ones, in the scene (a soft box and
      // two tubes in shot); these panels are what metal and varnish reflect.
      environmentIntensity: 1,
      lightformers: [
        // Big soft box, front left and above: the broad light on the label
        { form: "rect", color: "#ffffff", intensity: 2.2, position: [-3.5, 3.5, 5], scale: [4, 6] },
        // One tall thin strip on the right: the line of light down a can or a phone
        { form: "rect", color: "#ffffff", intensity: 4, position: [5, 1.5, 2.5], scale: [0.8, 9] },
        // The two tubes, as seen by the product: a warm edge and a cool one
        { form: "rect", color: "@secundario", intensity: 3, position: [-4.5, 1.5, -4], scale: [1.1, 8] },
        { form: "rect", color: "@principal", intensity: 3, position: [4.5, 1.5, -4.5], scale: [1.1, 8] },
        // A dim top light, so lids read
        { form: "circle", color: "#ffffff", intensity: 0.8, position: [0, 6, 0], scale: 6 },
      ],
    },
    post: {
      // Only the tubes and the lights adrift behind are above the threshold.
      bloom: { intensity: 0.5, threshold: 1.2, smoothing: 0.3, radius: 0.7 },
      dof: { bokehScale: 4.6, focusRange: 1.6 },
      ao: { intensity: 1.6, radius: 0.22 },
      aberration: 0.9,
      grade: {
        contrast: 1.06,
        saturation: 1.08,
        temperature: 0,
        shadows: "#123a6a",
        highlights: "#ffcf8a",
        mix: 0.1,
      },
      motionBlur: { samples: 8, shutter: 0.5 },
      grain: 0.04,
      vignette: { offset: 0.3, darkness: 0.6 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "entra", que: "Se enciende el plató y el producto gira hasta quedar de frente." },
    { nombre: "etiqueta", que: "La cámara lo rodea para ver la etiqueta o la pantalla de cerca; sale la primera nota." },
    { nombre: "titulo", que: "La cámara se aleja, cae el hielo y entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    { nombre: "producto", que: "Qué objeto es: lata, caja o movil.", ejemplo: "lata" },
    {
      nombre: "nombre",
      que: "Nombre de la marca, impreso en la etiqueta o en la pantalla.",
      ejemplo: "NIMBO",
    },
    { nombre: "eslogan", que: "Línea pequeña bajo el nombre.", ejemplo: "Agua con gas · limón" },
    {
      nombre: "detalle",
      que: "Letra pequeña al pie de la etiqueta (cantidad, edición…).",
      ejemplo: "330 ml",
    },
    {
      nombre: "logo",
      que: "Símbolo: gota, rayo, hoja, estrella, onda, ninguno, o una imagen de public/ (marcas/logo.png).",
      ejemplo: "gota",
    },
    {
      nombre: "pantalla",
      que: "Solo móvil: inicio, tarjetas, panel, o una captura de public/ (marcas/app.png).",
      ejemplo: "inicio",
    },
    {
      nombre: "notas",
      que: "Hasta dos frases muy cortas (30 letras) que salen con su línea guía: la primera en el plano de cerca, la segunda junto al producto al final. Puede ir vacío.",
      ejemplo: '["Lata 100 % reciclable", "Sin azúcar"]',
    },
  ],
  ejemplo: {
    titulo: "Burbujas\ncon carácter",
    subtitulo: "Agua con gas y limón de verdad. Sin azúcar.",
    producto: "lata",
    nombre: "NIMBO",
    eslogan: "Agua con gas · limón",
    detalle: "330 ml",
    logo: "gota",
    pantalla: "inicio",
    notas: ["Lata 100 % reciclable", "Sin azúcar"],
  },
};
