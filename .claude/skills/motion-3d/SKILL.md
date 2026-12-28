---
name: motion-3d
description: Reglas y flujo de trabajo de MotionForge para crear o modificar escenas 3D animadas (React Three Fiber + GSAP) que funcionan a la vez en la web (Next.js) y en vídeo (Remotion). Cubre la arquitectura escena + timeline compartida, los formatos de vídeo y cuándo usar cada uno, los tres colores de cada vídeo, el flujo guion → voz → subtítulos → escena → revisión → MP4, la calidad de salida (máster y entrega), la dirección de arte con su nota mínima (10 de 12), cómo medir y seguir un vídeo de referencia y cómo pasar un motion 2D a 3D. Úsala siempre que se toque src/scenes, src/timelines, src/formats, src/remotion, guiones/ o voz/, o cuando se pida un reel, un vídeo, una animación o una sección 3D para la web.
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
   (`src/app/_components/SceneStage.tsx`). La galería reproduce el propio
   componente de vídeo con `@remotion/player`.
3. **Vídeo:** `<ReelShell>` (`src/remotion/lib/`) monta `<ThreeCanvas>` +
   `<FrameTimeline>` (`useFrameTimeline`), que coloca la timeline en
   `frame / fps` en cada fotograma. Para animaciones de **solo DOM**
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
   también lo mueve la timeline (`addGrain` de `src/timelines/shared.ts`).
7. **Tiempos con etiquetas.** Los tweens se colocan con labels/cues (`"forma"`,
   `"titulo+=0.5"`), no con números sueltos: en los reels esos momentos vienen
   de la voz.
8. **El builder tolera `refs.three === null`.** En móviles lentos el canvas se
   sustituye por un vídeo o un póster y solo se anima el texto.
9. **Postprocesado: siempre `<PostFX>` / `<SyncComposer>`**
   (`src/scenes/parts/`), nunca el `<EffectComposer>` de
   `@react-three/postprocessing`: ese se monta en varios pasos y Remotion pinta
   el primer fotograma en negro. Lo que cambie con el tiempo (bloom, bokeh) se
   anima por ref desde la timeline, no por props de React. `GrainEffect`
   (grano + dithering) va siempre el último de la cadena. El desenfoque de
   movimiento también vive ahí: `SyncComposer` dibuja cada fotograma varias
   veces pidiéndole a la timeline instantes intermedios; no se simula con
   estelas ni con nada que dependa del fotograma anterior.
10. **Cámara:** no uses `<PerspectiveCamera makeDefault>`. Las dos cámaras del
    proyecto reutilizan la cámara por defecto de R3F: `<CameraRig>` cuando la
    cámara gira alrededor de un objeto (grupos `cameraOrbit` / `cameraDolly`),
    y `<ShotCamera>` cuando recorre una escena plano a plano (la escena
    publica sus `Shot` y la timeline los enlaza con `cameraMove`).
11. **El texto es DOM** (`SceneText` / `ReelTitle` + atributos `data-mf`):
    nítido, seleccionable y legible por buscadores. Etiquetas y contadores
    también. Texto 3D solo si la idea lo exige (la etiqueta impresa en un
    producto, por ejemplo).
12. **Assets:** geometría generada por código o modelos/HDRI **CC0 o propios**.
    Cada archivo que entre en `public/models` o `public/hdri` se apunta con su
    origen y licencia en el `README.md` de esa carpeta. Ante la duda, no entra.
13. **No hay «estilos» que elegir.** La luz, el postprocesado y el ritmo son
    del formato (`look` en `src/formats/<id>.ts`) y no se le ofrecen al usuario
    como opción. Lo que cambia de un vídeo a otro son sus **tres colores** y
    los parámetros propios del formato (secciones 3 y 4).

## 2. Mapa del proyecto

