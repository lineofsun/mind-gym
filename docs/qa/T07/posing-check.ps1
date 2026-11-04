param(
  [ValidateSet('unit','e2e','typecheck','lint','build','models')][string]$Check = 'unit',
  [ValidateRange(0,600)][int]$WaitForLockSec = 0,
  [ValidateSet('heavy.lock','heavy-npc.lock')][string]$LockName = 'heavy.lock'
)
$ErrorActionPreference = 'Stop'
$posingRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$posingLockDir = Join-Path $env:LOCALAPPDATA 'MIND_GYM'
[IO.Directory]::CreateDirectory($posingLockDir) | Out-Null
$posingLockPath = Join-Path $posingLockDir $LockName
$posingLock = $null
if ($Check -notin @('unit','lint')) {
  $posingDeadline = [DateTime]::UtcNow.AddSeconds($WaitForLockSec)
  do {
    try {
      $posingLock = [IO.FileStream]::new($posingLockPath, [IO.FileMode]::CreateNew, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None, 4096, [IO.FileOptions]::DeleteOnClose)
    } catch [IO.IOException] {
      if ([DateTime]::UtcNow -ge $posingDeadline) {
        Write-Output "$LockName 사용 중: 다른 작업자의 잠금은 변경하지 않았습니다."
        exit 75
      }
      Start-Sleep -Seconds 1
    }
  } while ($null -eq $posingLock)
}
try {
  Push-Location (Join-Path $posingRoot 'web')
  switch ($Check) {
    'unit' { & pnpm exec vitest run tests/unit/posing --maxWorkers=1 }
    'e2e' { & pnpm exec playwright test --config ../docs/qa/T07/posing-playwright.config.mjs }
    'typecheck' { & pnpm exec tsc --noEmit --incremental false }
    'lint' { & pnpm exec eslint components/posing lib/posing tests/unit/posing tests/e2e/posing-room.spec.ts --max-warnings=0 }
    'build' { & pnpm build }
    'models' { & node ../docs/qa/T07/posing-model-check.mjs }
  }
  $posingExit = $LASTEXITCODE
} finally {
  Pop-Location
  if ($null -ne $posingLock) { $posingLock.Dispose() }
}
exit $posingExit
