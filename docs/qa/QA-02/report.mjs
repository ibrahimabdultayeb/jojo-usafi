import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function writeReport(r,out) {
  const rows=r.actions.filter(a=>a.id);
  const grouped=new Map();
  const files={
    browse:'src/views/HomeView.tsx; src/views/ShopView.tsx',
    product:'src/views/ProductView.tsx',
    'add to cart':'src/components/product/AddToCartControl.tsx; src/lib/cart.tsx',
    'cart edit':'src/views/CartView.tsx; src/components/cart/CartDrawer.tsx',
    'checkout form':'src/views/CheckoutView.tsx; src/components/ui/GlideSelect.tsx',
    'language switch':'src/components/layout/LanguageGate.tsx; src/components/layout/LanguageSwitcher.tsx',
    'navigation and back':'src/components/layout/Header.tsx; src/components/ui/SlideOver.tsx',
    'search/filter/sort':'src/components/shop/ShopControls.tsx; src/components/ui/GlideSelect.tsx; src/components/layout/Header.tsx',
    '404':'src/app/(en)/not-found.tsx; src/app/(sw)/sw/not-found.tsx; src/views/NotFoundView.tsx',
    'track order':'src/views/TrackOrderView.tsx'
  };
  for(const a of rows) for(const flag of a.flags) {
    const key=a.flow+'|'+flag;
    if(!grouped.has(key)) grouped.set(key,{a,flag,count:0});
    grouped.get(key).count++;
  }
  const issues=[...grouped.values()].sort((a,b)=>a.flag.localeCompare(b.flag)||a.a.flow.localeCompare(b.a.flow)).slice(0,18);
  const fix=(flag,a)=>a.flow==='404'?'Add root-level localized not-found handling with storefront shell and a working shop recovery link (UI-16).':a.action==='open header cart'?'Ignore the opening double-click on the modal backdrop (check pointerdown target or event detail); keep the drawer open after rapid activation.':flag.includes('loader')?'Tie progress to pending state, centre in its host and clear on completion/cancellation.':
    flag.includes('CLS')?'Reserve loaded/empty content dimensions and scrollbar space; inspect layout-shift sources.':
    flag.includes('focus')?'Trap focus on open and restore the opener after close.':
    flag.includes('scroll')?'Preserve scroll during in-place changes; restore history positions.':
    flag.includes('overflow')?'Constrain the shared container and allow controls to wrap.':
    flag.includes('feedback')?'Provide immediate local pending/active feedback; verify onset under a focused trace.':
    'Inspect the recorded exception and actual state; repair the route or shared control, then rerun this action.';
  const reasons = {
    browse:'Public pages/catalogue render; '+(r.ratings.find(x=>x.flow==='browse').p2?'load/layout warnings recorded.':'no observed rendering failures.'),
    product:'Accessible product-title navigation and real details render.',
    'add to cart':'Card/detail additions, two rapid increments and cart persistence exercised.',
    'cart edit':'Empty/full cart, quantity, removal and drawer keyboard/close exercised.',
    'checkout form':'Fields, delivery/payment and quote tested; final submit never activated.',
    'language switch':'Gate and EN/SW switching preserve route, query and cart.',
    'navigation and back':'Back/Forward work; rapid cart activation needs review.',
    'search/filter/sort':'All category choices, sort options and filtered-empty search exercised.',
    '404':'Unknown route recovery checked; '+(r.ratings.find(x=>x.flow==='404').p1?'missing shop link -> UI-16.':'recovery available.'),
    'track order':'Read-only invalid-phone and unknown-order states; real-order success not tested.'
  };
  const headerCart=rows.filter(a=>a.action==='open header cart');
  const stuck=rows.filter(a=>a.stuckLoaders?.length);
  const lines=[
    '# QA-02 - storefront interaction sweep',
    '',
    'Run: '+r.timestamp+'; source '+r.commit.slice(0,12)+'. Chromium, production build, signed out; '+r.locales.join('/')+' at '+r.widths.join('/')+' CSS px.',
    'Overall: **'+r.overall+'/10** (mechanical first-round rating, not release approval). '+rows.length+' measured actions; '+r.inventory.length+' inventories; '+r.links.length+' unique public link GET checks.',
    'Safety: '+r.safety+' Quote reads: '+r.allowedQuoteReads+'; tracking reads: '+r.allowedTrackingReads+'; blocked requests: '+r.blocked.length+' (includes intentional guard probes).',
    'Development catalogue: dyjhacbbedytcstxxjzl; no fixtures inserted, database mutations, deployments or authenticated sessions.',
    '',
    '| Flow | /10 | One-line reason |',
    '|---|---:|---|',
    ...r.ratings.map(x=>'| '+x.flow+' | '+(x.score??'N/A')+' | '+reasons[x.flow]+' |'),
    '',
    'Ratings: start at 10; subtract 4 for any P1 and 2 for any P2 in the flow; tracking capped at 8 because real-order success is not tested (6 if read-action allowlist fails). Automated flags require triage, especially timing and harness selector failures.',
    '',
    '## Prioritised observations',
    ...issues.map(({a,flag,count},i)=>'- **'+(i+1)+'. '+flag+(a.flow==='404'?' -> UI-16':'')+'** ('+count+' observations). Reproduce: '+a.locale+', '+a.width+'px; open \u0060'+a.before?.url+'\u0060; '+a.action+(a.action==='open header cart'?' with two clicks 60ms apart':'')+'. Actual: '+((a.flow==='404'&&flag.startsWith('P1')?'Generic 404 has no shop recovery link. ':a.action==='open header cart'&&flag.startsWith('P1')?'Drawer closed after rapid double activation. ':'')+(a.exception?.split('\n')[0]||('feedback '+a.firstFeedbackMs+'ms, completion '+a.completionMs+'ms, CLS '+a.cls.toFixed(3)+(flag.includes('off-centre')?', button-centre offsets '+JSON.stringify(a.loaderSamples.flatMap(x=>x.loaders).filter(l=>l.hostTag==='BUTTON').slice(0,1).map(l=>l.contentOffset)):'' )))).replaceAll('\n',' ').replaceAll('|','/')+'. Likely: \u0060'+files[a.flow]+'\u0060. Fix: '+fix(flag,a)+' Evidence: action '+a.id+'.'),
    ...(issues.length?[]:['- No automatic issue flags. This does not cover skipped controls.']),
    '',
    '## Coverage and evidence limits',
    '- Header cart rapid activation: '+headerCart.filter(a=>a.passed).length+'/'+headerCart.length+' passed. Persistent animated loaders after settle +3.1s: '+stuck.length+' actions; the reported endless header-cart loader '+(stuck.some(a=>a.action==='open header cart')?'reproduced.':'did not reproduce.'),
    '- Every discovered control is inventoried; repeated product cards/links use representative interaction coverage plus per-destination HTTP checks. This is not a literal click of every repeated instance.',
    '- Requests, browser assertions and up to six compressed JPGs are separate evidence. No authenticated workflows or order submission ran. Tracking error lookups are read-only; real-order success is not exercised.',
    '- Snapshot sampling observes semantic, focus and modal motion changes every ~50ms; very short loaders and exact painted feedback can be missed. Completion means assertion plus quiet period; a 3.1s follow-up checks lingering animation.',
    '- Loader positions include viewport and host-centre offsets. Button offset >12px is flagged; page/content positioning is retained for review. CLS and raw shifts, scroll and double-click cart quantities are recorded.',
    '- Reduced-motion Tab coverage is a smoke check, not a full motion audit. Slow/error/retry network scenarios and every keyboard path remain follow-up coverage.',
    '- See results.json for full states, exceptions, blocked requests, controls, link statuses and flow ratings. '+(r.fatal.length?'RUN ERRORS: '+r.fatal.join('; ').replaceAll('\n',' ').slice(0,600):'No fatal runner errors.'),
    '',
    '## Re-run (PowerShell, from this worktree)',
    '\u0060\u0060\u0060powershell',
    'npm run build',
    '$qa02 = Start-Process node -ArgumentList "node_modules/next/dist/bin/next","start","-p","3018" -WindowStyle Hidden -PassThru',
    'try { Start-Sleep 3; node docs/qa/QA-02/sweep.mjs } finally { Stop-Process -Id $qa02.Id -ErrorAction SilentlyContinue }',
    'Get-NetTCPConnection -LocalPort 3018 -State Listen -ErrorAction SilentlyContinue',
    '\u0060\u0060\u0060',
    'Optional env: QA02_BASE (http://localhost:3018), QA02_OUT (docs/qa/QA-02), QA02_WIDTHS (390,1440), QA02_LOCALES (en,sw). Use a fresh output directory to retain prior rounds.',
    'The read-only quote allowlist is pinned to reviewed source hashes and the local build action ID; source changes fail closed. Never broaden it to permit order actions.',
    '',
    'Exit codes: 0 = no P1 flags, 2 = P1 observations, 1 = runner failure. Rebuild after app changes before re-running.\nHandoff: app source unchanged. Fix owners should use named actions/URL/locale/width, then compare a fresh run. Harness gates: node --check, npx eslint and git diff --check.',
  ];
  await writeFile(resolve(out,'REPORT.md'),lines.join('\n')+'\n');
}
