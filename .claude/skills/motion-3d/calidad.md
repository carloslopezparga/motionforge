# Calidad de salida

La calidad máxima es la que sale por defecto. No se pregunta, no se configura:
`npm run reel -- <guion>` y `npm run stills -- <Formato>` la usan siempre.
`--borrador` existe solo para ir rápido mientras se trabaja.

## Qué hace el render final

| Paso                | Cómo                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| Fotogramas          | Secuencia **PNG** (sin pérdida), nunca JPEG                           |
| Resolución          | Se renderiza al **doble** (2160×3840 en vertical, 3840×2160 en 16:9) |
| Antialiasing 3D     | MSAA 8× en el compositor (`MSAA` en `src/scenes/parts/PostFX.tsx`)   |
| Bandas              | Dithering de ±1 nivel en el último efecto (`GrainEffect`)            |
| Grano               | Sutil, del tamaño de un píxel de la entrega, animado por la timeline |
| Máster              | `out/<x>-master.mp4` · 2160×3840 · H.264 High, ~100 Mbit/s, AAC 320k |
| Entrega Instagram   | `out/<x>-instagram.mp4` · 1080×1920 · reducido con **Lanczos** desde el máster, H.264 High ~20 Mbit/s, AAC 256k |
| Color               | bt709 etiquetado en los dos archivos                                 |

`--master=prores` cambia el máster a ProRes 4444 (`.mov`, para montar en un
editor). `--horizontal` hace lo mismo en 16:9.

En el portátil del proyecto (Intel Iris Xe) el reel de 10 s de `revelado` (la
demo) tarda entre 7 y 10 minutos: cuenta **un minuto por segundo de vídeo**
como mínimo. El máster de la demo pesa 109 MB y la entrega 26 MB.

Un formato de **localización** (`datos`: espejo, sombras, oclusión y
desenfoque de movimiento ×8) dibuja la escena dieciséis veces por fotograma
final (ocho instantes, y el espejo la repite), pero en vídeo se nota poco:

| Qué (formato `datos`, 9 s, 270 fotogramas)   | Tiempo medido                         |
| -------------------------------------------- | ------------------------------------- |
| Fotograma suelto final (`npm run stills`)    | 11–16 s cada uno: casi todo es arrancar la escena (página, shaders, texturas), no dibujarla |
| Vídeo borrador (1080 px)                     | 2–2,5 min                             |
| 30 fotogramas seguidos a calidad final       | 81 s con el arranque; 1,4 s por fotograma una vez en marcha |
| Vídeo final completo (`npm run reel -- datos`) | **10,9 min** (666 s, con las dos codificaciones). Máster de 116 MB, entrega de 23 MB |

Es decir, cuenta algo más de un minuto por segundo de vídeo (1,2 aquí). Dilo
antes de lanzarlo, y lánzalo en segundo plano.

El vídeo final de cada formato (9 s, 270 fotogramas, sin voz), medido el 9 de
diciembre de 2026 con seis pestañas a la vez:

| Formato     | `npm run reel -- <formato>` | Máster / entrega |
| ----------- | --------------------------- | ---------------- |
| `datos`     | 10,9 min (666 s)            | 116 MB / 23 MB   |
| `boceto`    | 11,5 min (689 s)            | 112 MB / 23 MB   |
| `maqueta`   | 11,5 min (690 s)            | 113 MB / 21 MB   |
| `explotada` | 15,9 min (956 s)            | 110 MB / 22 MB   |
| `producto`  | 19,0 min (1142 s), con la galería abierta en el navegador los primeros minutos | 115 MB / 19 MB |

Entre 1,2 y 2 minutos por segundo de vídeo. No dejes abierta una página con 3D
en directo (`/galeria/<formato>`) mientras se renderiza: las dos cosas se
disputan la misma tarjeta gráfica y la vista en directo ni siquiera arranca.

### Si la tarjeta gráfica pierde el contexto

El 9 de diciembre de 2026 un render final de `maqueta` terminó en 2 minutos,
con un máster de 3 MB y todos los fotogramas en blanco (solo los textos), y el
script dijo «Vídeo listo». Las seis pestañas habían perdido el contexto WebGL
al arrancar, justo después de acabar otro render. Lanzado otra vez, tal cual,
salió bien. Desde entonces:

- `<ContextGuard>` (`src/remotion/lib/`, dentro de `<ReelShell>`) corta el
  render en cuanto el contexto se pierde, en vez de dejar que siga en blanco.
