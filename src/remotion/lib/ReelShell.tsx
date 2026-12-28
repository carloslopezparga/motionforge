import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { AbsoluteFill, staticFile, useRemotionEnvironment, useVideoConfig } from "remotion";
import type { Look, Palette } from "../../formats/types";
import { SceneText } from "../../scenes/SceneText";
import { Captions } from "../Captions";
import { ContextGuard } from "./ContextGuard";
import { SafeZoneGuide } from "./SafeZoneGuide";
import { SetLines } from "./SetLines";
import { loadFonts } from "./fonts";
import { REEL, REEL_SAFE, WIDE_SAFE } from "./safeZones";
import { FrameTimeline } from "./useFrameTimeline";
import type { VoiceTrack } from "./voice";

loadFonts();

/** Turns "models/x.glb" into a URL inside a Remotion bundle. */
export const resolveAsset = (path: string) => staticFile(path);

/**
 * How many device pixels the frame is being rendered at per composition pixel.
 * `npm run reel` renders at 2 (2160×3840) and reduces for delivery; Studio, the
 * web player and a file made in the browser are drawn at 1, whatever the screen.
 */
export const useRenderScale = (): number => {
  const { isRendering, isClientSideRendering } = useRemotionEnvironment();
  return isRendering && !isClientSideRendering ? window.devicePixelRatio || 1 : 1;
};

export type ReelLayout = {
  width: number;
  height: number;
  /** 9:16 (reel) rather than 16:9. */
  tall: boolean;
  /** Layout numbers are authored for 1080 px (short side) and scaled by this. */
  k: number;
  /** Margins to keep clear, in pixels of this composition. */
  safe: { top: number; bottom: number; left: number; right: number };
  /** Length of the video in seconds. */
  duration: number;
};

export const useReelLayout = (): ReelLayout => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const tall = height > width;
  const k = (tall ? width : height) / 1080;
  const safe = tall
    ? {
        top: REEL_SAFE.top * k,
        bottom: REEL_SAFE.bottom * k,
        left: REEL_SAFE.left * k,
        right: REEL_SAFE.right * k,
      }
    : { top: WIDE_SAFE.y * k, bottom: WIDE_SAFE.y * k, left: WIDE_SAFE.x * k, right: WIDE_SAFE.x * k };
  return { width, height, tall, k, safe, duration: durationInFrames / fps };
};

type ShellProps = {
  palette: Palette;
  voz?: VoiceTrack | null;
  guias?: boolean;
  /** Fills the scene's GSAP timeline. Called again whenever `deps` change. */
  build: (timeline: gsap.core.Timeline) => void;
  deps: readonly unknown[];
  /** The R3F scene (goes inside the canvas). */
  scene: ReactNode;
  /** The container of the DOM layer; the timeline looks for `data-mf` in it. */
  overlay: RefObject<HTMLDivElement | null>;
  /** DOM laid over the canvas: title, labels, counters. */
  children?: ReactNode;
};

/**
 * The frame every format shares: background, WebGL canvas driven by the GSAP
 * timeline, DOM layer, voice, captions and the safe-zone guides.
 *
 * Nothing here reads the current frame: the picture is driven entirely by the
 * shared timeline, seeked by <FrameTimeline>.
 */
