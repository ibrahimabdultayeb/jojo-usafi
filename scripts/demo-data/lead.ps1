# Lead only. Requires an explicit action and the selected project's Vault environment.
param([ValidateSet('Check','Seed','Remove')][string]$Action)
$ErrorActionPreference = 'Stop'
if (-not $Action) { throw 'Specify -Action Check, Seed or Remove.' }
if (!$env:SUPABASE_ACCESS_TOKEN -or $env:NEXT_PUBLIC_SUPABASE_URL -cnotmatch '^https://([a-z0-9]{20})[.]supabase[.]co/?$') {
    throw 'Expected the approved Supabase project URL and management token in Vault.'
}
$projectRef = $Matches[1]
$endpoint = "https://api.supabase.com/v1/projects/$projectRef/database/query"
Write-Output "Selected Supabase project $projectRef"

function Invoke-JojoDemoQuery([string]$Query, [bool]$ReadOnly) {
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

$check = "select current_user as db_role, (select count(*) from public.product_shelf) as shelf, (select count(*) from public.delivery_zones where active) as zones, (select count(*) from public.orders where channel='demo') as demo_orders, (select count(*) from public.inventory_ledger_check where matches is not true) as ledger_errors"
$before = Invoke-JojoDemoQuery $check $true
if ($Action -eq 'Check') { return $before }
# The read-only endpoint reports supabase_read_only_user, so confirm the write role
# with the same (SELECT-only) check on the normal endpoint before changing anything.
$before = Invoke-JojoDemoQuery $check $false
if ($before.db_role -ne 'postgres' -or $before.ledger_errors -ne 0) { throw 'Check role and ledger before proceeding.' }
if ($Action -eq 'Seed') {
    if ($before.zones -ne 4 -or $before.shelf -lt 6) { throw 'Check delivery zones and public shelf.' }
    & node (Join-Path $PSScriptRoot 'seed.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'SQL generation failed.' }
    $file = Join-Path $PSScriptRoot '../../tmp/demo-seed.sql'
    $expected = 260
} else {
    $file = Join-Path $PSScriptRoot 'remove.sql'
    $expected = 0
}
# One UTF-8 request, including BEGIN and COMMIT. The endpoint may omit earlier
# result sets, so independently check the committed outcome.
$sql = Get-Content -Raw -Encoding UTF8 -LiteralPath $file
Invoke-JojoDemoQuery $sql $false
$after = Invoke-JojoDemoQuery $check $true
$after
if ($after.demo_orders -ne $expected -or $after.ledger_errors -ne 0) {
    throw 'Unexpected committed counts. Inspect the selected project before retrying.'
}
