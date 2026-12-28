"use client";

import { Environment } from "@react-three/drei";

/** The light of an equirectangular file. In its own file, so that only the look that names one downloads its readers. */
export default function Hdri({ file, intensity }: { file: string; intensity: number }) {
  return <Environment files={file} environmentIntensity={intensity} />;
}
