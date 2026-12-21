import type { GuionSegment } from "../../lib/plantillas";

/**
 * What the voice of a script says, one paragraph per sentence block, with its
 * [[marcas]] shown where they fall: a mark is the start of the next word.
 */
export function GuionText({
  guion,
  className = "",
}: {
  guion: GuionSegment[][];
  className?: string;
}) {
  return (
    <div className={`flex max-w-[34rem] flex-col gap-3 ${className}`}>
      {guion.map((block, i) => (
        <p key={i} className="m-0 text-lg leading-relaxed text-bone">
          {block.map((segment, j) =>
            "marca" in segment ? (
              <span
                key={j}
                className="mr-1.5 inline-block translate-y-[-0.1em] font-mono text-xs whitespace-nowrap text-ember"
              >
                [[{segment.marca}]]
              </span>
            ) : (
              <span key={j}>{segment.texto} </span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