| Carpeta                  | Qué hay                                                              |
| ------------------------ | -------------------------------------------------------------------- |
| `src/formats/`           | Un archivo de **datos** por formato: nombre, cuándo usarlo, colores por defecto, `look` (luz, postprocesado, ritmo), marcas y parámetros. Sin three.js. |
| `src/scenes/`            | Componentes R3F declarativos. `parts/` = el motor compartido: cámaras, luces, suelo espejo, cielo, texturas, partículas, postprocesado. Qué pieza da qué: [motor.md](motor.md). |
| `src/timelines/`         | Un `buildX(tl, refs, options)` por escena. `shared.ts` = tipos y piezas comunes (`addTitle`, `addGrain`, `cameraMove`, `addCallout`, `addClock`, `cuesFromVoice`). |
| `src/remotion/`          | Un `<X>Video.tsx` por formato, el esquema zod (`schema.ts`), `Root.tsx` (composiciones) y `lib/ReelShell.tsx` (el marco común). |
| `src/app/`               | Las direcciones de la web (Next.js App Router), en español (`(es)/`: `/`, `/galeria`, `/taller`) y en inglés (`(en)/`: `/en`, `/gallery`, `/workshop`). Cada página está escrita una vez, para los dos idiomas: la portada en `src/portada/`, la galería en `src/galeria/`, el taller en `src/taller/`. |
| `src/i18n/`              | Direcciones de cada idioma y los textos de los formatos en inglés.  |
| `src/taller/`            | El taller: escenas de Blender con el movimiento ya calculado, que la web reproduce con las mismas reglas (el componente no se mueve, una timeline de GSAP lleva el reloj). Solo web, sin Remotion. Cómo añadir una: `docs/workshop.md`. |
| `guiones/`               | Guiones `.md` (formato en `guiones/README.md`); en `guiones/en/`, las mismas plantillas en inglés. |
| `voz/`                   | App de Modal (Qwen3-TTS) y voces de referencia en `voz/voces/`.      |
| `public/audio/`          | `<guion>.wav` + `<guion>.json` (palabras y cues).                    |
| `public/formatos/`       | Póster, miniatura animada y un fotograma del vídeo final de cada formato (los genera `npm run formatos:thumbs`). |
| `public/models`, `hdri`  | Assets 3D. Vacías por defecto: todo lo incluido es procedural.       |
| `references/`            | Imágenes de referencia para comparar (ver `references/README.md`).   |
| `out/`                   | Renders. No se sube a git.                                           |

Composiciones de Remotion: cada formato tiene dos, con la misma escena y la
misma timeline. `<Formato>` es 1080×1920 (reel) y `<Formato>Horizontal`
1920×1080. El id es el del formato con mayúscula inicial: `revelado` →
`Revelado`, `ReveladoHorizontal`.

## 3. Formatos: cuál usar

Un **formato** es una escena entera: su objeto, su cámara y su timeline, con
su luz y su postprocesado. No es un color ni un filtro.

- La lista, con cuándo usar cada uno, sus parámetros, sus marcas de guion y su
  miniatura, está en [formatos/README.md](formatos/README.md). **Léela antes
  de proponer un vídeo** y mira la miniatura del formato que vayas a usar.
- Elige por **lo que hay que enseñar**, no por gusto: la columna «Cuándo
  usarlo» de esa lista dice para qué sirve cada uno. Si dudas entre dos, di
  cuáles y por qué, y propón uno.
- El formato se indica en la cabecera del guion: `formato: datos`.
- Si ninguno encaja, no fuerces el más parecido: crea uno nuevo (sección 6).
- La web los enseña en `/galeria`, donde se prueban con otro título y otros
  colores («Ponle lo tuyo»); el botón «Usar este formato» copia un
  encargo con los parámetros que hay que rellenar. Cuando el usuario pegue ese
  texto, es el punto de partida: pregunta solo por lo que falte.

### Colores: tres por vídeo

Cada vídeo tiene `colorPrincipal` (la marca: el objeto protagonista, el
brillo, la palabra que se está diciendo), `colorSecundario` (piezas de apoyo y
luces) y `fondo`. Van en la cabecera del guion. El color del texto no se
elige: `resolvePalette` lo calcula a partir del fondo para que cumpla AA.

1. Si el usuario los da, se usan tal cual.
2. Si no, y hay una referencia que marque la paleta:
   `npm run colores -- references/<imagen>` (detalles en
   [references/README.md](references/README.md)). Dile qué tres colores salen.
3. Si no hay ni una cosa ni otra, valen los del formato. Dilo también.

Dentro del `look`, una luz puede usar `"@principal"` o `"@secundario"` para
seguir los colores del vídeo. No añadas colores fijos de marca a un formato.

### Ajustes en vivo

`/galeria/<formato>?ajustes=1` abre un panel (leva) que mueve colores, luz,
bloom, desenfoque, grano y ritmo sobre el vídeo real. «Copiar ajustes» da un
JSON con los tres colores y un bloque `ajustes`: los colores van a la cabecera
del guion y `ajustes` se pasa con `--props=<archivo.json>`. Es para afinar un
vídeo concreto; si el cambio debe ser para siempre, se edita el `look` del
formato.

