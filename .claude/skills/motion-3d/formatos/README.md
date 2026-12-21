# Formatos

Generado por `npm run skills:sync` a partir de `src/formats/`. **No edites aquí.**

Un formato es una escena entera (objeto, cámara, timeline, luz y postprocesado).
Todos aceptan `titulo`, `subtitulo`, `colorPrincipal`, `colorSecundario` y `fondo`.

| Formato | `formato:` | Cuándo usarlo | Narrador |
| --- | --- | --- | --- |
| **Revelado** | `revelado` | Presentar una marca, un nombre o una idea sin enseñar un producto concreto: lanzamientos, cabeceras, anuncios. | epico |
| **Producto con etiqueta** | `producto` | Enseñar un producto físico o una app: lanzamientos, novedades, packaging, ofertas, anuncios de marca. | cercano |
| **Datos en edificios** | `datos` | Contar una cifra o una evolución: crecimiento por años, comparativas, resultados, hitos. De 2 a 8 números. | cercano |
| **Vista explotada** | `explotada` | Explicar cómo está hecho algo por dentro o de qué partes se compone: un móvil, un wearable, las capas de un producto o de un servicio. | cercano |
| **Del boceto al objeto** | `boceto` | Contar cómo nace algo: un producto en diseño, una idea que se hace realidad, un antes y un después, un lanzamiento que aún no existe. | cercano |
| **Barrio en miniatura** | `maqueta` | Presentar un sitio: un local, un negocio de barrio, una apertura, una dirección, un evento en un lugar concreto. | cercano |
| **Paso a paso** | `pasos` | Explicar un proceso o cómo funciona algo en pocos pasos: un servicio, una app, un pedido, un onboarding, una hoja de ruta. De 3 a 5 pasos. | cercano |

## Revelado (`revelado`)

Un núcleo al rojo, tres anillos de acero que se montan a su alrededor y el título encima.

- **Composiciones:** `Revelado` (9:16) y `ReveladoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/revelado.ts`
- **En directo:** `/galeria/revelado` · con ajustes: `/galeria/revelado?ajustes=1`
- **Marcas del guion:** `[[forma]]` Los anillos salen disparados del núcleo. · `[[titulo]]` Entra el título. · `[[cierre]]` Empieza el acercamiento final de la cámara.
- **Parámetros propios:** ninguno (solo textos y colores).
- **Plantillas listas:** `guiones/demo.md` (MotionForge) · `guiones/revelado-estudio.md` (Marca sobre fondo claro) · `guiones/revelado-podcast.md` (Estreno de podcast). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](revelado.jpg)

## Producto con etiqueta (`producto`)

Una lata, una caja o un móvil en un plató oscuro: se encienden las luces, la cámara sube por la etiqueta, la rodea de cerca y se aleja para el título mientras cae el hielo.

- **Composiciones:** `Producto` (9:16) y `ProductoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/producto.ts`
- **En directo:** `/galeria/producto` · con ajustes: `/galeria/producto?ajustes=1`
- **Marcas del guion:** `[[entra]]` Se enciende el plató y el producto gira hasta quedar de frente. · `[[etiqueta]]` La cámara lo rodea para ver la etiqueta o la pantalla de cerca; sale la primera nota. · `[[titulo]]` La cámara se aleja, cae el hielo y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `producto`: Qué objeto es: lata, caja o movil. Ejemplo: `lata`
  - `nombre`: Nombre de la marca, impreso en la etiqueta o en la pantalla. Ejemplo: `NIMBO`
  - `eslogan`: Línea pequeña bajo el nombre. Ejemplo: `Agua con gas · limón`
  - `detalle`: Letra pequeña al pie de la etiqueta (cantidad, edición…). Ejemplo: `330 ml`
  - `logo`: Símbolo: gota, rayo, hoja, estrella, onda, ninguno, o una imagen de public/ (marcas/logo.png). Ejemplo: `gota`
  - `pantalla`: Solo móvil: inicio, tarjetas, panel, o una captura de public/ (marcas/app.png). Ejemplo: `inicio`
  - `notas`: Hasta dos frases muy cortas (30 letras) que salen con su línea guía: la primera en el plano de cerca, la segunda junto al producto al final. Puede ir vacío. Ejemplo: `["Lata 100 % reciclable", "Sin azúcar"]`
- **Plantillas listas:** `guiones/producto-app.md` (App en el móvil) · `guiones/producto-caja.md` (Caja de cosmética) · `guiones/producto.md` (Lata de refresco). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](producto.jpg)

