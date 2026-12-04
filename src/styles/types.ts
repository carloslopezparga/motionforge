/**
 * A visual style is plain data: palette, materials, lighting, post-processing
 * and motion feel. Scenes read it declaratively; timelines read `motion`.
 * Add a style by copying one of the files in this folder and registering it
 * in `index.ts`. Thumbnails are generated with `npm run styles:thumbs`.
 */

export type Lightformer = {
  form: "rect" | "circle" | "ring";
  color: string;
  intensity: number;
  position: [number, number, number];
  scale: [number, number] | number;
};

export type SceneStyle = {
  id: string;
  /** Display name (Spanish, shown in /galeria and in the Studio dropdown). */
  nombre: string;
  descripcion: string;
  /** Narrator that pairs well with this look (only a suggestion). */
  narradorSugerido: "epico" | "cercano" | "energico";

  palette: {
    /** Scene background. On the web the page section uses the same colour. */
    background: string;
    /** Main brand colour. Overridable per video with `colorPrincipal`. */
    accent: string;
    /** Text over the background. Must pass WCAG AA against `background`. */
    text: string;
    textMuted: string;
  };

  material: {
    core: {
      color: string;
      roughness: number;
      metalness: number;
      clearcoat: number;
      /** Peak emissive intensity reached when the core is "hot". >1 blooms. */
      emissivePeak: number;
      /** Emissive intensity the core settles at. */
      emissiveRest: number;
    };
    rings: {
      color: string;
      roughness: number;
      metalness: number;
    };
    sparks: {
      /** Multiplier over the accent colour. >1 blooms. */
      intensity: number;
      count: number;
    };
    /** Light emitted by the core onto the rings (candela-ish, three units). */
    innerLight: number;
  };

  lighting: {
    environmentIntensity: number;
    /** Optional equirectangular file in /public/hdri. Overrides lightformers. */
    hdri?: string;
    lightformers: Lightformer[];
  };

  post: {
    bloom: { intensity: number; threshold: number; smoothing: number; radius: number };
    dof: { bokehScale: number; focusRange: number };
    /** 0 disables grain. Typical: 0.04 – 0.1 */
    grain: number;
    vignette: { offset: number; darkness: number } | null;
    toneMapping: "aces" | "agx" | "neutral";
  };

  motion: {
    /** Ease for things arriving (rings, title). */
    reveal: string;
    /** Ease for camera moves. */
    camera: string;
    /** Seconds between title words. */
    stagger: number;
    /** Bloom multiplier at the "forma" hit. */
    bloomHit: number;
    /** Full turns the object makes over the whole timeline. */
    turns: number;
  };

  type: {
    uppercase: boolean;
    /** Variable-font weight of the display face (100–900). */
    weight: number;
    tracking: string;
  };
};
