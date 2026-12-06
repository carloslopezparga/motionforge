# Referencias: cómo usarlas

Las imágenes de referencia viven en **`references/` en la raíz del proyecto**
(no aquí). Esta nota explica qué hacer con ellas.

## Antes de diseñar

1. Lista `references/` y abre cada imagen (herramienta Read).
2. De cada una, anota en una línea qué se quiere copiar: **encuadre**,
   **paleta**, **calidad de la luz**, **cantidad de brillo/desenfoque** o
   **tipografía**. Una referencia casi nunca se copia entera.
3. Si la carpeta está vacía, pide 2-3 referencias o propón tú una dirección y
   compárala contra las miniaturas de `formatos/`.

## Colores a partir de una referencia

Los colores de un vídeo son tres (`colorPrincipal`, `colorSecundario`,
`fondo`). Si el usuario no los da y hay una referencia que marca la paleta:

1. `npm run colores -- references/<imagen>` imprime los tres, listos para la
   cabecera del guion, y guarda una muestra en `out/colores/<imagen>.png`.
2. **Abre la muestra y mírala** junto a la referencia: el fondo es el color de
   los bordes de la imagen, el principal el más vivo que destaca sobre él y el
   secundario el más distinto de los dos. Si el principal elegido no es el
   color de la marca (un logo pequeño puede perder contra un fondo llamativo),
   cámbialo por el de la lista «Paleta completa» que sí lo sea.
3. Di al usuario qué tres colores vas a usar antes de renderizar a calidad
   final: son suyos y tiene la última palabra.

## Al revisar (sección 8 de la skill)

Pon cada fotograma de `out/stills/` junto a su referencia y contesta:

- ¿El objeto ocupa una parte parecida del cuadro y está en el mismo tercio?
- ¿El fondo tiene el mismo valor (claro/oscuro) y la misma temperatura?
- ¿Los brillos tienen el mismo tamaño y la misma dureza?
- ¿El texto pesa lo mismo frente a la imagen?

Si una respuesta es «no», se corrige antes de renderizar el vídeo.

## Vídeos de referencia

Un vídeo no se mira por encima: se mide. `npm run medir -- <video.mp4>` saca
su hoja de contacto y sus medidas (cortes, movimiento, pausas, luz, paleta) en
`out/medir/`, y `--comparar=<video.mp4>` enfrenta el vídeo hecho con él. El
procedimiento completo está en la sección 10 de la skill («Cuando la
referencia es un vídeo»); para rehacer en 3D un motion que ya existe en 2D,
la sección 11.

## Cuando la referencia es el trabajo de otro

Si lo que se estudia es el proyecto de otra persona (una skill, un motor, una
plantilla), se descomprime **fuera del repositorio** y se mira allí. De él se
aprende el método (qué técnica produce qué resultado) y el código se escribe
de nuevo con las piezas de MotionForge. No se copia su código, sus texturas,
sus modelos ni sus textos salvo que su licencia lo permita de forma expresa
(los addons de three.js, que son MIT, sí valen). Las comparativas con sus
imágenes van a `out/comparativas/`, que no se sube.

## Nombres

`<tema>-<qué-se-copia>.jpg`, por ejemplo `reloj-luz.jpg`,
`cartel-tipografia.png`, `anuncio-encuadre.jpg`. Los archivos que empiezan por
el nombre de un guion (`lanzamiento-…`) se comparan solo con ese vídeo.

## Derechos

Las referencias son para **mirar**, no para publicar: no se copian a
`public/` ni aparecen en ningún render. `references/` no se sube a git salvo su README.
