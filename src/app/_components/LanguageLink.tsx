"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * The same page in the other language, at the same place: what the address says after the path
 * (a template, a title and its colours, the part of a machine that is open) goes along.
 */
export function LanguageLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const [rest, setRest] = useState("");
  const keepPlace = () => setRest(window.location.search + window.location.hash);
  // Before the click, or the opening in another tab, reads the address.
  return <Link {...props} href={href + rest} onPointerDown={keepPlace} onFocus={keepPlace} onMouseEnter={keepPlace} />;
}
