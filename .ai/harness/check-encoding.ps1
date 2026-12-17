param([string]$Root = (Join-Path (Get-Location) 'assets'))
$errors = @()
Get-ChildItem -Path $Root -Recurse -Include *.ts,*.js,*.json,*.prefab -File | ForEach-Object {
    $bytes = [IO.File]::ReadAllBytes($_.FullName)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) { $errors += "$($_.FullName): UTF-8 BOM" }
}
if ($errors.Count) { $errors | Write-Error; exit 1 }
Write-Output 'Encoding validation passed.'
