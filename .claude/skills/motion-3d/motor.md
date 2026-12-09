# El motor: qué pieza da qué

Todo está en `src/scenes/parts/` (lo que se dibuja) y en
`src/timelines/shared.ts` (lo que se mueve). Ninguna pieza se anima sola: la
que cambia publica un asa (`{ level }`, `{ time }`, `{ take }`) y la timeline
la mueve. Ejemplo completo de casi todas: `src/scenes/Datos.tsx` +
`src/timelines/datos.ts`.

## Cámara y óptica

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `<CameraRig>` | Cámara que gira alrededor de un objeto. | La timeline anima `cameraOrbit.rotation` y `cameraDolly.position.z`. |
| `<ShotCamera>` | Cámara que recorre un sitio plano a plano. | La escena calcula sus `Shot` (posición, a qué mira, `fov`, `focus`, `aperture`) y los publica; la timeline los enlaza. |
| `frameShot(...)` (`parts/framing.ts`) | Componer un plano por **dónde cae el sujeto en pantalla**, no por coordenadas de cámara. | `subject`, `at: [x, y]` (−1…1), `azimuth`, `height`, `distance`, `fov`, `aspect`. Con `distanceForHeight` / `distanceForWidth` el sujeto ocupa la parte del cuadro que se pida, en 9:16 y en 16:9. |
| `screenOf(shot, aspect, punto)` (`parts/framing.ts`) | **Comprobar** un encuadre en vez de fiarse de él: dónde cae en pantalla (−1…1) un punto del mundo. | Para que algo quepa en un margen pase lo que pase con los parámetros: se encuadra, se proyectan sus esquinas, se corrige distancia y posición, y otra vez (3–4 vueltas). Ejemplo: el plano final de `datos` en 9:16, que mete la fila entre el margen izquierdo, los botones de Instagram y el pie, con 2 torres o con 8. |
| `cameraMove(camera, keys, { drift })` | El recorrido entre planos: curva suave que no se pasa de largo, pausas (dos planos iguales seguidos) y **cambios de foco** (el foco y la apertura viajan con el plano). `drift` es el pulso de cámara en mano. | `const move = cameraMove(three.camera, [{ at, shot }, …]); tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0)`. |
| `look.post.dof` | Profundidad de campo. `bokehScale` es el desenfoque del formato; la `aperture` de cada plano lo multiplica. | En el `look`. Solo en calidad `high` y `max`. |
| `look.post.motionBlur` | Desenfoque de movimiento real: cada fotograma es la media de `samples` instantes repartidos en `shutter` de fotograma (0,5 = obturador de 180°). | En el `look`. Solo en el render final (no en borradores ni en la web). Dibuja la escena `samples` veces por fotograma; tiempos medidos en [calidad.md](calidad.md). |
| `look.post.tiltShift` | Aspecto de maqueta: todo borroso salvo una franja horizontal del cuadro. | `{ focus, band, feather, blur }`: centro de la franja (−1…1; `<ShotCamera>` lo lleva en cada plano a donde cae su `focus`), su media altura, lo que tarda en desenfocar y cuánto. Es la misma pasada de la profundidad de campo: no cuesta más. La escena publica `dof: fx.dof.current` y la timeline mueve `three.dof.tilt.blur` (a 0 cuando la cámara baja a pie de calle: ahí manda la apertura del plano). Ejemplo: `maqueta`. |

