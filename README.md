<a href="https://motionforge-gamma.vercel.app/workshop/motionforge">
<picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/readme/banner-dark.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/banner-light.webp">
  <source type="image/avif" media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.avif">
  <source type="image/avif" srcset="docs/readme/banner-light.avif">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.webp">
  <img src="docs/readme/banner-light.webp" width="100%" alt="A faceted orange core turns inside two rings; a browser window and a phone show the same object at the same instant, driven by one playhead on a timeline.">
</picture>
</a>

# MotionForge

**Animate a 3D scene once. Get the web page and the video.**

[Live site](https://motionforge-gamma.vercel.app/en) &nbsp;·&nbsp; [Gallery of formats](https://motionforge-gamma.vercel.app/gallery) &nbsp;·&nbsp; [Workshop](https://motionforge-gamma.vercel.app/workshop) &nbsp;·&nbsp; [Case study](docs/CASE_STUDY.md) &nbsp;·&nbsp; [MIT license](LICENSE)

Motion graphics for a website and for a video usually mean animating the same thing twice, in two tools. MotionForge is a template that does it once: each scene is React Three Fiber plus one GSAP timeline. Next.js plays that timeline live, or ties it to the scroll, and Remotion renders it frame by frame into a 1080×1920 reel or a 16:9 video.

It also brings a script → voice → captions pipeline and a Claude Code skill that holds the rules.

## What comes out of it

Seven formats, each a whole scene with its own object, camera and light. These clips are real output, with the default content.

<table>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/revelado.jpg"><source type="image/avif" srcset="docs/readme/revelado.avif"><img src="public/formatos/en/revelado.jpg" width="100%" alt="A forged core and its rings come together"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/revelado">revelado</a></b><br>A forged core and its rings come together, then the headline.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/producto.jpg"><source type="image/avif" srcset="docs/readme/producto.avif"><img src="public/formatos/en/producto.jpg" width="100%" alt="A can on a dark studio set"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/producto">producto</a></b><br>A can, a box or a phone; the camera reads its label.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/datos.jpg"><source type="image/avif" srcset="docs/readme/datos.avif"><img src="public/formatos/en/datos.jpg" width="100%" alt="Figures as towers of a city at night"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/datos">datos</a></b><br>Figures as the towers of a city at night.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/explotada.jpg"><source type="image/avif" srcset="docs/readme/explotada.avif"><img src="public/formatos/en/explotada.jpg" width="100%" alt="A phone that lifts apart into its layers"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/explotada">explotada</a></b><br>A phone lifts apart into its layers, each one named.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/boceto.jpg"><source type="image/avif" srcset="docs/readme/boceto.avif"><img src="public/formatos/en/boceto.jpg" width="100%" alt="A pencil drawing rises into the finished object"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/boceto">boceto</a></b><br>A pencil drawing rises into the finished object.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/maqueta.jpg"><source type="image/avif" srcset="docs/readme/maqueta.avif"><img src="public/formatos/en/maqueta.jpg" width="100%" alt="A neighbourhood at night seen as a scale model"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/maqueta">maqueta</a></b><br>A neighbourhood at night seen as a scale model.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/en/pasos.jpg"><source type="image/avif" srcset="docs/readme/pasos.avif"><img src="public/formatos/en/pasos.jpg" width="100%" alt="A floating staircase whose treads light up one by one"></picture><br><b><a href="https://motionforge-gamma.vercel.app/gallery/pasos">pasos</a></b><br>A process in 3 to 5 steps: treads light up one by one up to the goal.</td>
    <td width="50%" valign="middle"><b>Twenty templates</b><br>Every format comes with complete scripts, in English and in Spanish, to copy and change. Play them live in the <a href="https://motionforge-gamma.vercel.app/gallery">gallery</a>.</td>
  </tr>
</table>

Render any of them with, for example, `npm run stills -- Producto` or `npm run stills -- Datos --horizontal`. The example reel uses `guiones/demo.md` and the narration already in `public/audio/demo.wav` (AI-generated speech, see [`public/audio/README.md`](public/audio/README.md)): `npm run reel -- demo` renders it without any voice setup. The other scripts render silent until their narration is made with `npm run voz -- <script>`.

> [!NOTE]
> The website and the templates are in English and in Spanish (`guiones/` and [`guiones/en/`](guiones/en)). The narrators, the names of the commands and the project skill speak Spanish; code and comments are in English.

## The workshop

Scenes made in Blender with Python, alive in the page. Drag to turn one, stop it, drag its time back and forth, click a part and the camera takes you there. Each machine is one of my projects, and its parts tell how that project works.

<a href="https://motionforge-gamma.vercel.app/workshop/coolevolve">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/workshop.webp">
  <source type="image/avif" srcset="docs/readme/workshop.avif">
  <img src="docs/readme/workshop.webp" width="100%" alt="The page of a machine: a pointer drags a small data hall round, clicks the controller and then the simulator, the camera flies to each one while its explanation opens, and the machine turns into a wireframe and back.">
</picture>
</a>

Open one: [CoolEvolve](https://motionforge-gamma.vercel.app/workshop/coolevolve) &nbsp;·&nbsp; [Job Hunt Copilot](https://motionforge-gamma.vercel.app/workshop/job-hunt-copilot) &nbsp;·&nbsp; [Quant Vol Stack](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack) &nbsp;·&nbsp; [MotionForge](https://motionforge-gamma.vercel.app/workshop/motionforge) &nbsp;·&nbsp; [Oleacarb](https://motionforge-gamma.vercel.app/workshop/oleacarb)

Every one has something to try:

- [Evolve a controller](https://motionforge-gamma.vercel.app/workshop/coolevolve#evoluciona) for a toy server hall, and read it in Python (CoolEvolve).
- [Price a contract](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#precio) with the model of Quant Vol Stack, [explore its backtest](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#backtest), 1.5 million decisions by month and minute, or [open its dashboard](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#panel) with made-up data.
- [Score a posting](https://motionforge-gamma.vercel.app/workshop/job-hunt-copilot#puntua) by the rules of Job Hunt Copilot, or [open a real report](https://motionforge-gamma.vercel.app/demo/job-hunt/report.html).
- [Put your name in neon](https://motionforge-gamma.vercel.app/gallery/maqueta#lo-tuyo), your brand on a can or [your own figures up as towers](https://motionforge-gamma.vercel.app/gallery/datos#lo-tuyo), and take the MP4 with you or send it as a link; or [open a timeline](https://motionforge-gamma.vercel.app/gallery/revelado#timeline) and drag its playhead (MotionForge).
- [Run the plant's numbers](https://oleacarb.vercel.app/en#simulador) and see when it creates value (Oleacarb).

And [how a machine is made](https://motionforge-gamma.vercel.app/workshop/making-of) goes through one step by step, with it in front of you.

The motion is worked out once in Blender and played by the rules of this template: nothing moves by itself, one GSAP timeline runs the clock and the pose depends on that instant alone. A machine weighs under half a megabyte, motion included. To bring in a scene of yours, read [`docs/workshop.md`](docs/workshop.md).

## Run it

Requirements: Node 20+, ffmpeg in your `PATH`. Voice also needs Python 3.10+
and a [Modal](https://modal.com) account.

```bash
npm install
npm run dev                  # website → http://localhost:3000 (/en, /gallery and /workshop)
npm run studio               # Remotion Studio: texts, colours, parameters
npm run stills -- Revelado   # 4 key frames of a format → out/stills/
npm run reel -- demo         # guiones/demo.md → two MP4 files in out/
npm run typecheck && npm run lint && npm test
```

Every command is listed in [Commands](#commands).

### With nothing installed

- **In your browser.** Open [a format](https://motionforge-gamma.vercel.app/gallery/producto#lo-tuyo), write your title, change what is in the scene (the brand on the can, the name on the neon sign, the figure of each tower), pick your colours and press "Download the video". Your own browser draws it frame by frame and hands you a 1080×1920 (or 1920×1080) MP4. Nothing is uploaded. "Send a link to this video" gives an address that opens with all of that in it.
- **On GitHub.** Fork the repository, open *Actions → [render](https://github.com/carloslopezparga/motionforge/actions/workflows/render.yml) → Run workflow* and pick a script; it can have another title and other colours. Two minutes later the MP4 is at the foot of the run, drawn on one of GitHub's Macs, which have a graphics card. This way takes scripts with a voice and the final quality, in about ten minutes.

## Architecture

- **Scene** (`src/scenes/<X>.tsx`). React Three Fiber component that draws its final pose and never moves by itself.
- **Timeline** (`src/timelines/<id>.ts`). `buildX(tl, refs, options)`: all the motion, deterministic, with labelled beats.
- **Format** (`src/formats/<id>.ts`). Data only: name, when to use it, default colours, look (light, post-processing, pace), parameters.
- **Web** (`src/app/`). Next.js App Router, each page written once and served in two languages: `/` and `/en` (`src/portada/`) play the timeline with GSAP; `/galeria` and `/gallery` (`src/galeria/`) list the formats with a live player.
- **Video** (`src/remotion/`). One `<X>Video.tsx` per format; `useFrameTimeline` seeks the same timeline to `frame / fps`.
- **Workshop** (`src/taller/`). Scenes baked in Blender and played live by the same rules, at `/workshop` and `/taller`: [`docs/workshop.md`](docs/workshop.md).
- **Voice** (`voz/`, `guiones/`). Script → Qwen3-TTS on Modal (or an imported narration) → Whisper word timings → timeline cues.
- **Engine** (`src/scenes/parts/`). Cameras, lights, mirror floor, sky, `<PostFX>` / `<SyncComposer>` effect chain, grain, motion blur.

## How it works

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/flow-tall-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/flow-tall-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/flow-wide-dark.svg">
  <img src="docs/readme/flow-wide-light.svg" width="100%" alt="Flow: a scene, still in its final pose, goes to a builder that puts all the motion on one timeline; the web plays that timeline with GSAP, and the video asks Remotion for each frame of it.">
</picture>

That timeline can be opened. Under every video of the gallery it is drawn track by track, read from the player while it plays: [open this one](https://motionforge-gamma.vercel.app/gallery/datos#timeline) and drag the playhead.

<a href="https://motionforge-gamma.vercel.app/gallery/datos#timeline">
<picture>
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset="docs/readme/timeline-tall.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/timeline-wide.webp">
  <source type="image/avif" media="(max-width: 600px)" srcset="docs/readme/timeline-tall.avif">
  <source type="image/avif" srcset="docs/readme/timeline-wide.avif">
  <source media="(max-width: 600px)" srcset="docs/readme/timeline-tall.webp">
  <img src="docs/readme/timeline-wide.webp" width="100%" alt="Five towers rise one after another, and next to them the timeline that moves them: a track for the camera, with a dot for each of its shots, others for the towers, their windows and their lights, each one a staircase of five short bars, and a playhead that goes over all of them.">
</picture>
</a>

For the scene of the home page, those are `src/scenes/ObjectReveal.tsx`, `src/timelines/objectReveal.ts`, `src/app/_components/SceneStage.tsx` and `src/remotion/ObjectRevealVideo.tsx`.

The two outputs can be laid one over the other: under the video of [any format](https://motionforge-gamma.vercel.app/gallery/datos), "Compare it with the final video" puts the final frame on top of the one your browser has just drawn, with a bar to drag between them.

The rules that keep them identical, and [what got in the way](docs/CASE_STUDY.md):

1. **A scene = a declarative R3F component + a `buildX(tl, refs)` function.**
   The builder only adds tweens to the timeline it is given.
2. **Nothing is animated in `useFrame`.** The only exceptions are web-only
   extras that can be switched off (pointer parallax).
3. **GSAP is the only animation engine.**
4. **Deterministic:** no `Math.random`, no clocks, no side effects. The state
   at time *T* depends on *T* alone, so Remotion can render frames in any order.
5. **Beats are labels** (`forma`, `titulo`, `cierre`), so a voice-over can move them.

Scenes come in two kinds. A **studio** scene is one object on a backdrop,
lit by a procedural environment and filmed by an orbiting camera
(`<CameraRig>`). A **location** scene is a place the camera travels through
shot by shot (`<ShotCamera>` + `cameraMove`, with focus pulls), lit by real
lights (`<SunLight>`, `<Practical>`, `<AreaLight>`), standing on a mirror
floor with puddles (`<MirrorFloor>`) under a gradient sky, with ambient
occlusion, a colour grade and instanced traffic and dust driven by a
timeline-owned clock. All of it lives in `src/scenes/parts/` and none of it
moves by itself: the timeline does.

Two details worth knowing if you build your own scenes:

- `@remotion/gsap`'s `useGsapTimeline` only accepts DOM/SVG targets. Scenes
  that tween three.js objects use the small `useFrameTimeline` hook in
  `src/remotion/lib/` (same contract); the official hook drives the captions.
- The stock `<EffectComposer>` from `@react-three/postprocessing` is assembled
  over several React commits, so the single frame Remotion draws comes out
  black. `src/scenes/parts/SyncComposer.tsx` builds the same effect chain
  synchronously. Use `<PostFX>` / `<SyncComposer>` instead.

## Commands

- `npm run dev`<br>Website with hot reload.
- `npm run studio`<br>Remotion Studio.
- `npm run stills -- Revelado`<br>Renders 4 key frames of a format to `out/stills/` at final quality.
- `npm run stills -- --guion=demo`<br>Same for the video of a script; `--borrador` renders them at 1080 px.
- `… --prop.producto=caja`<br>One field changed without touching the script, in `stills` and in `reel`: `--prop.titulo="My town,\nin numbers"`.
- `npm run reel -- demo`<br>Renders `guiones/demo.md` at final quality: a 2160×3840 master and a 1080×1920 Instagram file.
- `npm run reel -- demo --borrador`<br>Quick 1080 px check (`out/demo-borrador.mp4`); never for publishing.
- `npm run reel -- demo --horizontal`<br>Same scene in 16:9 (3840×2160 master + 1920×1080).
- `npm run reel -- en/datos`<br>A script of `guiones/en/`, with everything in English.
- `npm run nitidez -- a.png b.png`<br>Sharpness check: two frames side by side at 100%.
- `npm run colores -- references/x.jpg`<br>Proposes a video's three colours from a reference picture.
- `npm run medir -- video.mp4`<br>Contact sheet + measurements of a video (cuts, movement, pauses, light, palette) in `out/medir/`; `--comparar=ref.mp4` compares two videos.
- `npm run voz -- demo`<br>Script → voice (Modal) → word timings (Whisper).
- `npm run voz -- demo --prueba`<br>Same with Windows' built-in voice, to test without Modal.
- `npm run voz -- demo --audio=x.mp3`<br>Uses a narration made elsewhere (another TTS, a recording).
- `… --audio=x.mp3 --ritmo=0.85`<br>Same, played 15% slower at the same pitch (0.7–1.3).
- `npm run voz:voces`<br>Creates the three narrators' reference clips.
- `npm run subtitulos -- demo`<br>Re-runs Whisper only.
- `npm run formatos:thumbs`<br>Poster and hover clip of every format in both languages, for the gallery and the skill.
- `npm run web:fallback`<br>MP4 + poster served to slow devices instead of the live canvas.
- `npm run optimize:model -- file.glb`<br>gltfpack (compress) + gltfjsx (typed component).
- `npm run taller -- folder`<br>Brings machines baked in Blender into the workshop, compressed.
- `npm run typecheck` · `npm run lint` · `npm test`<br>Checks. The tests compare the experiments of the workshop with the Python they come from.
- `npm run build && npm run test:download`<br>Presses "Download the video" in a real Chrome and looks at the file it gives.

## Formats

A **format** is a whole scene: its own object, camera and timeline, with its
own lighting and post-processing. It is not a colour scheme. Each one lives in
four small files that share an id:

```
src/formats/<id>.ts        data: name, when to use it, default colours, look, parameters
src/scenes/<X>.tsx         the R3F scene (resting pose)
src/timelines/<id>.ts      buildX(tl, refs, options): the motion
src/remotion/<X>Video.tsx  the video: layout, title, labels, zod schema
```

Browse them at `/gallery`: hovering a card plays a preview, "Use this format"
copies a ready-made brief to hand to Claude, and `/gallery/<id>` plays the real
video component live (click a `[[mark]]` of its script and the video jumps to
that beat), with its templates one click away. Under "Make it yours" you type
your title, pick your three colours and change what is the format's own (its
sign, its label, its figures: `src/galeria/formato/fields.ts` says what each one
lets you change), and the video changes as you do; "Use this template" copies a
brief already filled in with all of it, and "Download the video" makes the MP4
right there, with Remotion's
[web renderer](https://www.remotion.dev/docs/web-renderer/). "Inside the
timeline" draws the GSAP timeline that is moving the video, read from the
player: one track for each thing that moves, a playhead to drag, and from where
to where each one goes. Its beats can be dragged too: everything hangs from
them, so the whole video follows. Add `?ajustes=1` there for a leva panel that edits
colours, lighting, bloom, depth of field, grain and easing in real time ("Copy
settings" copies the result as JSON).

Every format has two Remotion compositions that share one component and one
zod schema: `<Format>` (1080×1920) and `<Format>Horizontal` (1920×1080), e.g.
`Revelado` and `ReveladoHorizontal`. A script picks its format in its header
(`formato: revelado`). Everything is editable from the Remotion Studio sidebar:

- `titulo`: headline (`\n` forces a line break).
- `subtitulo`: line under the headline.
- `guion`: name of the script; it loads `public/audio/<guion>.wav` and `.json`.
- `narrador`: `epico`, `cercano` or `energico`.
- `idioma`: `es` or `en`, for what the scene writes by itself: `12.800` or `12,800`, the date on a screen, the word on a button.
- `colorPrincipal`: brand colour, for the hero object, the glow and the spoken word.
- `colorSecundario`: second colour, for supporting pieces and lights.
- `fondo`: background; the text colour is derived from it (WCAG AA).
- `guias`: draws Instagram's safe zones (review only).

Each format adds its own parameters on top (a product name, a list of
numbers, layers…). There are no visual styles to choose from: the look belongs
to the format, the three colours belong to the video.

- **`revelado`**. A forged core and its rings come together, then the headline.
- **`producto`**. A can, a box or a phone drops onto a plinth; the camera reads its label. Parameters: `producto`, `nombre`, `eslogan`, `detalle`, `logo`, `pantalla`, `notas`.
- **`datos`**. Figures as the towers of a city at night; a counter runs with them. Parameters: `datos`, `etiquetas`, `unidad`, `contador`, `nota`.
- **`explotada`**. A phone lifts apart into its layers, each one named. Parameters: `capas`, `marca`.
- **`boceto`**. A pencil draws an object on paper and the object rises out of the drawing. Parameters: `objeto`, `acabado`, `alto`, `ancho`, `plano`.
- **`maqueta`**. A neighbourhood at night seen as a scale model; the camera comes down to a shop and its neon sign lights up. Parameters: `rotulo`, `local`, `lluvia`, `antetitulo`, `direccion`, `horario`.
- **`pasos`**. A process in 3 to 5 steps: floating treads light up one by one up to the goal. Parameters: `pasos`, `antetitulo`.

The label of a product and the screen of a phone are painted by code from
those parameters (`src/scenes/producto/artwork.ts`), so a new brand needs no
image. `logo` and `pantalla` also accept a file in `public/` (your own logo, a
screenshot of your app).

The 9:16 layout keeps text and subject inside Instagram's safe area (250 px
top, 440 px bottom, 64 px left, 150 px right in the lower half). With a voice
track the video lasts as long as the narration and the timeline's beats land
on the words marked in the script. Without one, they come at the format's own
seconds, or where `golpes` puts them (`golpes: {"titulo": 4.5}` in the header
of the script); `src/timelines/pace.ts` keeps them in order either way.

## Voice

Voice generation runs [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) on a
Modal GPU. A new Modal account (Starter plan) starts with $1 of free credit;
adding a payment method unlocks the plan's $30 of free compute per month. A
full reel costs a few cents.

```bash
npm run voz:setup     # installs the Modal client into .venv (once)
npm run voz:login     # opens modal.com: sign in and authorize (once)
npm run voz:voces     # reference clip of each narrator (once)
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

The narrators speak Spanish. A script in English (`idioma: en`) takes a narration
of yours, and Whisper listens to it in English.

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

## Loops for a GitHub profile

`src/remotion/perfil/` holds a second kind of output: **seamless loops** for a
README, built from the same engine. They animated
[github.com/carloslopezparga](https://github.com/carloslopezparga) in its first
3D version; its current scenes are
[made with Blender](https://github.com/carloslopezparga/carloslopezparga/tree/main/scripts/blender).

- One set (`src/scenes/perfil/Stage.tsx`), in two themes
  (`PERFIL_THEMES` in `src/perfil/look.ts`): a night-blue room with a
  polished black floor for GitHub's dark theme, and a white studio with a
  neutral film curve and emissives held below white for the light one. Each
  card brings its own subject (`src/scenes/perfil/subjects/`), its own two
  colours and, where they would wash out on white, a darker pair for the
  light theme.
- Everything that moves is drawn from a clock the timeline runs from 0 to the
  loop length and that the scene reads modulo that length, so the last frame
  leads back into the first (`src/timelines/perfil.ts`).
- The camera drifts (sway, tilt and a slow push) on a yoyo that ends where it
  started, so the loop stays seamless. The grain stays still: an animated
  WebP has no motion compensation, and moving noise would only add weight.
- Labels pinned to the 3D are DOM: render with one tab
  (`--concurrency=1`, as the script does) or they can land in the wrong place.

```bash
npm run perfil                 # every loop, dark and light → out/perfil/
npm run perfil -- hero quant   # only some
npm run perfil -- reel         # 1.5 s of each format, in English, for the showreel
```

Each piece comes out as PNG frames, ready to be packed as an animated WebP or
AVIF.

## Output quality

Final quality is the default; there is nothing to switch on.

- Every frame is rendered at **twice the size** (2160×3840) and saved as
  **PNG**. The WebGL canvas really draws at that size (its pixel ratio follows
  the render scale), with 8× MSAA in the effect composer.
- Two files are encoded from those same frames with ffmpeg: a **master**
  (`out/<script>-master.mp4`, 2160×3840, H.264 High at 100 Mbit/s;
  `--master=prores` for ProRes 422 HQ) and a **delivery** file
  (`out/<script>-instagram.mp4`, 1080×1920, reduced with Lanczos, H.264 High
  at 20 Mbit/s).
- Triangular dithering right before the 8-bit conversion removes banding in
  vignettes and bloom halos; the grain is subtle and sized to survive the
  reduction.
- Final renders get real **motion blur** (every frame is the average of
  several moments of the timeline), on formats whose look asks for it.
- `--borrador` (on `stills` and `reel`) renders at 1080 px for quick checks.
- No graphics card (a cloud machine, CI): `MF_GL=swangle` renders through
  SwiftShader (slower, same pixels), and `MF_BROWSER=/path/to/chrome` uses an
  installed Chrome instead of downloading one.

The before/after sharpness check and how to repeat it are documented in
`.claude/skills/motion-3d/calidad.md`.

## Web performance

- The canvas (three.js and friends) is loaded with `next/dynamic` after the
  text is interactive; the headline never waits more than 3.5 s for it.
- `PerformanceMonitor` steps quality down (`high → medium → low`) and
  `AdaptiveDpr` lowers the pixel ratio; rendering pauses off screen.
- Slow phones and browsers without WebGL 2 get a pre-rendered MP4 of the same
  timeline; `prefers-reduced-motion` and data-saver get a poster.
  Force a mode with `?modo=3d|video|poster`; freeze the timeline with `?t=2.5`.
- In the gallery the 3D is drawn once for each frame of the video, and not at
  all while the video is stopped: nothing moves outside the timeline, so
  nothing else can change the picture. Out of sight, the video waits.

## Working with Claude Code

`.claude/skills/motion-3d` holds the architecture rules, the
script → voice → captions → scene → review → MP4 workflow, a quality checklist
(lighting, HDRI, post-processing, easings, timing, 9:16 framing, typography,
performance), the output-quality rules and the list of formats with their
thumbnails and when to use each. It also sets the art-direction bar: six
areas (light, optics, materials, colour, type, choreography) scored 0–2,
with at least 10 out of 12 before anything is shown. Its one hard rule:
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
- **Fonts:** Big Shoulders Display and IBM Plex (scenes and videos), Syne and
  Instrument Sans (website), all SIL Open Font License
  (`public/fonts/LICENSES.md`). `docs/hero.svg` embeds subsets of the last two.
- **Website design system:** `.design/DESIGN.md`.
- **Qwen3-TTS:** Apache-2.0. **whisper.cpp:** MIT.
- **Demo narration:** AI-generated speech made with Higgsfield; source and
  how to swap it for the Qwen voice in `public/audio/README.md`.
- **3D assets:** none bundled. Every format is generated by code. Only add
  CC0 or self-made models/HDRIs and record their source in
  `public/models/README.md` / `public/hdri/README.md`.

---

<sub>By <a href="https://github.com/carloslopezparga">Carlos López Parga</a> · <a href="https://www.linkedin.com/in/carloslopezparga">LinkedIn</a></sub>