- `npm run reel` lo vuelve a empezar solo con la mitad de pestañas (6 → 3 →
  1): la imagen es la misma, solo tarda más. Si falla también con una, pide
  bajar `MSAA.max` a 4 y se para sin escribir ningún MP4.
- Comprobado forzando la pérdida a propósito: falla en medio minuto, con el
  mensaje claro y sin vídeo.

Aun así, mira siempre fotogramas del MP4 de entrega. Un vídeo de 9 s que tarda
2 minutos y pesa 1 MB no es un vídeo.

Bajar `look.post.motionBlur.samples` de 8 a 4 **no** ahorró tiempo en los
fotogramas sueltos (61 s frente a 64 s los cuatro): no merece la pena tocarlo
para ir más rápido.

Por eso los borradores:

- **Mientras trabajas:** `npm run stills -- <Formato> --borrador` y
  `npm run reel -- <guion> --borrador` (1080 px, un solo MP4 `-borrador`).
- **Calidad máxima solo para:** los stills de revisión, la comparación de
  nitidez y el render final.

Si un render a calidad final falla por memoria de vídeo (pantalla negra,
«context lost», el navegador se cierra), baja `MSAA.max` de 8 a 4 en
`PostFX.tsx` sin preguntar y repite. Con 4× los bordes siguen limpios porque
la reducción 2:1 ya promedia cuatro píxeles.

## Por qué 1080 y 2160 se ven iguales

Lo que se ajusta en la galería o en Remotion Studio (1080 px) tiene que ser lo
que sale en el máster (2160 px). Los efectos de `postprocessing` miden en
píxeles de pantalla, así que al doble de resolución todo salía a la mitad:
halos más estrechos, menos desenfoque, grano más fino. Está corregido así:

| Efecto     | Qué pasaba a 2×                          | Cómo se resuelve                                              |
| ---------- | ---------------------------------------- | ------------------------------------------------------------- |
| Bloom      | El halo llegaba la mitad de lejos        | `ScaledBloomEffect`: la cadena de mipmaps trabaja al tamaño de la composición |
| Desenfoque | La mitad de bokeh, máscaras descuadradas | `ScaledDepthOfFieldEffect`: todos sus búferes al tamaño de la composición |
| Grano      | Mitad de tamaño y, al reducir, se promediaba y desaparecía | Celda de grano = 1 píxel de composición (`grain.cell`) y ganancia ×1,22 (`grainGain`) |
| Dithering  | —                                        | Sigue siendo por píxel real: tiene que romper las bandas de cada archivo |

**Regla para efectos nuevos:** cualquier cosa que se mida en píxeles (un
radio, un grosor de línea, un tamaño de punto, un desenfoque) se expresa en
píxeles de composición y se multiplica por la escala de render
(`state.viewport.dpr` en la escena). Comprueba siempre un still con
`--borrador` y otro sin él: tienen que parecer la misma imagen.

En la web la escala cambia sola (`AdaptiveDpr`): los efectos reciben la escala
nueva por su propiedad `renderScale` y **no se vuelven a crear**, porque la
timeline guarda sus referencias.

## Comprobación de nitidez (4 de diciembre de 2026)

Se comparó a 100 % el vídeo entregado antes del cambio (fotogramas JPEG,
1080 px, ~13,7 Mbit/s) con la entrega nueva (PNG a 2160 px → Lanczos →
~20,3 Mbit/s), en los fotogramas 60, 150 y 300 de la demo.

Lo que se ve:

- **Bordes del 3D:** antes, dientes de sierra en los aros y líneas especulares
  punteadas; ahora, líneas continuas.
- **Texto:** mismo trazo; desaparece el ruido de compresión alrededor de las
  letras.
- **Grano:** antes la compresión lo emborronaba en manchas; ahora se conserva
  como grano.
- **Negros:** al mismo nivel (no se levantan).
- **Halos y desenfoque:** mismo tamaño que en el borrador de 1080 px.

Lo que se midió (fotograma 150, luminancia de 0 a 255):

| Zona                    | Antes        | Después      | Máster       |
| ----------------------- | ------------ | ------------ | ------------ |
| Fondo negro: media      | 5,7          | 6,2          | 6,3          |
| Fondo negro: desviación (grano) | 2,3  | 4,4          | 7,0          |
| Título: energía de borde | 16,8        | 18,3         | —            |

