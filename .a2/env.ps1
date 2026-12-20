$s = npx supabase status -o json 2>$null | ConvertFrom-Json
if($s.API_URL -ne 'http://127.0.0.1:54321'){throw 'local only'}
$env:NEXT_PUBLIC_SUPABASE_URL=$s.API_URL
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY=$s.ANON_KEY
$env:SUPABASE_SERVICE_ROLE_KEY=$s.SERVICE_ROLE_KEY
$env:NEXT_TELEMETRY_DISABLED='1'
