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
  /** Longest caption, in characters. Longer phrases are split in balanced halves. */
  maxChars?: number;
};

const SENTENCE_END = /[.!?…]["»”)]*$/;
const CLAUSE_END = /[,;:]["»”)]*$/;

const charCount = (words: Caption[]) =>
  words.reduce((total, word) => total + word.text.trim().length, 0) + Math.max(0, words.length - 1);

/**
 * Groups the words into caption pages that follow the phrasing of the script:
 * a page never runs past a full stop, breaks at commas when the sentence is
 * long, and anything still too long is cut into pieces of similar length
 * (never leaving a lone "y" or "de" at the end of a line).
 */
export const paginateCaptions = (captions: Caption[], maxChars: number): Caption[][] => {
  // 1. Sentences, each one a list of clauses.
  const sentences: Caption[][][] = [];
  let sentence: Caption[][] = [];
  let clause: Caption[] = [];
  for (const caption of captions) {
    const text = caption.text.trim();
    if (!text) continue;
    clause.push(caption);
    const endsSentence = SENTENCE_END.test(text);
    if (endsSentence || CLAUSE_END.test(text)) {
      sentence.push(clause);
      clause = [];
    }
    if (endsSentence) {
      sentences.push(sentence);
      sentence = [];
    }
  }
  if (clause.length > 0) sentence.push(clause);
  if (sentence.length > 0) sentences.push(sentence);

  const pages: Caption[][] = [];
  for (const clauses of sentences) {
    // 2. Short neighbouring clauses share a page.
    const merged: Caption[][] = [];
    for (const next of clauses) {
      const last = merged[merged.length - 1];
      if (last && charCount(last) + 1 + charCount(next) <= maxChars) last.push(...next);
      else merged.push([...next]);
    }

    // 3. Whatever is still too long is cut into balanced pieces.
    for (const group of merged) {
      const pieces = Math.ceil(charCount(group) / maxChars);
      if (pieces <= 1) {
        pages.push(group);
        continue;
      }
      const target = charCount(group) / pieces;
      let page: Caption[] = [];
      let made = 0;
      for (const word of group) {
        const without = charCount(page);
        const withWord = charCount([...page, word]);
        const breakHere =
          page.length > 0 &&
          made < pieces - 1 &&
          Math.abs(withWord - target) > Math.abs(without - target);
        if (breakHere) {
          // Do not strand a tiny connecting word at the end of the line.
          const tail = page[page.length - 1];
          const carry = page.length > 1 && tail.text.trim().length <= 2 ? [page.pop() as Caption] : [];
          pages.push(page);
          made++;
          page = carry;
        }
        page.push(word);
      }
      if (page.length > 0) pages.push(page);
    }
  }
  return pages;
};

export const Captions: React.FC<Props> = ({
  captions,
  accent,
  color,
  outline,
  fontSize,
  style,
  maxChars = 22,
}) => {
  const pages = useMemo(
    () =>
      // Our own phrasing decides the pages; @remotion/captions turns each one
      // into timed tokens.
      paginateCaptions(captions, maxChars).flatMap(
        (page) =>
          createTikTokStyleCaptions({
            captions: page,
            combineTokensWithinMilliseconds: Number.MAX_SAFE_INTEGER,
          }).pages,
      ),
    [captions, maxChars],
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
