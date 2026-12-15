# Fonts

All five typefaces are distributed under the
[SIL Open Font License 1.1](https://openfontlicense.org/), which allows using,
bundling and redistributing them, including commercially.

| File                               | Typeface             | Copyright                                          | Source                                             |
| ---------------------------------- | -------------------- | -------------------------------------------------- | -------------------------------------------------- |
| `BigShouldersDisplay-latin.woff2`  | Big Shoulders Display | The Big Shoulders Project Authors                  | https://github.com/xotypeco/big_shoulders          |
| `IBMPlexSans-latin.woff2`          | IBM Plex Sans        | IBM Corp. ("Plex" is a reserved font name)         | https://github.com/IBM/plex                        |
| `IBMPlexMono-500-latin.woff2`      | IBM Plex Mono        | IBM Corp. ("Plex" is a reserved font name)         | https://github.com/IBM/plex                        |
| `Syne-latin.woff2`                 | Syne (variable, 400–800) | The Syne Project Authors                       | https://gitlab.com/bonjour-monde/fonderie/syne-typeface |
| `InstrumentSans-latin.woff2`       | Instrument Sans (variable, 400–700) | The Instrument Sans Project Authors | https://github.com/Instrument/instrument-sans      |

The first three files are the Latin subsets served by Google Fonts. They are
loaded by `src/app/fonts.ts` (website) and `src/remotion/lib/fonts.ts`
(videos).

Syne and Instrument Sans are the website's design-system faces (headings and
text, see `.design/DESIGN.md`); only `src/app/fonts.ts` loads them, never a
video. Both files are the Latin weight-axis subsets published by Fontsource
(`@fontsource-variable/syne` 5.3.1 and `@fontsource-variable/instrument-sans`
5.3.1, `files/*-latin-wght-normal.woff2`), copied unchanged.
