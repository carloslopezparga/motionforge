import { AbsoluteFill, useVideoConfig } from "remotion";
import { REEL, REEL_CROPS, REEL_SAFE, WIDE_SAFE } from "./safeZones";

const blocked: React.CSSProperties = {
  position: "absolute",
  background: "rgba(255, 40, 80, 0.28)",
  borderColor: "rgba(255, 40, 80, 0.9)",
  borderStyle: "solid",
  borderWidth: 0,
};

const label: React.CSSProperties = {
  position: "absolute",
  fontFamily: "var(--font-mf-mono), monospace",
  fontSize: 22,
  color: "#fff",
  background: "rgba(0,0,0,0.6)",
  padding: "4px 10px",
};

/**
 * Review overlay. Red = covered by Instagram's interface, dashed lines = feed
 * and grid crops. Turn it on with the `guias` prop when rendering stills to
 * check the framing; never leave it on for the final render.
 */
export const SafeZoneGuide: React.FC = () => {
  const { width, height } = useVideoConfig();

  if (height <= width) {
    const k = height / 1080;
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            inset: `${WIDE_SAFE.y * k}px ${WIDE_SAFE.x * k}px`,
            border: "2px dashed rgba(255,255,255,0.7)",
          }}
        />
        <div style={{ ...label, left: WIDE_SAFE.x * k + 8, top: WIDE_SAFE.y * k + 8 }}>
          margen seguro 5%
        </div>
      </AbsoluteFill>
    );
  }

  const k = width / REEL.width;
  const px = (n: number) => n * k;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{ ...blocked, top: 0, left: 0, right: 0, height: px(REEL_SAFE.top), borderBottomWidth: 2 }}
      />
      <div
        style={{ ...blocked, bottom: 0, left: 0, right: 0, height: px(REEL_SAFE.bottom), borderTopWidth: 2 }}
      />
      <div
        style={{
          ...blocked,
          right: 0,
          top: height / 2,
          bottom: px(REEL_SAFE.bottom),
          width: px(REEL_SAFE.right),
          borderLeftWidth: 2,
        }}
      />
      {(
        [
          ["feed 4:5", REEL_CROPS.feed4x5],
          ["perfil 3:4", REEL_CROPS.grid3x4],
        ] as const
      ).map(([name, crop]) => (
        <div
          key={name}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: px(crop.top),
            height: px(crop.height),
            borderTop: "2px dashed rgba(255,255,255,0.75)",
            borderBottom: "2px dashed rgba(255,255,255,0.75)",
          }}
        >
          <span style={{ ...label, right: 8, top: 8 }}>{name}</span>
        </div>
      ))}
      <div style={{ ...label, left: 8, top: 8 }}>interfaz de Instagram</div>
      <div style={{ ...label, left: 8, bottom: 8 }}>pie de vídeo, audio y usuario</div>
    </AbsoluteFill>
  );
};
