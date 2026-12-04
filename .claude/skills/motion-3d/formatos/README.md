# Formatos

Generado por `npm run skills:sync` a partir de `src/formats/`. **No edites aquí.**

Un formato es una escena entera (objeto, cámara, timeline, luz y postprocesado).
Todos aceptan `titulo`, `subtitulo`, `colorPrincipal`, `colorSecundario` y `fondo`.

| Formato | `formato:` | Cuándo usarlo | Narrador |
| --- | --- | --- | --- |
| **Revelado** | `revelado` | Presentar una marca, un nombre o una idea sin enseñar un producto concreto: lanzamientos, cabeceras, anuncios. | epico |

## Revelado (`revelado`)

Un núcleo al rojo, tres anillos de acero que se montan a su alrededor y el título encima.

- **Composiciones:** `Revelado` (9:16) y `ReveladoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/revelado.ts`
- **En directo:** `/galeria/revelado` · con ajustes: `/galeria/revelado?ajustes=1`
- **Marcas del guion:** `[[forma]]` Los anillos salen disparados del núcleo. · `[[titulo]]` Entra el título. · `[[cierre]]` Empieza el acercamiento final de la cámara.
- **Parámetros propios:** ninguno (solo textos y colores).

![16:9](revelado.jpg)
