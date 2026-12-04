# Checklist de calidad (detalle)

Pásala mirando los fotogramas de `out/stills/`, no de memoria.

## Iluminación

- [ ] Se distingue la luz principal (de dónde viene) y hay un contraluz que
      dibuja el borde del objeto contra el fondo.
- [ ] Los metales reflejan algo: tiras o paneles de luz reconocibles. Un metal
      sin entorno sale negro.
- [ ] Ninguna zona importante quemada en blanco ni hundida en negro puro.
- [ ] La luz propia del objeto (emisivo + `innerLight`) tiñe lo que tiene cerca.

Valores de partida: `environmentIntensity` 0,9-1,2 · 3-4 `Lightformer`
(principal 4-6, contraluz 3, relleno 1-2, tira fina 8-10).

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
      final; el desenfoque fuerte solo al principio. `bokehScale` 2-4.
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

- [ ] Pasa algo en el primer segundo (los reels se deciden ahí).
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
