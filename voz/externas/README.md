# voz/externas

Voces hechas fuera del proyecto que se quieren repetir en más vídeos. Cada una
guarda una muestra y la receta con la que se hizo.

## madrid-energica

La voz del reel de ejemplo: hombre joven, castellano de Madrid, tono medio,
ritmo de reel. `madrid-energica.mp3` es la toma aprobada (dice el guion
`demo`, 7,6 s).

- **Dónde:** Higgsfield (higgsfield.ai), modelo de audio **Seed Audio 1.5**
  (`seed_audio_1_5`), sin voz de catálogo: la voz se describe en el prompt.
  Fecha: 2026-12-04. Coste: unos 1,5 créditos por un guion de 25 palabras.
- **Prompt** (el texto entre comillas es el del guion, tal cual):

  ```
  Narrator (young man from Madrid, medium-pitched voice, native Castilian
  Spanish, energetic upbeat reel voice-over) says: "<texto del guion>"
  Speech only, no music.
  ```

- **Para repetir la misma voz** en otro guion: sube `madrid-energica.mp3` como
  referencia de audio y añade al paréntesis `, voice of @Audio 1`. Solo con la
  descripción sale una voz parecida, no la misma. (La referencia de audio se
  probó con otra muestra y siguió su timbre; con esta aún no: escucha el
  resultado antes de darlo por bueno.)
- **Por qué no una voz de catálogo:** las de Higgsfield (ElevenLabs, MiniMax…)
  son todas de habla inglesa y leen el español con acento prestado.
- **Para montarla:** `npm run voz -- <guion> --audio=<archivo descargado> --ritmo=0.85`.
  La toma sale rápida (unas 3,3 palabras por segundo). `--ritmo=0.85` la
  reproduce un 15 % más lenta sin cambiarle el tono ni la entonación: así
  está montada en el reel de ejemplo (8,9 s de voz, vídeo de unos 10 s).
  El reel de ejemplo se rehace tal cual con:

  ```
  npm run voz -- demo --audio=voz/externas/madrid-energica.mp3 --ritmo=0.85 --narrador=higgsfield-seed-madrid
  ```
