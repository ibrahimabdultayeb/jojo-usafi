# Point THIS PowerShell session at the local Supabase stack (127.0.0.1:54321).
#
# Why: Granular's Vault injects the HOSTED Supabase URL and keys into every terminal.
# A local build or test browser run with those values talks to production (orders,
# analytics events). Workers must run this before any build, server start or test.
#
# Usage (dot-source so the variables stay in your session):
#   . ./scripts/dev/Use-LocalSupabase.ps1
#
# Prints only the host. Never prints keys. Clears SUPABASE_ACCESS_TOKEN for this session
# so the Supabase CLI cannot reach the hosted project by accident.

$lines = npx supabase status -o env 2>$null
if (-not $lines) { throw 'Local Supabase is not running: `npx supabase status -o env` returned nothing.' }

$vals = @{}
foreach ($line in $lines) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$') { $vals[$Matches[1]] = $Matches[2] }
}

$url  = $vals['API_URL']
$anon = if ($vals['ANON_KEY']) { $vals['ANON_KEY'] } else { $vals['PUBLISHABLE_KEY'] }
$svc  = if ($vals['SERVICE_ROLE_KEY']) { $vals['SERVICE_ROLE_KEY'] } else { $vals['SECRET_KEY'] }

if ($url -notmatch '^http://(127\.0\.0\.1|localhost):54321/?$') {
  throw ("Local API_URL not found; refusing to continue (host seen: " + ($url -replace '^(https?://[^/]+).*', '$1') + ")")
}
if (-not $anon -or -not $svc) { throw 'Local anon/service keys missing from `npx supabase status -o env`.' }

$env:NEXT_PUBLIC_SUPABASE_URL      = $url
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = $anon
$env:SUPABASE_SERVICE_ROLE_KEY     = $svc
Remove-Item Env:SUPABASE_ACCESS_TOKEN -ErrorAction SilentlyContinue
Remove-Item Env:SUPABASE_DB_PASSWORD -ErrorAction SilentlyContinue

"Supabase for this session -> " + ($env:NEXT_PUBLIC_SUPABASE_URL -replace '^(https?://[^/]+).*', '$1') + " (local). Hosted access token cleared."
