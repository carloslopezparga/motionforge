"""
MotionForge · voice — Qwen3-TTS on Modal.

Two steps, two models:

  1. VoiceDesign  a written description of a voice  ->  a short reference clip
  2. Base         reference clip + its transcript   ->  any script in that voice

The reference clips live in voz/voces/<narrador>/ (wav + text), so a narrator
sounds the same in every video and step 1 only ever runs once per narrator.

You normally do not call this file directly; use the npm scripts:

  npm run voz:voces            create the narrators defined in voz/narradores.json
  npm run voz -- demo          guiones/demo.md -> public/audio/demo.wav (+ captions)

Direct use, if you prefer:

  modal run voz/modal_app.py::crear_voces
  modal run voz/modal_app.py::narrar --texto guion.txt --narrador epico --salida out.wav

GPU: an L4 by default. Modal only rents GPUs to accounts with a payment method
on file; without one, set MF_VOZ_GPU=cpu (npm run voz -- demo --cpu): no GPU at
all, several times slower than real time, but it runs on the free credit.
MF_VOZ_GPU=T4 picks a cheaper GPU.
"""

from __future__ import annotations

import io
import json
import os
from pathlib import Path

import modal

APP_NAME = "motionforge-voz"
MODEL_DESIGN = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
MODEL_CLONE = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"

GPU = os.environ.get("MF_VOZ_GPU", "L4")
USE_GPU = GPU.lower() not in ("", "cpu", "none")
CPUS = 8  # cores used when running without a GPU

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg", "sox", "libsox-dev")
    .uv_pip_install("qwen-tts", "soundfile", "numpy", "hf_transfer")
    .env(
        {
            # Model weights are cached in a Volume: downloaded once, reused forever.
            "HF_HOME": "/cache/huggingface",
            "HF_HUB_ENABLE_HF_TRANSFER": "1",
            "TOKENIZERS_PARALLELISM": "false",
        }
    )
)

app = modal.App(APP_NAME, image=image)
cache = modal.Volume.from_name("motionforge-voz-cache", create_if_missing=True)

_cls_options: dict = {
    "volumes": {"/cache": cache},
    # The container stops 90 s after the last call, so you only pay while it works.
    "scaledown_window": 90,
    "timeout": 30 * 60,
    # A single machine: narrators are generated one after another in the same
    # warm container instead of loading the model several times in parallel.
    "max_containers": 1,
}
if USE_GPU:
    _cls_options["gpu"] = GPU
else:
    _cls_options["cpu"] = CPUS
    _cls_options["memory"] = 16 * 1024


def _wav_bytes(audio, sample_rate: int) -> bytes:
    """Mono 16-bit WAV, peak-normalised to -1 dBFS."""
    import numpy as np
    import soundfile as sf

    samples = np.asarray(audio, dtype="float32").reshape(-1)
    peak = float(np.max(np.abs(samples))) if samples.size else 0.0
    if peak > 0:
        samples = samples * (0.89 / peak)
    buffer = io.BytesIO()
    sf.write(buffer, samples, sample_rate, format="WAV", subtype="PCM_16")
    return buffer.getvalue()


