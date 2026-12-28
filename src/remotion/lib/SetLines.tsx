import { useLayoutEffect, useRef, useState } from "react";
import { useDelayRender } from "remotion";
import { fontsReady } from "./fonts";

/**
 * A text that is broken into lines once, and keeps them.
 *
 * To draw a video inside a web page, Remotion asks the browser where each word
 * is, and it asks by cutting the text around the word. The cut undoes the
 * kerning between a letter and the comma after it, so the line grows by two or
 * three pixels; if it had just enough room, it wraps, and half of the words are
 * measured on one line and the other half on two. Safari drew "The café on the
 * … one step" that way.
 *
 * So the browser breaks the lines as it always does (`text-wrap: balance`
 * included), with the typeface already loaded, and then each one is written as
 * a line that cannot wrap.
 *
 * Whatever changes the lines (the text, the size, the box) goes in the `key`.
 */
export const SetLines: React.FC<{ children: string }> = ({ children: text }) => {
  const whole = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<readonly string[] | null>(null);
  const { delayRender, continueRender } = useDelayRender();

  useLayoutEffect(() => {
    if (lines) return;
    const handle = delayRender("Breaking a text into lines");
    let mounted = true;
    void fontsReady().then(() => {
      const node = whole.current?.firstChild;
      const found = mounted && node instanceof Text ? linesOf(node) : null;
      if (found) setLines(found);
      else continueRender(handle);
    });
    // Runs when the lines are on the page, too: that is when the frame can be taken.
    return () => {
      mounted = false;
      continueRender(handle);
    };
  }, [lines, delayRender, continueRender]);

  if (!lines) return <span ref={whole}>{text}</span>;

  return lines.map((line, index) => (
    <span key={index} style={{ display: "block", whiteSpace: "nowrap" }}>
      {index < lines.length - 1 ? `${line} ` : line}
    </span>
  ));
};

/** The lines of a text as the page shows them, or null if it is not showing it. */
const linesOf = (node: Text): string[] | null => {
  const { data } = node;
  const range = document.createRange();
  const lines: string[] = [];
  let start = 0;
  let top: number | null = null;

  for (let index = 0; index < data.length; index++) {
    if (/\s/.test(data[index])) continue;
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    const box = range.getBoundingClientRect();
    if (box.height === 0) continue;
    if (top !== null && box.top - top > box.height / 2) {
      lines.push(data.slice(start, index).trim());
      start = index;
      top = box.top;
    }
    top ??= box.top;
  }

  return top === null ? null : [...lines, data.slice(start).trim()];
};
