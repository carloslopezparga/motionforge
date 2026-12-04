"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * «Usar este formato»: copies a ready-made request for Claude Code.
 * The result is announced to screen readers and shown on the button itself.
 */
export function CopyPrompt({
  prompt,
  label = "Usar este formato",
  className = "mf-button",
}: {
  prompt: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setState("copied");
    } catch {
      setState("failed");
    }
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2600);
  }, [prompt]);

  return (
    <>
      <button type="button" className={`${className} cursor-pointer`} onClick={copy}>
        {state === "copied" ? "Prompt copiado" : state === "failed" ? "No se pudo copiar" : label}
      </button>
      <span role="status" className="sr-only">
        {state === "copied"
          ? "Prompt copiado. Pégalo en Claude Code."
          : state === "failed"
            ? "El navegador no dejó copiar. Abre el formato y copia el texto a mano."
            : ""}
      </span>
    </>
  );
}