## Luz

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `<StudioLights>` + `look.lighting.lightformers` | El entorno: lo que reflejan metales, cristales y suelos. Ilumina en bloque, sin dirección ni sombras. | Siempre. En una localización, baja `environmentIntensity` (0,4–0,6) para que manden las luces reales. |
| `<SunLight>` | Luz lejana con rayos paralelos: sol, luna o contraluz. Con `shadowArea` proyecta sombras suaves. | Una con sombras por escena; las demás, sin `shadowArea`, solo dan color. El canvas ya tiene las sombras activadas. |
| `<Practical>` | Una lámpara **que sale en el plano**: alumbra lo que tiene cerca y su bombilla brilla por encima del bloom. | `dimmer` devuelve un `{ level }` que la timeline sube de 0 a 1 para encenderla. Color: `look.lighting.lamp`. Cada una es una luz puntual: pocas (≤ 8). |
| `<AreaLight>` | Un panel de luz: el brillo largo y suave de la foto de producto sobre superficies pulidas. | No da sombras; se acompaña de un `<SunLight>`. |
| `<LightTube>` | Un tubo de luz **dentro del plano**: brilla (y se refleja en el suelo) y alumbra con una luz de área de su tamaño. Es el brillo largo de la foto de producto con una fuente que se ve. | `position`, `height`, `facing` (a dónde alumbra), `dimmer`. Ejemplos: `producto`, `explotada`. |
| `<GlowMaterial>` | Un material que **es** una luz: un neón, una tira LED, una bombilla de guirnalda, el charco de luz bajo una farola. | `glow` por encima de 1 entra en el bloom. `additive` + `alphaMap` (por ejemplo `paintSpot`) para halos y charcos de luz; `dimmer` da el `{ level }` que la timeline enciende. Un neón son tres capas con la misma máscara: tubo apagado, halo ancho y núcleo fino (`maqueta/shop.tsx`). |
| Materiales emisivos | Ventanas, coronas LED, pantallas, faros. | `emissiveIntensity` por encima del `threshold` del bloom solo en lo que de verdad es una fuente de luz. |
| `look.post.ao` | Oclusión ambiental: el oscurecimiento suave donde dos superficies se juntan. Es lo que pega los objetos al suelo. | `{ intensity, radius }`, radio en unidades de mundo. Compruébalo con un A/B (`ajustes.post.ao: null`). |

## Suelo, cielo y aire

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `<MirrorFloor>` | Un suelo que refleja la escena de verdad (todo aparece dos veces). | `strength` 0,6–0,8. Lo que se le pone encima como `children` tapa el espejo: un asfalto con agujeros en el alfa deja **charcos**. Dibuja la escena una segunda vez: una por escena. |
| `wetAsphalt(...)` y `textures.ts` | Texturas hechas con código: ruido, nubes, motas, mapas de color, de normales y de rugosidad. | `noise`, `cloud`, `specks` → `greyMap` / `colorMap` / `normalMap`. Con semilla: siempre salen iguales. Libéralas con `disposeMaps`. |
| `<SkyDome>` | Fondo con degradado, del cenit al resplandor del horizonte. | `colors` (2–5) y `ground`. La niebla no lo toca. |
| `<fog>` | Profundidad: lo lejano se funde con el cielo. | Color cercano al del horizonte; `near`/`far` según el tamaño de la escena. |
| `<Field>` + `createClock()` | Muchas copias de algo pequeño colocadas por una función del tiempo: coches, motas, gotas, chispas. Una sola llamada de dibujo. | `place(index, time, object, color)` depende solo de sus argumentos. La timeline mueve el reloj con `addClock(tl, three.clock, duration)`. |
| `<ContactShadow>` | La mancha oscura y suave justo donde algo se apoya: lo que impide que un objeto flote. Pintada, no calculada: no cuesta y no parpadea. | `size` ≈ 1,5× la huella del objeto. Con `meshRef`/`materialRef` la timeline la encoge cuando el objeto se levanta. |
| `<Vapour>` | Vaho: el humo de una taza, una chimenea, la niebla de una calle mojada. Nubecillas que suben, se abren y se apagan, siempre de cara a la cámara. | Sigue el reloj de la timeline (`clock`). Muchas y grandes para que se lean como un jirón y no como bolas: 40–50 con `size` ≈ 0,1. Ejemplo: `boceto`. |
| `<Sparks>` | Una nube de puntos brillantes alrededor del objeto: da a la profundidad de campo algo que convertir en bokeh. | Posiciones con semilla; la timeline anima el grupo (`groupRef`). |