export const ReelShell: React.FC<ShellProps> = ({
  palette,
  voz,
  guias = false,
  build,
  deps,
  scene,
  overlay,
  children,
}) => {
  const { width, height, tall, k, safe } = useReelLayout();
  const scale = useRenderScale();

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      <ThreeCanvas
        width={width}
        height={height}
        // The canvas follows the render scale, so a 2× render really draws
        // twice the pixels instead of enlarging a 1080 px picture.
        dpr={scale}
        // Antialiasing happens in the composer's multisampled buffer (PostFX).
        gl={{ antialias: false, powerPreference: "high-performance" }}
        // Soft shadows for the scenes that have a light casting them (<SunLight>).
        shadows="percentage"
        // In the web player and in Studio, one drawing for each frame of the
        // video and none while it is stopped (see useNudge). A render draws by hand.
        frameloop="demand"
      >
        <ContextGuard />
        <FrameTimeline build={build} deps={deps}>
          {scene}
        </FrameTimeline>
      </ThreeCanvas>

      <AbsoluteFill ref={overlay}>{children}</AbsoluteFill>

      {voz ? <Audio src={staticFile(voz.audio)} /> : null}
      {voz && voz.captions.length > 0 ? (
        <Captions
          captions={voz.captions}
          accent={palette.highlight}
          color={palette.text}
          outline={palette.background}
          fontSize={(tall ? 76 : 60) * k}
          maxChars={tall ? 22 : 34}
          style={
            tall
              ? { left: safe.left, right: safe.right, bottom: safe.bottom + 10 * k, height: 0 }
              : { left: width * 0.18, right: width * 0.18, bottom: safe.bottom + 36 * k, height: 0 }
          }
        />
      ) : null}

      {guias ? <SafeZoneGuide /> : null}
    </AbsoluteFill>
  );
};

type TitleProps = {
  titulo: string;
  subtitulo?: string;
  kicker?: string;
  palette: Palette;
  look: Look;
  layout: ReelLayout;
  /** Title size in px of a 1080 px frame. Defaults: 152 (tall), 148 (wide). */
  size?: number;
  /** Overrides the box (position, width) of the text block. */
  style?: CSSProperties;
  /** Goes above the title: a counter, a badge. */
  lead?: ReactNode;
  children?: ReactNode;
};

/**
 * Capitals with an accent or a tilde (Á, Ñ) reach above the cap height: at the
 * title's tight leading they touch the line above ("S" over "Á" reads "Ş").
 */
const hasTallMarks = (text: string, uppercase: boolean): boolean =>
  (uppercase ? /\p{M}/u : /\p{Lu}\p{M}/u).test(text.normalize("NFD"));

/**
 * The standard title block: top of the frame in a reel, left column in 16:9,
 * always inside the safe zones. Formats that need another spot pass `style`.
 */
export const ReelTitle: React.FC<TitleProps> = ({
  titulo,
  subtitulo,
  kicker,
  palette,
  look,
  layout,
  size,
  style,
  lead,
  children,
}) => {
  const { tall, k, safe } = layout;
  const box: CSSProperties = tall
    ? {
        position: "absolute",
        top: safe.top + 44 * k,
        left: safe.left,
        // Stay clear of the button column on the right as well.
        width: REEL.width * k - safe.left - safe.right,
      }
    : {
        position: "absolute",
        top: 0,
        bottom: 0,
        left: safe.left + 24 * k,
        width: 820 * k,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      };

  return (
    <SceneText
      as="div"
      title={titulo}
      subtitle={subtitulo ? <SetLines key={`${tall} ${k} ${subtitulo}`}>{subtitulo}</SetLines> : undefined}
      kicker={kicker || undefined}
      uppercase={look.type.uppercase}
      weight={look.type.weight}
      tracking={look.type.tracking}
      lead={lead}
      style={{ ...box, ...style }}
      kickerStyle={{
        fontFamily: "var(--font-mf-mono), monospace",
        fontSize: 26 * k,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: palette.textMuted,
        margin: 0,
        marginBottom: 22 * k,
      }}
      titleStyle={{
        fontSize: (size ?? (tall ? 152 : 148)) * k,
        // Titles without tall marks keep the tighter leading of .mf-title.
        ...(hasTallMarks(titulo, look.type.uppercase) ? { lineHeight: 1.05 } : null),
        color: palette.text,
        margin: 0,
      }}
      subtitleStyle={{
        fontFamily: "var(--font-mf-sans), sans-serif",
        fontSize: (tall ? 44 : 38) * k,
        lineHeight: 1.25,
        fontWeight: 450,
        color: palette.textMuted,
        margin: 0,
        marginTop: 28 * k,
        maxWidth: (tall ? 760 : 640) * k,
        textWrap: "balance",
      }}
    >
      {children}
    </SceneText>
  );
};