## 4. Flujo: guion → voz → subtítulos → escena → revisión → MP4

```
guiones/<x>.md                    1. Guion: cabecera (formato, textos, colores, parámetros) + texto + [[marcas]]
npm run voz -- <x>                2+3. Voz (Modal) y subtítulos (Whisper) → public/audio/<x>.wav + .json
npm run stills -- --guion=<x> --borrador   4. Fotogramas de trabajo (1080 px) mientras ajustas
npm run stills -- --guion=<x>     5. Fotogramas de revisión a calidad final → MIRARLOS y puntuarlos (secciones 7 y 8)
npm run reel -- <x>               6. out/<x>-master.mp4 (2160×3840) + out/<x>-instagram.mp4 (1080×1920)
```

- Vídeo en inglés: `idioma: en` en la cabecera y los textos en inglés; la
  escena escribe entonces 12,800 en vez de 12.800, y Whisper escucha en
  inglés. Los narradores hablan español: hace falta una locución (`--audio`).
- Los parámetros propios de cada formato (nombre del producto, lista de
  datos, capas…) van en la cabecera del guion; las listas y objetos, como
  JSON en una línea. Qué acepta cada uno: `formatos/README.md`.
- Sin tarjeta gráfica (una sesión en la nube) o sin ordenador: el flujo
  `render` de GitHub Actions dibuja un guion que ya esté en el repositorio, con
  otro título y otros colores si se piden, y deja el MP4 en la ejecución
  (borrador, unos 2 minutos; final, unos 10). Lo dibuja un Mac con gráfica.
- «Descargar el vídeo», en la página de cada formato, hace el MP4 en el propio
  navegador (`src/galeria/formato/Export.tsx`, `@remotion/web-renderer`), con
  la calidad de un borrador y sin voz. Una escena nueva tiene que salir bien
  también por ahí: lo que dependa de si se está renderizando se pregunta con
  `useRemotionEnvironment()`, nunca con `getRemotionEnvironment()`.
- `npm run studio` abre Remotion Studio para tocar textos, colores y
  parámetros a mano en la barra lateral.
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
- Las marcas (`[[forma]]`, `[[titulo]]`…) llegan al builder como
  `options.cues` en segundos. Una marca = inicio de la palabra siguiente. Cada
  formato tiene las suyas.
- Sin voz no hay palabras donde caer: los momentos usan los segundos del
  formato (`X_CUES`) o los que diga `golpes` en la cabecera, en segundos
  (`golpes: {"titulo": 4.5}`). El hueco mínimo entre uno y otro está en
  `X_PACE`, en la timeline de cada formato, y `resolveTiming` lo hace cumplir
  siempre, también con voz.
- Narradores: `epico`, `cercano`, `energico` (`voz/narradores.json`). Su clip
  de referencia (wav + texto) vive en `voz/voces/<nombre>/` y se crea una vez
  con `npm run voz:voces`. Cada formato sugiere uno (`narradorSugerido`).
- 16:9: añade `--horizontal` a `stills` y a `reel`.

## 5. Calidad de salida

**La calidad máxima es lo que sale por defecto. No hay que pedirla, y nunca se
entrega nada que no venga de ella.** Detalle, medidas y cómo repetir la
comprobación de nitidez: [calidad.md](calidad.md).

| Qué                    | Cómo                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| Fotogramas intermedios | PNG, nunca JPEG (`remotion.config.ts` y los scripts).                |
| Resolución de render   | El doble: 2160×3840 (3840×2160 en horizontal). El 3D se dibuja de verdad a ese tamaño (`dpr` del canvas = escala del render). |
| Máster                 | `out/<x>-master.mp4`: 2160×3840, H.264 High a 100 Mbit/s, AAC 320 kbit/s. `--master=prores` lo saca en ProRes 422 HQ para montar. |
| Entrega                | `out/<x>-instagram.mp4`: 1080×1920, reducido con Lanczos desde los mismos PNG, H.264 High a 20 Mbit/s, AAC 256 kbit/s. |
| Antialiasing           | MSAA 8× en el compositor (`quality="max"`), más el 2× de la reducción. |
| Bandas                 | Dithering triangular de ±1 nivel dentro de `GrainEffect`, antes de pasar a 8 bits. |
| Grano                  | Sutil (0,035–0,05), con el tamaño de un píxel de la entrega para que sobreviva a la reducción. |

Reglas de uso:

- **Pruebas intermedias: siempre `--borrador`** (`stills` y `reel`): 1080 px
  directo, minutos más rápido. Sirve para tiempos, encuadre y textos.
