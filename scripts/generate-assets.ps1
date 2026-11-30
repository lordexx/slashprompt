# Generate crisp anti-aliased PNG icons and store promo banners using Windows .NET System.Drawing
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$iconDir = Join-Path $root "assets\icons"
$storeDir = Join-Path $root "assets\store"
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null
New-Item -ItemType Directory -Force -Path $storeDir | Out-Null

function New-RoundedRectPath([System.Drawing.RectangleF]$rect, [float]$radius) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
    $path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
    $path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
    $path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Create-Icon([int]$size, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [float]($size * 0.06)
    $rect = New-Object System.Drawing.RectangleF($pad, $pad, ($size - 2 * $pad), ($size - 2 * $pad))
    $radius = [float]($size * 0.24)
    $path = New-RoundedRectPath $rect $radius

    $c1 = [System.Drawing.Color]::FromArgb(255, 99, 102, 241)   # Indigo #6366f1
    $c2 = [System.Drawing.Color]::FromArgb(255, 139, 92, 246)   # Violet #8b5cf6
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 45.0)
    $g.FillPath($brush, $path)

    # Draw crisp double-slash "//"
    $penWidth = [float][Math]::Max(1.8, $size * 0.115)
    $whitePen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $penWidth)
    $whitePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whitePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    $topY = [float]($size * 0.27)
    $botY = [float]($size * 0.73)
    $g.DrawLine($whitePen, [float]($size * 0.43), $topY, [float]($size * 0.29), $botY)
    $g.DrawLine($whitePen, [float]($size * 0.70), $topY, [float]($size * 0.56), $botY)

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $whitePen.Dispose()
    $brush.Dispose()
    $path.Dispose()
    $g.Dispose()
    $bmp.Dispose()
}

foreach ($s in @(16, 32, 48, 64, 128)) {
    Create-Icon $s (Join-Path $iconDir "icon$s.png")
}

# Create 1280x800 Store Promo Screenshot / Hero Banner
function Create-Banner([int]$w, [int]$h, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $bgRect = New-Object System.Drawing.RectangleF(0, 0, $w, $h)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $bgRect,
        [System.Drawing.Color]::FromArgb(255, 11, 17, 32),
        [System.Drawing.Color]::FromArgb(255, 24, 24, 58),
        35.0
    )
    $g.FillRectangle($bgBrush, $bgRect)

    $scale = $w / 1280.0
    $titleFont = New-Object System.Drawing.Font("Segoe UI", [float](56 * $scale), [System.Drawing.FontStyle]::Bold)
    $subFont = New-Object System.Drawing.Font("Segoe UI", [float](24 * $scale), [System.Drawing.FontStyle]::Regular)
    $pillFont = New-Object System.Drawing.Font("Segoe UI", [float](17 * $scale), [System.Drawing.FontStyle]::Bold)
    $monoFont = New-Object System.Drawing.Font("Consolas", [float](20 * $scale), [System.Drawing.FontStyle]::Bold)

    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 248, 250, 252))
    $mutedBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 148, 163, 184))
    $accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 165, 180, 252))

    # Left side copy
    $g.DrawString("100% LOCAL · NO SUBSCRIPTION", $pillFont, $accentBrush, [float](76 * $scale), [float](170 * $scale))
    $g.DrawString("SlashPrompt", $titleFont, $whiteBrush, [float](72 * $scale), [float](205 * $scale))
    $g.DrawString("Type // anywhere to expand AI prompts`n& text snippets in 1 keystroke.", $subFont, $mutedBrush, [float](76 * $scale), [float](305 * $scale))
    $g.DrawString("Works on ChatGPT · Claude · Gemini · Gmail · LinkedIn", $pillFont, $accentBrush, [float](76 * $scale), [float](415 * $scale))

    # Right side mockup card
    $cardRect = New-Object System.Drawing.RectangleF([float](720 * $scale), [float](150 * $scale), [float](490 * $scale), [float](500 * $scale))
    $cardPath = New-RoundedRectPath $cardRect ([float](22 * $scale))
    $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 15, 23, 42))
    $cardPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 71, 85, 105), [float][Math]::Max(1, 2 * $scale))
    $g.FillPath($cardBrush, $cardPath)
    $g.DrawPath($cardPen, $cardPath)

    $g.DrawString("//email", $monoFont, $accentBrush, [float](756 * $scale), [float](186 * $scale))

    $items = @(
        @("Professional Email Reply", "//email", "Hi {{name}}, thanks for reaching out..."),
        @("Summarize + Action Items", "//sum", "Summarize into 5 key takeaways..."),
        @("Code Review & Bug Hunt", "//review", "Review as a senior engineer..."),
        @("Polish & Clarify Writing", "//polish", "Rewrite clearly & naturally...")
    )
    $itemTitleFont = New-Object System.Drawing.Font("Segoe UI", [float](18 * $scale), [System.Drawing.FontStyle]::Bold)
    $itemSubFont = New-Object System.Drawing.Font("Segoe UI", [float](14 * $scale), [System.Drawing.FontStyle]::Regular)

    $y = 250.0
    for ($i = 0; $i -lt $items.Count; $i++) {
        $rowRect = New-Object System.Drawing.RectangleF([float](748 * $scale), [float]($y * $scale), [float](434 * $scale), [float](82 * $scale))
        $rowPath = New-RoundedRectPath $rowRect ([float](12 * $scale))
        $rowBg = if ($i -eq 0) { [System.Drawing.Color]::FromArgb(255, 30, 41, 59) } else { [System.Drawing.Color]::FromArgb(255, 18, 27, 46) }
        $rowBrush = New-Object System.Drawing.SolidBrush($rowBg)
        $g.FillPath($rowBrush, $rowPath)
        $g.DrawString($items[$i][0], $itemTitleFont, $whiteBrush, [float](766 * $scale), [float](($y + 14) * $scale))
        $g.DrawString($items[$i][1], $itemSubFont, $accentBrush, [float](1090 * $scale), [float](($y + 17) * $scale))
        $g.DrawString($items[$i][2], $itemSubFont, $mutedBrush, [float](766 * $scale), [float](($y + 46) * $scale))
        $rowBrush.Dispose()
        $rowPath.Dispose()
        $y += 96.0
    }

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $cardPen.Dispose(); $cardBrush.Dispose(); $cardPath.Dispose()
    $whiteBrush.Dispose(); $mutedBrush.Dispose(); $accentBrush.Dispose()
    $titleFont.Dispose(); $subFont.Dispose(); $pillFont.Dispose(); $monoFont.Dispose()
    $itemTitleFont.Dispose(); $itemSubFont.Dispose()
    $bgBrush.Dispose(); $g.Dispose(); $bmp.Dispose()
}

Create-Banner 1280 800 (Join-Path $storeDir "promo-1280x800.png")
Create-Banner 440 280 (Join-Path $storeDir "promo-440x280.png")

Write-Output "Generated icons and store banners successfully."
