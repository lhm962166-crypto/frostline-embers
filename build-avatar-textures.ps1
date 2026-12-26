# Pack crisp pixel textures for the Canvas renderer.
# Prefers updated portraits in 主C像素图\图鉴导入\<角色名>.png when present,
# preserves RGBA transparency, and uses NearestNeighbor scaling.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$sourcePath = Join-Path $PSScriptRoot '主C像素图'
$importPath = Join-Path $sourcePath '图鉴导入'
$entries = [ordered]@{}
$syncedFromImport = @()

foreach ($file in (Get-ChildItem -LiteralPath $sourcePath -File -Filter '*.png' | Sort-Object Name)) {
    $charName = $file.BaseName -replace '^\d+-', ''
    $importCandidate = Join-Path $importPath ($charName + '.png')
    $pickedPath = $file.FullName
    if (Test-Path -LiteralPath $importCandidate -PathType Leaf) {
        $pickedPath = $importCandidate
        $syncedFromImport += $file.Name
    }

    $source = [System.Drawing.Image]::FromFile($pickedPath)
    $maxSide = 216
    if ($source.Width -ge $source.Height) {
        $width = $maxSide
        $height = [int][Math]::Max(1, [Math]::Round($maxSide * $source.Height / $source.Width))
    } else {
        $height = $maxSide
        $width = [int][Math]::Max(1, [Math]::Round($maxSide * $source.Width / $source.Height))
    }

    $bitmap = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $buffer = [System.IO.MemoryStream]::new()
    try {
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
        if ($source.Width -gt $bitmap.Width -or $source.Height -gt $bitmap.Height) {
            # HighQualityBicubic preserves fine facial features, eyes, and costume details when downscaling 1536px portraits to 216px.
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        } else {
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
        }
        $graphics.DrawImage($source, 0, 0, $bitmap.Width, $bitmap.Height)
        $bitmap.Save($buffer, [System.Drawing.Imaging.ImageFormat]::Png)
        $entries[$file.Name] = [Convert]::ToBase64String($buffer.ToArray())
    } finally {
        $buffer.Dispose()
        $graphics.Dispose()
        $bitmap.Dispose()
        $source.Dispose()
    }
}

$payload = $entries | ConvertTo-Json -Compress
$outputPath = Join-Path $PSScriptRoot 'avatar-textures.js'
$lines = @("'use strict';", "const AVATAR_TEXTURES = $payload;")
[System.IO.File]::WriteAllLines($outputPath, $lines)
Write-Host ("Packed {0} main-C textures (synced {1} from 图鉴导入: {2})" -f $entries.Count, $syncedFromImport.Count, ($syncedFromImport -join ', '))
