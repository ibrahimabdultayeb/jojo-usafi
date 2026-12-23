# Local production server for QA runs. Dot-source, then:
#   Start-QaServer [-NoBuild]   build (local Supabase only) and start on 127.0.0.1:3403
#   Stop-QaServer               stop it (only the process this script started)
# Never touches the live site: the build and server get the LOCAL Supabase variables.

$QaPort = 3403
$QaPidFile = Join-Path $PSScriptRoot "..\..\docs\qa\REDESIGN-JOURNEY\logs\server.pid"
$QaLog = Join-Path $PSScriptRoot "..\..\docs\qa\REDESIGN-JOURNEY\logs\server.log"

function Start-QaServer([switch]$NoBuild) {
  New-Item -ItemType Directory -Force (Split-Path $QaPidFile) | Out-Null
  . (Join-Path $PSScriptRoot "..\..\scripts\dev\Use-LocalSupabase.ps1") | Out-Null
  if ($env:NEXT_PUBLIC_SUPABASE_URL -notmatch '^http://(127\.0\.0\.1|localhost):54321/?$') { throw "Not the local Supabase; refusing to build." }
  $busy = Get-NetTCPConnection -LocalPort $QaPort -State Listen -ErrorAction SilentlyContinue
  if ($busy) { throw "Port $QaPort is already in use (pid $($busy.OwningProcess -join ',')); not starting a second server." }
  if (-not $NoBuild) {
    $out = npm run build 2>&1
    if ($LASTEXITCODE -ne 0) { $out | Select-Object -Last 25; throw "Build failed." }
    "build ok"
  }
  $p = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npx next start -H 127.0.0.1 -p $QaPort > `"$QaLog`" 2>&1" -WindowStyle Hidden -PassThru
  $p.Id | Set-Content $QaPidFile
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    if (Get-NetTCPConnection -LocalPort $QaPort -State Listen -ErrorAction SilentlyContinue) { "server up on 127.0.0.1:$QaPort (pid $($p.Id))"; return }
  }
  throw "Server did not start; see $QaLog"
}

function Stop-QaServer {
  if (Test-Path $QaPidFile) {
    $id = Get-Content $QaPidFile
    taskkill /PID $id /T /F 2>&1 | Out-Null
    Remove-Item $QaPidFile
  }
  Start-Sleep -Seconds 1
  if (Get-NetTCPConnection -LocalPort $QaPort -State Listen -ErrorAction SilentlyContinue) { "port $QaPort still in use by another process (left alone)" } else { "port $QaPort free" }
}
