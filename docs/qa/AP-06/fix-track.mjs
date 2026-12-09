import fs from "node:fs";import assert from "node:assert/strict";
const file="src/views/TrackOrderView.tsx";let text=fs.readFileSync(file,"utf8").replaceAll("\r\n","\n");
const replacements=[
['const order = checking ? null : state.order;','const order = checking ? null : state.order;\n  const phoneInvalid = !checking && state.error === t.track.invalidPhone;'],
['id="phone"\n              name="phone"','id="phone"\n              aria-invalid={phoneInvalid || undefined}\n              aria-describedby={phoneInvalid ? "track-phone-help track-error" : "track-phone-help"}\n              name="phone"'],
['<p className="mt-1.5 text-xs font-medium text-slate-600">{t.track.phoneHelp}</p>','<p id="track-phone-help" className="mt-1.5 text-xs font-medium text-slate-600">{t.track.phoneHelp}</p>'],
['role="alert"\n              className=','id="track-error" role="alert"\n              className=']];
for(const [a,b] of replacements){assert.ok(text.includes(a),a);text=text.replace(a,b);}fs.writeFileSync(file,text);
