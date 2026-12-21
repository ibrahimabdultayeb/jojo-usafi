# Lead only. Applies pending supabase/migrations files to the LIVE Jojo database through the
# Supabase Management API, oldest first, and records each in supabase_migrations.schema_migrations.
# -Action Check lists what is pending (read-only). -Action Apply applies them and stops at the first error.
# Needs the Vault entries NEXT_PUBLIC_SUPABASE_URL and SUPABASE_ACCESS_TOKEN. The token is never printed.
param([ValidateSet('Check','Apply')][string]$Action)
$ErrorActionPreference = 'Stop'
if (-not $Action) { throw 'Specify -Action Check or Apply.' }
$expectedRef = 'dyjhacbbedytcstxxjzl'
if (!$env:SUPABASE_ACCESS_TOKEN -or $env:NEXT_PUBLIC_SUPABASE_URL -cnotmatch '^https://([a-z0-9]{20})[.]supabase[.]co/?$') {
    throw 'Expected the approved Supabase project URL and management token in Vault.'
}
$projectRef = $Matches[1]
if ($projectRef -ne $expectedRef) { throw "Refusing: selected project $projectRef is not the live Jojo project." }
$endpoint = "https://api.supabase.com/v1/projects/$projectRef/database/query"

function Invoke-LiveQuery([string]$Query, [bool]$ReadOnly) {
    $json = @{query=$Query; read_only=$ReadOnly} | ConvertTo-Json -Compress
    $request = @{
        Uri = $endpoint
        Method = 'Post'
        Headers = @{Authorization="Bearer $env:SUPABASE_ACCESS_TOKEN"}
        ContentType = 'application/json; charset=utf-8'
        Body = [Text.Encoding]::UTF8.GetBytes($json)
        MaximumRedirection = 0
    }
    Invoke-RestMethod @request
}

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$files = Get-ChildItem -LiteralPath (Join-Path $root 'supabase/migrations') -Filter '*.sql' | Sort-Object Name
$rows = Invoke-LiveQuery 'select version from supabase_migrations.schema_migrations order by version' $true
$applied = @($rows.version | ForEach-Object { [string]$_ })
$latestApplied = ($applied | Sort-Object | Select-Object -Last 1)
$pending = @()
foreach ($f in $files) {
    if ($f.Name -notmatch '^(\d{14})_(.+)\.sql$') { continue }
    if ($applied -contains $Matches[1]) { continue }
    $pending += [pscustomobject]@{ Version=$Matches[1]; Name=$Matches[2]; File=$f }
}
Write-Output "Live project $projectRef - latest applied migration $latestApplied"
if ($pending.Count -eq 0) { Write-Output 'Nothing pending.'; return }
$older = @($pending | Where-Object { $_.Version -lt $latestApplied })
if ($older.Count -gt 0) {
    throw ('Refusing: these local migrations are OLDER than the latest live one and were never applied: ' + (($older | ForEach-Object Version) -join ', '))
}
Write-Output ('Pending: ' + (($pending | ForEach-Object { "$($_.Version)_$($_.Name)" }) -join ', '))
if ($Action -eq 'Check') { return }

foreach ($m in $pending) {
    $sql = [IO.File]::ReadAllText($m.File.FullName, [Text.Encoding]::UTF8)
    if ($sql.Contains('$jojo_rel$')) { throw "Refusing: $($m.Version) contains the recording quote tag." }
    Write-Output "Applying $($m.Version)_$($m.Name) ..."
    Invoke-LiveQuery $sql $false | Out-Null
    $name = $m.Name.Replace("'", "''")
    Invoke-LiveQuery "insert into supabase_migrations.schema_migrations (version, name, statements) values ('$($m.Version)', '$name', array[`$jojo_rel`$$sql`$jojo_rel`$])" $false | Out-Null
    Write-Output "Applied and recorded $($m.Version)."
}
Write-Output 'All pending migrations applied.'
