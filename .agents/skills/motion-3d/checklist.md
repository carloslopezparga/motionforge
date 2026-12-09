# Checklist de calidad (detalle)

Pásala mirando los fotogramas de `out/stills/`, no de memoria. Va **después**
de la nota de dirección de arte (sección 7 de la skill): la nota dice si la
imagen es buena; esta lista, si está bien hecha.

## Nota de dirección de arte

- [ ] Los seis apartados puntuados de 0 a 2 con fotogramas de calidad final,
      en 9:16 y en 16:9: luz, óptica, materiales y detalle, color, tipografía,
      coreografía.
- [ ] Suma ≥ 10 y ningún 0. Si no, se arregla antes de seguir con esta lista.
- [ ] Ningún «fallo que vale un 0» en ningún fotograma: luces quemadas,
      cristal o agua en negro, reflejos rectangulares, objetos que flotan,
      rótulos sobre el protagonista o cortados, cámara dentro de algo, todo
      nítido, escena vacía o parada.
- [ ] La coreografía se ha mirado en movimiento: vídeo borrador +
      `npm run medir` (pausas, primer movimiento, hoja de contacto).

## Iluminación

- [ ] Se distingue la luz principal (de dónde viene) y hay un contraluz que
      dibuja el borde del objeto contra el fondo.
- [ ] Los metales reflejan algo: tiras o paneles de luz reconocibles. Un metal
      sin entorno sale negro.
- [ ] Ninguna zona importante quemada en blanco ni hundida en negro puro.
- [ ] La luz propia del objeto (emisivo + `innerLight`) tiñe lo que tiene cerca.
- [ ] En una localización: hay lámparas en el plano (`<Practical>`) y se ve
      qué alumbra cada una; una luz cálida contra un ambiente frío (o al
      revés); el primer fotograma ya tiene algo encendido.
- [ ] Lo que se apoya en el suelo tiene sombra u oclusión debajo. Compruébalo
      con un A/B: el mismo fotograma con `ajustes.post.ao: null`.
- [ ] El suelo espejo refleja luces y fachadas, no un panel de luz entero. Si
      el suelo entero es un espejo, falta asfalto encima: charcos, no pista
      de hielo.

Valores de partida (estudio): `environmentIntensity` 0,9-1,2 · 3-4
`Lightformer` (principal 4-6, contraluz 3, relleno 1-2, tira fina 8-10).
Localización nocturna: `environmentIntensity` 0,4-0,6 · `Practical` 3-6 de
intensidad con alcance 5-8 · contraluz (`SunLight` sin sombras) 0,6-1 ·
oclusión 2-2,5 con radio de 3-4 plantas.

Lo que más se tuerce en una localización de noche (visto en `maqueta`):

- [ ] **Ventanas del fondo:** pocas encendidas (una de cada cinco), casi
      todas del mismo tono cálido y a parches, no repartidas por igual. Si el
      fondo parece confeti, compite con el título y con el protagonista.
- [ ] **Neón:** se lee como tubo (halo estrecho y núcleo fino). Si las letras
      se rellenan de blanco sobra brillo o sobra bloom. Con fondo claro un
      neón es vidrio de color, no una luz: no puede ganarle al cielo.
- [ ] **Lluvia:** trazos finos y casi transparentes. Las gotas pegadas a la
      cámara se convierten en barras: baja el techo de la lluvia por debajo
      de la cámara en los planos altos.
- [ ] **Pasillo de la cámara:** nada de pie (farolas, mástiles, árboles,
      figuras) entre el protagonista y el sitio donde la cámara aterriza.
      Lo que haya ahí va a ras de suelo.
- [ ] **Azoteas:** en un plano desde arriba, una azotea lisa delata la
      maqueta. Casetones, depósitos, chimeneas.

## HDRI / entorno

- [ ] Por defecto, entorno procedural (`StudioLights` + `lightformers`): sin
      archivos, sin licencias, idéntico en cada render.
- [ ] Si se usa un HDRI: es CC0 (p. ej. Poly Haven), ≤ 2K, está en
      `public/hdri/` y su origen está escrito en `public/hdri/README.md`.
- [ ] El HDRI no se ve como fondo salvo que se quiera (el fondo es el color
      `fondo` del vídeo).

## Postprocesado

- [ ] **Bloom:** se siguen viendo las aristas y facetas del objeto que brilla.
      Si es una mancha plana, baja `emissiveRest` antes que el bloom.
      Partida: intensidad 0,25 (claro) – 1,5 (oscuro), umbral ≈ 1.
- [ ] **Profundidad de campo:** el objeto principal está nítido en el plano
      final; el desenfoque fuerte solo al principio. `bokehScale` 2-4. Con
      `<ShotCamera>`, cada plano enfoca lo que cuenta en ese momento, y nada
      pequeño y brillante pasa pegado a la cámara (desenfocado llena el
      cuadro como una luna).
