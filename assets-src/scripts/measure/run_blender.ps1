<#
run_blender.ps1 - Blender 실행 파일을 찾아 헤드리스로 툴킷 스크립트를 실행한다.

사용:  .\run_blender.ps1 <script.py> [-File model.blend] [-Blender path\to\blender.exe] -- <스크립트 인자...>
예:    .\run_blender.ps1 measure_body.py -File ..\..\characters\visitor_male\visitor.blend -- --object Body --character visitor_male --out out.json
       .\run_blender.ps1 selftest_synthetic.py -- --out selftest.json

탐색 순서: -Blender 인자 > $env:MINDGYM_BLENDER > PATH 의 blender > %LOCALAPPDATA%\MIND_GYM\tools\blender-*\blender.exe (T06 툴체인)
          > C:\Program Files\Blender Foundation\Blender *\blender.exe (최신 버전 우선)
#>
param(
    [Parameter(Mandatory = $true, Position = 0)] [string] $Script,
    [string] $File,
    [string] $Blender,
    [Parameter(ValueFromRemainingArguments = $true)] [string[]] $Rest
)
$ErrorActionPreference = "Stop"

function Find-Blender {
    param([string] $Hint)
    if ($Hint -and (Test-Path $Hint)) { return (Resolve-Path $Hint).Path }
    if ($env:MINDGYM_BLENDER -and (Test-Path $env:MINDGYM_BLENDER)) { return $env:MINDGYM_BLENDER }
    $cmd = Get-Command blender -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $cands = @()
    $cands += Get-ChildItem "$env:LOCALAPPDATA\MIND_GYM\tools\blender-*\blender.exe" -ErrorAction SilentlyContinue
    $cands += Get-ChildItem "C:\Program Files\Blender Foundation\Blender *\blender.exe" -ErrorAction SilentlyContinue
    $cands = $cands | Where-Object { $_ } | Sort-Object { $_.VersionInfo.ProductVersion } -Descending
    if ($cands.Count -gt 0) { return $cands[0].FullName }
    throw "blender.exe 를 찾지 못했습니다. -Blender <경로> 또는 `$env:MINDGYM_BLENDER 를 지정하세요."
}

$exe = Find-Blender -Hint $Blender
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$scriptPath = if (Test-Path $Script) { (Resolve-Path $Script).Path } else { Join-Path $here $Script }
if (-not (Test-Path $scriptPath)) { throw "스크립트를 찾지 못했습니다: $Script" }
$scriptArgs = @($Rest | Where-Object { $_ -ne "--" })
$blenderArgs = @("-b")
if ($File) { $blenderArgs += (Resolve-Path $File).Path }
$blenderArgs += @("--factory-startup", "--python-exit-code", "1", "--python", $scriptPath)
if ($scriptArgs.Count -gt 0) { $blenderArgs += "--"; $blenderArgs += $scriptArgs }
Write-Host "[run_blender] $exe $($blenderArgs -join ' ')"
& $exe @blenderArgs
exit $LASTEXITCODE