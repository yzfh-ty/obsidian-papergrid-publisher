$ErrorActionPreference = "Stop"

$source = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $source "dist"
$zip = Join-Path $dist "papergrid-publisher-0.2.2.zip"

New-Item -ItemType Directory -Force -Path $dist | Out-Null
if (Test-Path -LiteralPath $zip) {
  Remove-Item -LiteralPath $zip -Force
}

$files = @(
  (Join-Path $source "main.js"),
  (Join-Path $source "manifest.json"),
  (Join-Path $source "styles.css"),
  (Join-Path $source "README.md")
)

Compress-Archive -LiteralPath $files -DestinationPath $zip
Write-Host "Created $zip"
