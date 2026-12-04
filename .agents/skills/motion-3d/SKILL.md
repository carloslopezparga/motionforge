---
name: motion-3d
description: Reglas y flujo de trabajo de MotionForge para crear o modificar escenas 3D animadas (React Three Fiber + GSAP) que funcionan a la vez en la web (Next.js) y en vídeo (Remotion). Cubre la arquitectura escena + timeline compartida, los formatos de vídeo y cuándo usar cada uno, los tres colores de cada vídeo, el flujo guion → voz → subtítulos → escena → revisión → MP4, la calidad de salida (máster y entrega) y la checklist de calidad. Úsala siempre que se toque src/scenes, src/timelines, src/formats, src/remotion, guiones/ o voz/, o cuando se pida un reel, un vídeo, una animación o una sección 3D para la web.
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
   (grano + dithering) va siempre el último de la cadena.
10. **Cámara:** no uses `<PerspectiveCamera makeDefault>`. Usa `<CameraRig>`
    (`src/scenes/parts/`), que reutiliza la cámara por defecto de R3F dentro de
    los grupos `cameraOrbit` / `cameraDolly` que anima la timeline.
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
| `src/scenes/`            | Componentes R3F declarativos. `parts/` = piezas compartidas (`CameraRig`, `StudioLights`, `PostFX`, `SyncComposer`, grano). |
| `src/timelines/`         | Un `buildX(tl, refs, options)` por escena. `shared.ts` = tipos y piezas comunes (`addTitle`, `addGrain`, `cuesFromVoice`). |
| `src/remotion/`          | Un `<X>Video.tsx` por formato, el esquema zod (`schema.ts`), `Root.tsx` (composiciones) y `lib/ReelShell.tsx` (el marco común). |
| `src/app/`               | Web (Next.js App Router): `/` y `/galeria` (formatos, en directo, ajustes). |
| `guiones/`               | Guiones `.md` (formato en `guiones/README.md`).                      |
| `voz/`                   | App de Modal (Qwen3-TTS) y voces de referencia en `voz/voces/`.      |
| `public/audio/`          | `<guion>.wav` + `<guion>.json` (palabras y cues).                    |
| `public/formatos/`       | Póster y miniatura animada de cada formato (los genera `npm run formatos:thumbs`). |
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
- La web los enseña en `/galeria`; el botón «Usar este formato» copia un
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
npm run stills -- --guion=<x>     5. Fotogramas de revisión a calidad final → MIRARLOS (sección 7)
npm run reel -- <x>               6. out/<x>-master.mp4 (2160×3840) + out/<x>-instagram.mp4 (1080×1920)
```

- Los parámetros propios de cada formato (nombre del producto, lista de
  datos, capas…) van en la cabecera del guion; las listas y objetos, como
  JSON en una línea. Qué acepta cada uno: `formatos/README.md`.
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
- Si el equipo no aguanta MSAA 8× a doble resolución (render en negro, error
  de WebGL o de memoria), baja `MSAA.max` a 4 en `src/scenes/parts/PostFX.tsx`
  sin preguntar y dilo al terminar. No bajes la escala ni vuelvas a JPEG.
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
   `buildX(tl, refs, { palette, look, cues, duration, params })`. Usa
   `addTitle` y `addGrain` de `shared.ts`. Las reglas están en la cabecera de
   ese archivo.
3. `src/scenes/<X>.tsx`: pose final, `memo`, props `SceneProps<Three, Params>`;
   publica refs en un `useLayoutEffect` y llama a `onReady`. Usa
   `<CameraRig>`, `<StudioLights>` y `<PostFX>`. Los colores salen de
   `palette`, nunca escritos a mano.
4. `src/remotion/<X>Video.tsx`: `resolvePalette` + `patchLook` + `<ReelShell>`
   con `<ReelTitle>`. Su esquema zod en `src/remotion/schema.ts` amplía
   `baseFields` con los parámetros del formato. Dos composiciones en
   `Root.tsx` (`<Id>` y `<Id>Horizontal`) con `defaultProps` escritos ahí
   mismo (iguales al `ejemplo` del formato).
5. `src/app/galeria/[formato]/players.ts`: añade su cargador para la vista en
   directo.
6. Texto que acompaña al 3D (etiquetas, contadores): DOM dentro de
   `<ReelShell>`, con `data-mf="…"`, animado por la timeline. Un contador se
   anima con un tween de GSAP sobre `textContent` con `snap`; una etiqueta
   anclada a un punto 3D se coloca desde la timeline, no en `useFrame`.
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
    y en 16:9.
11. `guiones/<id>.md`: guion de ejemplo con todas sus marcas y parámetros.
12. Revisión de la sección 7 en 9:16 **y** en 16:9, con el ejemplo y con al
    menos otro juego de parámetros y de colores (uno de fondo claro).
13. `npm run formatos:thumbs -- <id>`: póster, miniatura animada y ficha de la
    skill.

## 7. Revisión obligatoria antes de dar nada por terminado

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
5. Repasa la checklist de la sección 8. Corrige y vuelve al paso 1 hasta que
   no quede nada que arreglar.
6. Repite con `--horizontal`. Si tocaste un formato, regenera sus miniaturas:
   `npm run formatos:thumbs`.
7. Web: `npm run dev` y abre `/galeria` y `/galeria/<formato>` en escritorio y
   a 375 px de ancho (y `/?t=3`, que congela la portada en el segundo 3, si
   tocaste `revelado`). Consola sin errores.
8. Solo entonces: `npm run reel -- <guion>` y revisa fotogramas del MP4 de
   entrega (`npm run nitidez` acepta `out/<x>-instagram.mp4@<fotograma>`).

## 8. Checklist de calidad

Detalle y valores de partida en [checklist.md](checklist.md).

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
  generados (`npm run web:fallback`), `prefers-reduced-motion` respetado.

## 9. Referencias

Antes de diseñar una escena o un formato nuevo, mira `references/` en la raíz
del proyecto. Cómo recogerlas, cómo comparar y cómo sacar de ellas los colores:
[references/README.md](references/README.md).

## 10. Git

Un commit con mensaje claro cada vez que algo funcione (y esté revisado), y
`git push origin main`. No se suben `out/`, `whisper.cpp/`, `.venv/` ni
`node_modules/`.
