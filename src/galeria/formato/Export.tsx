"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormatId } from "../../formats";
import type { Lang } from "../../i18n/lang";
import { FPS, SILENT_SECONDS } from "../../remotion/schema";
import { WORDS } from "../words";
import { PLAYERS } from "./players";

/** What each browser can write, from what every app opens to what is left. */
const KINDS = [
  { container: "mp4", videoCodec: "h264", ending: "mp4" },
  { container: "webm", videoCodec: "vp9", ending: "webm" },
  { container: "webm", videoCodec: "vp8", ending: "webm" },
] as const;

/** The same as a draft of `npm run reel`. */
const BITS_PER_SECOND = 12_000_000;

type State =
  | { step: "idle" }
  | { step: "drawing"; done: number }
  | { step: "ready"; url: string; name: string; size: string }
  | { step: "unable" }
  | { step: "failed" };

const save = (url: string, name: string) => {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
};

/**
 * The video on screen as a file, made by the visitor's own browser: the same
 * component is drawn frame by frame at full size and encoded there. Nothing is
 * uploaded. The renderer is only downloaded when somebody asks for a video.
 */
export function Export({
  lang,
  formatId,
  name,
  width,
  height,
  inputProps,
  onStart,
  onEnd,
}: {
  lang: Lang;
  formatId: FormatId;
  /** Of the file, without its ending. */
  name: string;
  width: number;
  height: number;
  inputProps: Record<string, unknown>;
  /** The live video should rest meanwhile: both use the same graphics card. */
  onStart: () => void;
  onEnd: () => void;
}) {
  const words = WORDS[lang].archivo;
  const [state, setState] = useState<State>({ step: "idle" });
  const running = useRef<AbortController | null>(null);

  // A file is for the video it was made from: change something and it is gone.
  const key = JSON.stringify([inputProps, width, height]);
  useEffect(() => {
    setState((now) => (now.step === "drawing" ? now : { step: "idle" }));
  }, [key]);

  // Leaving the page stops it.
  useEffect(() => () => running.current?.abort(), []);

  const url = state.step === "ready" ? state.url : null;
  useEffect(() => (url ? () => URL.revokeObjectURL(url) : undefined), [url]);

  const start = useCallback(async () => {
    const abort = new AbortController();
    running.current = abort;
    onStart();
    setState({ step: "drawing", done: 0 });
    try {
      const [{ canRenderMediaOnWeb, renderMediaOnWeb }, { default: component }] = await Promise.all([
        import("@remotion/web-renderer"),
        PLAYERS[formatId](),
      ]);
      let kind: (typeof KINDS)[number] | null = null;
      for (const { container, videoCodec, ending } of KINDS) {
        const { canRender } = await canRenderMediaOnWeb({
          container,
          videoCodec,
          width,
          height,
          videoBitrate: BITS_PER_SECOND,
          muted: true,
        });
        if (canRender) {
          kind = { container, videoCodec, ending } as (typeof KINDS)[number];
          break;
        }
      }
      if (!kind) {
        setState({ step: "unable" });
        return;
      }
      const { getBlob } = await renderMediaOnWeb({
        composition: { id: formatId, component, width, height, fps: FPS, durationInFrames: SILENT_SECONDS * FPS },
        inputProps,
        container: kind.container,
        videoCodec: kind.videoCodec,
        videoBitrate: BITS_PER_SECOND,
        muted: true,
        outputTarget: "arraybuffer",
        // The first frame compiles every shader; give slow machines room for it.
        delayRenderTimeoutInMilliseconds: 120_000,
        signal: abort.signal,
        onProgress: ({ progress }) => {
          if (!abort.signal.aborted) setState({ step: "drawing", done: progress });
        },
        // Remotion is free for individuals and teams of up to three: with more, put your own key.
        licenseKey: "free-license",
        logLevel: "warn",
      });
      const blob = await getBlob();
      const file = `${name}.${kind.ending}`;
      const megabytes = (blob.size / 1e6).toLocaleString(lang, { maximumFractionDigits: 1 });
      const made = URL.createObjectURL(blob);
      setState({ step: "ready", url: made, name: file, size: `${megabytes} MB` });
      save(made, file);
    } catch (error) {
      if (abort.signal.aborted) setState({ step: "idle" });
      else {
        console.error(error);
        setState({ step: "failed" });
      }
    } finally {
      running.current = null;
      onEnd();
    }
  }, [formatId, height, inputProps, lang, name, onEnd, onStart, width]);

  const percent = state.step === "drawing" ? Math.round(state.done * 100) : 0;
  return (
    <div className="mt-5 border-t border-iron pt-5">
      {state.step === "drawing" ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <progress
            value={state.done}
            max={1}
            aria-label={words.dibujando}
            className="mf-progress min-w-40 flex-1"
          />
          <span aria-hidden="true" className="min-w-12 text-right font-mono text-sm text-bone tabular-nums">
            {`${percent} %`}
          </span>
          <button type="button" className="mf-link cursor-pointer" onClick={() => running.current?.abort()}>
            {words.cancelar}
          </button>
        </div>
      ) : (
        <button type="button" className="mf-button" onClick={start}>
          {words.descargar}
        </button>
      )}
      <p role="status" className="m-0 mt-2 max-w-[34rem] text-sm leading-relaxed text-ash">
        {state.step === "ready" ? (
          <>
            <span>{`${words.listo(state.name, state.size)} `}</span>
            <button
              type="button"
              className="cursor-pointer text-bone underline underline-offset-4"
              onClick={() => save(state.url, state.name)}
            >
              {words.otraVez}
            </button>
          </>
        ) : state.step === "unable" ? (
          words.noPuede
        ) : state.step === "failed" ? (
          words.fallo
        ) : state.step === "drawing" ? (
          words.espera
        ) : (
          words.nota(`${width} × ${height}`, SILENT_SECONDS)
        )}
      </p>
    </div>
  );
}
