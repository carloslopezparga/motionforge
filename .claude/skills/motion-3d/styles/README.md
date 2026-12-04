# Estilos

Cada subcarpeta es un estilo: `style.ts` (copia del código de `src/styles/`),
`miniatura.jpg` (16:9), `miniatura-reel.jpg` (9:16) y un `README.md` breve.
**No edites aquí**: esta carpeta se regenera con `npm run skills:sync`.

## Elegir

Mira las miniaturas antes de renderizar nada. Como regla rápida:

| Estilo    | Cuándo                                             | Narrador   |
| --------- | -------------------------------------------------- | ---------- |
| `forja`   | Lanzamientos, épica, producto «serio», fondo oscuro | `epico`    |
| `estudio` | Explicaciones, tutoriales, marca limpia, fondo claro | `cercano`  |
| `pulso`   | Música, eventos, ofertas, ritmo alto                | `energico` |

El color principal se puede cambiar por vídeo con `colorPrincipal` sin tocar
el estilo.

## Retocar uno

1. `npm run dev` y abre `/galeria/<id>?ajustes=1`: el panel cambia bloom,
   desenfoque, grano, color y easing en vivo.
2. «Copiar ajustes» copia el estilo completo como JSON: pega los valores en
   `src/styles/<id>.ts`.
3. `npm run stills -- Reel --estilo=<id>` y revisa (sección 5 de la skill).
4. `npm run styles:thumbs` regenera miniaturas y sincroniza esta carpeta.

## Crear uno nuevo

1. Copia `src/styles/forja.ts` a `src/styles/<nuevo>.ts` y cambia `id`,
   `nombre`, `descripcion` y los valores.
2. Regístralo en `src/styles/index.ts` (objeto `STYLES`). Con eso aparece en
   Remotion Studio, en `/galeria` y en la cabecera de los guiones.
3. Comprueba el contraste del texto: `palette.text` contra
   `palette.background` debe pasar AA.
4. `npm run styles:thumbs` y `npm run web:fallback -- <nuevo>`.

Un estilo solo contiene **datos**. Si necesita lógica nueva (otra forma, otro
efecto), eso va en la escena o en la timeline, no aquí.
