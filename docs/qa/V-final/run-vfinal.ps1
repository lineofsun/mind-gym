<#
.SYNOPSIS
  V-final 단계 B 러너(Claude, task_aeda3b93ab2c) — 공유 폴더 main 최신에서
  install → lint → typecheck → unit → content:validate → build(NEXT_PUBLIC_API_MODE=mock)
  → production(next start, 3808) 전 기기 매트릭스(vfinal-matrix.cjs) → (선택) dev 서버(3809) 3D 카드 겹침 점검 → 서버 종료.
  무거운 단계마다 heavy.lock(%LOCALAPPDATA%\MIND_GYM\heavy.lock, CreateNew+DeleteOnClose)을 따로 잡고 놓는다.
  다른 작업자의 잠금은 지우지 않고 기다린다. 서버는 3800번대만 쓰고 끝나면 반드시 종료한다.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1 -SkipInstall -SkipLint -SkipTypecheck -SkipUnit -SkipContent -SkipBuild   # 기존 .next로 매트릭스만
  powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1 -Devices pc-1440,iphone-390 -SkipDevCards
  powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1 -SkipInstall -SkipLint -SkipContent -SkipDevCards -Devices pc-1440,ipad-768,iphone-390 -OutDir docs/qa/V-final/after-fix   # 수정 검증 재실행
#>
param(
  [int]$ProdPort = 3808,
  [int]$DevPort = 3809,
  [switch]$SkipInstall,
  [switch]$SkipLint,
  [switch]$SkipTypecheck,
  [switch]$SkipUnit,
  [switch]$SkipContent,
  [switch]$SkipBuild,
  [switch]$SkipMatrix,
  [switch]$SkipDevCards,
  [string]$Devices = "all",
  [string]$DevDevices = "pc-1440,ipad-768,iphone-390",
  [int]$FpsSeconds = 4,
  [int]$LockWaitMinutes = 45,
  [string]$Owner = "claude-V-final",
  [string]$OutDir = "docs/qa/V-final",
  [string]$ExtraArgs = ""
)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath)))  # docs/qa/V-final/<script> → repo root
Set-Location $root
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:CIRCLE_NODE_TOTAL = '2'
$env:RAYON_NUM_THREADS = '1'
$qaDir = Join-Path $root "docs\qa\V-final"
$logDir = Join-Path $qaDir "logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$lockPath = Join-Path $env:LOCALAPPDATA "MIND_GYM\heavy.lock"
$script:results = @()

