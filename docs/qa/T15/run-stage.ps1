param(
  [ValidateSet('heavy','blender')][string]$Lock='heavy',
  [Parameter(Mandatory=$true)][string]$Script,
  [int]$WaitSeconds=240,
  [string[]]$ScriptArgs=@()
)
$ErrorActionPreference='Stop'
$t15LockPath=Join-Path $env:LOCALAPPDATA "MIND_GYM\$Lock.lock"
$t15Deadline=(Get-Date).AddSeconds($WaitSeconds)
while ($true) {
  try {
    $t15Lease=[IO.FileStream]::new($t15LockPath,[IO.FileMode]::CreateNew,[IO.FileAccess]::ReadWrite,[IO.FileShare]::Read,4096,[IO.FileOptions]::DeleteOnClose)
    break
  } catch {
    if ((Get-Date) -gt $t15Deadline) { throw }
    Start-Sleep -Seconds 2
  }
}
try {
  $t15Bytes=[Text.Encoding]::UTF8.GetBytes("task=task_50a129d7cfca dispatch=ctx_3edb6ee24b15 pid=$PID script=$Script")
  $t15Lease.Write($t15Bytes,0,$t15Bytes.Length)
  $t15Lease.Flush()
  & node $Script @ScriptArgs
  exit $LASTEXITCODE
} finally {
  $t15Lease.Dispose()
}
