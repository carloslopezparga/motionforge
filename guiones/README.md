# Guiones

Un guion es un archivo `.md` en esta carpeta. Su nombre (sin `.md`) es el nombre
del vídeo: `guiones/demo.md` → `public/audio/demo.wav` → `out/demo-forja.mp4`.

```md
---
titulo: Esto es MotionForge
subtitulo: Una sola timeline para la web y para el vídeo.
narrador: epico
estilo: forja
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
| `estilo`         | `forja`, `estudio` o `pulso` (ver `/galeria` en la web).         |
| `colorPrincipal` | Opcional. Un color (`#ff5a1f`) que sustituye al del estilo.      |

## Texto

- Lo que escribas es lo que dice la voz. Cada párrafo (línea en blanco) es una
  frase con una pequeña pausa detrás.
- Las líneas que empiezan por `#` y los comentarios `<!-- -->` no se leen.

## Marcas `[[...]]`

Una marca dice **en qué palabra pasa algo en la animación**: el momento es el
inicio de la palabra que va justo después. La escena de ejemplo entiende tres:

| Marca        | Qué pasa                                   |
| ------------ | ------------------------------------------ |
| `[[forma]]`  | Los anillos salen disparados del núcleo.   |
| `[[titulo]]` | Entra el título.                           |
| `[[cierre]]` | Empieza el acercamiento final de la cámara.|

Si falta una marca, ese momento usa su tiempo por defecto. Deben ir en ese
orden y con algo de aire entre ellas (al menos un segundo antes de `cierre`).

## Comandos

```
npm run voz -- demo          voz + subtítulos (necesita Modal conectado)
npm run voz -- demo --prueba lo mismo con la voz de Windows, para probar sin Modal
npm run voz -- demo --audio=C:\ruta\locucion.mp3
                             usa una locución hecha fuera (otro TTS, tu voz grabada)
npm run voz -- demo --audio=C:\ruta\locucion.mp3 --ritmo=0.85
                             la misma, un 15 % más lenta y con el mismo tono
npm run subtitulos -- demo   solo vuelve a medir las palabras
npm run stills -- Reel       4 fotogramas clave para revisar
npm run reel -- demo         out/demo-forja.mp4
```
