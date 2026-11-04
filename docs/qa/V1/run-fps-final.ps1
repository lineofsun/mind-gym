<#
.SYNOPSIS
  최종 검증용 FPS 1회(코디네이터 계획 16:45~17:10 "Low/Medium FPS 1회"): heavy.lock 보유 → 개발 서버 3311 →
  모바일 에뮬레이션 Low/Medium + 데스크톱 headless SwiftShader Low/Medium(참고) → 서버 종료. headed GPU·/dev/sim은 건너뛴다.
  실행: powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/run-fps-final.ps1
#>
param([int]$Port = 3311, [int]$Seconds = 6)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath)))
Set-Location $root
$env:NEXT_TELEMETRY_DISABLED = '1'
$logDir = Join-Path $root "docs\qa\V1\logs"
$lockPath = Join-Path $env:LOCALAPPDATA "MIND_GYM\heavy.lock"
$stream = $null; $deadline = (Get-Date).AddMinutes(20); $waited = $false
while ($true) {
  try { $stream = New-Object System.IO.FileStream($lockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::Read, 4096, [System.IO.FileOptions]::DeleteOnClose); break }
  catch { if ((Get-Date) -gt $deadline) { Write-Host "LOCK WAIT TIMEOUT"; exit 3 }; if (-not $waited) { Write-Host "waiting for heavy.lock $(Get-Date -Format T)"; $waited = $true }; Start-Sleep -Seconds 10 }
}
$server = $null
try {
  $info = "owner=claude-V1`ntask=task_7d98f057ce66`npid=$PID`nstarted=$(Get-Date -Format s)`ncommand=V1 final FPS Low/Medium (dev $Port) — DeleteOnClose 자동 해제`n"
  $b = [System.Text.Encoding]::UTF8.GetBytes($info); $stream.Write($b, 0, $b.Length); $stream.Flush()
  Write-Host "ACQUIRED $(Get-Date -Format T)"
  $server = Start-Process -FilePath "pnpm" -ArgumentList @('-C','web','dev','--hostname','127.0.0.1','--port',"$Port") -PassThru -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir "dev-server-$Port.out.txt") -RedirectStandardError (Join-Path $logDir "dev-server-$Port.err.txt")
  $ready = $false
  for ($i = 0; $i -lt 90; $i++) { Start-Sleep -Seconds 2; try { $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/dev/smoke" -UseBasicParsing -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {} }
  Write-Host "server ready=$ready"
  if ($ready) {
    foreach ($step in @(
      @{ name = 'fps-final-mobile'; args = @('docs/qa/V1/measure-fps.cjs', '--url', "http://127.0.0.1:$Port", '--out', 'docs/qa/V1/fps-final-mobile.json', '--mobile', '--tiers', 'low,medium', '--seconds', "$Seconds") },
      @{ name = 'fps-final-desktop-swiftshader'; args = @('docs/qa/V1/measure-fps.cjs', '--url', "http://127.0.0.1:$Port", '--out', 'docs/qa/V1/fps-final-desktop-swiftshader.json', '--tiers', 'low,medium', '--seconds', "$Seconds") }
    )) {
      $log = Join-Path $logDir "$($step.name).txt"
      $started = Get-Date
      "`$ node $($step.args -join ' ')  [$($started.ToString('s'))]" | Out-File $log -Encoding utf8
      & node @($step.args) 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
      "exit=$LASTEXITCODE seconds=$([math]::Round(((Get-Date) - $started).TotalSeconds, 1))" | Out-File $log -Append -Encoding utf8
      Write-Host "[fps] $($step.name) exit=$LASTEXITCODE"
    }
  }
} finally {
  if ($server) { try { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue } catch {} }
  Start-Sleep -Seconds 2
  foreach ($p in (Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine -like '*mg-verify*' -and $_.CommandLine -like "*--port $Port*" })) { try { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } catch {} }
  foreach ($c in @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { if ($c.OwningProcess -gt 4) { try { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue } catch {} } }
  if ($stream) { $stream.Dispose() }
  Write-Host "server stopped, lock released $(Get-Date -Format T)"
}
