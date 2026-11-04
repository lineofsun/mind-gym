<#
.SYNOPSIS
  공용 heavy.lock(%LOCALAPPDATA%\MIND_GYM\heavy.lock)을 CreateNew + DeleteOnClose 방식으로 잡고 한 단계만 실행한다.
  코디네이터 잠금 규칙(2026-11-04): 빌드·전체 테스트·E2E·pnpm install은 heavy.lock 하나를 한 번에 한 작업자만,
  긴 체인은 단계마다 잠금을 풀었다 다시 잡는다. 다른 사람의 잠금 파일은 지우지 않는다(대기만 한다).
.EXAMPLE
  powershell -NoProfile -File docs/qa/V1/with-heavy-lock.ps1 -Owner claude-V1 -Log docs/qa/V1/logs/build.txt -- pnpm -C web build
#>
param(
  [string]$Owner = "claude-V1",
  [string]$Log = "",
  [int]$WaitMinutes = 40,
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$Command
)
$ErrorActionPreference = 'Continue'
if (-not $Command -or $Command.Count -eq 0) { Write-Error "실행할 명령이 없습니다."; exit 2 }
if ($Command[0] -eq '--') { $Command = $Command[1..($Command.Count - 1)] }
$dir = Join-Path $env:LOCALAPPDATA "MIND_GYM"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$lockPath = Join-Path $dir "heavy.lock"
$deadline = (Get-Date).AddMinutes($WaitMinutes)
$stream = $null
$waited = $false
while ($true) {
  try {
    $stream = New-Object System.IO.FileStream($lockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::Read, 4096, [System.IO.FileOptions]::DeleteOnClose)
    break
  } catch {
    if ((Get-Date) -gt $deadline) { Write-Error "heavy.lock 대기 시간 초과($WaitMinutes 분)"; exit 3 }
    if (-not $waited) { Write-Host "heavy.lock 사용 중 — 대기합니다: $(try { Get-Content $lockPath -Raw -ErrorAction Stop } catch { '(읽기 불가)' })"; $waited = $true }
    Start-Sleep -Seconds 10
  }
}
try {
  $info = "owner=$Owner`npid=$PID`nstarted=$(Get-Date -Format s)`ncommand=$($Command -join ' ')`n"
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($info)
  $stream.Write($bytes, 0, $bytes.Length); $stream.Flush()
  $started = Get-Date
  $exe = $Command[0]; $args = @()
  if ($Command.Count -gt 1) { $args = $Command[1..($Command.Count - 1)] }
  if ($Log) {
    "`$ $($Command -join ' ')  [$($started.ToString('s'))]" | Out-File $Log -Encoding utf8
    & $exe @args 2>&1 | ForEach-Object { "$_" } | Out-File $Log -Append -Encoding utf8
    $code = $LASTEXITCODE
    $os = Get-CimInstance Win32_OperatingSystem
    "exit=$code seconds=$([math]::Round(((Get-Date) - $started).TotalSeconds, 1)) freeMB=$([math]::Round($os.FreePhysicalMemory / 1024))" | Out-File $Log -Append -Encoding utf8
  } else {
    & $exe @args
    $code = $LASTEXITCODE
  }
  Write-Host "[with-heavy-lock] $($Command -join ' ') -> exit=$code ($([math]::Round(((Get-Date) - $started).TotalSeconds, 1))s)"
  exit $code
} finally {
  if ($stream) { $stream.Dispose() }  # DeleteOnClose: 잠금 파일 자동 삭제
}
