# Builds clean store-ready ZIP archives with POSIX forward-slash (/) entry paths for Edge, Chrome, and Firefox
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$distDir = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

function Create-PosixZip([string]$sourceDir, [string]$zipPath) {
    if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
    $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        $baseLen = (Resolve-Path $sourceDir).Path.TrimEnd('\', '/').Length + 1
        Get-ChildItem -Path $sourceDir -Recurse -File | ForEach-Object {
            $relPath = $_.FullName.Substring($baseLen).Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $zip,
                $_.FullName,
                $relPath,
                [System.IO.Compression.CompressionLevel]::Optimal
            ) | Out-Null
        }
    } finally {
        $zip.Dispose()
    }
}

function Build-Package([string]$zipName, [bool]$forFirefox) {
    $zipPath = Join-Path $distDir $zipName
    $staging = Join-Path $distDir "_staging"
    if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
    New-Item -ItemType Directory -Force -Path $staging | Out-Null

    Copy-Item (Join-Path $root "src") (Join-Path $staging "src") -Recurse
    Copy-Item (Join-Path $root "_locales") (Join-Path $staging "_locales") -Recurse
    New-Item -ItemType Directory -Force -Path (Join-Path $staging "assets\icons") | Out-Null
    Copy-Item (Join-Path $root "assets\icons\*.png") (Join-Path $staging "assets\icons")

    if ($forFirefox) {
        $manifestObj = Get-Content (Join-Path $root "manifest.json") -Raw -Encoding UTF8 | ConvertFrom-Json
        $manifestObj.background = [ordered]@{
            scripts = @("src/config.js", "src/i18n.js", "src/background.js")
        }
        $manifestObj | Add-Member -NotePropertyName "browser_specific_settings" -NotePropertyValue ([ordered]@{
            gecko = [ordered]@{
                id = "slashprompt@lordexx.github.io"
                strict_min_version = "140.0"
                data_collection_permissions = [ordered]@{
                    required = @("none")
                }
            }
        })
        $json = $manifestObj | ConvertTo-Json -Depth 10
        [System.IO.File]::WriteAllText((Join-Path $staging "manifest.json"), $json, (New-Object System.Text.UTF8Encoding($false)))
    } else {
        Copy-Item (Join-Path $root "manifest.json") $staging
    }

    Create-PosixZip $staging $zipPath
    Remove-Item $staging -Recurse -Force
    Write-Output "Built POSIX ZIP: $zipPath"
}

Build-Package "slashprompt-v1.0.0.zip" $false
Build-Package "slashprompt-firefox-v1.0.0.zip" $true
