<#
.SYNOPSIS
  V1 최종 검증 단계(단계마다 heavy.lock을 잡았다 놓는다): content:validate(가벼움, 잠금 없음) → unit(잠금) → world unit → build(잠금)
  → API nft 운동 JSON 추적 확인 → 성능·화면 캡처(잠금, run-perf-screens.ps1).
  실행: powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/run-final-checks.ps1 [-SkipPerf] [-SkipHeaded]
#>
param([switch]$SkipPerf, [switch]$SkipHeaded)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath))
Set-Location $root
$env:NEXT_TELEMETRY_DISABLED = '1'; $env:CIRCLE_NODE_TOTAL = '2'; $env:RAYON_NUM_THREADS = '1'
$logDir = Join-Path $root "docs\qa\V1\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$lockPath = Join-Path $env:LOCALAPPDATA "MIND_GYM\heavy.lock"
$script:results = @()

function Acquire-Lock([string]$what, [int]$waitMinutes = 45) {
  $deadline = (Get-Date).AddMinutes($waitMinutes); $waited = $false
  while ($true) {
    try {
      $s = New-Object System.IO.FileStream($lockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::Read, 4096, [System.IO.FileOptions]::DeleteOnClose)
      $info = "owner=claude-V1`ntask=task_7d98f057ce66`npid=$PID`nstarted=$(Get-Date -Format s)`ncommand=$what (DeleteOnClose 자동 해제)`n"
      $b = [System.Text.Encoding]::UTF8.GetBytes($info); $s.Write($b, 0, $b.Length); $s.Flush()
      Write-Host "[lock] acquired for $what at $(Get-Date -Format T)"
      return $s
    } catch {
      if ((Get-Date) -gt $deadline) { throw "heavy.lock 대기 시간 초과: $what" }
      if (-not $waited) { Write-Host "[lock] waiting for $what ..."; $waited = $true }
      Start-Sleep -Seconds 10
    }
  }
}
function Run-Stage([string]$name, [string]$command, [bool]$needsLock) {
  $stream = $null
  if ($needsLock) { $stream = Acquire-Lock $name }
  try {
    $started = Get-Date
    $log = Join-Path $logDir "$name.txt"
    "`$ $command  [$($started.ToString('s'))]" | Out-File $log -Encoding utf8
    cmd /c $command 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
    $code = $LASTEXITCODE
    $os = Get-CimInstance Win32_OperatingSystem
    "exit=$code seconds=$([math]::Round(((Get-Date) - $started).TotalSeconds, 1)) freeMB=$([math]::Round($os.FreePhysicalMemory / 1024))" | Out-File $log -Append -Encoding utf8
    $script:results += [pscustomobject]@{ name = $name; command = $command; exitCode = $code; seconds = [math]::Round(((Get-Date) - $started).TotalSeconds, 1); started = $started.ToString('o') }
    Write-Host "[stage] $name exit=$code ($([math]::Round(((Get-Date) - $started).TotalSeconds, 1))s)"
    return $code
  } finally { if ($stream) { $stream.Dispose(); Write-Host "[lock] released after $name" } }
}

Run-Stage 'content-validate' 'pnpm -C web content:validate' $false | Out-Null
Run-Stage 'unit' 'pnpm -C web exec vitest run --no-file-parallelism --maxWorkers=1' $true | Out-Null
Run-Stage 'unit-world' 'pnpm -C web exec vitest run --config lib/world/vitest.config.mts --pool=threads --maxWorkers=1' $true | Out-Null
Run-Stage 'build' 'pnpm -C web build' $true | Out-Null
# T05 메모: API route trace에 content/exercises/*.json 포함
$nftCheck = 'node -e "const f=require(\"./web/.next/server/app/api/[...segments]/route.js.nft.json\").files;const ex=f.filter(p=>/content[\\\\/]exercises[\\\\/].*\\.json$/.test(p));const env=f.filter(p=>/\\.env/.test(p));console.log(\"total\",f.length,\"exerciseJson\",ex.length,\"envFiles\",env.length)"'
Run-Stage 'api-trace' $nftCheck $false | Out-Null
if (-not $SkipPerf) {
  $perf = "powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/run-perf-screens.ps1" + $(if ($SkipHeaded) { " -SkipHeaded" } else { "" })
  Run-Stage 'perf-screens' $perf $true | Out-Null
}
$script:results | ConvertTo-Json -Depth 3 | Set-Content (Join-Path $logDir "final-checks.json") -Encoding utf8
$script:results | Format-Table name, exitCode, seconds | Out-String | Write-Host
