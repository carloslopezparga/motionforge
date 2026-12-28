# Scripts in English

The twenty templates of [`guiones/`](..), in English: the same scenes, colours, figures and marks, with other words. They are the ones you see in [the gallery](https://motionforge-gamma.vercel.app/gallery).

```bash
npm run stills -- --guion=en/datos      # four frames, to look at
npm run reel -- en/datos                # out/en-datos-master.mp4 and out/en-datos-instagram.mp4
npm run voz -- en/datos --audio=x.mp3   # with a narration of yours: captions and beats follow it
```

`idioma: en` in the header tells the scene to write in English what it writes by itself: `12,800` instead of `12.800`, the date on a screen, the word on a button. It also tells Whisper which language to listen for. Without a narration the video is silent, because the narrators that come with the template speak Spanish.

What each field of the header takes is in [`guiones/README.md`](../README.md), in Spanish, and in [the README of the repository](../../README.md#formats), in English.
