# Guiones

Un guion es un archivo `.md` en esta carpeta. Su nombre (sin `.md`) es el nombre
del vídeo: `guiones/demo.md` → `public/audio/demo.wav` → `out/demo-master.mp4`
y `out/demo-instagram.mp4`.

```md
---
titulo: Esto es MotionForge
subtitulo: Una sola timeline para la web y para el vídeo.
narrador: epico
formato: revelado
colorPrincipal: "#ff5a1f"
colorSecundario: "#c9c4bd"
fondo: "#0b0a09"
---

Todo empieza con una chispa.

[[forma]] El metal toma forma, pieza a pieza.

[[titulo]] Esto es MotionForge. [[cierre]] Una sola animación, para la web y para tus vídeos.
```

## Cabecera

| Campo            | Para qué                                                        |
| ---------------- | --------------------------------------------------------------- |
| `titulo`         | Texto grande del vídeo. `\n` fuerza un salto de línea.           |
| `subtitulo`      | Línea bajo el título. Se puede omitir.                           |
| `narrador`       | `epico`, `cercano` o `energico` (ver `voz/narradores.json`).     |
| `idioma`         | `es` (por defecto) o `en`: cómo escribe la escena lo que pone ella sola (12.800 o 12,800, la fecha de una pantalla). |
| `formato`        | Qué escena se usa (ver `/galeria` en la web). Por defecto, `revelado`. |
| `colorPrincipal` | El color de la marca: el objeto protagonista, el brillo, la palabra que se está diciendo. |
| `colorSecundario`| El segundo color: piezas de apoyo y luces.                       |
| `fondo`          | El color de fondo. El del texto se calcula solo para que se lea. |
| `plantilla`      | Solo en las plantillas: el nombre con el que sale en la galería (24 letras). No llega al vídeo. |

Los tres colores son opcionales: lo que falte lo pone el formato. Van entre
comillas (`"#ff5a1f"`). Si hay una imagen de referencia,
`npm run colores -- references/<imagen>` propone los tres.

Cada formato añade sus propios campos (el nombre del producto, la lista de
datos, las capas…): están en su página de `/galeria` y en
`.claude/skills/motion-3d/formatos/README.md`. Las listas y los objetos se
escriben como JSON en una sola línea: `datos: [12, 30, 45]`.

## Plantillas

Una plantilla es un guion de esta carpeta con `plantilla: <nombre>` en la
cabecera: un vídeo completo (textos, colores, parámetros y lo que dice la voz)
con una marca inventada. La galería las enseña en la página de cada formato
(`/galeria/<formato>`), donde se ven en el reproductor y «Usar esta plantilla»
copia un encargo con sus valores ya puestos.

Cada plantilla tiene su versión en inglés en `en/`, con el mismo nombre, que es la
que se ve en `/gallery`. Se renderiza igual (`npm run reel -- en/datos`). Los
narradores hablan español: para darle voz hace falta una locución
(`npm run voz -- en/datos --audio=…`). Quien añada una plantilla añade las dos;
`npm test` avisa si falta una o si un texto no cabe.

Para hacer un vídeo nuevo, copia la plantilla que más se parezca con otro
nombre, quita la línea `plantilla:` y cambia marca, textos y colores. Las
plantillas de cada formato están también en
`.claude/skills/motion-3d/formatos/README.md`.

Antes de añadir una, mira sus fotogramas en 9:16 y en 16:9
(`npm run stills -- --guion=<nombre>` y lo mismo con `--horizontal`): con otros
textos, un título largo puede tapar el protagonista o una nota salirse del
cuadro.

## Texto

- Lo que escribas es lo que dice la voz. Cada párrafo (línea en blanco) es una
  frase con una pequeña pausa detrás.
- Las líneas que empiezan por `#` y los comentarios `<!-- -->` no se leen.

## Marcas `[[...]]`

Una marca dice **en qué palabra pasa algo en la animación**: el momento es el
inicio de la palabra que va justo después. Cada formato tiene las suyas (están
en su página de `/galeria`); el formato `revelado` entiende tres:

| Marca        | Qué pasa                                   |
| ------------ | ------------------------------------------ |
| `[[forma]]`  | Los anillos salen disparados del núcleo.   |
| `[[titulo]]` | Entra el título.                           |
| `[[cierre]]` | Empieza el acercamiento final de la cámara.|

Si falta una marca, ese momento usa su tiempo por defecto. Deben ir en ese
orden y con algo de aire entre ellas (al menos un segundo antes de `cierre`).

En un vídeo **sin voz**, cada momento cae en el segundo que trae el formato. Se
puede mover con `golpes` en la cabecera, en segundos y solo los que cambien:
`golpes: {"titulo": 4.5, "cierre": 6}`. Para encontrar el sitio, arrástralos en
«La timeline por dentro», en la página del formato: el vídeo cambia al momento.

## Sin instalar nada

- **En el navegador:** en la página de un formato (`/galeria/<formato>`), con el
  título y los colores puestos, «Descargar el vídeo» da el MP4 a 1080 px, sin voz.
- **En GitHub:** *Actions → render → Run workflow*. Se elige el guion y, si se
  quiere, otro título y otros colores; en unos dos minutos el MP4 está al pie de
  la ejecución, con su voz si la tiene. Vale también desde el móvil.
  `calidad: final` (unos diez minutos) da el máster y el archivo de Instagram.

## Comandos

```
npm run voz -- demo          voz + subtítulos (necesita Modal conectado)
npm run voz -- demo --prueba lo mismo con la voz de Windows, para probar sin Modal
npm run voz -- demo --audio=C:\ruta\locucion.mp3
                             usa una locución hecha fuera (otro TTS, tu voz grabada)
npm run voz -- demo --audio=C:\ruta\locucion.mp3 --ritmo=0.85
                             la misma, un 15 % más lenta y con el mismo tono
npm run subtitulos -- demo   solo vuelve a medir las palabras
npm run stills -- --guion=demo   4 fotogramas clave para revisar
npm run reel -- demo --borrador  vídeo rápido a 1080 px para comprobar tiempos
npm run reel -- demo             calidad final: out/demo-master.mp4 (2160×3840)
                                 y out/demo-instagram.mp4 (1080×1920)
```
