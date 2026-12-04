// See all configuration options: https://remotion.dev/docs/config
// Each option also is available as a CLI flag: https://remotion.dev/docs/cli

// Note: When using the Node.JS APIs, the config file doesn't apply. Instead, pass options directly to the APIs

import { Config } from "@remotion/cli/config";
import { webpackOverride } from "./src/remotion/webpack-override.mjs";

Config.setEntryPoint("./src/remotion/index.ts");
Config.setRspack(true);
Config.setVideoImageFormat("jpeg");

// Three.js needs a real WebGL backend in the headless browser.
// https://www.remotion.dev/docs/three
Config.setChromiumOpenGlRenderer("angle");

// The first frame compiles every shader; give slow machines room for it.
Config.setDelayRenderTimeoutInMilliseconds(120000);

Config.overrideBundlerConfig(webpackOverride);
