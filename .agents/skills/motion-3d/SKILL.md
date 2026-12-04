---
name: motion-3d
description: Reglas y flujo de trabajo de MotionForge para crear o modificar escenas 3D animadas (React Three Fiber + GSAP) que funcionan a la vez en la web (Next.js) y en vídeo (Remotion). Cubre la arquitectura escena + timeline compartida, el flujo guion → voz → subtítulos → escena → revisión → MP4, los estilos visuales y la checklist de calidad. Úsala siempre que se toque src/scenes, src/timelines, src/styles, src/remotion, guiones/ o voz/, o cuando se pida un reel, un vídeo, una animación o una sección 3D para la web.
---

# Motion 3D (MotionForge)

Una escena se anima **una sola vez** y se ve igual en la web y en el vídeo.
Todo lo demás de este documento existe para proteger esa idea.

## 1. Reglas de arquitectura (inviolables)

1. **Escena = componente + builder.** Cada escena es un componente R3F
   declarativo en `src/scenes/` que dibuja su **pose final** y no se mueve, más
   una función `buildX(tl, refs, options)` en `src/timelines/` que rellena la
   timeline de GSAP que recibe. El componente publica sus objetos animables en
   `refs`; el builder los anima. El builder nunca crea, reproduce, busca ni
   mata la timeline: el reloj es de quien llama.
2. **Web:** `useGSAP` reproduce esa timeline, sola o con `ScrollTrigger`
   (`src/app/_components/SceneStage.tsx`).
3. **Vídeo:** `<ThreeCanvas>` + `<FrameTimeline>` (`useFrameTimeline`) la
   coloca en `frame / fps` en cada fotograma. Para animaciones de **solo DOM**
   (subtítulos) se usa el `useGsapTimeline` oficial de `@remotion/gsap`; ese
   hook rechaza objetos de three.js, por eso el 3D usa `useFrameTimeline`.
4. **Nada de animaciones en `useFrame`.** Únicas excepciones: (a) efectos
   exclusivos de la web y siempre desactivables (el ratón: prop `interactive`,
   apagado por defecto); (b) el dibujado de `SyncComposer`, que no anima.
5. **Un solo motor: GSAP.** Nada de react-spring, Theatre.js, framer-motion ni
   `@keyframes` CSS para algo que deba salir en el vídeo.
6. **Determinismo.** El estado en el instante T depende solo de T. Prohibido
   `Math.random()` (usa `createRandom(seed)` de `src/lib/prng.ts`), `Date`,
   `performance.now()` y callbacks con efectos dentro del builder. El grano
   también lo mueve la timeline (`grain.seed`).
7. **Tiempos con etiquetas.** Los tweens se colocan con labels/cues (`"forma"`,
   `"titulo+=0.5"`), no con números sueltos: en los reels esos momentos vienen
   de la voz.
8. **El builder tolera `refs.three === null`.** En móviles lentos el canvas se
   sustituye por un vídeo o un póster y solo se anima el texto.
9. **Postprocesado: siempre `<PostFX>` / `<SyncComposer>`**
   (`src/scenes/parts/`), nunca el `<EffectComposer>` de
   `@react-three/postprocessing`: ese se monta en varios pasos y Remotion pinta
   el primer fotograma en negro. Lo que cambie con el tiempo (bloom, bokeh) se
   anima por ref desde la timeline, no por props de React.
10. **Cámara:** no uses `<PerspectiveCamera makeDefault>`. Reutiliza la cámara
    por defecto de R3F con `<primitive object={camera} />` dentro de los grupos
    `cameraOrbit` / `cameraDolly` (ver `ObjectReveal.tsx`).
11. **El texto es DOM** (`SceneText` + atributos `data-mf`): nítido,
    seleccionable y legible por buscadores. Texto 3D solo si la idea lo exige.
12. **Assets:** geometría procedural o modelos/HDRI **CC0 o propios**. Cada
    archivo que entre en `public/models` o `public/hdri` se apunta con su
    origen y licencia en el `README.md` de esa carpeta. Ante la duda, no entra.

## 2. Mapa del proyecto

