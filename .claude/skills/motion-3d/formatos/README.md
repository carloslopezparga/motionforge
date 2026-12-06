# Formatos

Generado por `npm run skills:sync` a partir de `src/formats/`. **No edites aquí.**

Un formato es una escena entera (objeto, cámara, timeline, luz y postprocesado).
Todos aceptan `titulo`, `subtitulo`, `colorPrincipal`, `colorSecundario` y `fondo`.

| Formato | `formato:` | Cuándo usarlo | Narrador |
| --- | --- | --- | --- |
| **Revelado** | `revelado` | Presentar una marca, un nombre o una idea sin enseñar un producto concreto: lanzamientos, cabeceras, anuncios. | epico |
| **Producto con etiqueta** | `producto` | Enseñar un producto físico o una app: lanzamientos, novedades, packaging, ofertas, anuncios de marca. | cercano |
| **Datos en edificios** | `datos` | Contar una cifra o una evolución: crecimiento por años, comparativas, resultados, hitos. De 2 a 8 números. | cercano |

## Revelado (`revelado`)

Un núcleo al rojo, tres anillos de acero que se montan a su alrededor y el título encima.

- **Composiciones:** `Revelado` (9:16) y `ReveladoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/revelado.ts`
- **En directo:** `/galeria/revelado` · con ajustes: `/galeria/revelado?ajustes=1`
- **Marcas del guion:** `[[forma]]` Los anillos salen disparados del núcleo. · `[[titulo]]` Entra el título. · `[[cierre]]` Empieza el acercamiento final de la cámara.
- **Parámetros propios:** ninguno (solo textos y colores).

![16:9](revelado.jpg)

## Producto con etiqueta (`producto`)

Una lata, una caja o un móvil cae sobre su peana; la cámara se acerca a leer la etiqueta y se aleja para el título.

- **Composiciones:** `Producto` (9:16) y `ProductoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/producto.ts`
- **En directo:** `/galeria/producto` · con ajustes: `/galeria/producto?ajustes=1`
- **Marcas del guion:** `[[entra]]` El producto cae sobre la peana. · `[[etiqueta]]` La cámara se acerca a leer la etiqueta o la pantalla. · `[[titulo]]` La cámara se aleja y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `producto`: Qué objeto es: lata, caja o movil. Ejemplo: `lata`
  - `nombre`: Nombre de la marca, impreso en la etiqueta o en la pantalla. Ejemplo: `NIMBO`
  - `eslogan`: Línea pequeña bajo el nombre. Ejemplo: `Agua con gas · limón`
  - `detalle`: Letra pequeña al pie de la etiqueta (cantidad, edición…). Ejemplo: `330 ml`
  - `logo`: Símbolo: gota, rayo, hoja, estrella, onda, ninguno, o una imagen de public/ (marcas/logo.png). Ejemplo: `gota`
  - `pantalla`: Solo móvil: inicio, tarjetas, panel, o una captura de public/ (marcas/app.png). Ejemplo: `inicio`

![16:9](producto.jpg)

## Datos en edificios (`datos`)

Una avenida al anochecer, vista desde la acera: cada torre es un dato y sube hasta su altura mientras un contador lleva la cuenta. La que importa se enciende y la ciudad le responde.

- **Composiciones:** `Datos` (9:16) y `DatosHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/datos.ts`
- **En directo:** `/galeria/datos` · con ajustes: `/galeria/datos?ajustes=1`
- **Marcas del guion:** `[[datos]]` Las torres empiezan a subir y el contador a contar. · `[[destaca]]` La torre destacada se enciende, la cámara va a ella y sale la nota. · `[[titulo]]` La cámara sube y se aleja, y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `datos`: Los números, de 2 a 8: uno por torre, de izquierda a derecha. La más alta es el mayor. Ejemplo: `[1200, 1900, 3400, 6100, 12800]`
  - `etiquetas`: Un texto corto bajo la cifra de cada torre (años, nombres), en el mismo orden. Puede ir vacío. Ejemplo: ``
  - `unidad`: Lo que va detrás del contador: %, €, k, o una palabra (clientes). Ejemplo: `clientes`
  - `contador`: A qué cifra llega el contador y qué torre se destaca: ultimo, mayor o total (la suma; se destacan todas). Ejemplo: `ultimo`
  - `nota`: Una frase corta que sale junto a la torre destacada, con su línea guía: lo que significa la cifra. Puede ir vacía. Ejemplo: `×10 en cuatro años`

![16:9](datos.jpg)
