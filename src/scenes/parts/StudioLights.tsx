"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { memo } from "react";
import type { SceneStyle } from "../../styles/types";

type Props = {
  lighting: SceneStyle["lighting"];
  /** Turns "hdri/studio.hdr" into a URL (differs between Next.js and Remotion). */
  resolveAsset: (path: string) => string;
};

/**
 * Image-based lighting.
 *
 * By default the environment is PROCEDURAL: a handful of light panels rendered
 * once into a cube map. No file to download, nothing to license, identical in
 * every render. If the style names an HDRI in /public/hdri, that file is used
 * instead.
 */
export const StudioLights = memo(function StudioLights({ lighting, resolveAsset }: Props) {
  if (lighting.hdri) {
    return (
      <Environment
        files={resolveAsset(`hdri/${lighting.hdri}`)}
        environmentIntensity={lighting.environmentIntensity}
      />
    );
  }

  return (
    <Environment
      resolution={256}
      frames={1}
      environmentIntensity={lighting.environmentIntensity}
    >
      <color attach="background" args={["#000000"]} />
      {lighting.lightformers.map((light, i) => (
        <Lightformer
          key={i}
          form={light.form}
          color={light.color}
          intensity={light.intensity}
          position={light.position}
          scale={light.scale}
          target={[0, 0, 0]}
        />
      ))}
    </Environment>
  );
});
