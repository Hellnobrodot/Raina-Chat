$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'RainaStudio\image-env'
$python = Join-Path $folder 'Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) {
  Write-Host 'Creating a separate Python environment for local image generation.'
  $existing = Join-Path $PSScriptRoot '..\..\raina trades\.venv\Scripts\python.exe'
  if (Test-Path -LiteralPath $existing) { & $existing -m venv $folder } else { python -m venv $folder }
  if ($LASTEXITCODE -ne 0) { throw 'Python 3.11 or 3.12 required.' }
}
& $python -c "import torch, diffusers, transformers, accelerate, PIL, safetensors"
if ($LASTEXITCODE -ne 0) {
  & $python -m pip install 'diffusers>=0.35,<0.37' 'transformers>=4.45,<5' 'torch>=2.6,<3' accelerate safetensors pillow
  if ($LASTEXITCODE -ne 0) { throw 'Image dependencies could not be installed.' }
}
& $python (Join-Path $PSScriptRoot 'image_model.py')

