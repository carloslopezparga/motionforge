# public/audio

Locuciones de los guiones: `<guion>.wav` (la voz) y `<guion>.json` (cuándo se
dice cada palabra y cada `[[marca]]`). Los dos los escribe `npm run voz`.

## Registro

Igual que en `public/models`: cada audio que no salga de los narradores del
proyecto (`voz/voces/`, Qwen3-TTS) se apunta aquí con su origen.

| Archivo    | Origen                                             | Voz                                                   | Fecha      |
| ---------- | -------------------------------------------------- | ----------------------------------------------------- | ---------- |
| `demo.wav` | Higgsfield (higgsfield.ai), modelo Seed Audio 1.5  | Descrita en el prompt: hombre joven de Madrid, enérgico | 2026-12-04 |

- `demo.wav` es **voz sintética generada por IA**, no una persona. Se importó
  con `npm run voz -- demo --audio=<archivo> --ritmo=0.85` (la toma original,
  un 15 % más lenta y con el mismo tono). La receta para repetir esa voz está
  en `voz/externas/README.md`.
- Los Términos de uso de Higgsfield (versión del 23-10-2026, sección 4.4) no
  reclaman la propiedad de lo generado ni restringen su uso comercial. Si
  reutilizas este proyecto y prefieres no redistribuir audio de un servicio de
  terceros, sustitúyelo por la voz libre del proyecto:

  ```
  npm run voz -- demo --cpu
  ```

  (Qwen3-TTS, narrador `epico`; unos 3 minutos y un par de céntimos en Modal).