function Write-Log([string]$text) {
  $line = "[$(Get-Date -Format s)] $text"
  Write-Host $line
  $line | Out-File (Join-Path $logDir "runner.txt") -Append -Encoding utf8
}
function Acquire-Lock([string]$what) {
  $deadline = (Get-Date).AddMinutes($LockWaitMinutes)
  $waited = $false
  while ($true) {
    try {
      $s = New-Object System.IO.FileStream($lockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::Read, 4096, [System.IO.FileOptions]::DeleteOnClose)
      $info = "owner=$Owner`ntask=task_aeda3b93ab2c`npid=$PID`nstarted=$(Get-Date -Format s)`ncommand=$what (DeleteOnClose 자동 해제)`n"
      $b = [System.Text.Encoding]::UTF8.GetBytes($info)
      $s.Write($b, 0, $b.Length)
      $s.Flush()
      Write-Log "[lock] acquired: $what"
      return $s
    } catch {
      if ((Get-Date) -gt $deadline) { throw "heavy.lock 대기 시간 초과($LockWaitMinutes 분): $what" }
      if (-not $waited) {
        $holder = try { (Get-Content $lockPath -Raw -ErrorAction Stop) -replace "`r?`n", ' ' } catch { '(읽기 불가)' }
        Write-Log "[lock] waiting for $what — holder: $holder"
        $waited = $true
      }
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
    $seconds = [math]::Round(((Get-Date) - $started).TotalSeconds, 1)
    "exit=$code seconds=$seconds freeMB=$([math]::Round($os.FreePhysicalMemory / 1024))" | Out-File $log -Append -Encoding utf8
    $script:results += [pscustomobject]@{ name = $name; command = $command; exitCode = $code; seconds = $seconds; started = $started.ToString('o') }
    Write-Log "[stage] $name exit=$code (${seconds}s)"
    return $code
  } finally {
    if ($stream) { $stream.Dispose(); Write-Log "[lock] released after $name" }
  }
}
function Start-Server([string[]]$pnpmArgs, [int]$port, [string]$name) {
  $out = Join-Path $logDir "$name-$port.out.txt"
  $err = Join-Path $logDir "$name-$port.err.txt"
  $proc = Start-Process -FilePath "pnpm" -ArgumentList $pnpmArgs -PassThru -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
  Write-Log "[server] $name pid=$($proc.Id) port=$port args=$($pnpmArgs -join ' ')"
  $ready = $false
  for ($i = 0; $i -lt 150; $i++) {
    Start-Sleep -Seconds 2
    try {
      $r = Invoke-WebRequest -Uri "http://127.0.0.1:$port/" -UseBasicParsing -TimeoutSec 15
      if ($r.StatusCode -eq 200) { $ready = $true; break }
    } catch {}
    if ($proc.HasExited) { Write-Log "[server] $name exited early (code $($proc.ExitCode))"; break }
  }
  Write-Log "[server] $name ready=$ready after $(($i + 1) * 2)s"
  return @{ proc = $proc; ready = $ready }
}
function Stop-Server($server, [int]$port, [string]$name) {
  if ($server -and $server.proc) { try { Stop-Process -Id $server.proc.Id -Force -ErrorAction SilentlyContinue } catch {} }
  Start-Sleep -Seconds 2
  # pnpm 셸이 아니라 실제 리스너(next 서버 node)가 포트를 쥐고 있으므로 우리 포트의 리스너만 종료한다.
  # 종료 직후 리스너가 PID 0(소유자 미확정)으로 보일 수 있어 이 저장소의 next 서버 프로세스도 명령줄(--port)로 찾아 종료하고,
  # LISTENING 항목(PID 0 포함)이 사라질 때까지 최대 30초 기다린다(V-final: 살아남은 서버 위에 새 빌드가 덮이는 사고 방지).
  foreach ($c in @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)) {
    if ($c.OwningProcess -gt 4) { try { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue } catch {} }
  }
  $portPattern = "*--port*" + $port + "*"
  foreach ($p in @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine -like "*next*" -and $_.CommandLine -like $portPattern -and $_.CommandLine -like ("*" + $root + "*") })) {
    try { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } catch {}
  }
  $left = -1
  for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 2
    $left = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue).Count
    if ($left -eq 0) { break }
    foreach ($c in @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)) {
      if ($c.OwningProcess -gt 4) { try { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue } catch {} }
    }
  }
  Write-Log "[server] $name stopped; listeners on $port = $left"
}

# ---- 사전 점검: HEAD·작업 트리·포트
Write-Log "V-final 단계 B 시작 · HEAD $(git rev-parse --short HEAD) · branch $(git rev-parse --abbrev-ref HEAD)"
git status --short | Out-File (Join-Path $logDir "git-status.txt") -Encoding utf8
$listeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -ge 3000 -and $_.LocalPort -le 3999 })
Write-Log "3000번대 리스너: $(($listeners | ForEach-Object { "$($_.LocalPort)/pid$($_.OwningProcess)" }) -join ', ')"
$busy = @($listeners | Where-Object { $_.LocalPort -eq $ProdPort -or $_.LocalPort -eq $DevPort })
if ($busy.Count -gt 0) { Write-Log "포트 $ProdPort/$DevPort 사용 중 — 중단"; exit 4 }