@app.cls(**_cls_options)
class Voz:
    @modal.enter()
    def preparar(self):
        import torch

        self.torch = torch
        self.gpu = torch.cuda.is_available()
        if not self.gpu:
            # The container sees every core of its host; use only the ones we rent.
            torch.set_num_threads(CPUS)
        self.modelos = {}

    def _modelo(self, nombre: str):
        if nombre not in self.modelos:
            from qwen_tts import Qwen3TTSModel

            self.modelos[nombre] = Qwen3TTSModel.from_pretrained(
                nombre,
                device_map="cuda:0" if self.gpu else "cpu",
                dtype=self.torch.bfloat16 if self.gpu else self.torch.float32,
            )
            cache.commit()
        return self.modelos[nombre]

    @modal.method()
    def disenar(self, texto: str, instrucciones: str, idioma: str = "Spanish") -> bytes:
        """Step 1 — invents a voice from a description and speaks `texto` with it."""
        modelo = self._modelo(MODEL_DESIGN)
        wavs, sample_rate = modelo.generate_voice_design(
            text=texto, language=idioma, instruct=instrucciones
        )
        return _wav_bytes(wavs[0], sample_rate)

    @modal.method()
    def narrar(
        self,
        parrafos: list[str],
        referencia_wav: bytes,
        referencia_texto: str,
        idioma: str = "Spanish",
        pausa: float = 0.38,
    ) -> bytes:
        """Step 2 — reads the paragraphs in the voice of the reference clip."""
        import numpy as np
        import soundfile as sf

        referencia, referencia_sr = sf.read(io.BytesIO(referencia_wav), dtype="float32")
        if referencia.ndim > 1:
            referencia = referencia.mean(axis=1)

        modelo = self._modelo(MODEL_CLONE)
        # Built once and reused: every paragraph gets exactly the same voice.
        voz = modelo.create_voice_clone_prompt(
            ref_audio=(referencia, referencia_sr),
            ref_text=referencia_texto,
            x_vector_only_mode=False,
        )

        piezas = []
        sample_rate = referencia_sr
        for parrafo in parrafos:
            wavs, sample_rate = modelo.generate_voice_clone(
                text=parrafo, language=idioma, voice_clone_prompt=voz
            )
            piezas.append(np.asarray(wavs[0], dtype="float32").reshape(-1))
            piezas.append(np.zeros(int(sample_rate * pausa), dtype="float32"))

        audio = np.concatenate(piezas[:-1]) if piezas else np.zeros(1, dtype="float32")
        return _wav_bytes(audio, sample_rate)


# ---------------------------------------------------------------------------
# Local entry points (run on your computer; the heavy work happens on Modal)
# ---------------------------------------------------------------------------

RAIZ = Path(__file__).resolve().parent.parent
VOCES = RAIZ / "voz" / "voces"


def _narradores() -> dict:
    return json.loads((RAIZ / "voz" / "narradores.json").read_text(encoding="utf-8"))


@app.local_entrypoint()
def crear_voces(solo: str = "", forzar: bool = False):
    """Creates the reference clip of every narrator in voz/narradores.json."""
    narradores = _narradores()
    if solo:
        if solo not in narradores:
            raise SystemExit(f"No existe el narrador '{solo}'. Hay: {', '.join(narradores)}")
        narradores = {solo: narradores[solo]}

    pendientes = {
        nombre: datos
        for nombre, datos in narradores.items()
        if forzar or not (VOCES / nombre / "referencia.wav").exists()
    }
    for nombre in narradores:
        if nombre not in pendientes:
            print(f"= {nombre}: ya existe (usa --forzar para volver a crearla)")
    if not pendientes:
        return

    voz = Voz()
    # One after another, in the same warm container; each voice is saved as
    # soon as it arrives, so an interruption never loses the finished ones.
    for nombre, datos in pendientes.items():
        wav = voz.disenar.remote(datos["texto_referencia"], datos["instrucciones"])
        carpeta = VOCES / nombre
        carpeta.mkdir(parents=True, exist_ok=True)
        (carpeta / "referencia.wav").write_bytes(wav)
        (carpeta / "referencia.txt").write_text(datos["texto_referencia"] + "\n", encoding="utf-8")
        (carpeta / "voz.json").write_text(
            json.dumps(
                {
                    "nombre": nombre,
                    "descripcion": datos.get("descripcion", ""),
                    "instrucciones": datos["instrucciones"],
                    "modelo_diseno": MODEL_DESIGN,
                    "modelo_clonacion": MODEL_CLONE,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
        print(f"+ {nombre}: voz/voces/{nombre}/referencia.wav")


@app.local_entrypoint()
def narrar(texto: str, narrador: str, salida: str):
    """Reads a plain-text file (paragraphs separated by blank lines) aloud."""
    carpeta = VOCES / narrador
    referencia = carpeta / "referencia.wav"
    if not referencia.exists():
        raise SystemExit(
            f"Falta la voz '{narrador}'. Créala primero con: npm run voz:voces -- {narrador}"
        )

    contenido = Path(texto).read_text(encoding="utf-8")
    parrafos = [" ".join(p.split()) for p in contenido.split("\n\n")]
    parrafos = [p for p in parrafos if p]
    if not parrafos:
        raise SystemExit("El guion está vacío.")

    wav = Voz().narrar.remote(
        parrafos,
        referencia.read_bytes(),
        (carpeta / "referencia.txt").read_text(encoding="utf-8").strip(),
    )
    destino = Path(salida)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(wav)
    print(f"+ {destino}")