- **Calidad máxima solo para tres cosas:** los stills de revisión, la
  comparación de nitidez y el render final de cada vídeo.
- Un borrador **nunca** se entrega ni se publica: su nombre acaba en
  `-borrador` para que no se confunda.
- Si la tarjeta gráfica pierde el contexto WebGL en un render final, `reel` lo
  corta y lo repite solo con la mitad de pestañas (misma calidad, más lento).
  Si ni con una aguanta MSAA 8× a doble resolución (render en negro o en
  blanco, error de WebGL o de memoria), baja `MSAA.max` a 4 en
  `src/scenes/parts/PostFX.tsx` sin preguntar y dilo al terminar. No bajes la
  escala ni vuelvas a JPEG.
- Di al usuario cuánto va a tardar el render final antes de lanzarlo (los
  tiempos medidos están en `calidad.md`) y lánzalo en segundo plano.
- Si tocas algo que afecte a la imagen de todos los vídeos (PostFX,
  SyncComposer, GrainEffect, `reel.mjs`, `remotion.config.ts`), repite la
  comprobación de nitidez de `calidad.md` y actualiza ese archivo.

## 6. Crear un formato nuevo

Un formato son estas piezas. Copia las de uno que se parezca.

1. `src/formats/<id>.ts`: datos (`FormatMeta`): `nombre`, `descripcion`,
   `cuando`, `narradorSugerido`, `colores`, `look`, `marcas`, `parametros` y
   `ejemplo`. Regístralo en `src/formats/index.ts` (el orden es el de la
   galería). El id va en minúsculas y sin guiones.
2. `src/timelines/<id>.ts`: tipos de refs (estructurales:
   `{ position, rotation, scale }`), cues por defecto y
   `buildX(tl, refs, { palette, look, cues, duration, params })`. Declara lo que
   necesita cada momento tras el anterior (`X_PACE`) y resuélvelos con
   `resolveTiming` (`pace.ts`). Usa `addTitle` y `addGrain` de `shared.ts`. Las reglas están en la cabecera de
   ese archivo.
3. `src/scenes/<X>.tsx`: pose final, `memo`, props `SceneProps<Three, Params>`;
   publica refs en un `useLayoutEffect` y llama a `onReady`. Los colores salen
   de `palette`, nunca escritos a mano. Hay dos maneras de montarla, y se
   elige por lo que se enseña:
   - **Estudio** (un objeto sobre fondo: `revelado`, `producto`,
     `explotada`): `<CameraRig>` o `<ShotCamera>` + `<StudioLights>` +
     luces dentro del plano (`<LightTube>`) + `<ContactShadow>` + `<PostFX>`.
   - **Mesa de trabajo** (un objeto que se hace delante de la cámara:
     `boceto`): `<ShotCamera>` + una lámpara real con sombra + atrezo
     (lápiz, regla, taza con `<Vapour>`) + planos de corte para lo que crece.
   - **Localización** (un sitio que se recorre: `datos`, `maqueta`):
     `<ShotCamera>` + luces reales (`<SunLight>`, `<Practical>`,
     `<AreaLight>`) + suelo (`<MirrorFloor>`) + cielo (`<SkyDome>`, niebla)
     + vida (`<Field>`) + `<PostFX>`; con `look.post.tiltShift` se ve como
     una maqueta. Las piezas y sus costes: [motor.md](motor.md).

   En los dos casos la escena tiene que pasar la nota de la sección 7: si lo
   que estás montando son cajas lisas sobre un fondo vacío, para y mira antes
   el formato que más se le parezca.
4. `src/remotion/<X>Video.tsx`: `resolvePalette` + `patchLook` + `<ReelShell>`
   con `<ReelTitle>`. Su esquema zod en `src/remotion/schema.ts` amplía
   `baseFields` con los parámetros del formato. Dos composiciones en
   `Root.tsx` (`<Id>` y `<Id>Horizontal`) con `defaultProps` escritos ahí
   mismo (iguales al `ejemplo` del formato). Su `build` deja las refs en
   `timeline.data`: de ahí salen los nombres de «La timeline por dentro» de la
   galería.
5. `src/galeria/formato/players.ts`: añade su cargador para la vista en
   directo, y en `FormatLive.tsx` el archivo de su timeline (`TIMELINE_FILES`).
