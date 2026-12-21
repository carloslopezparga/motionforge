import type { ComponentType } from "react";
import type { FormatId } from "../../../formats";

/**
 * The video component of each format, loaded on demand: three.js and the
 * scene are only downloaded for the format that is actually opened.
 *
 * These are the very components Remotion renders, so the live preview in
 * /galeria/<formato> is the video, not an imitation of it.
 */
// Each component has its own props; the player hands them over untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loader = () => Promise<{ default: ComponentType<any> }>;

export const PLAYERS: Record<FormatId, Loader> = {
  revelado: () =>
    import("../../../remotion/ObjectRevealVideo").then((module) => ({
      default: module.ObjectRevealVideo,
    })),
  producto: () =>
    import("../../../remotion/ProductoVideo").then((module) => ({
      default: module.ProductoVideo,
    })),
  datos: () =>
    import("../../../remotion/DatosVideo").then((module) => ({
      default: module.DatosVideo,
    })),
  explotada: () =>
    import("../../../remotion/ExplotadaVideo").then((module) => ({
      default: module.ExplotadaVideo,
    })),
  boceto: () =>
    import("../../../remotion/BocetoVideo").then((module) => ({
      default: module.BocetoVideo,
    })),
  maqueta: () =>
    import("../../../remotion/MaquetaVideo").then((module) => ({
      default: module.MaquetaVideo,
    })),
  pasos: () =>
    import("../../../remotion/PasosVideo").then((module) => ({
      default: module.PasosVideo,
    })),
};
