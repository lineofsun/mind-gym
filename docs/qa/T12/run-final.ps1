$ErrorActionPreference = 'Stop'
$steps = [ordered]@{
  lint = 'pnpm -C web lint'
  typecheck = 'pnpm -C web typecheck'
  content = 'pnpm -C web content:validate'
  world = 'pnpm -C web exec vitest run --config lib/world/vitest.config.mts --no-file-parallelism --maxWorkers=1'
  graphics = 'pnpm -C web exec vitest run tests/unit/t08b-graphics.test.ts --no-file-parallelism --maxWorkers=1'
  e2e = 'pnpm -C web exec playwright test -c playwright.t12.config.ts'
  build = 'pnpm -C web build'
}
foreach ($step in $steps.GetEnumerator()) {
  & powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V1/with-heavy-lock.ps1 -Owner codex-T12 -WaitMinutes 2 -Log "docs/qa/T12/$($step.Key)-final.log" -Command $step.Value
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
