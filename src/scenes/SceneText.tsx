import type { CSSProperties, ReactNode } from "react";

/**
 * The text of a scene, as plain DOM (sharp, selectable, readable by search
 * engines and screen readers). Used by the website and by the videos.
 *
 * It only marks its parts with `data-mf` attributes; the timeline finds them
 * with `collectObjectRevealDom()` and animates them. Layout and sizes are the
 * caller's business — pass classes on the web, pixel styles in a video.
 *
 *   data-mf="kicker"    small line above the title
 *   data-mf="word"      one per title word, inside an overflow-hidden mask
 *   data-mf="subtitle"  paragraph under the title
 *   data-mf="extra"     put it on anything else that should arrive later
 */
type Props = {
  title: string;
  kicker?: string;
  subtitle?: ReactNode;
  /** Heading level. One <h1> per page; videos can use "div". */
  as?: "h1" | "h2" | "div";
  uppercase?: boolean;
  weight?: number;
  tracking?: string;
  className?: string;
  style?: CSSProperties;
  kickerClassName?: string;
  kickerStyle?: CSSProperties;
  titleClassName?: string;
  titleStyle?: CSSProperties;
  subtitleClassName?: string;
  subtitleStyle?: CSSProperties;
  /** Goes above the title (a counter, a badge). The caller marks and animates it. */
  lead?: ReactNode;
  children?: ReactNode;
};

export const SceneText: React.FC<Props> = ({
  title,
  kicker,
  subtitle,
  as: Heading = "h1",
  uppercase = false,
  weight = 800,
  tracking = "-0.01em",
  className,
  style,
  kickerClassName,
  kickerStyle,
  titleClassName,
  titleStyle,
  subtitleClassName,
  subtitleStyle,
  lead,
  children,
}) => {
  // A line break in the title ("\n") forces a new line; otherwise words wrap.
  const lines = title
    .split("\n")
    .map((line) => line.trim().split(/\s+/).filter(Boolean))
    .filter((words) => words.length > 0);

  return (
    <div className={className} style={style}>
      {kicker ? (
        <p data-mf="kicker" className={kickerClassName} style={kickerStyle}>
          {kicker}
        </p>
      ) : null}

      {lead}

      <Heading
        // Without a heading level (inside a video player) a name needs a role to hang from.
        role={Heading === "div" ? "group" : undefined}
        aria-label={title.replace(/\n/g, " ")}
        className={`mf-title ${titleClassName ?? ""}`}
        style={{
          fontWeight: weight,
          letterSpacing: tracking,
          textTransform: uppercase ? "uppercase" : undefined,
          ...titleStyle,
        }}
      >
        {lines.map((words, lineIndex) => (
          <span key={lineIndex} aria-hidden="true" className="mf-line">
            {words.map((word, wordIndex) => (
              <span key={wordIndex} className="mf-mask">
                <span data-mf="word" className="mf-word">
                  {word}
                </span>
              </span>
            ))}
          </span>
        ))}
      </Heading>

      {subtitle ? (
        <p
          data-mf="subtitle"
          className={subtitleClassName}
          style={subtitleStyle}
        >
          {subtitle}
        </p>
      ) : null}

      {children}
    </div>
  );
};
