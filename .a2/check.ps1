. .a2/env.ps1
foreach($pair in @('types;npx tsc --noEmit','lint;npx eslint src --quiet','dict;npm run i18n:check','tests;npm test --silent','build;npm run build')){
$name,$cmd=$pair.Split(';')
Start-Process cmd.exe -WindowStyle Hidden -ArgumentList "/c $cmd > .a2/$name.log 2>&1 && echo PASS >> .a2/$name.log"
}