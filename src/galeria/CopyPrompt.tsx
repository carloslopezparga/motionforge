"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Lang } from "../i18n/lang";
import { WORDS } from "./words";

/**
 * Copies through a selected, off-screen textarea. It still works in places
 * where the page is not allowed to use the async clipboard (embedded browsers).
 */
const copyBySelection = (text: string): boolean => {
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let done = false;
  try {
    done = document.execCommand("copy");
  } catch {
    done = false;
  }
  area.remove();
  return done;
};

/**
 * «Usar este formato»: copies a ready-made request for Claude Code.
 * The result is announced to screen readers and shown on the button itself.
 * When the browser refuses to copy, the request opens in a dialog, selected,
 * so it can be copied by hand.
 */
export function CopyPrompt({
  prompt,
  lang,
  label = WORDS[lang].usarFormato,
  className = "mf-button",
}: {
  prompt: string;
  lang: Lang;
  label?: string;
  className?: string;
}) {
  const words = WORDS[lang];
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const timer = useRef<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    if (timer.current !== null) window.clearTimeout(timer.current);

    let done = false;
    try {
      await navigator.clipboard.writeText(prompt);
      done = true;
    } catch {
      done = copyBySelection(prompt);
    }

    if (done) {
      setState("copied");
      timer.current = window.setTimeout(() => setState("idle"), 2600);
      return;
    }

    setState("manual");
    dialog.current?.showModal();
    text.current?.focus();
    text.current?.select();
  }, [prompt]);

  return (
    <>
      <button type="button" className={`${className} cursor-pointer`} onClick={copy}>
        {state === "copied" ? words.copiado : label}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? words.copiadoAviso : ""}
      </span>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setState("idle")}
        className="m-auto w-[min(40rem,calc(100vw-2rem))] border border-iron bg-coal p-6 text-bone backdrop:bg-soot/80"
      >
        <h2 id={titleId} className="m-0 font-display text-3xl leading-none font-bold uppercase">
          {words.manualTitulo}
        </h2>
        <p className="m-0 mt-3 leading-relaxed text-ash">
          {words.manualAntes} <kbd className="font-mono text-bone">Ctrl+C</kbd> (
          <kbd className="font-mono text-bone">⌘C</kbd> {words.manualDespues}
        </p>
        <textarea
          ref={text}
          readOnly
          value={prompt}
          rows={9}
          aria-label={words.mensaje}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-4 block w-full resize-none border border-iron bg-soot p-3 font-mono text-sm leading-relaxed text-bone"
        />
        <form method="dialog" className="mt-5">
          <button type="submit" className="mf-button cursor-pointer">
            {words.cerrar}
          </button>
        </form>
      </dialog>
    </>
  );
}
