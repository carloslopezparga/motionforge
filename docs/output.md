# Output

What the videos are made of, how the page stays quick, and a second kind of output: loops for a README.

## The videos

Final quality is the default; there is nothing to switch on.

- Every frame is drawn at **twice the size** (2160×3840) and saved as **PNG**. The WebGL canvas really draws at that size (its pixel ratio follows the render scale), with 8× MSAA in the effect composer.
- Two files are encoded from those same frames with ffmpeg:
  - a **master**, `out/<script>-master.mp4`: 2160×3840, H.264 High at 100 Mbit/s, or ProRes 422 HQ with `--master=prores`;
  - a **delivery** file, `out/<script>-instagram.mp4`: 1080×1920, reduced with Lanczos, H.264 High at 20 Mbit/s.
- Triangular dithering right before the 8-bit conversion removes the banding of vignettes and halos. The grain is subtle and sized to survive the reduction.
- Final renders get real **motion blur**, on formats whose look asks for it: every frame is the average of several moments of the timeline.
- `--borrador`, in `stills` and `reel`, draws at 1080 px for quick checks.
- No graphics card (a cloud machine, CI)? `MF_GL=swangle` draws through SwiftShader: slower, same pixels. `MF_BROWSER=/path/to/chrome` uses an installed Chrome instead of downloading one.

The check of sharpness before and after, and how to repeat it, is in [`calidad.md`](../.claude/skills/motion-3d/calidad.md) (in Spanish).

## The page

- The canvas (three.js and friends) is loaded with `next/dynamic` after the text can be used; the headline never waits more than 3.5 s for it.
- `PerformanceMonitor` steps the quality down (`high → medium → low`) and `AdaptiveDpr` lowers the pixel ratio. Off screen, nothing is drawn.
- Slow phones and browsers without WebGL 2 get an MP4 of the same timeline. With `prefers-reduced-motion` or data saver on, a poster.
- So does a computer without a graphics card (a remote desktop, for instance): it draws a few frames a second with its processor, and the page would answer to nothing. The home page changes in four seconds, and the page of a format in ten, with a button to draw it there all the same: then it moves only when it is asked to. With your own title in it, it stays and stands still.
- `?modo=3d|video|poster` forces one of the three, and `?t=2.5` freezes the timeline.
- The browser's translator changes every text for an element of its own, and React goes on writing in the one that is no longer there. So a text that changes has an element to itself, in one piece: `` {`${done} of ${all}`} `` and not `{done} of {all}`. What must not be translated (code, the visitor's own title) says `translate="no"`.
- In the gallery the 3D is drawn once for each frame of the video, and not at all while the video is stopped: nothing moves outside the timeline, so nothing else can change the picture. Out of sight, the video waits.

## Loops for a GitHub profile

`src/remotion/perfil/` holds **seamless loops** for a README, built from the same engine. They animated [github.com/carloslopezparga](https://github.com/carloslopezparga) in its first 3D version; its current scenes are [made with Blender](https://github.com/carloslopezparga/carloslopezparga/tree/main/scripts/blender).

```bash
# every loop, dark and light
npm run perfil

# only some
npm run perfil -- hero quant

# 1.5 s of each format
npm run perfil -- reel
```

They land in `out/perfil/` as PNG frames, ready to be packed as an animated WebP or AVIF. The last command is for a showreel.

- **One set, two themes** (`src/scenes/perfil/Stage.tsx`, `PERFIL_THEMES` in `src/perfil/look.ts`): a night-blue room with a polished black floor for GitHub's dark theme, and a white studio, with nothing that glows brighter than white, for the light one. Each card brings its own subject (`src/scenes/perfil/subjects/`), its own two colours and, where they would wash out on white, a darker pair.
- **The last frame leads back into the first.** Everything that moves is drawn from a clock that the timeline runs from 0 to the length of the loop, and that the scene reads modulo that length (`src/timelines/perfil.ts`).
- **The camera ends where it started:** it sways, tilts and pushes in slowly, there and back. The grain stays still, because an animated WebP has no motion compensation and moving noise would only add weight.
- **Labels pinned to the 3D are DOM.** Draw with one tab (`--concurrency=1`, as the script does) or they can land in the wrong place.

---

<sub><a href="../README.md">MotionForge</a> · <a href="commands.md">Commands</a> · <a href="formats.md">Formats</a> · <a href="voice.md">Voice</a> · <a href="workshop.md">Workshop</a></sub>
