"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "../../lib/copy";
import type { Words } from "../words";

/**
 * The video on screen as an address: whoever opens it sees this title and
 * these colours, which travel inside the link. A phone offers its own ways of
 * sending it; a computer copies it.
 */
export function SendLink({
  words,
  title,
  href,
}: {
  words: Words["enlace"];
  title: string;
  /** Asked when it is needed: the address depends on where the page is. */
  href: () => string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [address, setAddress] = useState("");
  const timer = useRef<number | null>(null);
  const forget = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  useEffect(() => forget, [forget]);

  const send = useCallback(async () => {
    forget();
    const url = href();
    if ("share" in navigator && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Closed without sending it: that is an answer too.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    if (await copyText(url)) {
      setState("copied");
      timer.current = window.setTimeout(() => setState("idle"), 6000);
    } else {
      setAddress(url);
      setState("manual");
    }
  }, [forget, href, title]);

  return (
    <div className="mt-5">
      <button type="button" className="mf-link cursor-pointer" onClick={send}>
        {words.enviar}
      </button>
      <p role="status" className="m-0 mt-1 max-w-[34rem] text-sm leading-relaxed text-ash">
        {state === "copied" ? words.copiado : state === "manual" ? words.aMano : words.nota}
      </p>
      {state === "manual" ? (
        <input
          type="text"
          readOnly
          value={address}
          aria-label={words.direccion}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-2 block min-h-11 w-full border border-iron bg-coal px-3 font-mono text-sm text-bone"
        />
      ) : null}
    </div>
  );
}