## Materia y forma

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `useCanvasTexture` + `useCanvasFonts` / `canvasFont` (`parts/canvasTexture.ts`) | Todo lo que va **impreso o escrito en un objeto**: etiquetas, pantallas, planos, fachadas, toldos, un rótulo de neón. | Se pinta con código en un canvas; las fuentes se esperan con `useCanvasFonts` (si no, el primer fotograma sale con otra letra). `"data"` como último argumento para máscaras y mapas que no son color. |
| `brushedMetal`, `glaze`, `streaks` (`parts/textures.ts`) | Metal cepillado, esmalte con su piel de naranja, vetas. Mapas de rugosidad y de normales con semilla. | Lo que separa un material de un color plano: úsalos en toda superficie que ocupe más de un cuarto del cuadro. Ejemplos: `producto`, `explotada`, `boceto`. |
| `shapes.ts` (`roundedRect`, `roundedFrame`, `plate`, `face`) | Piezas planas con cantos redondeados y bisel: carcasas, marcos, placas, pantallas. | `plate(shape, grosor)` da la geometría con bisel (el canto que coge el brillo); `face` la cara plana con sus UV para pintarle encima. Ejemplo: `explotada`. |
| Planos de corte (`material.clippingPlanes`) | Algo que **crece** o se destapa: un objeto que sale del papel, un acabado que sube por él. | La escena crea los `Plane` y publica un asa con su altura; la timeline la sube. Hay que activar `gl.localClippingEnabled` en la escena y devolverlo al desmontar. Ejemplo: `Boceto.tsx`. |
| Una sola descripción para dos cosas | Que un dibujo y el objeto que sale de él coincidan siempre. | El perfil del objeto es un dato (`boceto/designs.ts`): de él salen los trazos del plano (`sketch.ts`) y la geometría de revolución. No se dibuja dos veces. |
| `buildBlocks` (`datos/city.ts`) + un atlas de fachadas | Una ciudad entera en dos geometrías: paredes y azoteas. | Cada formato pinta su atlas de `TILE.columns` × `TILE.rows` ventanas y su mapa emisivo desde el mismo plan (`planWindows` + `paintFacade` en `datos`; `planHomes` + `paintHomes` en `maqueta`). Los edificios van en cuatro grupos: cada uno tiene su material, así que se encienden por turnos y pueden tener su propio color. |

## Rótulos

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `<Anchor name>` (escena) + `data-mf-anchor="name"` (DOM) | Un texto DOM pegado a un punto del 3D. | La escena coloca el ancla; el elemento DOM cuelga de ese punto. |
| `<Callout>` (`src/remotion/lib/`) + `addCallout` | Rótulo fino: punto sobre lo que señala, línea guía que se dibuja y texto corto al final. | `side` decide hacia dónde sale; `reach`/`climb`, cuánto se aleja. `addCallout(tl, elemento, "marca+=0.5", hasta)`. |
| `counterOf(...)` | Contador que sube. | Tween sobre `textContent` con el formato que se le pase. |

## Revelado de la imagen

Orden fijo de `<PostFX>`: escena (con desenfoque de movimiento) → oclusión →
profundidad de campo → bloom → franjas de color → curva de película →
gradación → viñeta → grano y dithering.

| Campo de `look.post` | Qué hace | Partida |
| -------------------- | -------- | ------- |
| `bloom` | Resplandor de lo que supera `threshold`. | Umbral 1,1–1,3 para que solo brillen las fuentes de luz. |
| `aberration` | Franjas de color hacia las esquinas, como una lente real. | 0,8–1,2 px (de un cuadro de 1080). |
| `toneMapping` | Curva de película. | `aces` en escenas oscuras con brillo; `agx` en fondos claros. |
| `grade` | Contraste, saturación, temperatura y virado: `shadows` y `highlights` son los tintes; `mix`, cuánto entra. | Contraste 1,05–1,1 · `mix` 0,08–0,14 · sombras frías, luces cálidas. |
| `vignette`, `grain` | Viñeta y grano. | Los de siempre (sección 5 de la skill). |

Un vídeo concreto puede apagar o retocar cualquiera con `ajustes.post`
(`ao: null`, `motionBlur: null`, `grade: { mix: 0.2 }`…): sirve para los A/B.

## Lo que cuesta

Medido en el portátil del proyecto (Intel Iris Xe) con `datos`: desenfoque de
movimiento ×8 + oclusión + espejo + sombras + MSAA 8× dan 1,4 s por fotograma
final dentro de un vídeo (11 minutos un vídeo de 9 s) y 11–16 s un
fotograma suelto, porque ahí casi todo es arrancar la escena. Tabla en
[calidad.md](calidad.md). En la web cada fotograma tiene 16 ms.
Por eso:

- los borradores no llevan desenfoque de movimiento (y van a 1080 px);
- la web usa calidad `high` o menos: sin desenfoque de movimiento, y por
  debajo de `high` sin oclusión ni profundidad de campo;
- una escena con espejo y sombras se prueba en `/galeria/<formato>` antes de
  darla por buena: si no va fluida, la galería enseña su miniatura en vídeo.
