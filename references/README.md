# references/

Deja aquí las imágenes (o capturas de vídeo) que quieras usar como referencia
visual: un encuadre que te gusta, una paleta, un tipo de luz, una tipografía.

- Nómbralas `<tema>-<qué-se-copia>.jpg`: `reloj-luz.jpg`, `cartel-tipografia.png`.
- Si una referencia es para un vídeo concreto, empieza por el nombre de su
  guion: `lanzamiento-paleta.jpg`.
- `npm run colores -- references/<imagen>` propone los tres colores del vídeo
  (principal, secundario y fondo) a partir de una de ellas.
- Si la referencia es un vídeo, `npm run medir -- references/<video>.mp4` saca
  su hoja de contacto y sus medidas (ritmo, luz, paleta) en `out/medir/`, y
  `npm run medir -- out/<guion>-borrador.mp4 --comparar=references/<video>.mp4`
  compara con él el vídeo hecho.
- Antes de dar un vídeo por terminado, los fotogramas de `out/stills/` se
  comparan con lo que haya aquí (`npm run stills -- --guion=<guion>`).

Las referencias son para mirar, no para publicar: esta carpeta no se sube a
git (solo este archivo) y nada de aquí aparece en la web ni en los vídeos.

Las instrucciones completas para Claude están en
`.claude/skills/motion-3d/references/README.md`.
