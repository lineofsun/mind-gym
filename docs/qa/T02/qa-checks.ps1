$ErrorActionPreference = 'Continue'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$checks = @(
    @{ name = 'content-validate'; args = @('-C', 'web', 'content:validate') },
    @{ name = 'lint'; args = @('-C', 'web', 'lint') },
    @{ name = 'typecheck'; args = @('-C', 'web', 'typecheck') },
    @{ name = 'home-tests'; args = @('-C', 'web', 'test') },
    @{ name = 'world-tests'; args = @('-C', 'web', 'exec', 'vitest', 'run', '--config', 'lib/world/vitest.config.mts') },
    @{ name = 'build'; args = @('-C', 'web', 'build') }
)
$results = @()
Push-Location -LiteralPath $repoRoot
try {
    foreach ($check in $checks) {
        $started = Get-Date
        $checkArgs = $check.args
        & pnpm @checkArgs 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath (Join-Path $PSScriptRoot ($check.name + '.log'))
        $code = $LASTEXITCODE
        $results += [pscustomobject]@{
            name = $check.name
            command = 'pnpm ' + ($checkArgs -join ' ')
            exitCode = $code
            started = $started.ToString('o')
            seconds = [math]::Round(((Get-Date) - $started).TotalSeconds, 2)
        }
    }
    $results | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'checks.json') -Encoding utf8
    $results | Format-Table name, exitCode, seconds
} finally {
    Pop-Location
}
if ($results.Where({ $_.exitCode -ne 0 }).Count) { exit 1 }