6. Texto que acompaña al 3D (etiquetas, contadores): DOM dentro de
   `<ReelShell>`, con `data-mf="…"`, animado por la timeline. Un contador se
   anima con un tween de GSAP sobre `textContent` con `snap`. Una etiqueta
   pegada a un punto del 3D es un `<div data-mf-anchor="nombre">` que la
   escena mueve con `<Anchor name="nombre">`; si explica algo, es un
   `<Callout>` (punto + línea guía + texto fino) animado con `addCallout`.
   El antetítulo (la línea pequeña sobre el título) va en el `lead` de
   `<ReelTitle>` con su propio `data-mf`, y la timeline lo trae un instante
   antes que el título (ejemplo: `maqueta`). Un rótulo necesita sitio en los
   dos encuadres: en 9:16 suele tener que salir hacia el otro lado o subir
   más (`side`, `reach`, `climb`); compruébalo con `--guias`.
7. Parámetros con listas (datos, capas): valida en zod los límites que la
   escena aguanta (mínimo, máximo de elementos, longitud de los textos) y haz
   que el encuadre se adapte al número de elementos.
8. Etiquetas, pantallas y cualquier gráfico impreso en un objeto: se pintan
   con código en un canvas (`useCanvasTexture` en
   `src/scenes/parts/canvasTexture.ts`; ejemplo en
   `src/scenes/producto/artwork.ts`). El canvas no espera a las fuentes ni a
   las imágenes: usa `useCanvasFonts` y `useCanvasImage`, que suspenden hasta
   que están listas. Sin eso, el primer fotograma sale con otra letra.
9. Fondos claros: pasa a `<PostFX>` `postFor(look.post, palette)` en vez de
   `look.post` (deja la viñeta en un apunte; entera ensucia las esquinas), y
   usa `palette.text` / `inkOn(color)` para lo que se escriba encima de un
   color.
10. Luces que barren el objeto: la timeline gira `scene.environmentRotation`
    (la escena lo publica en sus refs y lo deja a cero al desmontarse).
    Distancias de cámara: relativas a `framedDistance(...)`, que la escena
    publica como `cameraDistance`, para que el mismo movimiento valga en 9:16
    y en 16:9. Con `<ShotCamera>`, cada plano se compone con `frameShot`
    («la azotea a un tercio del borde de arriba, vista desde la izquierda a la
    altura de la rodilla»): la misma receta da la cámara buena en los dos
    formatos de pantalla.
11. `guiones/<id>.md`: guion de ejemplo con todas sus marcas y parámetros, y su
    versión en inglés en `guiones/en/<id>.md` (`idioma: en`). Los textos del
    formato en inglés van en `src/i18n/formats.ts`. Si la escena escribe algo
    por su cuenta (una fecha, una cifra, un botón), que lo haga en el `idioma`
    del vídeo. `npm test` avisa si falta algo o si un texto no cabe.
12. Nota de la sección 7 y revisión de la sección 8 en 9:16 **y** en 16:9, con
    el ejemplo y con al menos otro juego de parámetros y de colores (uno de
    fondo claro).
13. `npm run formatos:thumbs -- <id>`: póster, miniatura animada y ficha de la
    skill.

## 7. Dirección de arte: seis apartados y una nota

La arquitectura garantiza que el vídeo sale igual en todas partes; no
garantiza que sea bueno. Una escena correcta pero plana (vista aérea, fondo
vacío, cajas iguales, todo nítido, luz sin origen) se ve antigua por muy bien
que esté animada. Estos seis apartados son lo que separa un render de un plano
de anuncio, y cada uno se puntúa de 0 a 2 **mirando fotogramas**.

**1. Luz: la escena se alumbra con lo que sale en la imagen.**

- Hay fuentes de luz a la vista: farolas, ventanas, pantallas, tiras LED
  (`<Practical>`, emisivos por encima del umbral del bloom). El entorno
  (`lightformers`) queda para dar algo que reflejar.
- Un contraluz recorta al protagonista contra el fondo.
- Hay contraste de temperatura: lo cálido contra lo frío. Nunca todo del
  mismo tono.
- Lo que toca el suelo lo oscurece: sombra de `<SunLight>` y oclusión
  (`look.post.ao`). Sin sombra de contacto, flota.
- Brilla lo que emite, no las paredes: nada quemado en blanco, y ningún
  cristal, charco o metal negro sobre un fondo oscuro.

**2. Óptica: se rueda con una cámara, no con una vista de CAD.**

- Profundidad de campo siempre, con el foco donde está la historia. Cuando la
  historia cambia de sitio, el foco va detrás (cada `Shot` lleva su `focus` y
  su `aperture`; el cambio de foco sale solo al pasar de un plano a otro).
