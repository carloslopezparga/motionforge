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
| `look.post.tiltShift` | Aspecto de maqueta: todo borroso salvo una franja. | **Aún no se dibuja:** el campo existe en el tipo, pero `<PostFX>` no lo lee todavía. Llega con el formato `maqueta`; hasta entonces no lo uses. |

## Luz

| Pieza | Qué da | Cómo se usa |
| ----- | ------ | ----------- |
| `<StudioLights>` + `look.lighting.lightformers` | El entorno: lo que reflejan metales, cristales y suelos. Ilumina en bloque, sin dirección ni sombras. | Siempre. En una localización, baja `environmentIntensity` (0,4–0,6) para que manden las luces reales. |
| `<SunLight>` | Luz lejana con rayos paralelos: sol, luna o contraluz. Con `shadowArea` proyecta sombras suaves. | Una con sombras por escena; las demás, sin `shadowArea`, solo dan color. El canvas ya tiene las sombras activadas. |
| `<Practical>` | Una lámpara **que sale en el plano**: alumbra lo que tiene cerca y su bombilla brilla por encima del bloom. | `dimmer` devuelve un `{ level }` que la timeline sube de 0 a 1 para encenderla. Color: `look.lighting.lamp`. Cada una es una luz puntual: pocas (≤ 8). |
| `<AreaLight>` | Un panel de luz: el brillo largo y suave de la foto de producto sobre superficies pulidas. | No da sombras; se acompaña de un `<SunLight>`. |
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
| `<Sparks>` | Una nube de puntos brillantes alrededor del objeto: da a la profundidad de campo algo que convertir en bokeh. | Posiciones con semilla; la timeline anima el grupo (`groupRef`). |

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
final dentro de un vídeo (unos 10 minutos un vídeo de 9 s) y 11–16 s un
fotograma suelto, porque ahí casi todo es arrancar la escena. Tabla en
[calidad.md](calidad.md). En la web cada fotograma tiene 16 ms.
Por eso:

- los borradores no llevan desenfoque de movimiento (y van a 1080 px);
- la web usa calidad `high` o menos: sin desenfoque de movimiento, y por
  debajo de `high` sin oclusión ni profundidad de campo;
- una escena con espejo y sombras se prueba en `/galeria/<formato>` antes de
  darla por buena: si no va fluida, la galería enseña su miniatura en vídeo.
