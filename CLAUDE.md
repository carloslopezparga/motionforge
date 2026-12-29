# MotionForge

Plantilla de motion graphics 3D: cada escena se anima con **una** timeline de
GSAP que comparten la web (Next.js) y los vídeos (Remotion).

**Antes de tocar escenas, timelines, estilos, composiciones, guiones o voz,
carga la skill `motion-3d`** (`.claude/skills/motion-3d/SKILL.md`). Sus reglas
de arquitectura son inviolables; las tres que más se rompen sin querer:

- Nada se anima en `useFrame`: el movimiento va en `src/timelines/buildX(tl, refs)`.
- Postprocesado con `<PostFX>` / `<SyncComposer>`, nunca `<EffectComposer>`.
- Ningún cambio visual se da por terminado sin renderizar y **mirar**
  fotogramas: `npm run stills -- <Formato>`.
- Nada se enseña sin su nota de dirección de arte: seis apartados de 0 a 2,
  mínimo 10 de 12 y ningún 0 (sección 7 de la skill).

No hay estilos que elegir: cada **formato** (`src/formats/`, `/galeria`) es una
escena con su luz y su postprocesado, y cada vídeo lleva sus tres colores
(`colorPrincipal`, `colorSecundario`, `fondo`). La calidad máxima es la que
sale por defecto; `--borrador` solo para pruebas intermedias.

## Comandos

| Comando                          | Qué hace                                              |
| -------------------------------- | ----------------------------------------------------- |
| `npm run dev`                    | Web en http://localhost:3000: `/`, `/galeria`, `/taller` y, en inglés, `/en`, `/gallery`, `/workshop` |
| `npm run studio`                 | Remotion Studio                                       |
| `npm run stills -- Revelado`     | Fotogramas clave en `out/stills/` a calidad final. `--guion=demo`, `--horizontal`, `--borrador` (1080 px), `--prop.producto=caja` (cambia un parámetro) |
| `npm run reel -- demo`           | Calidad final: `out/demo-master.mp4` (2160×3840) y `out/demo-instagram.mp4` (1080×1920). `--horizontal`, `--borrador` |
| `npm run nitidez -- a.png b.png` | Compara dos fotogramas a 100 % en `out/nitidez/`      |
| `npm run colores -- references/x.jpg` | Propone los tres colores de un vídeo a partir de una referencia |
| `npm run medir -- video.mp4`     | Hoja de contacto y medidas (cortes, movimiento, pausas, brillo, paleta) en `out/medir/`. `--comparar=referencia.mp4` enfrenta los dos vídeos |
| `npm run voz -- demo --cpu`      | Voz (Modal) + subtítulos (Whisper). `--cpu`: sin GPU (cuenta sin tarjeta). `--prueba`: sin Modal |
| `npm run voz -- demo --audio=x.mp3` | Usa una locución hecha fuera (otro TTS, una grabación). `--ritmo=0.85`: un 15 % más lenta, mismo tono |
| `npm run voz:voces`              | Crea los 3 narradores en `voz/voces/`                 |
| `npm run formatos:thumbs`        | Póster y miniatura animada de cada formato + sincroniza la skill |
| `npm run web:fallback`           | MP4 y póster de reserva para móviles lentos           |
| `npm run optimize:model -- x.glb`| gltfpack + gltfjsx                                    |
| `npm run taller -- carpeta`      | Trae al taller las máquinas exportadas de Blender. Cómo funciona: `docs/workshop.md` |
| `npm run typecheck` / `lint` / `npm test` | Comprobaciones. Las pruebas (`tests/`) comparan los experimentos del taller con el Python del que salen |
| `npm run build` y `npm run test:download` | Pulsa «Descargar el vídeo» en un Chrome de verdad y mira que el archivo no salga vacío (también con «reducir movimiento») |
| `npm run build` y `npm run test:slow` | Lo que ve un ordenador sin tarjeta gráfica: la grabación, y una página que responde |
| `npm run build` y `npm run test:translated` | La página traducida por el navegador dice lo mismo que sin traducir. Un texto que cambia va solo en su elemento: `` {`${n} de ${m}`} ``, no `{n} de {m}` |
| `npm run build` y `npm run test:modes` | Con el contraste alto de Windows, que quita los fondos, se ve lo elegido y se ven los gráficos; en papel y sin JavaScript, se cuentan todas las partes de una máquina |

## Convenciones

- Ejecuta tú los comandos. Si una persona tiene que pulsar algo (entrar en
  GitHub o en Modal), di exactamente qué.
- Código y comentarios en inglés; README y `docs/` en inglés; skill y comandos en español. La web y las
  plantillas van en los dos idiomas: lo que se añada en uno se añade en el otro (`npm test` lo comprueba).
- Commit con mensaje claro cada vez que algo funcione, y `git push origin main`.
- Solo assets procedurales, CC0 o propios, anotados en el README de su carpeta.
- El trabajo de otros se estudia fuera del repo y se reescribe: no se copia
  código sin licencia (los addons de three.js, MIT, sí valen).
