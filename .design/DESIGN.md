# Sistema de diseño común

El sistema visual compartido de la web de MotionForge: oscuro, cálido y
sobrio, con un solo acento. Este archivo es la referencia; cómo está aplicado
en este repositorio se explica en [README.md](README.md).

## Tokens

| Token        | Valor                          | Uso                                                         |
| ------------ | ------------------------------ | ----------------------------------------------------------- |
| Fondo        | `#0b0b0b`                      | Fondo de página y de los marcos de vídeo                     |
| Tinta        | `#f2ede6`                      | Texto principal, titulares, botón activo                     |
| Acento ámbar | `#d9a441`                      | Botón principal, foco, selección, subrayado activo, progreso |
| Trazo        | `1px rgba(242, 237, 230, .14)` | Bordes de superficies y separadores                          |
| Radio        | `18px`                         | Toda superficie con borde: tarjeta, panel, diálogo, campo, botón |
| Titulares    | Syne                           | `h1`–`h3`, logotipo, numerales grandes                       |
| Texto        | Instrument Sans                | Párrafos, navegación, botones, enlaces                       |

Derivados (no son colores nuevos, salen de los de arriba):

| Token            | Valor     | De dónde sale                                     |
| ---------------- | --------- | ------------------------------------------------- |
| Superficie       | `#141413` | Tinta al 4 % sobre el fondo: tarjetas, paneles     |
| Tinta secundaria | `#b5b0a8` | Tinta al ~74 % sobre el fondo: texto de apoyo      |
| Trazo opaco      | `#2b2b2a` | El trazo ya mezclado con el fondo (referencia)     |

El código (bloques de código, comandos, contadores tipo `01 / 06`) va en
monoespaciada (IBM Plex Mono): es dato, no texto.

## Contraste (WCAG 2.2)

Medido con la fórmula de luminancia relativa; todo pasa AA y casi todo AAA.

| Pareja                                  | Contraste | Nivel          |
| --------------------------------------- | --------- | -------------- |
| Tinta sobre fondo                       | 16,9 : 1  | AAA            |
| Tinta sobre superficie                  | 15,8 : 1  | AAA            |
| Tinta secundaria sobre fondo            | 9,1 : 1   | AAA            |
| Tinta secundaria sobre superficie       | 8,6 : 1   | AAA            |
| Ámbar sobre fondo (foco, enlace activo) | 8,8 : 1   | AAA            |
| Fondo sobre ámbar (texto del botón)     | 8,8 : 1   | AAA            |
| Trazo sobre fondo                       | 1,4 : 1   | Decorativo: nunca es el único indicador de nada |

## Tipografía

- **Syne en 700 como máximo y en minúscula de frase.** Su corte 800 es
  expandido: a 60 px, «formatos» pasa de 296 px (700) a 438 px (800) y una sola
  palabra ya no cabe en una pantalla de 375 px. En mayúsculas pasa lo mismo.
- Interletraje de titulares `-0.02em`; `overflow-wrap: anywhere` como red de
  seguridad para que una palabra larga nunca cree scroll horizontal.
- Instrument Sans: 400 para texto, 500 para enlaces, 600 para el botón.
- Jerarquía por tamaño y peso, no por color: un solo tamaño grande por
  pantalla.

## Superficies

- Toda superficie con borde completo lleva el trazo y el radio de 18 px; lo
  que llega al borde (imagen de póster, reproductor) se recorta a ese radio.
- Separadores entre filas o secciones: solo el trazo, sin radio.
- Botón principal: fondo ámbar, texto fondo, radio 18 px (a 44 px de alto se
  ve casi como píldora). Al pasar el ratón, fondo tinta.
- Sin sombras de color, sin degradados en el texto, sin desenfoques de
  cristal: la profundidad la dan la superficie y el trazo.

## Movimiento y accesibilidad

- Foco visible: contorno de 2 px en ámbar con 3 px de separación.
- `prefers-reduced-motion` reduce todas las transiciones a 0,01 ms.
- Objetivos táctiles de 44 px como mínimo.
- Fuentes con `font-display: swap` y reservas con métricas ajustadas.
- Sin scroll horizontal a 375 px de ancho.

## Lo que no cubre

El texto de escena: el título, el subtítulo y los rótulos que forman parte de
un vídeo (y que la web enseña en la portada y en el reproductor de la
galería) usan la tipografía y los colores del formato, porque son los mismos
píxeles que salen en el render. El sistema es para la interfaz que rodea a
los vídeos, no para los vídeos.
