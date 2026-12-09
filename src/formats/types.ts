/**
 * A FORMAT is a whole scene: its own object, camera and timeline. It also
 * carries its own lighting and post-processing (`look`), which is not a user
 * option. What changes from video to video are the three colours and the
 * format's own parameters (product name, data, layers...).
 *
 * This folder is plain data: no three.js, no React. The website, the scripts'
 * documentation and the skill all read it.
 */

export type Lightformer = {
  form: "rect" | "circle" | "ring";
  /** A CSS colour, or "@principal" / "@secundario" to follow the video's colours. */
  color: string;
  intensity: number;
  position: [number, number, number];
  scale: [number, number] | number;
};

/** Lighting, post-processing and motion feel of a format. */
export type Look = {
  lighting: {
    environmentIntensity: number;
    /** Optional equirectangular file in /public/hdri. Overrides lightformers. */
    hdri?: string;
    lightformers: Lightformer[];
    /**
     * Colour of the lamps that are IN the picture (street lamps, lit windows,
     * a desk lamp). Warm by default: it is what makes a night scene inviting.
     */
    lamp?: string;
  };

  post: {
    bloom: { intensity: number; threshold: number; smoothing: number; radius: number };
    /** `bokehScale`: blur size, the same on screen at any render size; 0 disables it. */
    dof: { bokehScale: number; focusRange: number };
    /**
     * Miniature look (tilt-shift): whatever lies outside a horizontal band of
     * the picture is blurred, near or far. `focus` is the band's centre
     * (-1 bottom … 1 top; scenes filmed with <ShotCamera> keep it on what
     * each shot focuses on), `band` its half height and `feather` how far the
     * blur takes to build up (same units); `blur` is how much of the lens's
     * full blur (`dof.bokehScale`) the rest gets, 0–1. Needs `dof`.
     */
    tiltShift?: { focus: number; band: number; feather: number; blur: number } | null;
    /** Subtle film grain. 0 disables it. Typical: 0.02 – 0.05 */
    grain: number;
    vignette: { offset: number; darkness: number } | null;
    toneMapping: "aces" | "agx" | "neutral";
    /**
     * Ambient occlusion: the soft darkening where two surfaces meet. `radius`
     * is in world units (how far a surface shades its neighbours).
     */
    ao?: { intensity: number; radius: number } | null;
    /**
     * Colour fringes towards the corners, like a real lens: how far red and
     * blue drift apart at the corner, in pixels of a 1080 px frame. 0 = off.
     */
    aberration?: number;
    /**
     * Colour grade, after tone mapping. `temperature` < 0 cools the picture;
     * `shadows` / `highlights` are the tints of the split toning and `mix`
     * how much of them goes in (0.1 is already visible).
     */
    grade?: {
      contrast: number;
      saturation: number;
      temperature: number;
      shadows: string;
      highlights: string;
      mix: number;
    } | null;
    /**
     * Motion blur of final renders: each frame is the average of `samples`
     * moments spread over `shutter` of a frame (0.5 = a 180° shutter).
     * Drafts and the web skip it.
     */
    motionBlur?: { samples: number; shutter: number } | null;
  };

  motion: {
    /** Ease for things arriving (pieces, title). */
    reveal: string;
    /** Ease for camera moves. */
    camera: string;
    /** Seconds between title words. */
    stagger: number;
  };

  type: {
    uppercase: boolean;
    /** Variable-font weight of the display face (100–900). */
    weight: number;
    tracking: string;
  };
};

/** Any subset of a look: what the live tuner hands back, what `ajustes` accepts. */
export type LookPatch = {
  lighting?: Partial<Look["lighting"]>;
  post?: {
    bloom?: Partial<Look["post"]["bloom"]>;
    dof?: Partial<Look["post"]["dof"]>;
    tiltShift?: Partial<NonNullable<Look["post"]["tiltShift"]>> | null;
    grain?: number;
    vignette?: Look["post"]["vignette"];
    toneMapping?: Look["post"]["toneMapping"];
    /** `null` switches the effect off for this video. */
    ao?: Partial<NonNullable<Look["post"]["ao"]>> | null;
    aberration?: number;
    grade?: Partial<NonNullable<Look["post"]["grade"]>> | null;
    motionBlur?: Partial<NonNullable<Look["post"]["motionBlur"]>> | null;
  };
  motion?: Partial<Look["motion"]>;
  type?: Partial<Look["type"]>;
};

/** The three colours of a video, as they are named in Studio and in scripts. */
export type Colors = {
  /** Main brand colour: the glow, the hero object, the active caption word. */
  colorPrincipal: string;
  /** Second colour: supporting pieces, secondary lights. */
  colorSecundario: string;
  /** Background. */
  fondo: string;
};

/** Colours as the scenes use them, with the text colours worked out. */
export type Palette = {
  primary: string;
  secondary: string;
  background: string;
  /** Text over the background. Always passes WCAG AA against it. */
  text: string;
  textMuted: string;
  /** `primary` if it reads on the background, otherwise the next best colour. */
  highlight: string;
  /** true when the background is light (text is then dark). */
  light: boolean;
};

export type Narrador = "epico" | "cercano" | "energico";

export type FormatMeta = {
  /** Lower-case id. The Remotion composition is the same word capitalised. */
  id: string;
  /** Display name (Spanish). */
  nombre: string;
  /** One line for the gallery card. */
  descripcion: string;
  /** When to pick this format. Shown in the gallery and copied to the skill. */
  cuando: string;
  narradorSugerido: Narrador;
  /** Default colours. Every video can override them. */
  colores: Colors;
  look: Look;
  /** `[[marcas]]` the timeline understands, in the order they must appear. */
  marcas: { nombre: string; que: string }[];
  /** Parameters of this format besides title, subtitle and colours. */
  parametros: { nombre: string; que: string; ejemplo: string }[];
  /**
   * Example content: title, subtitle and the format's own parameters. It is
   * what the gallery's live preview shows. Keep it equal to the composition's
   * defaultProps in src/remotion/Root.tsx (those must stay inline for Studio).
   */
  ejemplo: { titulo: string; subtitulo: string } & Record<string, unknown>;
};
