# Formats

A **format** is a whole scene: its own object, camera and timeline, with its own lighting and post-processing. It is not a colour scheme. There are no visual styles to choose from: the look belongs to the format, and three colours belong to each video.

See them move in the [gallery](https://motionforge-gamma.vercel.app/gallery).

## The seven, and what each one takes

- **`revelado`**. A forged core and its rings come together, then the headline.
- **`producto`**. A can, a box or a phone drops onto a plinth; the camera reads its label.<br>Takes `producto`, `nombre`, `eslogan`, `detalle`, `logo`, `pantalla`, `notas`.
- **`datos`**. Figures as the towers of a city at night; a counter runs with them.<br>Takes `datos`, `etiquetas`, `unidad`, `contador`, `nota`.
- **`explotada`**. A phone lifts apart into its layers, each one named.<br>Takes `capas`, `marca`.
- **`boceto`**. A pencil draws an object on paper and the object rises out of the drawing.<br>Takes `objeto`, `acabado`, `alto`, `ancho`, `plano`.
- **`maqueta`**. A neighbourhood at night seen as a scale model; the camera comes down to a shop and its neon sign lights up.<br>Takes `rotulo`, `local`, `lluvia`, `antetitulo`, `direccion`, `horario`.
- **`pasos`**. A process in 3 to 5 steps: floating treads light up one by one up to the goal.<br>Takes `pasos`, `antetitulo`.

The label of a product and the screen of a phone are painted by code from those parameters (`src/scenes/producto/artwork.ts`), so a new brand needs no image. `logo` and `pantalla` also accept a file in `public/`: your own logo, a screenshot of your app.

And all of them take:

- `titulo`: headline (`\n` forces a line break).
- `subtitulo`: line under the headline.
- `guion`: name of the script; it loads `public/audio/<guion>.wav` and `.json`.
- `narrador`: `epico`, `cercano` or `energico`.
- `idioma`: `es` or `en`, for what the scene writes by itself: `12.800` or `12,800`, the date on a screen, the word on a button.
- `colorPrincipal`: brand colour, for the hero object, the glow and the spoken word.
- `colorSecundario`: second colour, for supporting pieces and lights.
- `fondo`: background; the text colour is derived from it (WCAG AA).
- `guias`: draws Instagram's safe zones (review only).

They go in the header of a script (`formato: revelado` picks the format), in the sidebar of Remotion Studio, or in a command with `--prop.<name>=<value>`.

## In the gallery

- **On a card**, hovering plays a preview, and "Use this format" copies a ready-made brief to hand to Claude.
- **On its page**, `/gallery/<id>`, the real video component plays live. Click a `[[mark]]` of its script and the video jumps to that beat. Its templates are one click away.
- **Under "Make it yours"** you type your title, pick your three colours and change what is the format's own: its sign, its label, its figures (`src/galeria/formato/fields.ts` says what each one lets you change). The video changes as you do. "Use this template" copies a brief already filled in, and "Download the video" makes the MP4 right there, with Remotion's [web renderer](https://www.remotion.dev/docs/web-renderer/).
- **"Inside the timeline"** draws the GSAP timeline that is moving the video, read from the player: one track for each thing that moves, a playhead to drag, and from where to where each one goes. Its beats can be dragged too: everything hangs from them, so the whole video follows.
- **With `?ajustes=1`** a panel edits colours, lighting, bloom, depth of field, grain and easing in real time. "Copy settings" copies the result as JSON.

## Shapes and times

Every format has two Remotion compositions that share one component and one zod schema: `<Format>` (1080×1920) and `<Format>Horizontal` (1920×1080), as in `Revelado` and `ReveladoHorizontal`.

The 9:16 layout keeps text and subject inside Instagram's safe area: 250 px at the top, 440 px at the bottom, 64 px on the left and 150 px on the right in the lower half.

With a voice, the video lasts as long as the narration and the beats land on the words marked in the script. Without one, they come at the format's own seconds, or where `golpes` puts them (`golpes: {"titulo": 4.5}` in the header). `src/timelines/pace.ts` keeps them in order either way.

## Make one

Four small files share an id:

- `src/formats/<id>.ts`<br>Data: name, when to use it, default colours, look, parameters.
- `src/scenes/<X>.tsx`<br>The React Three Fiber scene, in its resting pose.
- `src/timelines/<id>.ts`<br>`buildX(tl, refs, options)`: the motion.
- `src/remotion/<X>Video.tsx`<br>The video: layout, title, labels, zod schema.

Scenes come in two kinds, and both are built with the pieces of `src/scenes/parts/`:

- **Studio.** One object on a backdrop, lit by a procedural environment and filmed by an orbiting camera (`<CameraRig>`).
- **Location.** A place the camera travels through shot by shot (`<ShotCamera>` and `cameraMove`, with focus pulls), lit by real lights (`<SunLight>`, `<Practical>`, `<AreaLight>`). It stands on a mirror floor with puddles (`<MirrorFloor>`) under a gradient sky, with ambient occlusion, a colour grade, and traffic and dust driven by a clock of the timeline.

Two details save an afternoon:

- `@remotion/gsap`'s `useGsapTimeline` only accepts DOM and SVG targets. Scenes that tween three.js objects use the small `useFrameTimeline` hook of `src/remotion/lib/`, with the same contract; the official hook drives the captions.
- The stock `<EffectComposer>` of `@react-three/postprocessing` is assembled over several React commits, so the single frame that Remotion draws comes out black. `src/scenes/parts/SyncComposer.tsx` builds the same chain of effects in one go. Use `<PostFX>` or `<SyncComposer>`.

The whole recipe, step by step, is section 6 of [the project skill](../.claude/skills/motion-3d/SKILL.md) (in Spanish).

---

<sub><a href="../README.md">MotionForge</a> · <a href="commands.md">Commands</a> · <a href="voice.md">Voice</a> · <a href="output.md">Output</a> · <a href="workshop.md">Workshop</a></sub>
