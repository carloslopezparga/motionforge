"use client";

import dynamic from "next/dynamic";
import { Component, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../lib/utils";
import type { Skin } from "./Machine";
import type { BakedHead, Follow, MachineMeta } from "./types";
import type { Bench } from "./useBench";

/** three.js is only downloaded when there is something to draw with it. */
const Stage = dynamic(() => import("./Stage"), { ssr: false });

class StageBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const NOBODY: readonly Follow[] = [];

type Props = {
  bench: Bench;
  machine: MachineMeta;
  head: BakedHead;
  skin: Skin;
  /** What to keep the labels `data-mf-anchor="follow-<n>"` on. Must not change between renders. */
  follow?: readonly Follow[];
  className?: string;
  words: {
    /** What can be done with the scene, for a screen reader. */
    escena: string;
    alt: string;
    cargando: string;
  };
  onEscape?: () => void;
  /** What floats over the scene, pinned to its points. */
  overlay?: ReactNode;
  /** The controls, at the bottom. */
  children?: ReactNode;
};

/** The bench itself: the picture that waits, the live scene over it, and what floats on top. */
export function BenchStage({
  bench,
  machine,
  head,
  skin,
  follow = NOBODY,
  className,
  words,
  onEscape,
  overlay,
  children,
}: Props) {
  const { mode, live, ready, calm } = bench;
  const [noAvif, setNoAvif] = useState(false);
  const recorded = mode === "photo" && !calm && !noAvif;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && onEscape) {
      event.preventDefault();
      onEscape();
      return;
    }
    bench.onKeyDown(event);
  };

  return (
    <div ref={bench.stage} className={cn("mf-bench", className)} data-mode={mode}>
      <div
        ref={bench.hold}
        role="group"
        aria-label={live ? words.escena : words.alt}
        tabIndex={live ? 0 : undefined}
        className={cn(
          "mf-hold absolute inset-0",
          live && "cursor-grab touch-pan-y active:cursor-grabbing",
        )}
        {...(live ? bench.grip : {})}
        onKeyDown={live ? onKeyDown : undefined}
      >
        {/* The picture of the machine holds the place until the real one is there.
            Without 3D it stays, and it moves, unless the system asks for less motion: it is the loop,
            as Blender drew it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/taller/${machine.id}.${recorded ? "avif" : "webp"}`}
          alt={live ? "" : words.alt}
          width={960}
          height={480}
          fetchPriority="high"
          onError={() => setNoAvif(true)}
          className={cn(
            "absolute inset-x-0 top-1/2 mx-auto w-full max-w-4xl -translate-y-1/2 px-6 transition-opacity duration-500",
            recorded && "mf-loop",
          )}
          style={{ opacity: ready && live ? 0 : 1 }}
        />
        {live ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: ready ? 1 : 0 }}
          >
            <StageBoundary onError={bench.onError}>
              <Stage
                machine={machine}
                head={head}
                sharpness={bench.sharpness}
                skin={skin}
                follow={follow}
                clock={bench.clock}
                api={bench.api}
                labels={bench.labels}
                onReady={bench.onReady}
              />
            </StageBoundary>
          </div>
        ) : null}
      </div>

      <div className="mf-veil" aria-hidden="true" />

      {/* Whatever floats here is also said in words somewhere else: this is only for the pointer. */}
      <div
        ref={bench.labels}
        aria-hidden="true"
        {...bench.grip}
        className={cn(
          "pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300",
          ready ? "opacity-100" : "opacity-0",
        )}
      >
        {live ? overlay : null}
      </div>

      {children}
      <p role="status" className="sr-only">
        {live && !ready ? words.cargando : ""}
      </p>
    </div>
  );
}
