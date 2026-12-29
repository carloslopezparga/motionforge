# .design

Diseño de la web de MotionForge. La referencia del sistema (tokens,
tipografía, contraste, reglas) está en [DESIGN.md](DESIGN.md); este archivo
dice dónde vive cada pieza en el código y cómo comprobarla.

## Dónde está aplicado

| Pieza                              | Archivo                                    |
| ---------------------------------- | ------------------------------------------ |
| Colores, fuentes, radio y trazo    | `src/app/globals.css` (`@theme inline` y `:root`) |
| Reglas del sistema (titulares, superficies) | `src/app/globals.css`, bloque «Design system» |
| Botón, enlace y código             | `src/app/globals.css` (`.mf-button`, `.mf-link`, `.mf-code`) |
| Carga de Syne e Instrument Sans    | `src/app/fonts.ts` y `src/app/_components/Document.tsx` |
| Archivos de fuente y licencias     | `public/fonts/` y `public/fonts/LICENSES.md` |

Los nombres de color son los antiguos del taller, para no tocar el marcado:
`soot` = fondo, `bone` = tinta, `ember` = acento ámbar, `iron` = trazo,
`coal` = superficie, `ash` = tinta secundaria. Así `bg-soot`, `text-bone`,
`border-iron` o `text-ember` ya dan el sistema en cualquier componente.

## Cómo se aplica sin tocar componentes

- **Tokens.** Tailwind v4 escribe el valor del `@theme inline` dentro de cada
  utilidad, así que cambiar el valor del token cambia todas las clases que lo
  usan.
- **Fuentes.** `--font-display` y `--font-sans` apuntan a Syne e Instrument
  Sans con `var(--font-ui-*, var(--font-mf-*))`. Esas variables solo existen
  en la web: en un render de Remotion no están definidas y la cadena vuelve a
  las fuentes del vídeo. `.mf-title` y `.mf-stage` piden las fuentes del
  vídeo de forma explícita, para que el texto de escena sea el mismo en la web
  y en el render.
- **Superficies.** Una regla en `@layer components` da el radio a todo
  elemento con `.border` (borde completo) y recorta las tarjetas y marcos. Al
  estar en esa capa, cualquier utilidad escrita en el marcado (por ejemplo un
  `rounded-*`) sigue ganando.
- **Titulares.** Una regla sin capa (`:where(.font-display)`) pasa Syne a
  minúscula de frase y peso 700 por encima de `uppercase` y
  `font-extrabold`. Ver la razón en DESIGN.md.

## Cómo comprobarlo

```bash
npm run build && npx next start
```

Mirar `/`, `/galeria` y `/galeria/<formato>` a 1440 px y a 375 px: sin scroll
horizontal, foco ámbar visible con el teclado, consola sin errores. Y que los
vídeos no han cambiado: `npm run stills -- <Formato> --borrador` antes y
después debe dar los mismos píxeles.
