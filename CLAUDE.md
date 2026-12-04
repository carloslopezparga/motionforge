# MotionForge

Plantilla de motion graphics 3D: cada escena se anima con **una** timeline de
GSAP que comparten la web (Next.js) y los vídeos (Remotion).

**Antes de tocar escenas, timelines, estilos, composiciones, guiones o voz,
carga la skill `motion-3d`** (`.claude/skills/motion-3d/SKILL.md`). Sus reglas
de arquitectura son inviolables; las tres que más se rompen sin querer:

- Nada se anima en `useFrame`: el movimiento va en `src/timelines/buildX(tl, refs)`.
- Postprocesado con `<PostFX>` / `<SyncComposer>`, nunca `<EffectComposer>`.
- Ningún cambio visual se da por terminado sin renderizar y **mirar**
  fotogramas: `npm run stills -- Reel`.

## Comandos

| Comando                          | Qué hace                                              |
| -------------------------------- | ----------------------------------------------------- |
| `npm run dev`                    | Web en http://localhost:3000 (`/` y `/galeria`)       |
| `npm run studio`                 | Remotion Studio                                       |
| `npm run stills -- Reel`         | Fotogramas clave en `out/stills/`                     |
| `npm run reel -- demo`           | `out/demo-forja.mp4` (`--formato=16:9` para horizontal) |
| `npm run voz -- demo --cpu`      | Voz (Modal) + subtítulos (Whisper). `--cpu`: sin GPU (cuenta sin tarjeta). `--prueba`: sin Modal |
| `npm run voz -- demo --audio=x.mp3` | Usa una locución hecha fuera (otro TTS, una grabación). `--ritmo=0.85`: un 15 % más lenta, mismo tono |
| `npm run voz:voces`              | Crea los 3 narradores en `voz/voces/`                 |
| `npm run styles:thumbs`          | Miniaturas de estilos + sincroniza la skill           |
| `npm run web:fallback`           | MP4 y póster de reserva para móviles lentos           |
| `npm run optimize:model -- x.glb`| gltfpack + gltfjsx                                    |
| `npm run typecheck` / `lint`     | Comprobaciones                                        |

## Convenciones

- El usuario no usa la terminal: ejecuta tú los comandos y, si hace falta que
  pulse algo (login de GitHub o Modal), dile exactamente qué.
- Código y comentarios en inglés; guiones, web y skill en español; README en inglés.
- Commit con mensaje claro cada vez que algo funcione, y `git push origin main`.
- Solo assets procedurales, CC0 o propios, anotados en el README de su carpeta.
