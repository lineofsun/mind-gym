$ErrorActionPreference='Stop'
foreach($characterId in @('trainer_lower','trainer_upper','trainer_free','trainer_yoga','visitor_male','visitor_female')) {
  & node "$PSScriptRoot/playback-check.mjs" "$PSScriptRoot/manifest.active.json" $characterId
  if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
}
