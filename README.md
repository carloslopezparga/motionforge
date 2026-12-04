# MotionForge

A reusable template for **3D motion graphics that run on the web and render to
video from the same animation code**.

Every scene is a React Three Fiber component plus one function that builds its
GSAP timeline. A Next.js page plays that timeline live (on its own or scrubbed
by scroll); Remotion seeks the very same timeline frame by frame to render a
1080×1920 reel or a 16:9 video. Animate once, ship twice.

- **Web:** Next.js (App Router) · three.js · React Three Fiber · drei · postprocessing · GSAP + ScrollTrigger · leva
- **Video:** Remotion · `@remotion/three` · `@remotion/gsap` · `@remotion/captions`
- **Voice:** Qwen3-TTS on Modal (voice design → reference clip → voice clone) · Whisper.cpp for word timings
- **Agent-ready:** ships a Claude Code skill (`.claude/skills/motion-3d`) with the architecture rules, the workflow and a quality checklist, next to the official Remotion skills

> The website copy, the scripts (`guiones/`) and the project skill are written
> in Spanish; code and comments are in English.

## Quick start

Requirements: Node 20+, ffmpeg in your `PATH`. Voice also needs Python 3.10+
and a [Modal](https://modal.com) account.

```bash
npm install
npm run dev        # website           → http://localhost:3000
npm run studio     # Remotion Studio   → edit the reel's title, style, colour
npm run reel       # render the example reel → out/demo-forja.mp4
```

## How it works

```
src/scenes/ObjectReveal.tsx        the scene: draws its final pose, never moves
src/timelines/objectReveal.ts      buildObjectReveal(tl, refs, options): all the motion
                │
                ├── web    src/app/_components/SceneStage.tsx
                │          useGSAP(() => buildObjectReveal(gsap.timeline(), refs, …))
                │
                └── video  src/remotion/ObjectRevealVideo.tsx
                           <ThreeCanvas><FrameTimeline build={…}>…  →  tl.totalTime(frame / fps)
```

The rules that keep both outputs identical:

1. **A scene = a declarative R3F component + a `buildX(tl, refs)` function.**
   The builder only adds tweens to the timeline it is given.
2. **Nothing is animated in `useFrame`.** The only exceptions are web-only
   extras that can be switched off (pointer parallax).
3. **GSAP is the only animation engine.**
4. **Deterministic:** no `Math.random`, no clocks, no side effects. The state
   at time *T* depends on *T* alone, so Remotion can render frames in any order.
5. **Beats are labels** (`forma`, `titulo`, `cierre`), so a voice-over can move them.

Two details worth knowing if you build your own scenes:

- `@remotion/gsap`'s `useGsapTimeline` only accepts DOM/SVG targets. Scenes
  that tween three.js objects use the small `useFrameTimeline` hook in
  `src/remotion/lib/` (same contract); the official hook drives the captions.
- The stock `<EffectComposer>` from `@react-three/postprocessing` is assembled
  over several React commits, so the single frame Remotion draws comes out
  black. `src/scenes/parts/SyncComposer.tsx` builds the same effect chain
  synchronously. Use `<PostFX>` / `<SyncComposer>` instead.

## Project structure

```
src/scenes/       R3F scenes (+ parts/: post-processing, lights, grain)
src/timelines/    one GSAP timeline builder per scene, shared by web and video
src/styles/       visual styles as data: forja, estudio, pulso
src/app/          website: / (hero) and /galeria (styles, live preview, tuner)
src/remotion/     compositions: Reel, Showcase, web fallbacks
guiones/          scripts (.md with front matter and [[cue]] marks)
voz/              Modal app (Qwen3-TTS) and narrator reference clips
public/audio/     <script>.wav and <script>.json (word timings + cues)
public/models/    3D models (empty: the example scene is procedural)
public/hdri/      environment maps (empty: lighting is procedural)
references/       your visual references (not committed)
scripts/          the commands below
```

## Commands

| Command                              | What it does                                                        |
| ------------------------------------ | ------------------------------------------------------------------- |
| `npm run dev`                        | Website with hot reload                                             |
| `npm run studio`                     | Remotion Studio                                                     |
| `npm run stills -- Reel`             | Renders 4 key frames to `out/stills/` for review                    |
| `npm run reel -- demo`               | Renders `guiones/demo.md` to `out/demo-forja.mp4` (1080×1920, 30 fps) |
| `npm run reel -- demo --formato=16:9`| Same scene, 1920×1080                                               |
| `npm run voz -- demo`                | Script → voice (Modal) → word timings (Whisper)                     |
| `npm run voz -- demo --prueba`       | Same with Windows' built-in voice, to test without Modal            |
| `npm run voz -- demo --audio=x.mp3`  | Uses a narration made elsewhere (another TTS, a recording)          |
| `… --audio=x.mp3 --ritmo=0.85`       | Same, played 15% slower at the same pitch (0.7–1.3)                 |
| `npm run voz:voces`                  | Creates the three narrators' reference clips                        |
| `npm run subtitulos -- demo`         | Re-runs Whisper only                                                |
| `npm run styles:thumbs`              | Style thumbnails for `/galeria` and the skill                       |
| `npm run web:fallback`               | MP4 + poster served to slow devices instead of the live canvas      |
| `npm run optimize:model -- file.glb` | gltfpack (compress) + gltfjsx (typed component)                     |
| `npm run typecheck` · `npm run lint` | Checks                                                              |

## The reel template

`Reel` (9:16) and `Showcase` (16:9) share one component and one zod schema, so
everything is editable from the Remotion Studio sidebar:

| Prop             | Meaning                                                    |
| ---------------- | ---------------------------------------------------------- |
| `titulo`         | Headline (`\n` forces a line break)                         |
| `subtitulo`      | Line under the headline                                     |
| `guion`          | Script name: loads `public/audio/<guion>.wav` and `.json`   |
| `narrador`       | `epico`, `cercano` or `energico`                            |
| `estilo`         | `forja`, `estudio` or `pulso`                               |
| `colorPrincipal` | Optional accent colour override                             |
| `guias`          | Draws Instagram's safe zones (review only)                  |

The 9:16 layout keeps text and subject inside Instagram's safe area (250 px
top, 440 px bottom, 64 px left, 150 px right in the lower half). With a voice
track the video lasts as long as the narration and the timeline's beats land
on the words marked in the script.

