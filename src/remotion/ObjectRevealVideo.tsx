import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { useCallback, useMemo, useRef } from "react";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";
import { ObjectReveal } from "../scenes/ObjectReveal";
import { SceneText } from "../scenes/SceneText";
import { resolveStyle } from "../styles";
import {
  OBJECT_REVEAL_CUES,
  buildObjectReveal,
  collectObjectRevealDom,
  type ObjectRevealCues,
  type ObjectRevealThree,
} from "../timelines/objectReveal";
import { Captions } from "./Captions";
import { SafeZoneGuide } from "./lib/SafeZoneGuide";
import { loadFonts } from "./lib/fonts";
import { REEL, REEL_SAFE, WIDE_SAFE } from "./lib/safeZones";
import { FrameTimeline } from "./lib/useFrameTimeline";
import type { ReelProps } from "./schema";

loadFonts();

const resolveAsset = (path: string) => staticFile(path);

/** Voice cues are in ms and may be partial; the timeline wants seconds. */
const cuesFromVoice = (
  cues: Record<string, number> | undefined,
): Partial<ObjectRevealCues> => {
  if (!cues) return {};
  const out: Partial<ObjectRevealCues> = {};
  for (const key of Object.keys(OBJECT_REVEAL_CUES) as (keyof ObjectRevealCues)[]) {
    if (typeof cues[key] === "number") out[key] = cues[key] / 1000;
  }
  return out;
};

/**
 * The example scene as a video. One component, two framings:
 *   - tall (9:16 reel): title on top, object in the middle, captions above
 *     Instagram's interface;
 *   - wide (16:9): text on the left, object on the right.
 *
 * Nothing here reads the current frame: the picture is driven entirely by the
 * shared GSAP timeline, seeked by <FrameTimeline>.
 */
export const ObjectRevealVideo: React.FC<ReelProps> = ({
  titulo,
  subtitulo,
  estilo,
  colorPrincipal,
  guias,
  voz,
}) => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const tall = height > width;
  const duration = durationInFrames / fps;

  const style = useMemo(
    () => resolveStyle(estilo, colorPrincipal),
    [estilo, colorPrincipal],
  );

  const three = useRef<ObjectRevealThree | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const cues = useMemo(() => cuesFromVoice(voz?.cues), [voz]);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildObjectReveal(
        timeline,
        { three: three.current, dom: collectObjectRevealDom(overlay.current) },
        { style, cues, duration },
      );
    },
    [style, cues, duration],
  );

  // Layout numbers are authored for 1080 px (short side) and scaled from there.
  const k = (tall ? width : height) / 1080;
  const safe = tall
    ? {
        top: REEL_SAFE.top * k,
        bottom: REEL_SAFE.bottom * k,
        left: REEL_SAFE.left * k,
        right: REEL_SAFE.right * k,
      }
    : { top: WIDE_SAFE.y * k, bottom: WIDE_SAFE.y * k, left: WIDE_SAFE.x * k, right: WIDE_SAFE.x * k };

  const placement = useMemo<[number, number]>(
    () => (tall ? [0, -0.06] : [0.43, 0.02]),
    [tall],
  );
  const fill = useMemo<[number, number]>(() => (tall ? [0.62, 0.36] : [0.36, 0.62]), [tall]);

  const textBox: React.CSSProperties = tall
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
    <AbsoluteFill style={{ backgroundColor: style.palette.background }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <FrameTimeline build={build} deps={[build, titulo, subtitulo]}>
          <ObjectReveal
            style={style}
            refs={three}
            placement={placement}
            fill={fill}
            quality="high"
            resolveAsset={resolveAsset}
          />
        </FrameTimeline>
      </ThreeCanvas>

      <AbsoluteFill ref={overlay}>
        <SceneText
          as="div"
          title={titulo}
          subtitle={subtitulo || undefined}
          uppercase={style.type.uppercase}
          weight={style.type.weight}
          tracking={style.type.tracking}
          style={textBox}
          titleStyle={{
            fontSize: (tall ? 152 : 148) * k,
            color: style.palette.text,
            margin: 0,
          }}
          subtitleStyle={{
            fontFamily: "var(--font-mf-sans), sans-serif",
            fontSize: (tall ? 44 : 38) * k,
            lineHeight: 1.25,
            fontWeight: 450,
            color: style.palette.textMuted,
            margin: 0,
            marginTop: 28 * k,
            maxWidth: (tall ? 760 : 640) * k,
            textWrap: "balance",
          }}
        />
      </AbsoluteFill>

      {voz ? <Audio src={staticFile(voz.audio)} /> : null}
      {voz && voz.captions.length > 0 ? (
        <Captions
          captions={voz.captions}
          accent={style.palette.accent}
          color={style.palette.text}
          outline={style.palette.background}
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
