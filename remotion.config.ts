// See all configuration options: https://remotion.dev/docs/config
// Each option also is available as a CLI flag: https://remotion.dev/docs/cli

// Note: When using the Node.JS APIs, the config file doesn't apply. Instead, pass options directly to the APIs

import { Config } from "@remotion/cli/config";
import type { GlRenderer } from "@remotion/renderer";
import { webpackOverride } from "./src/remotion/webpack-override.mjs";

Config.setEntryPoint("./src/remotion/index.ts");
Config.setRspack(true);
// Intermediate frames are always lossless: JPEG frames soften edges and band
// gradients before the video encoder even starts.
Config.setVideoImageFormat("png");
Config.setStillImageFormat("png");

// Three.js needs a real WebGL backend in the headless browser.
// https://www.remotion.dev/docs/three
// Without a graphics card (a cloud session, CI), MF_GL=swangle renders through
// SwiftShader, and MF_BROWSER can point at an installed Chrome. The scripts
// read the same variables (scripts/lib/cli.mjs).
Config.setChromiumOpenGlRenderer(
  (process.env.MF_GL as GlRenderer | undefined) ?? "angle",
);
if (process.env.MF_BROWSER) Config.setBrowserExecutable(process.env.MF_BROWSER);

// The first frame compiles every shader; give slow machines room for it.
Config.setDelayRenderTimeoutInMilliseconds(120000);

Config.overrideBundlerConfig(webpackOverride);