- [ ] **Desenfoque de movimiento** (calidad final): se nota en lo que se
      mueve deprisa y el texto DOM sigue nítido. A/B con
      `ajustes.post.motionBlur: null`.
- [ ] **Gradación:** se nota al quitarla, no al mirarla (`grade.mix` ≤ 0,15).
      La piel de los colores del vídeo sigue siendo la suya.
- [ ] **Franjas de color:** solo en las esquinas y solo ampliando.
- [ ] **Grano:** 0,035-0,05. A tamaño real se intuye; no vuelve gris el negro.
      Míralo en la entrega de 1080 px, no en el máster ampliado.
- [ ] **Bandas:** los degradados suaves (viñeta, halo del bloom, fondos de
      estudio) no hacen escalones. El dithering va dentro de `GrainEffect`,
      que tiene que seguir siendo el último efecto.
- [ ] **Bordes:** sin dientes de sierra ni brillos punteados en aristas finas
      (`npm run nitidez`, sección «Calidad de salida» de la skill).
- [ ] **Tilt-shift** (si el formato lo usa): la franja nítida cae sobre el
      sujeto y el desenfoque crece hacia arriba y hacia abajo, sin corte visible.
- [ ] **Viñeta:** suave; no oscurece el texto de las esquinas.
- [ ] **Curva de color:** ACES para escenas oscuras y con brillo, AgX para
      fondos claros.
- [ ] El primer fotograma del vídeo (frame 0) **no** sale negro por culpa del
      compositor (regla 9 de la skill).

## Easings

- [ ] Lo que entra usa una curva `out` (`expo.out`, `power3.out`, `back.out`).
- [ ] La cámara usa `inOut`. Los giros continuos, `none`.
- [ ] Nada entra con `linear`/`none`. Nada rebota sin motivo.
- [ ] Los elementos repetidos entran escalonados (`stagger` 0,05-0,11 s).

## Timing

- [ ] Pasa algo en el primer segundo (los reels se deciden ahí), y el
      fotograma 0 ya es una imagen: es la portada que elige Instagram.
- [ ] La cámara no está clavada más de un segundo ni se mueve tanto que
      maree: compárala con una referencia (`npm run medir --comparar`), en
      «cámara en movimiento» e «intensidad del movimiento».
- [ ] Cada golpe visual coincide con su palabra (`[[marca]]` bien puesta).
- [ ] El título completo permanece quieto ≥ 1,5 s.
- [ ] No hay tramos de más de 2 s sin ningún cambio (el empuje final de
      cámara cubre el cierre).
- [ ] El vídeo termina ~1,4 s después de la voz, no en seco.

## Encuadre 9:16 (1080 × 1920)

- [ ] Texto y objeto dentro de las zonas seguras: arriba 250 px, abajo 440 px,
      izquierda 64 px, derecha 150 px en la mitad inferior. `--guias` las pinta.
- [ ] El recorte 4:5 (1080 × 1350 centrado, portada en el perfil) no corta el título.
- [ ] El objeto no tapa el título ni los subtítulos de voz.
- [ ] La versión 16:9 (`<Formato>Horizontal`) también está equilibrada: texto
      a la izquierda, objeto a la derecha.
- [ ] Las etiquetas y contadores que acompañan al objeto no se pisan entre
      sí ni con el título, y siguen dentro de las zonas seguras.
- [ ] El plano que se queda quieto al final cabe en las zonas seguras con
      **otros parámetros**, no solo con el ejemplo: pruébalo con `--guias` y
      el mínimo y el máximo de elementos. Si el encuadre depende de cuántos
      hay, se mide (`screenOf`, en [motor.md](motor.md)), no se estima.

## Tipografía

- [ ] Título ≥ 120 px sobre 1080 de ancho; 2-3 líneas como mucho.
- [ ] Contraste AA (4,5:1; 3:1 en texto grande) contra el fondo real, también
      donde el objeto pasa por detrás. El color del texto lo calcula
      `resolvePalette` a partir de `fondo`: compruébalo con los colores del
      vídeo, no solo con los del formato.
- [ ] Acentos y eñes completos (las máscaras del título no los cortan).
- [ ] Subtítulos de voz ≥ 64 px, con contorno, una idea por página.
- [ ] Las fuentes son las del proyecto (`public/fonts`), cargadas antes del render.

## Rendimiento (web)

- [ ] El HTML llega con el texto; el canvas se descarga aparte (`next/dynamic`).
- [ ] `PerformanceMonitor` baja la calidad (high → medium → low) y `AdaptiveDpr`
      el DPR; DPR máximo 1,5. (`max` es solo para los vídeos.)
- [ ] Fuera de pantalla o con la pestaña oculta no se renderiza.
- [ ] Móviles lentos / sin WebGL: MP4 de `public/fallback/`; «reducir
      movimiento» y ahorro de datos: póster. Probar con `?modo=video` y `?modo=poster`.
- [ ] Modelos externos pasados por `npm run optimize:model`.
- [ ] Consola del navegador sin errores.
