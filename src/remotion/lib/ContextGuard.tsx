import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { useDelayRender, useRemotionEnvironment } from "remotion";

/**
 * The words the render scripts look for (scripts/lib/cli.mjs, CONTEXT_LOST):
 * keep the two in step.
 */
const MESSAGE =
  "MotionForge: WebGL context lost. The graphics card dropped it (usually out of memory): render again, with fewer tabs at once if it repeats (--concurrency).";

/**
 * Stops a render the moment the graphics card drops the WebGL context.
 *
 * Without it the render carries on to the end, every frame comes out as the
 * texts over an empty picture and nothing reports a failure. Seen once with
 * six browser tabs drawing a heavy scene at final size at the same time.
 *
 * Rendering only: on the web a lost context is the browser's to restore.
 */
export const ContextGuard = (): null => {
  const gl = useThree((state) => state.gl);
  // From the hooks, which also know about a render made in the browser itself.
  const { isRendering } = useRemotionEnvironment();
  const { cancelRender } = useDelayRender();

  useLayoutEffect(() => {
    if (!isRendering) return;
    const fail = () => cancelRender(new Error(MESSAGE));
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", fail);
    if (gl.getContext().isContextLost()) fail();
    return () => canvas.removeEventListener("webglcontextlost", fail);
  }, [gl, isRendering, cancelRender]);

  return null;
};
