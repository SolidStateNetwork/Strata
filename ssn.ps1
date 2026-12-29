param(
  [Parameter(Position = 0)]
  [string]$Command = 'help',
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Rest
)

$ErrorActionPreference = 'Stop'
$RepoRoot = $PSScriptRoot
$BinDir = Join-Path $RepoRoot '.blood-bin'
$VersionFile = Join-Path $RepoRoot '.blood-version'
$BloodVersion = ((Get-Content $VersionFile | Where-Object { $_ -like 'BLOOD_VERSION=*' } | Select-Object -First 1) -split '=', 2)[1].Trim()

function Get-BloodExe {
  $cmd = Get-Command blood.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $base = Join-Path $env:LOCALAPPDATA "Programs\Blood\$BloodVersion"
  foreach ($cand in @((Join-Path $base 'bin\blood.exe'), (Join-Path $base 'blood.exe'))) {
    if (Test-Path $cand) { return $cand }
  }
  throw "Blood $BloodVersion not found. Run .\ssn.ps1 bootstrap first."
}

function Get-ToolExe([string]$Name) {
  $path = Join-Path $BinDir "$Name.exe"
  if (-not (Test-Path $path)) { throw "Missing $path. Run .\ssn.ps1 build first." }
  return $path
}

function Invoke-Checked([string]$Exe, [string[]]$ArgsList) {
  & $Exe @ArgsList
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

switch ($Command) {
  'bootstrap'     { Invoke-Checked (Join-Path $RepoRoot 'scripts\bootstrap-blood.ps1') $Rest }
  'check'         { Invoke-Checked (Get-BloodExe) (@('check', '--all-errors') + $Rest) }
  'lint'          { Invoke-Checked (Get-BloodExe) (@('lint') + $Rest) }
  'test'          { Invoke-Checked (Get-BloodExe) (@('test', '--all-reaching') + $Rest) }
  'build'         { Invoke-Checked (Join-Path $RepoRoot 'scripts\bootstrap-blood.ps1') $Rest }
  'run'           { Invoke-Checked (Get-ToolExe 'strata') $Rest }
  'verify'        { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('verify') + $Rest) }
  'seam-audit'    { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('seam-audit') + $Rest) }
  'eval-routing'  { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('eval-routing') + $Rest) }
  'audit-deps-ci' { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('audit-deps-ci') + $Rest) }
  'init'          { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('init') + $Rest) }
  'doctor'        { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('doctor') + $Rest) }
  'clean'         { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('clean') + $Rest) }
  'manager'       { Invoke-Checked (Get-ToolExe 'ssn-blueprint') (@('manager') + $Rest) }
  'ui-verify'     { Invoke-Checked (Get-ToolExe 'ssn-ui-audit') (@('verify') + $Rest) }
  'canvas'        { Invoke-Checked (Get-ToolExe 'ssn-ui-audit') (@('canvas') + $Rest) }
  'hook'          { Invoke-Checked (Get-ToolExe 'ssn-hooks') $Rest }
  'mcp'           { Invoke-Checked (Get-ToolExe 'ssn-memory-mcp') $Rest }
  'verify-all' {
    $b = Get-BloodExe
    Invoke-Checked $b @('check', '--all-errors')
    Invoke-Checked $b @('lint')
    Invoke-Checked $b @('test', '--all-reaching')
    Invoke-Checked (Join-Path $RepoRoot 'scripts\bootstrap-blood.ps1') @()
    Invoke-Checked (Get-ToolExe 'ssn-blueprint') @('verify')
    Invoke-Checked (Get-ToolExe 'ssn-ui-audit') @('verify')
  }
  default {
    Write-Host "Usage: .\ssn.ps1 <bootstrap|check|lint|test|build|run|verify|seam-audit|eval-routing|audit-deps-ci|init|doctor|clean|manager|ui-verify|canvas|hook|mcp|verify-all>"
  }
}
