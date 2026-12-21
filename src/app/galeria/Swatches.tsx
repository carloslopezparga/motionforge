import type { Colors } from "../../formats";

/**
 * The three colours of a video, as three overlapping dots: main, second,
 * background. Decorative: the name next to it says what it is.
 */
export function Swatches({ colores, className = "" }: { colores: Colors; className?: string }) {
  const dots = [colores.colorPrincipal, colores.colorSecundario, colores.fondo];
  return (
    <span aria-hidden="true" className={`flex shrink-0 ${className}`}>
      {dots.map((color, i) => (
        <span
          key={i}
          className="size-5 rounded-full"
          style={{
            background: color,
            marginLeft: i === 0 ? 0 : "-0.4rem",
            boxShadow: "0 0 0 2px var(--color-soot), inset 0 0 0 1px rgb(242 237 230 / 0.18)",
          }}
        />
      ))}
    </span>
  );
}
