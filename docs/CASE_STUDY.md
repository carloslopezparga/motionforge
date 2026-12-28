[← README](../README.md) &nbsp;·&nbsp; [En español](CASE_STUDY.es.md)

# The same second, everywhere

A scene of MotionForge is animated once. The website plays it, the gallery lets you drag it back and forth, and the video is made from it frame by frame: on a laptop, on one of GitHub's machines or in a visitor's own browser.

This page is about what it takes for second 6.7 to be the same picture in all of them, and about the six things that got in the way.

<picture>
  <source media="(max-width: 600px)" srcset="readme/same-second-tall.webp">
  <img src="readme/same-second-wide.webp" width="100%" alt="The same frame of a video, four times: in the live player of the gallery, in the file a visitor downloads, in a draft and in the final render. Five towers at dusk over their reflection, with the title halfway up in exactly the same place in all four. Enlarged, the final has the slight blur of a moving camera.">
</picture>

Second 6.7, with the title halfway up. The final also has the slight blur of a camera that is moving.

You can check it on your own screen: open [any format](https://motionforge-gamma.vercel.app/gallery/datos) and press "Compare it with the final video". The final frame is laid over the one your browser has just drawn, with a bar to drag between them.

| Who asks for the picture | What it gets |
|---|---|
| The website and the gallery | the timeline, played live |
| A visitor who presses "Download the video" | 1080×1920, in 8 to 20 seconds on a Mac with a graphics card |
| GitHub's Mac, for a draft | 1080×1920, in about a minute |
| GitHub's Mac, at final quality | drawn at 2160×3840, in about 8 minutes |
| The laptop it was written on, at final quality | the same, in 11 to 19 minutes |

Times for videos of 9 or 10 seconds: 270 to 310 frames.

## 1. The rule: a scene does not know what time it is

- **The component draws the final pose** and never moves. One function, `buildX(tl, refs)`, puts all the motion on a timeline that somebody else runs.
- **The state at second T depends on T alone.** No clocks, no random numbers without a seed, nothing remembered from the frame before. The smoke, the traffic and the film grain are functions of time too.
- **So nobody has to start at the beginning.** Six browser tabs can draw six parts of the same video at once, and the gallery can [open the timeline](https://motionforge-gamma.vercel.app/gallery/datos#timeline) and put you anywhere in it.

It can be tested: the same frame, rendered twice at final quality, came out as the same file, byte by byte. With the title on screen, 210 pixels of 8.3 million changed, by two levels at most, all of them inside the title. That is Chrome smoothing text, not the scene.

## 2. Six things that got in the way

- **The first frame was black.** The usual effects library builds its chain over several steps, after the scene is mounted. On a page nobody notices, because the next frame is already right. A render draws exactly one frame and leaves. [`SyncComposer`](../src/scenes/parts/SyncComposer.tsx) builds the whole chain before the first draw.
- **Twice the resolution, half the glow.** The effects measured their radius in screen pixels. At 2160×3840 the halos reached half as far, the background was half as blurred, and the grain was averaged away when the picture was reduced. Now everything is measured in pixels of the composition and multiplied by the scale of the render.
- **A blank video that said "done".** On 9 December 2026 a final render took 2 minutes instead of 11 and weighed 3 MB. The graphics card had dropped all six tabs, every frame was a title over nothing, and no program had failed. Now a scene that loses its card [stops the render](../src/remotion/lib/ContextGuard.tsx), which starts again with half the tabs.
- **Motion blur needs a past, and a frame has none.** The usual trick mixes each frame with the one before, which breaks the rule. Here every final frame is the average of eight instants, a fraction of a frame apart, and each one is asked to the same timeline.
- **A scene that thought it was being watched.** To draw a video inside a web page, the scene has to know that it is rendering and not playing. It was asking a global switch, which there says "page". Now it asks the [hook](https://www.remotion.dev/docs/use-remotion-environment) of the tree it hangs from.
- **A comma that took a line.** To draw a text inside a page, the renderer asks where each word is by cutting the text around it. The cut undoes the kerning between a letter and its comma, and the line grows by two or three pixels. On an iPhone, a subtitle with just enough room was on one line for some of its words and on two for the others. Now the browser [breaks the lines once](../src/remotion/lib/SetLines.tsx) and they stay as they are.

## 3. When there is a voice, the voice runs the clock

Beats are labels, not seconds. In a script, `[[titulo]]` marks the word where the title has to land, and the timeline stretches to the narration.

Whisper says when each word is spoken, but it drifts by a few tenths of a second around the pauses, which is where a beat usually is. So the silences are measured in the audio itself and the words next to them are pinned there.

## 4. What is not the same

- **The live version is lighter.** On a page there are 16 milliseconds for each frame: no motion blur, a lower pixel ratio, and fewer effects on a slow device. A phone that cannot keep up gets a video.
- **The video made in the browser is a good draft,** not the final: 1080 pixels, without motion blur or voice.
- **The final costs what it costs.** With a mirror for a floor, a final frame draws the scene sixteen times: eight instants, twice each.

## What it takes

1. **One clock,** and nobody else looking at theirs.
2. **State from time alone.** If a frame needs the one before, it will be wrong in some order.
3. **Sizes in the picture's own pixels,** not in the screen's.
4. **Loud failures.** A render that ends is not a render that is right.
5. **Eyes.** Every change of the picture is looked at, frame by frame, before it is called finished.
