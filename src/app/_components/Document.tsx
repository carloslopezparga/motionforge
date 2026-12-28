import type { ReactNode } from "react";
import type { Lang } from "../../i18n/lang";
import { display, mono, sans, uiDisplay, uiText } from "../fonts";

/**
 * What goes around every page. There is one per language, `app/(es)` and
 * `app/(en)`, so that `<html lang>` always says the language of the page.
 */
export function Document({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html
      lang={lang}
      className={`${display.variable} ${sans.variable} ${mono.variable} ${uiDisplay.variable} ${uiText.variable}`}
    >
      <body>
        {/* Without JavaScript nothing removes the "pending" state: show the text. */}
        <noscript>
          <style>{`[data-mf-pending] [data-mf]{visibility:visible!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
