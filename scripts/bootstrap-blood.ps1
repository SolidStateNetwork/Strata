param(
  [switch]$ToolchainOnly
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$VersionFile = Join-Path $RepoRoot '.blood-version'
$BinDir = Join-Path $RepoRoot '.blood-bin'

if (-not (Test-Path $VersionFile)) {
  throw "Missing $VersionFile"
}

function Get-PinValue([string]$Key) {
  $line = Get-Content $VersionFile | Where-Object { $_ -like "$Key=*" } | Select-Object -First 1
  if (-not $line) { throw "Missing pin $Key in $VersionFile" }
  return ($line -split '=', 2)[1].Trim()
}

$BloodVersion = Get-PinValue 'BLOOD_VERSION'
$BloodSha = Get-PinValue 'SHA256_WINDOWS_X86_64'
$BloodDir = Join-Path $env:LOCALAPPDATA "Programs\Blood\$BloodVersion"

function Find-BloodExe {
  $direct = Join-Path $BloodDir 'bin\blood.exe'
  if (Test-Path $direct) { return $direct }
  $flat = Join-Path $BloodDir 'blood.exe'
  if (Test-Path $flat) { return $flat }
  $found = Get-ChildItem -Path $BloodDir -Filter 'blood.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($found) { return $found.FullName }
  return $null
}

$BloodExe = if (Test-Path $BloodDir) { Find-BloodExe } else { $null }

if (-not $BloodExe) {
  Write-Host "Installing Blood $BloodVersion (windows-x86_64) into $BloodDir..."
  $TempDir = Join-Path $env:TEMP ("blood-bootstrap-" + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
  try {
    $ZipPath = Join-Path $TempDir "blood-$BloodVersion-windows-x86_64.zip"
    $Url = "https://github.com/anomalyco/blood/releases/download/v$BloodVersion/blood-$BloodVersion-windows-x86_64.zip"
    Invoke-WebRequest -Uri $Url -OutFile $ZipPath -UseBasicParsing
    $Actual = (Get-FileHash -Path $ZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($Actual -ne $BloodSha.ToLowerInvariant()) {
      throw "SHA-256 mismatch for $ZipPath (expected $BloodSha, actual $Actual)"
    }
    if (Test-Path $BloodDir) { Remove-Item -Recurse -Force $BloodDir }
    New-Item -ItemType Directory -Path $BloodDir -Force | Out-Null
    Expand-Archive -Path $ZipPath -DestinationPath $BloodDir -Force
  } finally {
    Remove-Item -Recurse -Force $TempDir -ErrorAction SilentlyContinue
  }
  $BloodExe = Find-BloodExe
}

if (-not $BloodExe) {
  throw "Failed to locate blood.exe under $BloodDir"
}

$ClangCmd = Get-Command clang.exe -ErrorAction SilentlyContinue
if (-not $ClangCmd) {
  Write-Warning "clang.exe not found on PATH; install LLVM 21.1.8+ for native linking."
} else {
  Write-Host "Found clang: $($ClangCmd.Source)"
}

Write-Host ("Blood ready: " + (& $BloodExe --version) + " ($BloodExe)")
if ($ToolchainOnly) { exit 0 }

New-Item -ItemType Directory -Path $BinDir -Force | Out-Null
Push-Location $RepoRoot
try {
  if (Test-Path (Join-Path $RepoRoot 'package.lock')) {
    & $BloodExe pkg fetch
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
  if (Test-Path (Join-Path $RepoRoot 'workspace.blood')) {
    & $BloodExe build strata_ui.main -o (Join-Path $BinDir 'strata.exe')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $BloodExe build ssn_blueprint.main -o (Join-Path $BinDir 'ssn-blueprint.exe')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $BloodExe build ssn_hooks.main -o (Join-Path $BinDir 'ssn-hooks.exe')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $BloodExe build ssn_memory_mcp.main -o (Join-Path $BinDir 'ssn-memory-mcp.exe')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $BloodExe build ssn_ui_audit.main -o (Join-Path $BinDir 'ssn-ui-audit.exe')
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host "Built 5 workspace binaries into $BinDir"
  }
} finally {
  Pop-Location
}
