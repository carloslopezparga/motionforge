# Test voice: reads a text file aloud with the Spanish voice that ships with
# Windows and saves it as WAV. It sounds robotic; it only exists to try the
# pipeline (captions, timing, render) without Modal.
# Used by `npm run voz -- <guion> --prueba`.
param(
  [Parameter(Mandatory = $true)][string]$Texto,
  [Parameter(Mandatory = $true)][string]$Salida
)

Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer

$spanish = $synth.GetInstalledVoices() |
  Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'es-*' } |
  Select-Object -First 1

if ($null -eq $spanish) {
  Write-Error 'No hay ninguna voz en español instalada en Windows.'
  exit 1
}

$synth.SelectVoice($spanish.VoiceInfo.Name)
$synth.Rate = 0
$content = [System.IO.File]::ReadAllText($Texto, [System.Text.Encoding]::UTF8)

$synth.SetOutputToWaveFile($Salida)
$synth.Speak($content)
$synth.Dispose()
Write-Output "+ $Salida ($($spanish.VoiceInfo.Name))"
