# Voice

From a script to a video whose beats land on the words: the voice, the time of each word and the captions.

The [example reel](../public/audio/README.md) already has its narration, so `npm run reel -- demo` needs none of this.

## With Qwen3-TTS

It runs [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) on a [Modal](https://modal.com) GPU, and needs Python 3.10 or later.

```bash
# once: the client of Modal
npm run voz:setup

# once: sign in at modal.com
npm run voz:login

# once: a clip of each narrator
npm run voz:voces

# the voice of guiones/demo.md
npm run voz -- demo
```

1. **VoiceDesign** turns the description in `voz/narradores.json` into a short reference clip per narrator (European Spanish: epic and deep, friendly, energetic).
2. **Base (voice clone)** reads any script in that voice.
3. **Whisper.cpp** (`@remotion/install-whisper-cpp`) measures when each word is spoken. The captions use the words *you wrote*, on Whisper's clock, and each `[[cue]]` in the script becomes a label of the timeline.

Whisper drifts by a few tenths of a second around pauses. So the pauses are measured from the audio itself and every word next to one is pinned to it; inside a phrase, each word keeps at least the time its letters need.

## With a narration of yours

Qwen3-TTS is free to run and fine for drafts, but commercial voices (ElevenLabs and the like) still sound more natural, above all in Spanish. To use one, or your own recording, make the audio from the text of the script and hand the file over:

```bash
npm run voz -- demo \
  --audio=narration.mp3
```

It is converted to `public/audio/demo.wav` and timed exactly like a Modal voice: captions, cues and the length of the video all follow it.

The example was made this way: AI-generated speech from Higgsfield (Seed Audio 1.5, with the voice described in the prompt: a young man from Madrid, energetic), slowed down 15% with `--ritmo=0.85`. [How to get that voice again](../voz/externas/README.md) is written down, in Spanish.

## English and Spanish

- The narrators speak Spanish. A script in English (`idioma: en`) takes a narration of yours, and Whisper listens to it in English.
- Check the accent before you pick a stock voice: most catalogues are English speakers reading Spanish. A model that takes a description of the voice ("native Castilian Spanish, from Madrid") gets closer.

## What it costs

- A new Modal account (Starter plan) starts with $1 of free credit; adding a payment method unlocks the plan's $30 of free compute per month. A full reel costs a few cents.
- Modal only rents GPUs to accounts with a payment method. Without one, add `--cpu` to any voice command (`npm run voz -- demo --cpu`, `npm run voz:voces -- --cpu`): slower, but it runs on the free credit. The reference clip of a narrator takes about two minutes and a 15-second script about three, a couple of cents each.
- `MF_VOZ_GPU=T4` picks a cheaper GPU.

## The narrators

Their reference clips are in `voz/voces/`, so they sound the same on every machine. VoiceDesign does not always obey the description: `energico` comes out high-pitched even when asked for a low male voice. Listen to a clip before building on it, and make one again with `npm run voz:voces -- <name> --forzar` after editing `voz/narradores.json`.

---

<sub><a href="../README.md">MotionForge</a> · <a href="commands.md">Commands</a> · <a href="formats.md">Formats</a> · <a href="output.md">Output</a> · <a href="workshop.md">Workshop</a></sub>
