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

[En español](README.es.md) &nbsp;·&nbsp; [Live site](https://motionforge-gamma.vercel.app/en) &nbsp;·&nbsp; [Gallery of formats](https://motionforge-gamma.vercel.app/gallery) &nbsp;·&nbsp; [Workshop](https://motionforge-gamma.vercel.app/workshop) &nbsp;·&nbsp; [Case study](docs/CASE_STUDY.md) &nbsp;·&nbsp; [MIT license](LICENSE)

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

Scenes made in Blender with Python, alive in the page. Drag to turn one, stop it, drag its time back and forth, click a part and the camera takes you there. Each machine is one of my projects, or my work at PropHero, and its parts tell how it works.

<a href="https://motionforge-gamma.vercel.app/workshop/coolevolve">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/workshop.webp">
  <source type="image/avif" srcset="docs/readme/workshop.avif">
  <img src="docs/readme/workshop.webp" width="100%" alt="The page of a machine: a pointer drags a small data hall round, clicks the controller and then the simulator, the camera flies to each one while its explanation opens, and the machine turns into a wireframe and back.">
</picture>
</a>

Open one: [CoolEvolve](https://motionforge-gamma.vercel.app/workshop/coolevolve) &nbsp;·&nbsp; [Job Hunt Copilot](https://motionforge-gamma.vercel.app/workshop/job-hunt-copilot) &nbsp;·&nbsp; [Quant Vol Stack](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack) &nbsp;·&nbsp; [MotionForge](https://motionforge-gamma.vercel.app/workshop/motionforge) &nbsp;·&nbsp; [Oleacarb](https://motionforge-gamma.vercel.app/workshop/oleacarb) &nbsp;·&nbsp; [At PropHero](https://motionforge-gamma.vercel.app/workshop/prophero)

Each one has something to try:

- [Watch a program run a data centre](https://motionforge-gamma.vercel.app/workshop/coolevolve#ganador), line by line and hour by hour, on days simulated in EnergyPlus. Or [evolve one](https://motionforge-gamma.vercel.app/workshop/coolevolve#evoluciona) for a toy hall (CoolEvolve).
- [Price a contract](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#precio) with the model of Quant Vol Stack, [explore its backtest](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#backtest), 1.5 million decisions by month and minute, or [open its dashboard](https://motionforge-gamma.vercel.app/workshop/quant-vol-stack#panel) with made-up data.
- [Score a posting](https://motionforge-gamma.vercel.app/workshop/job-hunt-copilot#puntua) by the rules of Job Hunt Copilot, or [open a real report](https://motionforge-gamma.vercel.app/demo/job-hunt/report.html).
- [Put your name in neon](https://motionforge-gamma.vercel.app/gallery/maqueta#lo-tuyo), your brand on a can or [your own figures up as towers](https://motionforge-gamma.vercel.app/gallery/datos#lo-tuyo), and take the MP4 with you or send it as a link; or [open a timeline](https://motionforge-gamma.vercel.app/gallery/revelado#timeline) and drag its playhead (MotionForge).
- [Run the plant's numbers](https://oleacarb.vercel.app/en#simulador) and see when it creates value (Oleacarb).
- [Match two sheets](https://motionforge-gamma.vercel.app/workshop/prophero#cuadra), one made-up invoice at a time, until both agree (At PropHero).

And [how a machine is made](https://motionforge-gamma.vercel.app/workshop/making-of) goes through one step by step, with it in front of you.

The motion is worked out once in Blender and played by the rules of this template: nothing moves by itself, one GSAP timeline runs the clock and the pose depends on that instant alone. A machine weighs under half a megabyte, motion included. To bring in a scene of yours, read [`docs/workshop.md`](docs/workshop.md).

## Run it

Requirements: Node 20.19+ and ffmpeg in your `PATH`. A [voice](docs/voice.md) also needs Python 3.10+ and a [Modal](https://modal.com) account, or a narration of yours.

```bash
npm install

# the website, at localhost:3000
npm run dev

# texts and colours, by hand
npm run studio

# four key frames: out/stills/
npm run stills -- Revelado

# guiones/demo.md → two MP4s
npm run reel -- demo
```

Rendering needs a graphics card. Without one (a cloud machine), set `MF_GL=swangle` first: it is slower and gives the same pixels. [Every command](docs/commands.md), one by one.

### With nothing installed

- **In your browser.** Open [a format](https://motionforge-gamma.vercel.app/gallery/producto#lo-tuyo), write your title, change what is in the scene (the brand on the can, the name on the neon sign, the figure of each tower), pick your colours and press "Download the video". Your own browser draws it frame by frame and hands you a 1080×1920 (or 1920×1080) MP4. Nothing is uploaded. "Send a link to this video" gives an address that opens with all of that in it.
- **On GitHub.** Fork the repository, open *Actions → [render](https://github.com/carloslopezparga/motionforge/actions/workflows/render.yml) → Run workflow* and pick a script; it can have another title and other colours. Two minutes later the MP4 is at the foot of the run, drawn on one of GitHub's Macs, which have a graphics card. This way takes scripts with a voice and the final quality, in about ten minutes. When the Macs are all taken, choose Linux: a draft is ready in about seven.

## How it works

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/flow-tall-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/flow-tall-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/flow-wide-dark.svg">
  <img src="docs/readme/flow-wide-light.svg" width="100%" alt="Flow: a scene, still in its final pose, goes to a builder that puts all the motion on one timeline; the web plays that timeline with GSAP, and the video asks Remotion for each frame of it.">
</picture>

For the scene of the home page, the four boxes are `src/scenes/ObjectReveal.tsx`, `src/timelines/objectReveal.ts`, `src/app/_components/SceneStage.tsx` and `src/remotion/ObjectRevealVideo.tsx`.

That timeline can be opened. Under every video of the gallery it is drawn track by track, read from the player while it plays: [open this one](https://motionforge-gamma.vercel.app/gallery/datos#timeline) and drag the playhead.

<a href="https://motionforge-gamma.vercel.app/gallery/datos#timeline">
<picture>
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset="docs/readme/timeline-tall.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/timeline-wide.webp">
  <source type="image/avif" media="(max-width: 600px)" srcset="docs/readme/timeline-tall.avif">
  <source type="image/avif" srcset="docs/readme/timeline-wide.avif">
  <source media="(max-width: 600px)" srcset="docs/readme/timeline-tall.webp">
  <img src="docs/readme/timeline-wide.webp" width="100%" alt="Five towers rise one after another, and next to them the timeline that moves them: its four beats on top, as diamonds; a track for the camera, with a dot for each of its shots, others for the towers, their windows and their lights, each one a staircase of five short bars, and a playhead that goes over all of them.">
</picture>
</a>

The two outputs can be laid one over the other: under the video of [any format](https://motionforge-gamma.vercel.app/gallery/datos), "Compare it with the final video" puts the final frame on top of the one your browser has just drawn, with a bar to drag between them.

The rules that keep them identical, and [what got in the way](docs/CASE_STUDY.md):

1. **A scene = a declarative R3F component + a `buildX(tl, refs)` function.** The builder only adds tweens to the timeline it is given.
2. **Nothing is animated in `useFrame`.** The only exceptions are web-only extras that can be switched off (pointer parallax).
3. **GSAP is the only animation engine.**
4. **Deterministic:** no `Math.random`, no clocks, no side effects. The state at time *T* depends on *T* alone, so Remotion can draw the frames in any order.
5. **Beats are labels** (`forma`, `titulo`, `cierre`), so a voice-over can move them.

## Architecture

- **Scene** (`src/scenes/<X>.tsx`). React Three Fiber component that draws its final pose and never moves by itself.
- **Timeline** (`src/timelines/<id>.ts`). `buildX(tl, refs, options)`: all the motion, deterministic, with labelled beats.
- **Format** (`src/formats/<id>.ts`). Data only: name, when to use it, default colours, look (light, post-processing, pace), parameters.
- **Web** (`src/app/`). Next.js App Router, each page written once and served in two languages: `/` and `/en` (`src/portada/`) play the timeline with GSAP; `/galeria` and `/gallery` (`src/galeria/`) list the formats with a live player.
- **Video** (`src/remotion/`). One `<X>Video.tsx` per format; `useFrameTimeline` seeks the same timeline to `frame / fps`.
- **Workshop** (`src/taller/`). Scenes baked in Blender and played live by the same rules, at `/workshop` and `/taller`: [`docs/workshop.md`](docs/workshop.md).
- **Voice** (`voz/`, `guiones/`). Script → Qwen3-TTS on Modal (or an imported narration) → Whisper word timings → timeline cues.
- **Engine** (`src/scenes/parts/`). Cameras, lights, mirror floor, sky, `<PostFX>` / `<SyncComposer>` effect chain, grain, motion blur.

## Working with Claude Code

[`.claude/skills/motion-3d`](.claude/skills/motion-3d/SKILL.md) holds the rules of the architecture, the way from a script to an MP4, and a bar for the art direction: six areas (light, optics, materials, colour, type, choreography) scored from 0 to 2, with at least 10 out of 12 before anything is shown. Its one hard rule is to draw three or four key frames, look at them and fix what is off before calling anything done. It is in Spanish.

The official Remotion skills come with it (`.claude/skills/remotion-*`, mirrored in `.agents/skills`).

## Documentation

| Page | What is in it |
| --- | --- |
| [Formats](docs/formats.md) | The seven, what each one takes, and how to make another |
| [Commands](docs/commands.md) | Every `npm run`, by what it is for |
| [Voice](docs/voice.md) | From the script to the captions, with Qwen3-TTS or your own narration |
| [Output](docs/output.md) | Quality of the videos, speed of the page, loops for a README |
| [Workshop](docs/workshop.md) | How to bring a Blender scene to the page |
| [Case study](docs/CASE_STUDY.md) | What got in the way, and what was measured |
| [Design](.design/DESIGN.md) | Colours, type and rules of the website (in Spanish) |

## Licenses

- **This template:** [MIT](LICENSE).
- **Remotion is not MIT.** It is free for individuals and for companies of up to 3 people; larger companies need a [Remotion Company License](https://www.remotion.dev/docs/license). Check that page before using this template in a commercial team.
- **GSAP:** free for commercial use under the [GSAP standard license](https://gsap.com/community/standard-license/).
- **Fonts:** Big Shoulders Display and IBM Plex (scenes and videos), Syne and Instrument Sans (website), all SIL Open Font License (`public/fonts/LICENSES.md`).
- **Qwen3-TTS:** Apache-2.0. **whisper.cpp:** MIT.
- **Demo narration:** AI-generated speech made with Higgsfield; source and how to swap it for the Qwen voice in [`public/audio/README.md`](public/audio/README.md).
- **3D assets:** nothing from third parties. Every format is generated by code, and the machines of the workshop are Blender scenes of mine. Only add CC0 or self-made models and HDRIs, and record their source in `public/models/README.md` or `public/hdri/README.md`.

---

<sub>By <a href="https://github.com/carloslopezparga">Carlos López Parga</a> · <a href="https://www.linkedin.com/in/carloslopezparga">LinkedIn</a></sub>
