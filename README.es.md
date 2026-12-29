<a href="https://motionforge-gamma.vercel.app/taller/motionforge">
<picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/readme/banner-dark.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/banner-light.webp">
  <source type="image/avif" media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.avif">
  <source type="image/avif" srcset="docs/readme/banner-light.avif">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.webp">
  <img src="docs/readme/banner-light.webp" width="100%" alt="Un núcleo naranja con facetas gira dentro de dos anillos; una ventana del navegador y un móvil enseñan el mismo objeto en el mismo instante, movidos por un solo cabezal en una línea de tiempo.">
</picture>
</a>

# MotionForge

**Anima una escena 3D una sola vez. Te llevas la página web y el vídeo.**

[In English](README.md) &nbsp;·&nbsp; [Web](https://motionforge-gamma.vercel.app) &nbsp;·&nbsp; [Galería de formatos](https://motionforge-gamma.vercel.app/galeria) &nbsp;·&nbsp; [Taller](https://motionforge-gamma.vercel.app/taller) &nbsp;·&nbsp; [Cómo se hizo](docs/CASE_STUDY.es.md) &nbsp;·&nbsp; [Licencia MIT](LICENSE)

Hacer una animación 3D para una web y para un vídeo suele ser animar lo mismo dos veces, en dos programas. MotionForge es una plantilla para hacerlo una sola: cada escena es React Three Fiber más una timeline de GSAP. Next.js la reproduce en directo, o la ata al scroll, y Remotion la dibuja fotograma a fotograma en un reel de 1080×1920 o en un vídeo 16:9.

También trae el camino guion → voz → subtítulos y una skill de Claude Code con las reglas.

## Qué sale de aquí

Siete formatos, cada uno una escena entera con su objeto, su cámara y su luz. Estos clips son lo que sale, con el contenido que trae cada uno.

<table>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/revelado.jpg"><source type="image/avif" srcset="docs/readme/es/revelado.avif"><img src="public/formatos/revelado.jpg" width="100%" alt="Un núcleo forjado y sus anillos se juntan"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/revelado">revelado</a></b><br>Un núcleo forjado y sus anillos se juntan, y entra el título.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/producto.jpg"><source type="image/avif" srcset="docs/readme/es/producto.avif"><img src="public/formatos/producto.jpg" width="100%" alt="Una lata en un estudio oscuro"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/producto">producto</a></b><br>Una lata, una caja o un móvil; la cámara lee su etiqueta.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/datos.jpg"><source type="image/avif" srcset="docs/readme/es/datos.avif"><img src="public/formatos/datos.jpg" width="100%" alt="Cifras como torres de una ciudad de noche"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/datos">datos</a></b><br>Cifras convertidas en las torres de una ciudad de noche.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/explotada.jpg"><source type="image/avif" srcset="docs/readme/es/explotada.avif"><img src="public/formatos/explotada.jpg" width="100%" alt="Un móvil que se separa en sus capas"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/explotada">explotada</a></b><br>Un móvil se separa en sus capas, cada una con su nombre.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/boceto.jpg"><source type="image/avif" srcset="docs/readme/es/boceto.avif"><img src="public/formatos/boceto.jpg" width="100%" alt="Un dibujo a lápiz se levanta y se vuelve el objeto"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/boceto">boceto</a></b><br>Un dibujo a lápiz se levanta y se convierte en el objeto terminado.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/maqueta.jpg"><source type="image/avif" srcset="docs/readme/es/maqueta.avif"><img src="public/formatos/maqueta.jpg" width="100%" alt="Un barrio de noche visto como una maqueta"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/maqueta">maqueta</a></b><br>Un barrio de noche visto como una maqueta.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/formatos/pasos.jpg"><source type="image/avif" srcset="docs/readme/es/pasos.avif"><img src="public/formatos/pasos.jpg" width="100%" alt="Una escalera flotante cuyos peldaños se encienden uno a uno"></picture><br><b><a href="https://motionforge-gamma.vercel.app/galeria/pasos">pasos</a></b><br>Un proceso de 3 a 5 pasos: los peldaños se encienden uno a uno hasta la meta.</td>
    <td width="50%" valign="middle"><b>Veinte plantillas</b><br>Cada formato trae guiones completos, en español y en inglés, para copiarlos y cambiarlos. Míralos en directo en la <a href="https://motionforge-gamma.vercel.app/galeria">galería</a>.</td>
  </tr>
</table>

Cualquiera se dibuja con, por ejemplo, `npm run stills -- Producto` o `npm run stills -- Datos --horizontal`. El reel de ejemplo usa `guiones/demo.md` y la locución que ya está en `public/audio/demo.wav` (voz generada con IA, ver [`public/audio/README.md`](public/audio/README.md)): `npm run reel -- demo` lo saca sin preparar ninguna voz. Los demás guiones salen mudos hasta que se hace su locución con `npm run voz -- <guion>`.

> [!NOTE]
> La web y las plantillas están en español y en inglés (`guiones/` y [`guiones/en/`](guiones/en)). Los narradores, los nombres de los comandos y la skill del proyecto hablan español; el código y sus comentarios están en inglés.

## El taller

Escenas hechas en Blender con Python, vivas en la página. Arrastra para girar una, párala, mueve su tiempo adelante y atrás, pulsa una pieza y la cámara te lleva hasta ella. Cada máquina es uno de mis proyectos, o mi trabajo en PropHero, y sus piezas cuentan cómo funciona.

<a href="https://motionforge-gamma.vercel.app/taller/coolevolve">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/es/workshop.webp">
  <source type="image/avif" srcset="docs/readme/es/workshop.avif">
  <img src="docs/readme/es/workshop.webp" width="100%" alt="La página de una máquina: un puntero gira arrastrando una pequeña sala de servidores, pulsa el controlador y después el simulador, la cámara vuela hasta cada uno mientras se abre su explicación, y la máquina se convierte en una malla de alambre y vuelve.">
</picture>
</a>

Abre una: [CoolEvolve](https://motionforge-gamma.vercel.app/taller/coolevolve) &nbsp;·&nbsp; [Job Hunt Copilot](https://motionforge-gamma.vercel.app/taller/job-hunt-copilot) &nbsp;·&nbsp; [Quant Vol Stack](https://motionforge-gamma.vercel.app/taller/quant-vol-stack) &nbsp;·&nbsp; [MotionForge](https://motionforge-gamma.vercel.app/taller/motionforge) &nbsp;·&nbsp; [Oleacarb](https://motionforge-gamma.vercel.app/taller/oleacarb) &nbsp;·&nbsp; [En PropHero](https://motionforge-gamma.vercel.app/taller/prophero)

Cada una tiene algo que probar:

- [Mira a un programa llevar un centro de datos](https://motionforge-gamma.vercel.app/taller/coolevolve#ganador), línea a línea y hora a hora, en días simulados en EnergyPlus. O [evoluciona uno](https://motionforge-gamma.vercel.app/taller/coolevolve#evoluciona) para una sala de juguete (CoolEvolve).
- [Ponle precio a un contrato](https://motionforge-gamma.vercel.app/taller/quant-vol-stack#precio) con el modelo de Quant Vol Stack, [recorre su backtest](https://motionforge-gamma.vercel.app/taller/quant-vol-stack#backtest), 1,5 millones de decisiones por mes y minuto, o [abre su panel](https://motionforge-gamma.vercel.app/taller/quant-vol-stack#panel) con datos inventados.
- [Puntúa una oferta](https://motionforge-gamma.vercel.app/taller/job-hunt-copilot#puntua) con las reglas de Job Hunt Copilot, o [abre un informe de verdad](https://motionforge-gamma.vercel.app/demo/job-hunt/report.html), en inglés.
- [Pon tu nombre en el neón](https://motionforge-gamma.vercel.app/galeria/maqueta#lo-tuyo), tu marca en una lata o [tus cifras en las torres](https://motionforge-gamma.vercel.app/galeria/datos#lo-tuyo), y llévate el MP4 o mándalo como un enlace; o [abre una timeline](https://motionforge-gamma.vercel.app/galeria/revelado#timeline) y arrastra su cabezal (MotionForge).
- [Mueve los números de la planta](https://oleacarb.vercel.app/#simulador) y mira cuándo crea valor (Oleacarb).
- [Cuadra dos hojas](https://motionforge-gamma.vercel.app/taller/prophero#cuadra), factura a factura y con datos inventados, hasta que las dos coinciden (En PropHero).

Y [cómo se hace una máquina](https://motionforge-gamma.vercel.app/taller/como-se-hace) lo recorre paso a paso, con ella delante.

El movimiento se calcula una vez en Blender y se reproduce con las reglas de esta plantilla: nada se mueve solo, una timeline de GSAP lleva el reloj y la pose depende solo de ese instante. Una máquina pesa menos de medio megabyte, movimiento incluido. Para traer una escena tuya, lee [`docs/workshop.md`](docs/workshop.md).

## Ponerlo en marcha

Necesita Node 20.19 o más, y ffmpeg en el `PATH`. Para una [voz](docs/voice.md) hacen falta además Python 3.10 o más y una cuenta de [Modal](https://modal.com), o una locución tuya.

```bash
npm install

# la web, en localhost:3000
npm run dev

# textos y colores, a mano
npm run studio

# cuatro fotogramas: out/stills/
npm run stills -- Revelado

# guiones/demo.md → dos MP4
npm run reel -- demo
```

Para renderizar hace falta una tarjeta gráfica. Sin ella (una máquina en la nube), pon antes `MF_GL=swangle`: va más lento y da los mismos píxeles. [Todos los comandos](docs/commands.md), uno a uno.

### Sin instalar nada

- **En el navegador.** Abre [un formato](https://motionforge-gamma.vercel.app/galeria/producto#lo-tuyo), escribe tu título, cambia lo que hay en la escena (la marca de la lata, el nombre del neón, la cifra de cada torre), elige tus colores y pulsa «Descargar el vídeo». Tu propio navegador lo dibuja fotograma a fotograma y te da un MP4 de 1080×1920 (o de 1920×1080). No se sube nada. «Enviar un enlace a este vídeo» da una dirección que se abre con todo eso puesto.
- **En GitHub.** Haz un fork del repositorio, abre *Actions → [render](https://github.com/carloslopezparga/motionforge/actions/workflows/render.yml) → Run workflow* y elige un guion; puede llevar otro título y otros colores. Dos minutos después, el MP4 está al pie de la ejecución, dibujado en uno de los Mac de GitHub, que tienen tarjeta gráfica. Por aquí también salen los guiones con voz y la calidad final, en unos diez minutos. Si todos los Mac están ocupados, elige Linux: un borrador tarda unos siete.

## Cómo funciona

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/flow-tall-es-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/flow-tall-es-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/flow-wide-es-dark.svg">
  <img src="docs/readme/flow-wide-es-light.svg" width="100%" alt="Flujo: una escena, quieta en su pose final, pasa a un builder que pone todo el movimiento en una línea de tiempo; la web la reproduce con GSAP, y el vídeo le pide a Remotion cada fotograma.">
</picture>

En la escena de la portada, las cuatro cajas son `src/scenes/ObjectReveal.tsx`, `src/timelines/objectReveal.ts`, `src/app/_components/SceneStage.tsx` y `src/remotion/ObjectRevealVideo.tsx`.

Esa línea de tiempo se puede abrir. Debajo de cada vídeo de la galería está dibujada pista a pista, leída del reproductor mientras suena: [abre esta](https://motionforge-gamma.vercel.app/galeria/datos#timeline) y arrastra el cabezal.

<a href="https://motionforge-gamma.vercel.app/galeria/datos#timeline">
<picture>
  <source media="(max-width: 600px) and (prefers-reduced-motion: reduce)" srcset="docs/readme/es/timeline-tall.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/es/timeline-wide.webp">
  <source type="image/avif" media="(max-width: 600px)" srcset="docs/readme/es/timeline-tall.avif">
  <source type="image/avif" srcset="docs/readme/es/timeline-wide.avif">
  <source media="(max-width: 600px)" srcset="docs/readme/es/timeline-tall.webp">
  <img src="docs/readme/es/timeline-wide.webp" width="100%" alt="Cinco torres se levantan una tras otra y, al lado, la línea de tiempo que las mueve: arriba los cuatro golpes, como rombos; una pista para la cámara, con un punto por plano; otras para las torres, sus ventanas y sus luces, cada una una escalera de cinco barras cortas; y un cabezal que pasa por todas.">
</picture>
</a>

Las dos salidas se pueden poner una encima de otra: debajo del vídeo de [cualquier formato](https://motionforge-gamma.vercel.app/galeria/datos), «Compararlo con el vídeo final» pone el fotograma definitivo sobre el que acaba de dibujar tu navegador, con una barra para pasar de uno a otro.

Las reglas que los mantienen idénticos, y [lo que hubo que resolver por el camino](docs/CASE_STUDY.es.md):

1. **Una escena = un componente declarativo de R3F + una función `buildX(tl, refs)`.** El builder solo añade tweens a la timeline que le dan.
2. **Nada se anima en `useFrame`.** Las únicas excepciones son extras de la web que se pueden apagar (el paralaje del ratón).
3. **GSAP es el único motor de animación.**
4. **Determinista:** sin `Math.random`, sin relojes, sin efectos secundarios. El estado en el instante *T* depende solo de *T*, así que Remotion puede dibujar los fotogramas en cualquier orden.
5. **Los golpes son etiquetas** (`forma`, `titulo`, `cierre`), y una voz en off los puede mover.

## Arquitectura

- **Escena** (`src/scenes/<X>.tsx`). Componente de React Three Fiber que dibuja su pose final y nunca se mueve solo.
- **Timeline** (`src/timelines/<id>.ts`). `buildX(tl, refs, options)`: todo el movimiento, determinista, con sus golpes etiquetados.
- **Formato** (`src/formats/<id>.ts`). Solo datos: nombre, cuándo usarlo, colores por defecto, aspecto (luz, postprocesado, ritmo) y parámetros.
- **Web** (`src/app/`). Next.js App Router, con cada página escrita una vez y servida en dos idiomas: `/` y `/en` (`src/portada/`) reproducen la timeline con GSAP; `/galeria` y `/gallery` (`src/galeria/`) enseñan los formatos con un reproductor en directo.
- **Vídeo** (`src/remotion/`). Un `<X>Video.tsx` por formato; `useFrameTimeline` coloca la misma timeline en `frame / fps`.
- **Taller** (`src/taller/`). Escenas calculadas en Blender y reproducidas en directo con las mismas reglas, en `/workshop` y `/taller`: [`docs/workshop.md`](docs/workshop.md).
- **Voz** (`voz/`, `guiones/`). Guion → Qwen3-TTS en Modal (o una locución de fuera) → tiempos de cada palabra con Whisper → golpes de la timeline.
- **Motor** (`src/scenes/parts/`). Cámaras, luces, suelo espejo, cielo, la cadena de efectos `<PostFX>` / `<SyncComposer>`, grano y desenfoque de movimiento.

## Trabajar con Claude Code

[`.claude/skills/motion-3d`](.claude/skills/motion-3d/SKILL.md) guarda las reglas de la arquitectura, el camino de un guion a un MP4 y un listón para la dirección de arte: seis apartados (luz, óptica, materiales, color, tipografía y coreografía) con nota de 0 a 2, y al menos 10 de 12 antes de enseñar nada. Su única regla de verdad inflexible es sacar tres o cuatro fotogramas, mirarlos y arreglar lo que falle antes de dar algo por hecho. Está en español.

Las skills oficiales de Remotion vienen con ella (`.claude/skills/remotion-*`, con copia en `.agents/skills`).

## Documentación

En inglés, menos las dos últimas.

| Página | Qué tiene |
| --- | --- |
| [Formatos](docs/formats.md) | Los siete, qué admite cada uno y cómo se hace otro |
| [Comandos](docs/commands.md) | Cada `npm run`, según para qué sirve |
| [Voz](docs/voice.md) | Del guion a los subtítulos, con Qwen3-TTS o con tu locución |
| [Salida](docs/output.md) | Calidad de los vídeos, velocidad de la página, bucles para un README |
| [Taller](docs/workshop.md) | Cómo se trae una escena de Blender a la página |
| [Cómo se hizo](docs/CASE_STUDY.es.md) | Lo que hubo que resolver, y lo que se midió |
| [Diseño](.design/DESIGN.md) | Colores, letras y reglas de la web |

## Licencias

- **Esta plantilla:** [MIT](LICENSE).
- **Remotion no es MIT.** Es gratis para particulares y para empresas de hasta 3 personas; las más grandes necesitan una [licencia de empresa de Remotion](https://www.remotion.dev/docs/license). Mira esa página antes de usar la plantilla en un equipo comercial.
- **GSAP:** gratis para uso comercial con su [licencia estándar](https://gsap.com/community/standard-license/).
- **Letras:** Big Shoulders Display e IBM Plex (escenas y vídeos), Syne e Instrument Sans (web), todas con la SIL Open Font License (`public/fonts/LICENSES.md`).
- **Qwen3-TTS:** Apache-2.0. **whisper.cpp:** MIT.
- **Locución de la demo:** voz generada con IA en Higgsfield; de dónde sale y cómo se cambia por la de Qwen, en [`public/audio/README.md`](public/audio/README.md).
- **Material 3D:** nada de terceros. Todos los formatos se generan con código, y las máquinas del taller son escenas de Blender mías. Añade solo modelos y HDRI CC0 o hechos por ti, y apunta de dónde vienen en `public/models/README.md` o `public/hdri/README.md`.

---

<sub>De <a href="https://github.com/carloslopezparga">Carlos López Parga</a> · <a href="https://www.linkedin.com/in/carloslopezparga">LinkedIn</a></sub>
