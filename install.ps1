param(
  [Parameter(Mandatory = $true)]
  [string]$VaultPath
)

$ErrorActionPreference = "Stop"

$pluginId = "papergrid-publisher"
$source = Split-Path -Parent $MyInvocation.MyCommand.Path
$target = Join-Path $VaultPath ".obsidian\plugins\$pluginId"

if (-not (Test-Path -LiteralPath $VaultPath)) {
  throw "Vault path does not exist: $VaultPath"
}

New-Item -ItemType Directory -Force -Path $target | Out-Null

$files = @("main.js", "manifest.json", "styles.css", "README.md")
foreach ($file in $files) {
  Copy-Item -LiteralPath (Join-Path $source $file) -Destination (Join-Path $target $file) -Force
}

Write-Host "Installed PaperGrid Publisher to $target"
