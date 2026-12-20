. .a2/env.ps1
node docs/qa/ADM-WEBSITE/seed-local-staff.mjs
foreach($b in 'main','before'){
$ref=if($b -eq 'main'){'origin/main'}else{'HEAD'}
git archive -o ".a2/$b.tar" $ref src public package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs
tar -xf ".a2/$b.tar" -C ".a2/$b"
Start-Process cmd.exe -WindowStyle Hidden -WorkingDirectory ".a2/$b" -ArgumentList "/c npm run build > ../$b.log 2>&1"
}