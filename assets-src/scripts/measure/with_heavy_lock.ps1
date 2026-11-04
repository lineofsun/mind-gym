<#
with_heavy_lock.ps1 - 공용 잠금(%LOCALAPPDATA%\MIND_GYM\heavy.lock)을 잡고 무거운 명령(Blender 등)을 하나씩 실행한다.

사용:  .\with_heavy_lock.ps1 [-Owner "claude-C03b"] [-WaitMinutes 20] -Exe <blender.exe> -Args <Blender 인자 배열> [-ScriptArgs <스크립트 인자 배열>]
예:    .\with_heavy_lock.ps1 -Owner claude-C03b -Exe $blender -Args @('-b', $file, '--factory-startup', '--python-exit-code', '1', '--python', 'measure_body.py') -ScriptArgs @('--object', 'Body', '--out', 'r.json')
       (ScriptArgs 가 있으면 '--' 를 자동으로 끼워 넣는다. PowerShell 이 '--' 를 삼키는 문제를 피하기 위한 분리 인터페이스)
잠금이 있으면 최대 WaitMinutes 동안 10초 간격으로 기다린다. 소유 pid 가 죽어 있으면 고아 잠금으로 보고 지운다. 끝나면(실패해도) 잠금을 지운다.
#>
[CmdletBinding(PositionalBinding = $false)]
param(
    [string] $Owner = "claude-C03",
    [int] $WaitMinutes = 20,
    [Parameter(Mandatory = $true)] [string] $Exe,
    [string[]] $Args = @(),
    [string[]] $ScriptArgs = @()
)
$ErrorActionPreference = "Stop"
$dir = Join-Path $env:LOCALAPPDATA "MIND_GYM"
$lock = Join-Path $dir "heavy.lock"
New-Item -ItemType Directory -Force $dir | Out-Null
$all = @($Args)
if ($ScriptArgs.Count -gt 0) { $all += "--"; $all += $ScriptArgs }
$deadline = (Get-Date).AddMinutes($WaitMinutes)
while (Test-Path $lock) {
    $info = (Get-Content $lock -Raw -ErrorAction SilentlyContinue)
    if ($info -match 'pid=(\d+)') {
        $ownerPid = [int]$Matches[1]
        if (-not (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue)) {
            Write-Host "[heavy_lock] 고아 잠금(소유 pid $ownerPid 종료됨) 제거: $($info -replace "`n", ' | ')"
            Copy-Item $lock (Join-Path $dir ("heavy.lock.stale-" + (Get-Date -Format 'HHmmss') + ".txt")) -ErrorAction SilentlyContinue
            Remove-Item $lock -Force -ErrorAction SilentlyContinue
            break
        }
    }
    if ((Get-Date) -gt $deadline) { throw "heavy.lock 대기 시간 초과: $info" }
    Write-Host "[heavy_lock] 잠금 대기 중: $($info -replace "`n", ' | ')"
    Start-Sleep -Seconds 10
}
$content = "owner=$Owner`npid=$PID`nstarted=$((Get-Date).ToString('s'))`ncommand=$Exe $($all -join ' ')"
Set-Content -Path $lock -Value $content -Encoding UTF8
Write-Host "[heavy_lock] 획득: $Owner → $Exe"
$code = 1
try {
    & $Exe @all
    $code = $LASTEXITCODE
} finally {
    Remove-Item $lock -Force -ErrorAction SilentlyContinue
    Write-Host "[heavy_lock] 해제 (exit $code)"
}
exit $code
