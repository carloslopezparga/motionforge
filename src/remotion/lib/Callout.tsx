import type { CSSProperties } from "react";
import { SetLines } from "./SetLines";

/**
 * A fine label with a leader line: a dot on the thing it talks about, a thin
 * line out of it and a short text at the end. Plain DOM and SVG, pinned to a
 * point of the 3D scene by an <Anchor> with the same name.
 *
 * It only marks its parts; `addCallout` (src/timelines/shared.ts) animates
 * them: the dot lands, the line is drawn, the text follows.
 */
type Props = {
  /** Matches the scene's <Anchor name>. */
  anchor: string;
  /** The line of the label. Keep it short: it is read in a second. */
  text: string;
  /** A second, smaller line under it. */
  detail?: string;
  /** Which way the label leaves the point: -1 to the left, 1 to the right. */
  side: -1 | 1;
  color: string;
  /** Colour of the dot and the first line of text. */
  accent: string;
  /** Colour behind the text: a soft halo keeps it readable over the picture. */
  backdrop: string;
  /** Layout numbers are for a 1080 px frame; this scales them. */
  k: number;
  /** How far the line travels sideways before the text, in px of a 1080 px frame. */
  reach?: number;
  /** How far it climbs. */
  climb?: number;
  /** Room the text may take, in px of a 1080 px frame. */
  width?: number;
};

const PIN: CSSProperties = { position: "absolute", left: 0, top: 0, width: 0, height: 0 };

export const Callout: React.FC<Props> = ({
  anchor,
  text,
  detail,
  side,
  color,
  accent,
  backdrop,
  k,
  reach = 150,
  climb = 64,
  width = 420,
}) => {
  const run = reach * k;
  const up = climb * k;
  const slant = Math.min(run * 0.45, up);
  const stroke = Math.max(1, 1.6 * k);
  const dot = 5 * k;
  // The drawing box: from the point to the end of the line.
  const box = { width: run + dot * 2, height: up + dot * 2 };
  // In the box's own coordinates the point is at a bottom corner.
  const x = (along: number) => (side < 0 ? box.width - dot - along : dot + along);
  const path = `M ${x(0)} ${box.height - dot} L ${x(slant)} ${dot} L ${x(run)} ${dot}`;
  const halo = `0 0 ${10 * k}px ${backdrop}, 0 0 ${3 * k}px ${backdrop}`;

  return (
    <div data-mf-anchor={anchor} style={PIN}>
      <div data-mf="callout" style={{ position: "absolute", left: 0, top: 0 }}>
        <svg
          width={box.width}
          height={box.height}
          viewBox={`0 0 ${box.width} ${box.height}`}
          style={{
            position: "absolute",
            left: side < 0 ? -(box.width - dot) : -dot,
            top: -(box.height - dot),
            overflow: "visible",
          }}
        >
          <path
            data-mf="callout-line"
            d={path}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={1}
            strokeDashoffset={0}
            opacity={0.85}
          />
          <circle data-mf="callout-dot" cx={x(0)} cy={box.height - dot} r={dot * 0.8} fill={accent} />
        </svg>
        <div
          style={{
            position: "absolute",
            top: -up,
            ...(side < 0 ? { right: run + 12 * k } : { left: run + 12 * k }),
            width: width * k,
            transform: "translateY(-0.62em)",
            fontFamily: "var(--font-mf-mono), monospace",
            fontSize: 25 * k,
            lineHeight: 1.2,
            textAlign: side < 0 ? "right" : "left",
            textShadow: halo,
          }}
        >
          <div
            data-mf="callout-text"
            style={{
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color,
            }}
          >
            <SetLines key={`${width * k} ${text}`}>{text}</SetLines>
          </div>
          {detail ? (
            <div
              data-mf="callout-text"
              style={{
                marginTop: 6 * k,
                fontFamily: "var(--font-mf-sans), sans-serif",
                fontSize: 21 * k,
                color,
                opacity: 0.72,
              }}
            >
              <SetLines key={`${width * k} ${detail}`}>{detail}</SetLines>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
