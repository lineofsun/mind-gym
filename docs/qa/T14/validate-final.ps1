$ErrorActionPreference = 'Stop'
$stages = @(
  @('lint', 'pnpm -C web lint'),
  @('typecheck', 'pnpm -C web typecheck'),
  @('unit', 'pnpm -C web exec vitest run --maxWorkers=2'),
  @('content', 'pnpm -C web content:validate'),
  @('build', 'pnpm -C web build'),
  @('posing-e2e', 'pnpm -C web exec playwright test --config ../docs/qa/T14/playwright.config.cjs')
)
foreach ($t14Stage in $stages) {
  & powershell -NoProfile -File docs/qa/V1/with-heavy-lock.ps1 -Owner ('codex-T14-final-' + $t14Stage[0]) -Log ('docs/qa/T14/final-' + $t14Stage[0] + '.log') -Command $t14Stage[1]
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