## Datos en edificios (`datos`)

Una avenida al anochecer, vista desde la acera: cada torre es un dato y sube hasta su altura mientras un contador lleva la cuenta. La que importa se enciende y la ciudad le responde.

- **Composiciones:** `Datos` (9:16) y `DatosHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/datos.ts`
- **En directo:** `/galeria/datos` · con ajustes: `/galeria/datos?ajustes=1`
- **Marcas del guion:** `[[datos]]` Las torres empiezan a subir y el contador a contar. · `[[destaca]]` La torre destacada se enciende, la cámara va a ella y sale la nota. · `[[titulo]]` La cámara sube y se aleja, y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `datos`: Los números, de 2 a 8: uno por torre, de izquierda a derecha. La más alta es el mayor. Ejemplo: `[1200, 1900, 3400, 6100, 12800]`
  - `etiquetas`: Un texto corto bajo la cifra de cada torre (años, nombres), en el mismo orden. Puede ir vacío. Ejemplo: `["2021", "2022", "2023", "2024", "2025"]`
  - `unidad`: Lo que va detrás del contador: %, €, k, o una palabra (clientes). Ejemplo: `clientes`
  - `contador`: A qué cifra llega el contador y qué torre se destaca: ultimo, mayor o total (la suma; se destacan todas). Ejemplo: `ultimo`
  - `nota`: Una frase corta que sale junto a la torre destacada, con su línea guía: lo que significa la cifra. Puede ir vacía. Ejemplo: `×10 en cuatro años`
- **Plantillas listas:** `guiones/datos-porcentaje.md` (Resultados en porcentaje) · `guiones/datos-total.md` (La suma de varias sedes) · `guiones/datos.md` (Crecimiento por años). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](datos.jpg)

## Vista explotada (`explotada`)

Un dispositivo se abre en capas apiladas; la cámara baja de cerca por ellas mientras una nota nombra cada una, las enseña todas juntas y el dispositivo se cierra para el título.

- **Composiciones:** `Explotada` (9:16) y `ExplotadaHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/explotada.ts`
- **En directo:** `/galeria/explotada` · con ajustes: `/galeria/explotada?ajustes=1`
- **Marcas del guion:** `[[abre]]` Las capas se separan y la cámara se aleja para ver la pila. · `[[capas]]` La cámara empieza a bajar de cerca por la pila; cada capa recibe su nota por turno, repartidas hasta «cierra». · `[[cierra]]` Se ven todas las capas con sus notas; después se cierran de golpe. · `[[titulo]]` El dispositivo se levanta y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `capas`: De 3 a 6 capas, de arriba abajo. Cada una: nombre (18 letras), detalle opcional (28 letras) y tipo: cristal, pantalla, marco, placa, bateria, bobina o tapa. Ejemplo: `[{"nombre":"Cristal","detalle":"templado, 0,6 mm","tipo":"cristal"},{"nombre":"Pantalla","detalle":"OLED de 6,1 pulgadas","tipo":"pantalla"},{"nombre":"Placa base","detalle":"el cerebro del móvil","tipo":"placa"},{"nombre":"Batería","detalle":"4 500 mAh","tipo":"bateria"},{"nombre":"Carcasa","detalle":"aluminio reciclado","tipo":"tapa"}]`
  - `marca`: Nombre que se lee en la pantalla y grabado en la carcasa. Puede ir vacío. Ejemplo: `ORBE`
- **Plantillas listas:** `guiones/explotada-reacondicionado.md` (Móvil reacondicionado) · `guiones/explotada-servicio.md` (Las capas de un servicio) · `guiones/explotada.md` (Móvil por dentro). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](explotada.jpg)

## Del boceto al objeto (`boceto`)

Un lápiz dibuja el objeto sobre el papel; los círculos del dibujo se levantan y se convierten en el objeto, primero en barro y después con su color, y las luces de estudio se encienden para el título.

