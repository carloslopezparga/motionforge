"use client";

import { Lightformer } from "@react-three/drei";
import { lazy, memo } from "react";
import { resolveLookColor } from "../../formats/palette";
import type { Look, Palette } from "../../formats/types";
import { LightBox } from "./LightBox";

const Hdri = lazy(() => import("./Hdri"));

type Props = {
  lighting: Look["lighting"];
  /** Light panels written as "@principal" / "@secundario" take these colours. */
  palette: Palette;
  /** Turns "hdri/studio.hdr" into a URL (differs between Next.js and Remotion). */
  resolveAsset: (path: string) => string;
};

/**
 * Image-based lighting.
 *
 * By default the environment is PROCEDURAL: a handful of light panels rendered
 * once into a cube map. No file to download, nothing to license, identical in
 * every render. If the look names an HDRI in /public/hdri, that file is used
 * instead.
 */
export const StudioLights = memo(function StudioLights({ lighting, palette, resolveAsset }: Props) {
  if (lighting.hdri) {
    return (
      <Hdri
        file={resolveAsset(`hdri/${lighting.hdri}`)}
        intensity={lighting.environmentIntensity}
      />
    );
  }

  return (
    <LightBox intensity={lighting.environmentIntensity}>
      <color attach="background" args={["#000000"]} />
      {lighting.lightformers.map((light, i) => (
        <Lightformer
          key={i}
          form={light.form}
          color={resolveLookColor(light.color, palette)}
          intensity={light.intensity}
          position={light.position}
          scale={light.scale}
          target={[0, 0, 0]}
        />
      ))}
    </LightBox>
  );
});