Un detalle que conviene conocer: Lanczos deja una ondulación de unos ±9
niveles pegada a los trazos finos del texto. Solo se ve ampliando ×12; es el
precio de su nitidez y se acepta.

## Efectos del motor de localización (6 de diciembre de 2026)

`<PostFX>` ganó oclusión ambiental, desenfoque de movimiento, franjas de
color y gradación, y `<SyncComposer>` el dibujado por instantes. Cada uno
sigue la regla de arriba:

| Efecto                    | En qué se mide                                   | Dónde se dibuja                                  |
| ------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| Oclusión (`ao`)           | `radius` en unidades de mundo: no depende de la resolución | Calidad `high` y `max`; a 2× trabaja a media resolución (16 muestras) |
| Desenfoque de movimiento  | `shutter` en fracción de fotograma, `samples` instantes | Solo render final (`max` con escala ≥ 1,5); nunca en borradores ni en la web |
| Franjas (`aberration`)    | Píxeles de un cuadro de 1080, convertidos a fracción del cuadro | Con la curva de película (`high` y `max`) |
| Gradación (`grade`)       | Color por píxel: no depende de la resolución     | Con la curva de película                          |
| Espejo (`<MirrorFloor>`)  | Refleja la escena de verdad                      | Siempre; duplica el coste de la escena            |
| Maqueta (`tiltShift`)     | `focus`, `band` y `feather` en fracción de la altura del cuadro; `blur` en el mismo círculo de confusión que el desenfoque normal | Con el desenfoque (`high` y `max`); es el mismo efecto, no un pase más |

Un formato que no pide estos efectos en su `look` no los paga ni cambia.
Comprobado con `producto`, fotograma 150 a calidad final, antes y después del
cambio de motor (`out/nitidez/motor-producto-f0150.png`): diferencia media
0,000 niveles y máxima 2 sobre 255 en todo el cuadro, es decir, el dithering.
Bordes del 3D, texto y grano, iguales.

Y el render es repetible. Dos renders finales del mismo fotograma de `datos`
(con desenfoque de movimiento, espejo y oclusión):

- fotograma 78, sin título en pantalla: el mismo archivo, byte a byte;
- fotograma 258, con el título: 210 píxeles distintos de 8,3 millones, por 2
  niveles como mucho y todos dentro del título. Es el suavizado del texto de
  Chrome, no el 3D.

## La lente de maqueta (9 de diciembre de 2026)

El desenfoque (`ScaledDepthOfFieldEffect`) ganó la banda de una lente
descentrable (`look.post.tiltShift`): fuera de una franja horizontal del
cuadro la imagen se desenfoca aunque esté a la distancia de foco. Se comprobó
de dos maneras:

- **No toca a quien no la pide.** `datos`, fotograma 78: el vídeo entregado el
  6 de diciembre, antes del cambio, contra un fotograma final de hoy
  (`out/nitidez/lente-datos-f0078.png`). Misma imagen: los mismos bordes, el
  mismo tamaño de desenfoque y de halo, cada coche en su sitio. Lo único que
  cambia es la compresión del MP4.
- **Mide lo mismo a 1080 que a 2160.** `maqueta` en 16:9, fotograma 108, en
  plena bajada: borrador contra final reducido
  (`out/nitidez/maqueta-lente-f0108.png`). Los discos de las ventanas del
  fondo y el halo del toldo tienen el mismo tamaño; el final añade el
  desenfoque de movimiento de la lluvia y bordes más limpios. El texto del
  rótulo (`<Callout>`), idéntico.

### Cómo repetirla

```
npm run nitidez -- <antes> <después> [--zonas=x,y,ancho,alto;…] [--zoom=4] [--nombre=…]
```

`<antes>` y `<después>` son imágenes o fotogramas de un vídeo
(`out/demo-instagram.mp4@150`). Escribe `out/nitidez/<nombre>.png` con las dos
versiones al tamaño de entrega y cada píxel ampliado sin suavizar; si no das
zonas, elige las tres con más detalle. **Ábrela y mírala**: bordes del 3D,
texto y degradados.

Repítela cuando cambies el pipeline (`scripts/reel.mjs`, `remotion.config.ts`),
el postprocesado (`src/scenes/parts/`) o la versión de Remotion/postprocessing.
Guarda antes los fotogramas de partida: una vez cambiado el código ya no se
pueden volver a sacar.
