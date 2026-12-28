[← README](../README.es.md) &nbsp;·&nbsp; [In English](CASE_STUDY.md)

# El mismo segundo, en todas partes

Una escena de MotionForge se anima una vez. La web la reproduce, la galería deja arrastrarla adelante y atrás, y el vídeo se hace con ella fotograma a fotograma: en un portátil, en una máquina de GitHub o en el navegador de quien la visita.

Esta página cuenta qué hace falta para que el segundo 6,7 sea la misma imagen en todas, y las seis cosas que lo impedían.

<picture>
  <source media="(max-width: 600px)" srcset="readme/es/same-second-tall.webp">
  <img src="readme/es/same-second-wide.webp" width="100%" alt="El mismo fotograma de un vídeo, cuatro veces: en el reproductor en directo de la galería, en el archivo que se descarga un visitante, en un borrador y en el render final. Cinco torres al anochecer sobre su reflejo, con el título a medio salir exactamente en el mismo sitio en las cuatro. Ampliada, la final tiene el leve desenfoque de una cámara que se mueve.">
</picture>

Segundo 6,7, con el título a medio salir. La final lleva además el leve desenfoque de una cámara que se mueve.

Puedes comprobarlo en tu pantalla: abre [cualquier formato](https://motionforge-gamma.vercel.app/galeria/datos) y pulsa «Compararlo con el vídeo final». El fotograma final se pone encima del que acaba de dibujar tu navegador, con una barra para pasar de uno a otro.

| Quién pide la imagen | Qué recibe |
|---|---|
| La web y la galería | la timeline, en directo |
| Quien pulsa «Descargar el vídeo» | 1080×1920, en 8 a 20 segundos en un Mac con tarjeta gráfica |
| El Mac de GitHub, para un borrador | 1080×1920, en un minuto más o menos |
| El Mac de GitHub, a calidad final | dibujado a 2160×3840, en unos 8 minutos |
| El portátil en el que se escribió, a calidad final | lo mismo, en 11 a 19 minutos |

Tiempos de vídeos de 9 o 10 segundos: de 270 a 310 fotogramas.

## 1. La regla: una escena no sabe qué hora es

- **El componente dibuja la pose final** y no se mueve nunca. Una función, `buildX(tl, refs)`, pone todo el movimiento en una timeline que maneja otro.
- **El estado en el segundo T depende solo de T.** Sin relojes, sin números aleatorios que no tengan semilla y sin recordar nada del fotograma anterior. El humo, el tráfico y el grano de la película también son funciones del tiempo.
- **Así nadie tiene que empezar por el principio.** Seis pestañas del navegador pueden dibujar a la vez seis trozos del mismo vídeo, y la galería puede [abrir la timeline](https://motionforge-gamma.vercel.app/galeria/datos#timeline) y llevarte a cualquier punto.

Se puede poner a prueba: el mismo fotograma, renderizado dos veces a calidad final, salió igual byte a byte. Con el título en pantalla cambiaron 210 píxeles de 8,3 millones, en dos niveles como mucho, todos dentro del título. Eso es Chrome suavizando el texto, no la escena.

## 2. Las seis cosas que lo impedían

- **El primer fotograma salía negro.** La biblioteca de efectos habitual monta su cadena en varios pasos, cuando la escena ya está puesta. En una página no se nota, porque el fotograma siguiente ya está bien. Un render dibuja un solo fotograma y se va. [`SyncComposer`](../src/scenes/parts/SyncComposer.tsx) monta la cadena entera antes del primer dibujo.
- **El doble de resolución, la mitad de brillo.** Los efectos medían su radio en píxeles de pantalla. A 2160×3840 los halos llegaban la mitad de lejos, el fondo salía la mitad de desenfocado y el grano se perdía al reducir la imagen. Ahora todo se mide en píxeles de la composición y se multiplica por la escala del render.
- **Un vídeo en blanco que decía «hecho».** El 9 de diciembre de 2026 un render final tardó 2 minutos en vez de 11 y pesó 3 MB. La tarjeta gráfica había soltado las seis pestañas, cada fotograma era un título sobre la nada y ningún programa había fallado. Ahora, si una escena pierde la tarjeta, [el render se detiene](../src/remotion/lib/ContextGuard.tsx) y vuelve a empezar con la mitad de pestañas.
- **El desenfoque de movimiento necesita un pasado, y un fotograma no lo tiene.** El truco habitual mezcla cada fotograma con el anterior, y eso rompe la regla. Aquí cada fotograma final es la media de ocho instantes, separados por una fracción de fotograma, y cada uno se le pide a la misma timeline.
- **Una escena que creía que la estaban mirando.** Para dibujar un vídeo dentro de una página, la escena tiene que saber que la están renderizando y no reproduciendo. Se lo preguntaba a un interruptor global, que allí contesta «página». Ahora se lo pregunta al [hook](https://www.remotion.dev/docs/use-remotion-environment) del árbol del que cuelga.
- **Una coma que ocupaba una línea.** Para dibujar un texto dentro de una página, el renderizador averigua dónde está cada palabra cortando el texto a su alrededor. El corte deshace el ajuste entre una letra y su coma, y la línea crece dos o tres píxeles. En un iPhone, un subtítulo que cabía justo salía en una línea con unas palabras y en dos con otras. Ahora el navegador [parte las líneas una sola vez](../src/remotion/lib/SetLines.tsx) y así se quedan.

## 3. Cuando hay voz, la voz lleva el reloj

Los golpes son etiquetas, no segundos. En un guion, `[[titulo]]` marca la palabra en la que tiene que caer el título, y la timeline se adapta a la locución.

Whisper dice cuándo suena cada palabra, pero se desvía unas décimas de segundo alrededor de las pausas, que es justo donde suele haber un golpe. Por eso los silencios se miden en el propio audio, y las palabras de al lado se anclan ahí.

## 4. Lo que no es igual

- **La versión en directo es más ligera.** En una página hay 16 milisegundos para cada fotograma: sin desenfoque de movimiento, con menos píxeles y, en un equipo lento, con menos efectos. Un móvil que no puede con ella recibe un vídeo.
- **El vídeo hecho en el navegador es un buen borrador,** no el final: 1080 píxeles, sin desenfoque de movimiento ni voz.
- **El final cuesta lo que cuesta.** Con un espejo por suelo, un fotograma final dibuja la escena dieciséis veces: ocho instantes, dos veces cada uno.

## Lo que hace falta

1. **Un solo reloj,** y nadie más mirando el suyo.
2. **Que el estado salga solo del tiempo.** Si un fotograma necesita el anterior, en algún orden saldrá mal.
3. **Medidas en píxeles de la imagen,** no de la pantalla.
4. **Fallos que se noten.** Que un render termine no quiere decir que esté bien.
5. **Ojos.** Cada cambio de la imagen se mira, fotograma a fotograma, antes de darlo por terminado.