- **Composiciones:** `Boceto` (9:16) y `BocetoHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/boceto.ts`
- **En directo:** `/galeria/boceto` · con ajustes: `/galeria/boceto?ajustes=1`
- **Marcas del guion:** `[[traza]]` El lápiz empieza a dibujar; termina justo antes de «levanta». · `[[levanta]]` Los círculos del dibujo se levantan del papel y el objeto crece en barro. · `[[color]]` El color lo cubre de abajo arriba y se encienden las luces de estudio. · `[[titulo]]` Entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `objeto`: Qué se dibuja: botella, jarron o lampara. Ejemplo: `botella`
  - `acabado`: Cómo queda: mate, brillo o metal. Ejemplo: `mate`
  - `alto`: Medida que se escribe junto a la altura del dibujo (10 letras). Puede ir vacía. Ejemplo: `24 cm`
  - `ancho`: Medida que se escribe bajo la vista desde arriba (10 letras). Puede ir vacía. Ejemplo: `Ø 7 cm`
  - `plano`: Lo que pone en el cajetín de la esquina del papel (22 letras): el nombre del proyecto. Ejemplo: `TERMO 500 · V3`
- **Plantillas listas:** `guiones/boceto-jarron.md` (Jarrón sobre fondo claro) · `guiones/boceto-lampara.md` (Lámpara de metal) · `guiones/boceto.md` (Termo en diseño). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](boceto.jpg)

## Barrio en miniatura (`maqueta`)

Un barrio de noche visto como una maqueta: la cámara baja de una sola vez desde las azoteas hasta la acera, delante del local de la esquina, y su rótulo de neón se enciende con el nombre.

- **Composiciones:** `Maqueta` (9:16) y `MaquetaHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/maqueta.ts`
- **En directo:** `/galeria/maqueta` · con ajustes: `/galeria/maqueta?ajustes=1`
- **Marcas del guion:** `[[barrio]]` El barrio desde arriba: se encienden ventanas y farolas. · `[[baja]]` La cámara empieza a bajar hacia la esquina. · `[[rotulo]]` Se enciende el rótulo de neón del local. · `[[titulo]]` Entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `rotulo`: El nombre del rótulo de neón de la azotea (12 letras; mejor una sola palabra). Ejemplo: `NOVA`
  - `local`: Qué es: cafe, bar o tienda. Cambia el escaparate y el icono. Ejemplo: `cafe`
  - `lluvia`: true o false: si llueve sobre el barrio. Ejemplo: `true`
  - `antetitulo`: Línea pequeña sobre el título: qué es el sitio (30 letras). Vacío, no sale. Ejemplo: `Café de especialidad`
  - `direccion`: Etiqueta que señala el local mientras la cámara baja: dónde está (22 letras). Vacío, no sale. Ejemplo: `Calle Luna, 12`
  - `horario`: Segunda línea de esa etiqueta: cuándo abre (30 letras). Ejemplo: `cada día, de 8:00 a 2:00`
- **Plantillas listas:** `guiones/maqueta-bar.md` (Bar de copas) · `guiones/maqueta-tienda.md` (Tienda de barrio) · `guiones/maqueta.md` (Café de noche). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](maqueta.jpg)

## Paso a paso (`pasos`)

Una escalera de peldaños flotantes contra un muro de hormigón: cada peldaño sale del muro cuando se nombra su paso, su luz baña la pared, la cámara sube con ellos y arriba se enciende la meta.

- **Composiciones:** `Pasos` (9:16) y `PasosHorizontal` (16:9)
- **Datos y aspecto por defecto:** `src/formats/pasos.ts`
- **En directo:** `/galeria/pasos` · con ajustes: `/galeria/pasos?ajustes=1`
- **Marcas del guion:** `[[pasos]]` Los peldaños empiezan a salir del muro; cada uno se enciende con su nota por turno, repartidos hasta «meta», y la cámara sube con ellos. · `[[meta]]` Sale el rellano de arriba y se enciende la meta. · `[[titulo]]` La cámara se aleja para ver la escalera entera y entra el título. · `[[cierre]]` Empieza el acercamiento final.
- **Parámetros propios:**
  - `pasos`: De 3 a 5 pasos, en orden. Cada uno: nombre (22 letras) y detalle opcional (30 letras). Ejemplo: `[{"nombre":"Elige tu plan","detalle":"en menos de un minuto"},{"nombre":"Cuéntanos qué buscas","detalle":"cinco preguntas, nada más"},{"nombre":"Recibe tu propuesta","detalle":"en 24 horas"},{"nombre":"Empieza","detalle":"sin permanencia"}]`
  - `antetitulo`: Línea pequeña sobre el título: qué es (30 letras). Vacío, no sale. Ejemplo: `Cómo funciona`
- **Plantillas listas:** `guiones/pasos-app.md` (App en 3 pasos (claro)) · `guiones/pasos.md` (Servicio en 4 pasos). Se renderizan tal cual con `npm run reel -- <nombre>`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.

![16:9](pasos.jpg)