- Planos con punto de vista: a ras de suelo, en contrapicado, pegados al
  objeto. El plano general llega al final, cuando ya se sabe qué se mira.
- La cámara no se queda clavada más de un segundo: entre plano y plano sigue
  derivando (`cameraMove(..., { drift })`).
- Lo que se mueve deprisa deja desenfoque de movimiento
  (`look.post.motionBlur`; solo en calidad final).
- La cámara nunca atraviesa un objeto ni se queda detrás de uno.

**3. Materiales y detalle: nada liso, nada solo.**

- Ninguna superficie grande es un color plano: textura procedural
  (`textures.ts`), mapa de normales o rugosidad que varía.
- Las aristas tienen bisel: una arista viva no recoge luz.
- Conviven materiales distintos (vidrio, metal, algo mate), no uno para todo.
- El cuadro está ocupado: fondo, laterales y sobre todo el tercio de abajo
  (suelo con reflejo, `<MirrorFloor>`; mobiliario; ciudad). Un tercio vacío es
  un fallo, no un respiro.
- Hay vida secundaria: coches, motas, parpadeos (`<Field>` y un reloj de la
  timeline). Acompaña; no compite con el protagonista.

**4. Color: una paleta cerrada y una imagen revelada.**

- Los tres colores del vídeo más un acento (la luz cálida,
  `look.lighting.lamp`). El principal se guarda para el protagonista.
- El fondo es un degradado con profundidad (`<SkyDome>`, niebla), nunca un
  color plano ni un negro vacío.
- Curva de película (`toneMapping`) y gradación ligera: sombras hacia el
  frío, luces hacia el cálido (`look.post.grade`).
- Grano y viñeta que se intuyen. Ningún primario puro de pantalla.

**5. Tipografía: poca, fina y en su sitio.**

- Jerarquía clara: antetítulo pequeño → título → subtítulo. Un solo tamaño
  grande en pantalla.
- Lo que se rotula sobre el 3D es fino, con su punto y su línea guía
  (`<Callout>`), y no más de dos o tres rótulos a la vez.
- Ningún texto encima del protagonista, cortado por el borde o fuera de las
  zonas seguras. Sobre imagen, halo suave; nunca una caja.
- Cada texto dura lo que tarda en leerse (el título, ≥ 1,5 s quieto).

**6. Coreografía: siempre pasa algo, y pasa por orden.**

- El protagonista se ve en el primer medio segundo. Nada de fundidos lentos
  desde negro.
- Nada está quieto más de un segundo: si no se mueve el objeto, se mueve la
  cámara o cambia la luz.
- Lo que entra toma impulso y se pasa un poco (`back.out`); los grupos entran
  escalonados, nunca todos a la vez.
- Cada golpe cae en su palabra (marcas del guion).
- El cierre es un plano de anuncio de 2–3 s: empuje lento de cámara, título
  quieto, todo encendido.

### La nota: mínimo 10 de 12

| Nota | Qué significa                                                             |
| ---- | ------------------------------------------------------------------------- |
| 0    | Falta, o tiene uno de los fallos de la lista de abajo.                     |
| 1    | Está, pero flojo: se nota un defecto en algún fotograma.                   |
| 2    | Aguanta al lado del plano equivalente de la referencia.                    |

- Puntúa con fotogramas de **calidad final**, en 9:16 y en 16:9. La
  coreografía no se ve en un fotograma: mídela en un vídeo borrador
  (`npm run medir`, sección 10) y mira su hoja de contacto.
- **Con menos de 10, o con cualquier 0, no se enseña nada.** Se arregla el
  apartado más bajo y se vuelve a puntuar.
- Lo que se enseña va con su nota, apartado por apartado y con una frase de
  por qué, y con el fotograma equivalente de la referencia al lado cuando la
  hay. Después se espera el visto bueno.
- Puntúa como lo haría alguien que no ha hecho el trabajo. Si dudas entre dos
  notas, es la baja.

### Fallos que valen un 0

- Luces quemadas: una mancha blanca sin forma donde debería verse un objeto.
- Cristal, agua o metal en negro porque no tiene nada que reflejar.
- Reflejos con forma de rectángulo: un panel de luz retratado entero en el
  suelo o en un cristal.
- Algo que flota: sin sombra ni oscurecimiento donde se apoya.
- Un rótulo encima del protagonista, o cortado por el borde.
- La cámara dentro de un objeto, o con uno delante que tapa el plano.
- Todo nítido, o el foco en lo que no importa.
- Una escena vacía (fondo sin nada, tercio inferior desierto) o parada.

