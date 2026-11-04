<#
.SYNOPSIS
  V1 성능·화면 캡처 단계(한 번의 heavy.lock 안에서): 개발 서버(3311) 기동 → FPS(headless SwiftShader Low/Medium/High,
  모바일 에뮬레이션, headed 실제 GPU) → 375/768/1024/1440 화면 캡처 → 서버 종료.
  실행: powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/with-heavy-lock.ps1 -Owner claude-V1 -- powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/run-perf-screens.ps1
#>
param([int]$Port = 3311, [switch]$SkipHeaded)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath)))  # docs/qa/V1/<script> → repo root
Set-Location $root
$env:NEXT_TELEMETRY_DISABLED = '1'
$url = "http://127.0.0.1:$Port"
$logDir = Join-Path $root "docs\qa\V1\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$serverLog = Join-Path $logDir "dev-server-$Port.txt"
"start $(Get-Date -Format s)" | Out-File $serverLog -Encoding utf8
$server = Start-Process -FilePath "pnpm" -ArgumentList @('-C', 'web', 'dev', '--hostname', '127.0.0.1', '--port', "$Port") -PassThru -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir "dev-server-$Port.out.txt") -RedirectStandardError (Join-Path $logDir "dev-server-$Port.err.txt")
"server pid=$($server.Id)" | Out-File $serverLog -Append -Encoding utf8
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
  Start-Sleep -Seconds 2
  try { $r = Invoke-WebRequest -Uri "$url/dev/smoke" -UseBasicParsing -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {}
}
"ready=$ready after $((($i + 1) * 2))s" | Out-File $serverLog -Append -Encoding utf8
$results = @()
function Run-Step([string]$name, [string[]]$cmd) {
  $started = Get-Date
  $log = Join-Path $logDir "$name.txt"
  "`$ $($cmd -join ' ')  [$($started.ToString('s'))]" | Out-File $log -Encoding utf8
  & $cmd[0] @($cmd[1..($cmd.Count - 1)]) 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
  $code = $LASTEXITCODE
  "exit=$code seconds=$([math]::Round(((Get-Date) - $started).TotalSeconds, 1))" | Out-File $log -Append -Encoding utf8
  $script:results += [pscustomobject]@{ name = $name; exitCode = $code; seconds = [math]::Round(((Get-Date) - $started).TotalSeconds, 1) }
  Write-Host "[perf] $name exit=$code"
}
try {
  if ($ready) {
    # 1) 데스크톱 headless SwiftShader(소프트웨어) — Low/Medium/High + /dev/sim
    Run-Step 'fps-desktop-swiftshader' @('node', 'docs/qa/V1/measure-fps.cjs', '--url', $url, '--out', 'docs/qa/V1/fps-desktop-swiftshader.json', '--tiers', 'low,medium,high', '--seconds', '8', '--sim')
    # 2) 모바일 에뮬레이션(Pixel 7, 375x812) headless — Low/Medium
    Run-Step 'fps-mobile-emulation' @('node', 'docs/qa/V1/measure-fps.cjs', '--url', $url, '--out', 'docs/qa/V1/fps-mobile-emulation.json', '--mobile', '--tiers', 'low,medium', '--seconds', '8')
    # 3) 데스크톱 headed 실제 GPU — Low/Medium/High
    if (-not $SkipHeaded) {
      Run-Step 'fps-desktop-gpu' @('node', 'docs/qa/V1/measure-fps.cjs', '--url', $url, '--out', 'docs/qa/V1/fps-desktop-gpu.json', '--headed', '--tiers', 'low,medium,high', '--seconds', '10', '--sim')
    }
    # 4) 화면 캡처 4폭
    Run-Step 'capture-screens' @('node', 'docs/qa/V1/capture-screens.cjs', '--url', $url)
  } else {
    Write-Host "dev server not ready; skipping measurements"
  }
} finally {
  try { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue } catch {}
  Start-Sleep -Seconds 2
  foreach ($c in @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) {
    if ($c.OwningProcess -gt 4) { try { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue } catch {} }
  }
  "stopped $(Get-Date -Format s); listeners=$(@(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Where-Object { $_.OwningProcess -gt 4 }).Count)" | Out-File $serverLog -Append -Encoding utf8
  $results | ConvertTo-Json -Depth 3 | Set-Content (Join-Path $logDir "perf-screens-summary.json") -Encoding utf8
  $results | Format-Table name, exitCode, seconds | Out-String | Write-Host
}
