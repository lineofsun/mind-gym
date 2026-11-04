param(
  [string]$Manifest="$PSScriptRoot\manifest.example.json",
  [string]$Character,
  [switch]$Execute
)
$ErrorActionPreference='Stop'
$manifestPath=(Resolve-Path -LiteralPath $Manifest).Path
$configuration=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$characters=@($configuration.characters | Where-Object { $_.enabled -and (-not $Character -or $_.id -eq $Character) })
if (-not $characters.Count) {throw 'No enabled character matches the selection'}
if (-not $Execute) {
  $characters | ForEach-Object { [pscustomobject]@{id=$_.id; input=$_.input; inputPresent=($_.input -and (Test-Path -LiteralPath $_.input)); orientationReviewed=$_.orientationReviewed; action='prepare only; no Blender, simplification, rigging or publish'} } | ConvertTo-Json
  return
}
foreach ($characterEntry in $characters) {
  if (-not $characterEntry.input -or -not (Test-Path -LiteralPath $characterEntry.input)) {throw "Missing input: $($characterEntry.id)"}
  if (-not $characterEntry.orientationReviewed) {throw "Front/up orientation needs inspection: $($characterEntry.id)"}
  & node "$PSScriptRoot\glb-tools.cjs" inspect $manifestPath $characterEntry.id
  if ($LASTEXITCODE -ne 0) {throw 'Input inspection failed'}
  $blender=$null
  try {
    $lockDir=Join-Path $env:LOCALAPPDATA 'MIND_GYM'
    $blender=[IO.FileStream]::new((Join-Path $lockDir 'blender.lock'),[IO.FileMode]::CreateNew,[IO.FileAccess]::ReadWrite,[IO.FileShare]::Read,4096,[IO.FileOptions]::DeleteOnClose)
    $info=[Text.Encoding]::UTF8.GetBytes("owner=T13-TRELLIS pid=$PID character=$($characterEntry.id) started=$(Get-Date -Format o)")
    $blender.Write($info,0,$info.Length);$blender.Flush()
    $env:BLENDER_USER_RESOURCES=Join-Path $lockDir 'tools\blender-user'
    $exe=Join-Path $lockDir 'tools\blender-4.5.15-windows-x64\blender.exe'
    $ErrorActionPreference='Continue'
    & $exe --background --factory-startup --disable-autoexec --threads 2 --python-exit-code 1 --python "$PSScriptRoot\prepare-character.py" -- $manifestPath $characterEntry.id
    $code=$LASTEXITCODE;$ErrorActionPreference='Stop'
    if ($code -ne 0) {throw "Blender preparation failed: $($characterEntry.id)"}
    & node "$PSScriptRoot\glb-tools.cjs" optimize $manifestPath $characterEntry.id
    if ($LASTEXITCODE -ne 0) {throw "LOD optimization failed: $($characterEntry.id)"}
  } finally {if ($blender) {$blender.Dispose()}}
}
Write-Output 'Candidates prepared. Review PNGs, skin audit and actual animation playback before the separate publish command.'
