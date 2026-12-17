param([string]$Root = (Join-Path (Get-Location) 'assets'))
$errors = @()
Get-ChildItem -Path $Root -Recurse -Filter *.prefab -File | ForEach-Object {
    try {
        $items = Get-Content -Raw -Encoding UTF8 -LiteralPath $_.FullName | ConvertFrom-Json
        $count = @($items).Count
        foreach ($item in @($items)) {
            foreach ($prop in @('_parent','_children','_prefab')) {
                if ($null -eq $item.$prop) { continue }
                $refs = @($item.$prop)
                if ($prop -eq '_children') { $refs = @($item.$prop) }
                foreach ($ref in $refs) {
                    if ($ref.__id__ -ne $null -and ([int]$ref.__id__ -lt 0 -or [int]$ref.__id__ -ge $count)) {
                        $errors += "$($_.FullName): invalid $prop id $($ref.__id__)"
                    }
                }
            }
        }
    } catch { $errors += "$($_.FullName): invalid JSON - $($_.Exception.Message)" }
}
if ($errors.Count) { $errors | Write-Error; exit 1 }
Write-Output 'Prefab validation passed.'