## 8. Revisión obligatoria antes de dar nada por terminado

**No se da por terminado ningún cambio visual sin mirar fotogramas reales.**

1. Mientras trabajas: `npm run stills -- <Formato> --borrador` (por defecto
   12 %, 30 %, 55 % y 97 % de la duración). Con guion:
   `npm run stills -- --guion=<x> --borrador`.
   Opciones útiles: `--horizontal`, `--guias` (zonas seguras),
   `--frames=0,45,-1`, `--seg=2.5,5.8,7.9` (segundos: con voz, pide un
   fotograma justo después de cada `[[marca]]` y otro en mitad de cada frase
   para leer los subtítulos), `--props=<archivo.json>`,
   `--prop.<parametro>=<valor>` (cambia un parámetro suelto:
   `--prop.producto=caja`) y `--tag=<nombre>` (para no pisar los anteriores).
2. Para revisar: los mismos fotogramas **sin** `--borrador` (calidad final,
   2160 px).
3. **Abre las imágenes y míralas** (herramienta Read sobre cada PNG). No vale
   suponer que están bien porque el render no dio error.
4. Compáralas con las de `references/` (si las hay) y con la miniatura del
   formato en `formatos/`: encuadre, contraste, color, cantidad de brillo.
5. Pon la nota de la sección 7 y repasa la checklist de la sección 9. Corrige
   y vuelve al paso 1 hasta llegar a 10/12 sin ningún 0 y sin nada que
   arreglar en la checklist.
6. Repite con `--horizontal`. Si tocaste un formato, regenera sus miniaturas:
   `npm run formatos:thumbs`.
7. Web: `npm run dev` y abre `/galeria` y `/galeria/<formato>` en escritorio y
   a 375 px de ancho (y `/?t=3`, que congela la portada en el segundo 3, si
   tocaste `revelado`). Consola sin errores.
8. Solo entonces: `npm run reel -- <guion>` y revisa fotogramas del MP4 de
   entrega (`npm run nitidez` acepta `out/<x>-instagram.mp4@<fotograma>`).

## 9. Checklist de calidad

La nota de la sección 7 dice si la imagen es buena; esta lista, si está bien
hecha. Hacen falta las dos. Detalle y valores de partida en
[checklist.md](checklist.md).

- **Iluminación:** una luz principal clara, un contraluz que separe el objeto
  del fondo y un relleno suave. Ninguna cara importante en negro puro.
- **HDRI / entorno:** reflejos reconocibles en los metales; entorno procedural
  (`Lightformer`) o HDRI CC0 ≤ 2K anotado en `public/hdri/README.md`.
- **Postprocesado:** el bloom acompaña, no tapa (se siguen viendo las aristas);
  la profundidad de campo enfoca el objeto; el grano se intuye, no ensucia;
  viñeta suave; degradados sin bandas; bordes sin dientes de sierra.
- **Easings:** entradas con `out` (`expo.out`, `power3.out`), cámara con
  `inOut`, giros continuos con `none`. Nunca `linear` en una entrada.
- **Timing:** algo ocurre en el primer segundo; el golpe coincide con su
  palabra; el título queda quieto al menos 1,5 s; ningún tramo muerto > 2 s.
- **Encuadre 9:16:** nada importante fuera de las zonas seguras de Instagram
  (arriba 250 px, abajo 440 px, izquierda 64 px, derecha 150 px en la mitad
  inferior). Compruébalo con `--guias`. El recorte 4:5 del feed no corta el título.
- **Tipografía:** título ≥ 120 px en 1080 de ancho, máximo 2-3 líneas,
  contraste AA sobre el fondo, sin viudas; subtítulos de voz ≥ 64 px.
- **Colores del vídeo:** el formato funciona con otros tres colores, también
  con fondo claro; nada depende de un color escrito a mano en la escena.
- **Rendimiento web:** canvas con carga diferida, `PerformanceMonitor` +
  `AdaptiveDpr`, DPR ≤ 1,5, pausa fuera de pantalla, vídeo/póster de reserva
  generados (`npm run web:fallback`), `prefers-reduced-motion` respetado. En la
  galería solo se dibuja cuando cambia el fotograma (`frameloop="demand"`): si
  una pieza cambia la imagen por su cuenta, fuera de React y de la timeline,
  tiene que pedir otro dibujo con `useNudge`.

## 10. Referencias

