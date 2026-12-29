import { Fragment } from "react";

/** A code listing. Every occurrence of `highlight` is picked out in the accent colour. */
export function CodeBlock({
  title,
  code,
  highlight,
}: {
  title: string;
  code: string;
  highlight?: string;
}) {
  const parts = highlight ? code.split(highlight) : [code];

  return (
    <figure className="m-0 min-w-0 bg-coal">
      <figcaption className="border-b border-iron px-[1.4rem] py-3 font-mono text-xs text-bone">
        {title}
      </figcaption>
      {/* Scrollable region: reachable with the keyboard. */}
      <pre translate="no" className="mf-code" tabIndex={0}>
        <code>
          {parts.map((part, i) => (
            <Fragment key={i}>
              {part}
              {i < parts.length - 1 ? <mark>{highlight}</mark> : null}
            </Fragment>
          ))}
        </code>
      </pre>
    </figure>
  );
}