| Carpeta                  | Qué hay                                                              |
| ------------------------ | -------------------------------------------------------------------- |
| `src/scenes/`            | Componentes R3F declarativos. `parts/` = piezas compartidas (PostFX, SyncComposer, luces, grano). |
| `src/timelines/`         | Un `buildX(tl, refs, options)` por escena. Compartido web/vídeo.     |
| `src/styles/`            | Estilos visuales como datos (`forja`, `estudio`, `pulso`).           |
| `src/app/`               | Web (Next.js App Router). `/` y `/galeria`.                          |
| `src/remotion/`          | Composiciones: `Reel` 1080×1920, `Showcase` 1920×1080, fondos web.   |
| `guiones/`               | Guiones `.md` (formato en `guiones/README.md`).                      |
| `voz/`                   | App de Modal (Qwen3-TTS) y voces de referencia en `voz/voces/`.      |
| `public/audio/`          | `<guion>.wav` + `<guion>.json` (palabras y cues).                    |
| `public/models`, `hdri`  | Assets 3D. Vacías por defecto: la escena de ejemplo es procedural.   |
| `references/`            | Imágenes de referencia para comparar (ver `references/README.md`).   |
| `out/`                   | Renders. No se sube a git.                                           |

## 3. Flujo: guion → voz → subtítulos → escena → revisión → MP4

```
guiones/<x>.md                 1. Escribe el guion (cabecera + texto + [[marcas]])
npm run voz -- <x>             2+3. Voz (Modal) y subtítulos (Whisper) → public/audio/<x>.wav + .json
npm run studio                 4. Ajusta título/estilo/color en Remotion Studio (composición Reel)
npm run stills -- Reel         5. Fotogramas clave → out/stills/  → MIRARLOS (sección 5)
npm run reel -- <x>            6. out/<x>-<estilo>.mp4
```

- `npm run voz -- <x> --prueba` usa la voz de Windows: sirve para probar todo
  sin Modal. `npm run subtitulos -- <x>` repite solo la medición.
- Modal solo alquila GPU a cuentas con método de pago. Sin él, añade `--cpu`
  (`npm run voz -- <x> --cpu`): unos 3 minutos por guion de 15 s, céntimos del
  crédito gratis. Si Modal responde «Please add a payment method», es esto.
- Locución hecha fuera (ElevenLabs, Higgsfield, una grabación):
  `npm run voz -- <x> --audio=C:\ruta\locucion.mp3`. Tiene que decir el texto
  del guion; se convierte a `public/audio/<x>.wav` y se mide igual. Las voces
  comerciales suenan más naturales que Qwen, sobre todo en español: Qwen para
  borradores, la de pago para el vídeo final si el usuario la tiene.
- Voz en castellano: las voces de catálogo de Higgsfield son todas de habla
  inglesa y leen el español con acento. Usa su modelo Seed Audio 1.5 con la
  voz descrita en el prompt; la receta y la muestra de la voz del ejemplo
  («madrid-energica», la típica de reel: hombre joven, tono medio, enérgica)
  están en `voz/externas/`. Para repetir una voz, pasa su muestra como
  referencia de audio. Di el coste en créditos antes de generar.
- Whisper se desvía unas décimas alrededor de las pausas; `subtitulos` mide
  los silencios del audio y ancla a ellos cada palabra vecina («Pausas de la
  voz ajustadas: n de n»): primero las pausas claras, después los huecos
  cortos de una voz rápida, solo donde el guion tiene coma o punto. Dentro de
  cada frase reparte el tiempo para que ninguna palabra quede aplastada. Si
  alguna pausa no se ajusta, mira ese tramo en un still.
- Una voz rápida acorta el vídeo (dura lo que la locución más el cierre) y
  junta los golpes: comprueba en los stills que el título sigue ≥ 1,5 s quieto.
- Si al usuario le gusta la entonación de una toma pero va rápida (o lenta),
  no la regeneres: `--audio=<archivo> --ritmo=0.85` la reproduce un 15 % más
  lenta con el mismo tono (0.7–1.3). Es gratis y no cambia la interpretación;
  una toma nueva sí la cambia.
- No puedes oír el audio: comprueba cada voz nueva transcribiéndola con
  Whisper (que diga el guion entero) y dile al usuario que la escuche. La voz
  `energico` sale aguda aunque se pida grave; avísalo antes de usarla.
- Los cues (`[[forma]]`, `[[titulo]]`, `[[cierre]]`) llegan al builder como
  `options.cues` en segundos. Una marca = inicio de la palabra siguiente.
- Narradores: `epico`, `cercano`, `energico` (`voz/narradores.json`). Su clip
  de referencia (wav + texto) vive en `voz/voces/<nombre>/` y se crea una vez
  con `npm run voz:voces`.
- 16:9: `npm run reel -- <x> --formato=16:9`.

## 4. Crear una escena nueva

1. `src/timelines/miEscena.ts`: tipos de refs (estructurales: `{ position, rotation, scale }`),
   cues por defecto y `buildMiEscena(tl, refs, options)`. Copia la cabecera de
   reglas de `objectReveal.ts`.