## Voice

Voice generation runs [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) on a
Modal GPU. A new Modal account (Starter plan) starts with $1 of free credit;
adding a payment method unlocks the plan's $30 of free compute per month. A
full reel costs a few cents.

```bash
npm run voz:setup     # installs the Modal client into .venv (once)
npm run voz:login     # opens modal.com: sign in, then press "Authorize" on "Create token" (once)
npm run voz:voces     # VoiceDesign → voz/voces/<narrator>/referencia.wav + .txt (once)
npm run voz -- demo   # clones the narrator's voice over guiones/demo.md
```

1. **VoiceDesign** turns the description in `voz/narradores.json` into a short
   reference clip per narrator (European Spanish: epic and deep, friendly,
   energetic).
2. **Base (voice clone)** reads any script in that voice.
3. **Whisper.cpp** (`@remotion/install-whisper-cpp`) measures when each word
   is spoken. The captions use the words *you wrote*, on Whisper's clock, and
   each `[[cue]]` in the script becomes a timeline label. Whisper drifts by a
   few tenths of a second around pauses, so the pauses are measured from the
   audio itself and every word next to one is pinned to it; inside a phrase,
   each word keeps at least the time its letters need.

**Bring your own narration.** Qwen3-TTS is free to run and fine for drafts,
but commercial voices (ElevenLabs and the like) still sound more natural,
above all in Spanish. To use one, or your own recording, generate the audio
from the script's text and hand the file over:

