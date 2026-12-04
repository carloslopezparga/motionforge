# public/models

Modelos 3D (`.glb`) que usan las escenas. **Está vacía a propósito**: la escena
de ejemplo es 100 % procedural (geometría de three.js), sin archivos ni licencias.

## Añadir un modelo

1. Usa solo modelos **CC0 o propios**. Buenas fuentes CC0: Poly Haven
   (polyhaven.com/models), Kenney (kenney.nl), Quaternius (quaternius.com).
2. Pásalo por el optimizador (comprime la geometría y genera el componente):

   ```
   npm run optimize:model -- ruta/al/modelo.glb
   ```

   Deja `public/models/<nombre>.glb` y `src/scenes/models/<Nombre>.tsx`.
3. Apúntalo en la tabla de abajo.

## Registro

| Archivo | Origen (URL) | Autor | Licencia |
| ------- | ------------ | ----- | -------- |
| —       | —            | —     | —        |
