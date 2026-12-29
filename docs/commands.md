# Commands

What they make lands in `out/`, which stays out of git. Most names are in Spanish, like the scripts and the project skill.

## See it and change it

- `npm run dev`<br>The website, with hot reload, at `localhost:3000`.
- `npm run studio`<br>Remotion Studio: texts, colours and parameters by hand.

## Draw it

- `npm run stills -- Revelado`<br>Four key frames of a format, at final quality, in `out/stills/`.
- `npm run stills -- --guion=demo`<br>The same for the video of a script. `--borrador` draws them at 1080 px.
- `npm run reel -- demo`<br>`guiones/demo.md` at final quality: a 2160×3840 master and a 1080×1920 file for Instagram.
- `npm run reel -- demo --borrador`<br>A quick look at 1080 px (`out/demo-borrador.mp4`); never for publishing.
- `npm run reel -- demo --horizontal`<br>The same scene in 16:9 (3840×2160 master and 1920×1080).
- `npm run reel -- en/datos`<br>A script of `guiones/en/`, with everything in English.
- `… --prop.producto=caja`<br>One field changed without touching the script, in `stills` and in `reel`: `--prop.titulo="My town,\nin numbers"`.
- `npm run perfil`<br>Seamless loops for a README: [how they work](output.md#loops-for-a-github-profile).

## Give it a voice

- `npm run voz -- demo`<br>Script → voice (Modal) → the time of each word (Whisper).
- `npm run voz -- demo --cpu`<br>The same without a GPU, for a Modal account with no payment method.
- `npm run voz -- demo --prueba`<br>The voice built into Windows, to try it without Modal.
- `npm run voz -- demo --audio=x.mp3`<br>A narration made elsewhere: another TTS, a recording.
- `… --audio=x.mp3 --ritmo=0.85`<br>The same, played 15% slower at the same pitch (0.7–1.3).
- `npm run voz:setup` and `npm run voz:login`<br>Once: the client of Modal, and signing in.
- `npm run voz:voces`<br>The reference clips of the three narrators.
- `npm run subtitulos -- demo`<br>Whisper again, and nothing else.

More in [Voice](voice.md).

## Measure it

- `npm run nitidez -- a.png b.png`<br>Sharpness: two frames side by side at 100%.
- `npm run colores -- references/x.jpg`<br>Proposes the three colours of a video from a picture.
- `npm run medir -- video.mp4`<br>A contact sheet and the measurements of a video (cuts, movement, pauses, light, palette), in `out/medir/`. `--comparar=ref.mp4` puts two videos face to face.

## Keep the website up to date

- `npm run formatos:thumbs`<br>Poster and hover clip of every format in both languages, for the gallery and the skill.
- `npm run skills:sync`<br>Writes the list of formats of the skill again, from `src/formats/`.
- `npm run web:fallback`<br>The MP4 and the poster that slow devices get instead of the live canvas.
- `npm run optimize:model -- file.glb`<br>gltfpack (compresses it) and gltfjsx (a typed component).
- `npm run taller -- folder`<br>Brings machines made in Blender into [the workshop](workshop.md), compressed.

## Check it

- `npm run typecheck` · `npm run lint` · `npm test`<br>The tests compare the experiments of the workshop with the Python they come from.
- `npm run build && npm run test:download`<br>Presses "Download the video" in a real Chrome and looks at the file it gives.
- `npm run build && npm run test:slow`<br>What a computer without a graphics card gets: the recording, and a page that still answers.
- `npm run build && npm run test:translated`<br>The page translated by the browser: after the same presses, it says the same as the plain one.
- `npm run build && npm run test:modes`<br>Windows' high contrast, which takes the backgrounds away: what is chosen is still seen, and so are the charts. On paper and without JavaScript, every part of a machine is told.

---

<sub><a href="../README.md">MotionForge</a> · <a href="formats.md">Formats</a> · <a href="voice.md">Voice</a> · <a href="output.md">Output</a> · <a href="workshop.md">Workshop</a></sub>