Antes de diseñar una escena o un formato nuevo, mira `references/` en la raíz
del proyecto. Cómo recogerlas, cómo comparar y cómo sacar de ellas los colores:
[references/README.md](references/README.md).

### Cuando la referencia es un vídeo

Si el usuario da un vídeo («que se parezca a este», «con este ritmo»), no se
mira por encima: se mide.

1. `npm run medir -- <video.mp4>` → `out/medir/<nombre>/`:
   - `hoja.png`: un fotograma cada medio segundo con su tiempo, una marca
     roja en los cortes y una barra con cuánto se mueve (azul: la cámara;
     verde: algo dentro del plano). **Ábrela.**
   - `planos/`: un fotograma de cada plano.
   - `medidas.json`: planos y cortes por segundo, % del tiempo con movimiento
     y con la cámara moviéndose, pausas, picos, cuándo empieza a moverse algo;
     brillo, contraste, % quemado y % en negro; saturación, temperatura y
     paleta; y el brillo y el detalle de cada tercio del cuadro (un tercio
     inferior con poco detalle es un tercio vacío).
2. De la referencia se toma **el método**, y se le dice al usuario cuál es:
   cada cuánto corta, cuánto dura lo quieto, cómo de oscura y saturada es,
   dónde pone el detalle, qué hace la cámara en cada tramo. **No se toman su
   marca, sus textos ni sus colores exactos**: los colores salen del usuario
   o de `npm run colores`.
3. Se elige el formato que mejor lleva ese método (sección 3) y se hace el
   vídeo con el flujo de siempre.
4. Se mide lo hecho contra ella:
   `npm run medir -- out/<x>-borrador.mp4 --comparar=<video.mp4>`. Sale la
   tabla de las dos medidas, marcado lo que se aleja más de un 25 %, y
   `comparacion.png` con las dos hojas, una encima de otra.
5. Se corrigen los desvíos que son del método (ritmo, pausas, luz, densidad)
   y se dejan los que son decisión del vídeo (su duración, sus colores). Lo
   que no se corrija se le explica al usuario.

Los vídeos de referencia, sus fotogramas y sus medidas no se suben al
repositorio (`references/` y `out/` están fuera de git).

## 11. Pasar un motion 2D a 3D

Cuando el usuario ya tiene un vídeo en 2D (un motion plano, unas diapositivas
animadas) y lo quiere «en 3D», el encargo no es inventar otro vídeo: es **el
mismo, con volumen**.

1. **Mide el original**: `npm run medir -- <original.mp4>` y abre su hoja.
   Apunta el guion (qué se dice y en qué orden), los textos de pantalla tal
   cual, y en qué segundo entra cada cosa.
2. **Se conservan** el guion, los textos, el orden, el ritmo y la composición
   (qué va arriba, qué va abajo, hacia dónde mira). **Cambia** de qué están
   hechas las cosas: cada forma plana pasa a ser un objeto con volumen, bisel
   y material; las sombras pintadas, luces de verdad; el fondo plano, un
   espacio con profundidad; el zoom, un movimiento de cámara con foco.
3. **Reutiliza el audio original.** Escribe `guiones/<nombre>.md` con el
   texto que dice la locución y las `[[marcas]]` en las palabras donde pasan
   las cosas, saca el audio del vídeo y pásalo como voz:

   ```
   ffmpeg -i original.mp4 -vn out/<nombre>-voz.wav
   npm run voz -- <nombre> --audio=out/<nombre>-voz.wav
   ```

   Así los cues salen de la voz real y el 3D cae en los mismos golpes que el
   2D sin tocar un solo número. Si el original lleva música pero no voz, los
   tiempos se toman de la hoja de contacto y van como cues por defecto del
   formato.
4. Elige el formato (sección 3) cuyo objeto sea el del original; si ninguno
   lo es, crea uno (sección 6).
5. Antes del render final: fotogramas de los mismos segundos que la hoja del
   original, puestos al lado, con la nota de la sección 7, y
   `npm run medir -- out/<nombre>-borrador.mp4 --comparar=<original.mp4>`
   para comprobar que el ritmo es el mismo (aquí la luz y el color sí pueden
   alejarse: es lo que se ha venido a cambiar). Y se espera el visto bueno.

## 12. Git

Un commit con mensaje claro cada vez que algo funcione (y esté revisado), y
`git push origin main`. No se suben `out/`, `whisper.cpp/`, `.venv/` ni
`node_modules/`, ni nada que venga de una referencia ajena: de ella se
aprende el método y se escribe el código de nuevo.