2. `src/scenes/MiEscena.tsx`: pose final, `memo`, publica refs en un
   `useLayoutEffect` y llama a `onReady`. Usa `<StudioLights>` y `<PostFX>`.
   Acepta `style`, `placement`, `fill`, `quality`, `resolveAsset`.
3. Vídeo: composición en `src/remotion/` con `<ThreeCanvas>` +
   `<FrameTimeline build={...}>` y esquema zod; regístrala en `Root.tsx`.
4. Web: úsala desde `SceneStage` (o un stage equivalente) con `useGSAP`.
5. Revisión de la sección 5 antes de darla por buena.

## 5. Revisión obligatoria antes de dar nada por terminado

**No se da por terminado ningún cambio visual sin mirar fotogramas reales.**

1. Renderiza 3-4 fotogramas clave:
   `npm run stills -- Reel` (por defecto 12 %, 30 %, 55 % y 97 % de la duración).
   Es un envoltorio de `npx remotion still`; a mano sería
   `npx remotion still Reel out/stills/reel.png --frame=90`.
   Opciones útiles: `--estilo=pulso`, `--guias` (zonas seguras), `--frames=0,45,-1`,
   `--seg=2.5,5.8,7.9` (segundos: con voz, pide un fotograma justo después de
   cada `[[marca]]` y otro en mitad de cada frase para leer los subtítulos).
2. **Abre las imágenes y míralas** (herramienta Read sobre cada PNG). No vale
   suponer que están bien porque el render no dio error.
3. Compáralas con las de `references/` (si las hay) y con la miniatura del
   estilo en `styles/<id>/`: encuadre, contraste, color, cantidad de brillo.
4. Repasa la checklist de la sección 6. Corrige y vuelve al paso 1 hasta que
   no quede nada que arreglar.
5. Si tocaste el formato, repite con `Showcase` (16:9). Si tocaste un estilo,
   repite con los tres (`--estilo=`) y regenera miniaturas: `npm run styles:thumbs`.
6. Web: `npm run dev` y abre `/?t=3` (congela la timeline de la web en el
   segundo 3) en escritorio y a 375 px de ancho. Consola sin errores.
7. Solo entonces: `npm run reel -- <guion>` y mira el MP4 entero una vez.

## 6. Checklist de calidad

Detalle y valores de partida en [checklist.md](checklist.md).

- **Iluminación:** una luz principal clara, un contraluz que separe el objeto
  del fondo y un relleno suave. Ninguna cara importante en negro puro.
- **HDRI / entorno:** reflejos reconocibles en los metales; entorno procedural
  (`Lightformer`) o HDRI CC0 ≤ 2K anotado en `public/hdri/README.md`.
- **Postprocesado:** el bloom acompaña, no tapa (se siguen viendo las aristas
  del núcleo); la profundidad de campo enfoca el objeto; el grano se intuye,
  no ensucia; viñeta suave.
- **Easings:** entradas con `out` (`expo.out`, `power3.out`), cámara con
  `inOut`, giros continuos con `none`. Nunca `linear` en una entrada.
- **Timing:** algo ocurre en el primer segundo; el golpe coincide con su
  palabra; el título queda quieto al menos 1,5 s; ningún tramo muerto > 2 s.
- **Encuadre 9:16:** nada importante fuera de las zonas seguras de Instagram
  (arriba 250 px, abajo 440 px, izquierda 64 px, derecha 150 px en la mitad
  inferior). Compruébalo con `--guias`. El recorte 4:5 del feed no corta el título.
- **Tipografía:** título ≥ 120 px en 1080 de ancho, máximo 2-3 líneas,
  contraste AA sobre el fondo, sin viudas; subtítulos de voz ≥ 64 px.
- **Rendimiento web:** canvas con carga diferida, `PerformanceMonitor` +
  `AdaptiveDpr`, DPR ≤ 1,5, pausa fuera de pantalla, vídeo/póster de reserva
  generados (`npm run web:fallback`), `prefers-reduced-motion` respetado.

## 7. Estilos

Un estilo es un archivo de datos en `src/styles/`. La carpeta
[styles/](styles/) de esta skill guarda una copia del código y la miniatura de
cada uno para elegir sin renderizar. Instrucciones para crear o retocar uno en
[styles/README.md](styles/README.md). La web los enseña en `/galeria`.

## 8. Referencias

Antes de diseñar una escena o un estilo nuevo, mira `references/` en la raíz
del proyecto. Cómo recogerlas y cómo comparar: [references/README.md](references/README.md).

## 9. Git

Un commit con mensaje claro cada vez que algo funcione (y esté revisado), y
`git push origin main`. No se suben `out/`, `whisper.cpp/`, `.venv/` ni
`node_modules/`.
