$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot 'desktop.mjs'
& node $entry
if ($LASTEXITCODE -ne 0) { throw 'Check Node 24+ and port 43817.' }

