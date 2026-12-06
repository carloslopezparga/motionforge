"use client";

import { useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace } from "three";

/**
 * Artwork painted by code (a product label, a phone screen) and used as a
 * texture. Everything here is synchronous and deterministic: the same props
 * paint the same pixels on every machine and on every frame.
 */

/** A font of the project as the 2D canvas wants it: `"MF Display", sans-serif`. */
export const canvasFont = (variable: `--font-mf-${string}`, fallback: string): string => {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.body).getPropertyValue(variable).trim();
  return value ? `${value}, ${fallback}` : fallback;
};

const pending = new Map<string, Promise<void>>();

const waitForFont = (spec: string): Promise<void> => {
  let promise = pending.get(spec);
  if (!promise) {
    promise = (async () => {
      if (typeof document === "undefined" || !document.fonts) return;
      // The font may not even be registered yet (Remotion adds its faces once
      // they have downloaded), so an empty answer means "ask again".
      for (let attempt = 0; attempt < 100; attempt++) {
        const faces = await document.fonts.load(spec).catch(() => []);
        if (faces.length > 0) return;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
    })();
    pending.set(spec, promise);
  }
  return promise;
};

/**
 * Suspends until the given fonts can be drawn on a canvas. A canvas does not
 * wait for web fonts: without this, the first frames would be painted with
 * the fallback face. Inside <ThreeCanvas>, a suspended scene delays the render.
 *
 *   useCanvasFonts([`800 64px ${canvasFont("--font-mf-display", "sans-serif")}`]);
 */
export const useCanvasFonts = (specs: readonly string[]): void => {
  for (const spec of specs) use(waitForFont(spec));
};

const images = new Map<string, Promise<HTMLImageElement | null>>();

const loadImage = (url: string): Promise<HTMLImageElement | null> => {
  let promise = images.get(url);
  if (!promise) {
    promise = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => {
        console.warn(`MotionForge: no se pudo cargar la imagen ${url}`);
        resolve(null);
      };
      image.src = url;
    });
    images.set(url, promise);
  }
  return promise;
};

/**
 * Suspends until an image (a logo, a screenshot) can be drawn on a canvas.
 * `null` in, `null` out; a file that fails to load also gives `null`.
 */
export const useCanvasImage = (url: string | null): HTMLImageElement | null =>
  url ? use(loadImage(url)) : null;

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

/**
 * A texture painted with the 2D canvas API. It is repainted (as a new
 * texture) only when `deps` change.
 */
export const useCanvasTexture = (
  width: number,
  height: number,
  paint: Paint,
  deps: readonly unknown[],
  /** "data" for masks (alpha maps): the values are used as painted. */
  kind: "color" | "data" = "color",
): CanvasTexture => {
  const gl = useThree((state) => state.gl);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) paint(context, width, height);

    const created = new CanvasTexture(canvas);
    created.colorSpace = kind === "data" ? NoColorSpace : SRGBColorSpace;
    // Labels are seen at grazing angles (the side of a can): keep them sharp.
    created.anisotropy = gl.capabilities.getMaxAnisotropy();
    created.minFilter = LinearMipmapLinearFilter;
    created.generateMipmaps = true;
    created.needsUpdate = true;
    return created;
    // `paint` is left out on purpose: the caller lists what the artwork
    // depends on in `deps`.
  }, [gl, width, height, kind, ...deps]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
};

/** A soft round spot, white in the middle: the mask of shadows and glows. */
export const paintSpot: Paint = (context, width, height) => {
  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);
  const spot = context.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    width / 2,
  );
  spot.addColorStop(0, "#ffffff");
  spot.addColorStop(0.35, "#b4b4b4");
  spot.addColorStop(0.7, "#383838");
  spot.addColorStop(1, "#000000");
  context.fillStyle = spot;
  context.fillRect(0, 0, width, height);
};