```bash
npm run voz -- demo --audio=C:\path\to\narration.mp3
```

It is converted to `public/audio/demo.wav` and timed exactly like a Modal
voice: captions, cues and video length all follow it.

The bundled example was made this way: `public/audio/demo.wav` is AI-generated
speech from Higgsfield (Seed Audio 1.5, a voice described in the prompt: a
young man from Madrid, energetic), slowed down 15% with `--ritmo=0.85` and
noted in `public/audio/README.md`. The recipe to get that voice again is in
`voz/externas/README.md`.
`npm run voz -- demo --cpu` replaces it with the Qwen `epico` narrator.

Check the accent before you pick a stock voice: most catalogues are English
speakers reading Spanish. A model that takes a description of the voice
("native Castilian Spanish, from Madrid") gets closer.

Modal only rents GPUs to accounts with a payment method. Without one, add
`--cpu` to any voice command (`npm run voz -- demo --cpu`,
`npm run voz:voces -- --cpu`): slower, but it runs on the free credit. A
narrator's reference clip takes about two minutes and a 15-second script about
three, a couple of cents each. `MF_VOZ_GPU=T4` picks a cheaper GPU.

The reference clips of the three narrators are committed in `voz/voces/`, so
they sound the same on every machine. VoiceDesign does not always obey the
description: `energico` comes out high-pitched even when asked for a low male
voice. Listen to a clip before building on it, and re-create one with
`npm run voz:voces -- <name> --forzar` after editing `voz/narradores.json`.

## Styles

A style is a plain data file in `src/styles/`: palette, materials, lighting,
post-processing and motion feel. Browse them at `/galeria`, open one live at
`/galeria/<id>`, and add `?ajustes=1` for a leva panel that edits bloom, depth
of field, grain, colour and easing in real time ("Copiar ajustes" copies the
result as JSON).

## Web performance

- The canvas (three.js and friends) is loaded with `next/dynamic` after the
  text is interactive; the headline never waits more than 3.5 s for it.
- `PerformanceMonitor` steps quality down (`high → medium → low`) and
  `AdaptiveDpr` lowers the pixel ratio; rendering pauses off screen.
- Slow phones and browsers without WebGL 2 get a pre-rendered MP4 of the same
  timeline; `prefers-reduced-motion` and data-saver get a poster.
  Force a mode with `?modo=3d|video|poster`; freeze the timeline with `?t=2.5`.

## Working with Claude Code

`.claude/skills/motion-3d` holds the architecture rules, the
script → voice → captions → scene → review → MP4 workflow, a quality checklist
(lighting, HDRI, post-processing, easings, timing, 9:16 framing, typography,
performance) and a copy of every style with its thumbnail. Its one hard rule:
render 3–4 key frames with `npx remotion still` (`npm run stills`), look at
them and fix what is off before calling anything done.

The official Remotion agent skills are installed alongside it
(`.claude/skills/remotion-*`, mirrored in `.agents/skills`).

## Licenses

- **This template:** [MIT](LICENSE).
- **Remotion is not MIT.** It is free for individuals and for companies of up
  to 3 people; larger companies need a
  [Remotion Company License](https://www.remotion.dev/docs/license). Check
  that page before using this template in a commercial team.
- **GSAP:** free for commercial use under the
  [GSAP standard license](https://gsap.com/community/standard-license/).
- **Fonts:** Big Shoulders Display and IBM Plex, SIL Open Font License
  (`public/fonts/LICENSES.md`).
- **Qwen3-TTS:** Apache-2.0. **whisper.cpp:** MIT.
- **Demo narration:** AI-generated speech made with Higgsfield; source and
  how to swap it for the Qwen voice in `public/audio/README.md`.
- **3D assets:** none bundled. The example scene is procedural. Only add
  CC0 or self-made models/HDRIs and record their source in
  `public/models/README.md` / `public/hdri/README.md`.
