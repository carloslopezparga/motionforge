"use client";

import { Fragment, useId } from "react";
import type { Beats } from "../../timelines/pace";
import type { Words } from "../words";
import { asWritten, type Field, type Written } from "./fields";
import { FIELD } from "./Yours";

type Props = {
  words: Words;
  /** What has been written already. */
  written: Written;
  /** What the video shows now, for what nobody has touched. */
  shown: Record<string, unknown>;
  /** When the beats of the video fall. */
  beats: Beats;
  onChange: (part: Written) => void;
  /** Somebody is on a field: the video should rest where it is seen, at that second if there is one. */
  onText: (writing: boolean, at?: number) => void;
};

/** What each format lets you change of its own scene (fields.ts), as a form. */
export function FieldsForm({ fields, ...props }: Props & { fields: readonly Field[] }) {
  return fields.map((field) => <One key={field.name} field={field} {...props} />);
}

function One({ field, words, written, shown, beats, onChange, onText }: Props & { field: Field }) {
  const id = useId();
  const value = { ...asWritten(field, shown), ...(field.name in written ? written : {}) };
  const label = words.propios[field.name as keyof Words["propios"]];
  const resting = (at?: number) => ({ onFocus: () => onText(true, at), onBlur: () => onText(false) });

  if (field.kind === "switch") {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-bone">
        <input
          type="checkbox"
          checked={value[field.name] === true}
          className="size-5 cursor-pointer accent-ember"
          onChange={(event) => onChange({ [field.name]: event.target.checked })}
          {...resting()}
        />
        {label}
      </label>
    );
  }

  if (field.kind === "text" || field.kind === "choice") {
    const common = { id, value: String(value[field.name]), className: `${FIELD} min-h-11` };
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-sm text-bone">
          {label}
        </label>
        {field.kind === "text" ? (
          <input
            type="text"
            maxLength={field.room}
            {...common}
            onChange={(event) => onChange({ [field.name]: event.target.value })}
            {...resting(field.at?.(beats))}
          />
        ) : (
          <select {...common} onChange={(event) => onChange({ [field.name]: event.target.value })} {...resting()}>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {words.opciones[option as keyof Words["opciones"]]}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  }

  // A list: one row for each thing and, unless the template says which ones there are, as many as the scene takes.
  const lists = field.kind === "figures" ? [field.names, field.name] : [field.name];
  const columns = lists.map((name) => value[name] as string[]);
  const count = columns[0].length;
  const change = (edit: (column: string[], which: number) => string[]) =>
    onChange(Object.fromEntries(lists.map((name, which) => [name, edit(columns[which], which)])));
  const fixed = field.kind === "names" && field.fixed;
  const rows = words.filas[field.name as keyof Words["filas"]];

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 p-0 text-sm text-bone">{label}</legend>
      <ol className="m-0 grid list-none gap-2 p-0">
        {Array.from({ length: count }, (_, row) => (
          <li key={row} className="flex items-center gap-2">
            {lists.map((name, which) => {
              const isFigure = field.kind === "figures" && which === 1;
              return (
                <Fragment key={name}>
                  <input
                    type="text"
                    inputMode={isFigure ? "decimal" : undefined}
                    maxLength={isFigure ? 15 : field.room}
                    value={columns[which][row]}
                    aria-label={field.kind === "figures" && !isFigure ? words.nombreDe(row + 1) : rows.una(row + 1)}
                    className={`${FIELD} min-h-11 min-w-0 flex-1 ${isFigure ? "font-mono tabular-nums" : ""}`}
                    onChange={(event) =>
                      change((column, at) => (at === which ? column.with(row, event.target.value) : column))
                    }
                    {...resting(field.kind === "names" ? field.at(beats, row, count) : undefined)}
                  />
                </Fragment>
              );
            })}
            {fixed ? null : (
              <button
                type="button"
                aria-label={rows.quitar(row + 1)}
                disabled={count <= field.least}
                className="mf-tool min-w-11 shrink-0 text-lg"
                onClick={() => change((column) => column.toSpliced(row, 1))}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ol>
      {fixed ? null : (
        <button
          type="button"
          disabled={count >= field.most}
          className="mf-link mt-1 cursor-pointer text-sm disabled:cursor-default disabled:text-ash disabled:no-underline"
          onClick={() =>
            change((column, which) => [...column, field.kind === "figures" && which === 1 ? column.at(-1)! : ""])
          }
        >
          {rows.otra}
        </button>
      )}
    </fieldset>
  );
}
