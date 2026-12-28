import type { GuionSegment } from "../lib/plantillas";

/**
 * What the voice of a script says, one paragraph per sentence block, with its
 * [[marcas]] shown where they fall: a mark is the start of the next word.
 * The scripts are in Spanish, on both sides of the site.
 */
export function GuionText({
  guion,
  className = "",
  current,
  onMark,
}: {
  guion: GuionSegment[][];
  className?: string;
  /** The mark the video is at. */
  current?: string | null;
  /** Makes the marks buttons. */
  onMark?: (marca: string) => void;
}) {
  return (
    <div lang="es" className={`flex max-w-[34rem] flex-col gap-3 ${className}`}>
      {guion.map((block, i) => (
        <p key={i} className="m-0 text-lg leading-relaxed text-bone">
          {block.map((segment, j) =>
            "marca" in segment ? (
              onMark ? (
                <button
                  key={j}
                  type="button"
                  aria-current={current === segment.marca ? "true" : undefined}
                  onClick={() => onMark(segment.marca)}
                  className="mf-mark ml-0 mr-1.5"
                >
                  [[{segment.marca}]]
                </button>
              ) : (
                <span
                  key={j}
                  className="mr-1.5 inline-block translate-y-[-0.1em] font-mono text-xs whitespace-nowrap text-ember"
                >
                  [[{segment.marca}]]
                </span>
              )
            ) : (
              <span key={j}>{segment.texto} </span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