# ---- 단계 1~6: 설치·정적 검사·단위·콘텐츠·빌드(각각 heavy.lock)
if (-not $SkipInstall) { Run-Stage 'install' 'pnpm -C web install --frozen-lockfile' $true | Out-Null }
if (-not $SkipLint) { Run-Stage 'lint' 'pnpm -C web lint' $true | Out-Null }
if (-not $SkipTypecheck) { Run-Stage 'typecheck' 'pnpm -C web typecheck' $true | Out-Null }
if (-not $SkipUnit) { Run-Stage 'unit' 'pnpm -C web exec vitest run --no-file-parallelism --maxWorkers=1' $true | Out-Null }
if (-not $SkipContent) { Run-Stage 'content-validate' 'pnpm -C web content:validate' $false | Out-Null }
# 매트릭스용 빌드는 로컬 체험 모드(mock)로 인라인한다: web/.env.local의 live 모드면 가입이 실제 Supabase·Turnstile을 치므로
# 헤드리스에서 입장할 수 없고 실제 계정이 생긴다. 공개 배포 빌드는 Vercel이 자체 환경으로 따로 수행한다(process.env가 .env.local보다 우선).
$env:NEXT_PUBLIC_API_MODE = 'mock'
if (-not $SkipBuild) { Run-Stage 'build' 'pnpm -C web build' $true | Out-Null }

# ---- 단계 7: production 서버에서 전 기기 매트릭스(heavy.lock 보유)
if (-not $SkipMatrix) {
  $stream = Acquire-Lock 'matrix-production'
  $server = $null
  try {
    $server = Start-Server @('-C', 'web', 'start', '--hostname', '127.0.0.1', '--port', "$ProdPort") $ProdPort 'prod'
    if ($server.ready) {
      Run-Stage 'matrix-prod' "node docs/qa/V-final/vfinal-matrix.cjs --url http://127.0.0.1:$ProdPort --mode prod --devices $Devices --fps-seconds $FpsSeconds --out $OutDir $ExtraArgs" $false | Out-Null
    } else {
      Write-Log "production 서버가 준비되지 않아 매트릭스를 건너뜀 (logs/prod-$ProdPort.*.txt 확인)"
    }
  } finally {
    Stop-Server $server $ProdPort 'prod'
    if ($stream) { $stream.Dispose(); Write-Log "[lock] released after matrix-production" }
  }
}

# ---- 단계 8: dev 서버에서 3D 이름표·카드 겹침(진단 객체는 개발 모드 전용)
if (-not $SkipDevCards) {
  $stream = Acquire-Lock 'matrix-dev-cards'
  $server = $null
  try {
    $server = Start-Server @('-C', 'web', 'dev', '--hostname', '127.0.0.1', '--port', "$DevPort") $DevPort 'dev'
    if ($server.ready) {
      $steps = 'landing,signup,enter,move,look,infodesk,honeyram,zone-free,zone-yoga,zone-cardio,zone-posing,equipment,minimap'
      Run-Stage 'matrix-dev-cards' "node docs/qa/V-final/vfinal-matrix.cjs --url http://127.0.0.1:$DevPort --mode dev --devices $DevDevices --checks dom,cards --steps $steps --out $OutDir/dev-cards --timeout-scale 1.5" $false | Out-Null
    } else {
      Write-Log "dev 서버가 준비되지 않아 카드 점검을 건너뜀 (logs/dev-$DevPort.*.txt 확인)"
    }
  } finally {
    Stop-Server $server $DevPort 'dev'
    if ($stream) { $stream.Dispose(); Write-Log "[lock] released after matrix-dev-cards" }
  }
}

$script:results | ConvertTo-Json -Depth 3 | Set-Content (Join-Path $logDir "final-checks.json") -Encoding utf8
$script:results | Format-Table name, exitCode, seconds | Out-String | Write-Host
Write-Log "V-final 단계 B 종료"
