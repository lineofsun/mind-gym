param([ValidateSet('unit','lint','typecheck','build','e2e')][string]$Stage='unit')
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$lockPath = Join-Path $env:LOCALAPPDATA 'MIND_GYM/heavy.lock'
$lease = $null
$started = Get-Date
while ($null -eq $lease) {
  try {
    $lease = [System.IO.FileStream]::new($lockPath,[System.IO.FileMode]::CreateNew,[System.IO.FileAccess]::ReadWrite,[System.IO.FileShare]::Read,4096,[System.IO.FileOptions]::DeleteOnClose)
    $bytes = [Text.Encoding]::UTF8.GetBytes("T07a $Stage PID=$PID")
    $lease.Write($bytes,0,$bytes.Length); $lease.Flush()
  } catch [System.IO.IOException] {
    if (((Get-Date)-$started).TotalMinutes -gt 10) { throw 'heavy.lock wait timed out; owner was not changed.' }
    Start-Sleep -Seconds 3
  }
}
Push-Location -LiteralPath $repo
try {
  $env:NEXT_TELEMETRY_DISABLED='1'
  $argsList = switch ($Stage) {
    'unit' { @('-C','web','exec','vitest','run','tests/unit/npc','--no-file-parallelism','--maxWorkers=1') }
    'lint' { @('-C','web','exec','eslint','components/npc','lib/npc','app/dev/npc','tests/unit/npc','scripts/check-npc-careers.ts','components/world/world-scene.tsx','--max-warnings=0') }
    'typecheck' { @('-C','web','exec','tsc','--noEmit') }
    'build' { @('-C','web','build') }
    'e2e' { @('-C','web','exec','playwright','test','--config','../docs/qa/T07/playwright.config.ts') }
  }
  & pnpm @argsList 2>&1 | Tee-Object -FilePath (Join-Path $PSScriptRoot "$Stage.log")
  $code = $LASTEXITCODE
  [pscustomobject]@{stage=$Stage;exitCode=$code;command=('pnpm '+($argsList -join ' '));finished=(Get-Date).ToString('o')} | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot "$Stage-result.json")
} finally { Pop-Location; $lease.Dispose() }
exit $code
