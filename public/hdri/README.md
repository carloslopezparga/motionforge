# public/hdri

Entornos de luz (`.hdr` / `.exr`). **Está vacía a propósito**: los estilos usan
un entorno procedural (paneles de luz `Lightformer` definidos en
`src/styles/<id>.ts`), así que no hay nada que descargar ni que licenciar.

## Usar un HDRI

1. Descarga uno **CC0**, por ejemplo de Poly Haven (polyhaven.com/hdris), a
   1K o 2K como mucho. Más resolución no se nota en los reflejos y pesa.
2. Guárdalo aquí y nómbralo en el estilo:

   ```ts
   lighting: { environmentIntensity: 1, hdri: "studio_small_09_1k.hdr", lightformers: [] }
   ```

3. Apúntalo en la tabla.

## Registro

| Archivo | Origen (URL) | Autor | Licencia |
| ------- | ------------ | ----- | -------- |
| —       | —            | —     | —        |
