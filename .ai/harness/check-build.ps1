param([string]$Project = (Get-Location))
$tsconfig = Join-Path $Project 'tsconfig.json'
if (-not (Test-Path $tsconfig)) { Write-Error "Missing tsconfig.json"; exit 1 }
Write-Output 'TypeScript project configuration found.'
Write-Output 'Run Cocos Creator build/type checks in the editor or CI runner configured for this project.'
