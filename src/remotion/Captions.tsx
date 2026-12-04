import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { useGsapTimeline } from "@remotion/gsap";
import { useMemo } from "react";

/**
 * Word-by-word captions.
 *
 * This is pure DOM, so it uses the official `useGsapTimeline` hook from
 * @remotion/gsap: the timeline is built once from the word timings Whisper
 * measured, and Remotion seeks it on every frame. Each spoken word is an
 * entry point — it lights up exactly when the voice says it.
 *
 * All pages are always mounted (hidden) so the timeline never has to be
 * rebuilt while the video plays.
 */
type Props = {
  captions: Caption[];
  /** Colour of the word being spoken. */
  accent: string;
  color: string;
  /** Used as an outline behind the letters so they read over any picture. */
  outline: string;
  fontSize: number;
  style?: React.CSSProperties;
  /** Words closer together than this (ms) share a caption page. */
  groupWithinMs?: number;
};

export const Captions: React.FC<Props> = ({
  captions,
  accent,
  color,
  outline,
  fontSize,
  style,
  groupWithinMs = 1100,
}) => {
  const pages = useMemo(
    () =>
      createTikTokStyleCaptions({
        captions,
        combineTokensWithinMilliseconds: groupWithinMs,
      }).pages,
    [captions, groupWithinMs],
  );

  const scope = useGsapTimeline<HTMLDivElement>(
    ({ timeline, selector }) => {
      pages.forEach((page, p) => {
        const next = pages[p + 1];
        const start = page.startMs / 1000;
        const lastToken = page.tokens[page.tokens.length - 1];
        const naturalEnd = (lastToken ? lastToken.toMs : page.startMs) / 1000 + 0.45;
        const end = next ? Math.min(next.startMs / 1000, naturalEnd) : naturalEnd;

        const pageEl = selector(`[data-page="${p}"]`);
        timeline.set(pageEl, { autoAlpha: 1 }, start);
        timeline.set(pageEl, { autoAlpha: 0 }, Math.max(end, start + 0.05));

        page.tokens.forEach((token, t) => {
          const word = selector(`[data-page="${p}"] [data-token="${t}"]`);
          const at = token.fromMs / 1000;
          timeline.fromTo(
            word,
            { opacity: 0.4, y: fontSize * 0.14, color },
            { opacity: 1, y: 0, color: accent, duration: 0.14, ease: "power3.out" },
            at,
          );
          timeline.to(
            word,
            { color, duration: 0.18, ease: "power1.out" },
            Math.max(token.toMs / 1000, at + 0.14),
          );
        });
      });
    },
    { dependencies: [pages, accent, color, fontSize] },
  );

  return (
    <div ref={scope} style={{ position: "absolute", ...style }}>
      {pages.map((page, p) => (
        <div
          key={p}
          data-page={p}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: "0.26em",
            rowGap: "0.04em",
            visibility: "hidden",
            opacity: 0,
            fontFamily: "var(--font-mf-display), sans-serif",
            fontWeight: 800,
            fontSize,
            lineHeight: 1.04,
            textTransform: "uppercase",
            letterSpacing: "0.005em",
            color,
            WebkitTextStroke: `${Math.round(fontSize * 0.2)}px ${outline}`,
            paintOrder: "stroke fill",
          }}
        >
          {page.tokens.map((token, t) => (
            <span key={t} data-token={t} style={{ display: "inline-block" }}>
              {token.text.trim()}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};
