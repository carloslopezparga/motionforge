import type { FormatMeta } from "./types";

/** The objects the "producto" format can show. */
export const PRODUCTOS = ["lata", "caja", "movil"] as const;
export type ProductoKind = (typeof PRODUCTOS)[number];

/**
 * Producto con etiqueta — a can, a box or a phone drops onto a plinth, the
 * camera goes in to read its label (or its screen) while the studio lights
 * sweep across it, and pulls back for the title. A bright product studio.
 */
export const producto: FormatMeta = {
  id: "producto",
  nombre: "Producto con etiqueta",
  descripcion:
    "Una lata, una caja o un móvil cae sobre su peana; la cámara se acerca a leer la etiqueta y se aleja para el título.",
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
      environmentIntensity: 1.3,
      lightformers: [
        // Big soft box, front and above: the light the label is read by
        { form: "rect", color: "#ffffff", intensity: 3.2, position: [2.5, 4, 5], scale: [6, 5] },
        // Tall strips left and right: the long highlights down a can or a phone
        { form: "rect", color: "#ffffff", intensity: 7, position: [-5, 1.5, 1.5], scale: [1.1, 8] },
        { form: "rect", color: "#eaf2ff", intensity: 5, position: [5, 2, -2.5], scale: [1.1, 8] },
        // Top light, so lids and plinth read
        { form: "circle", color: "#ffffff", intensity: 2.4, position: [0, 6, 0], scale: 6 },
        // Bounce from the floor: what the underside of a can or a box reflects
        { form: "circle", color: "#ffffff", intensity: 1.5, position: [0, -5, 3], scale: 8 },
      ],
    },
    post: {
      bloom: { intensity: 0.35, threshold: 0.92, smoothing: 0.2, radius: 0.7 },
      dof: { bokehScale: 2.4, focusRange: 1.5 },
      grain: 0.03,
      vignette: { offset: 0.3, darkness: 0.5 },
      toneMapping: "neutral",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "entra", que: "El producto cae sobre la peana." },
    { nombre: "etiqueta", que: "La cámara se acerca a leer la etiqueta o la pantalla." },
    { nombre: "titulo", que: "La cámara se aleja y entra el título." },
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
  },
};
