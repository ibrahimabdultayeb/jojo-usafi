import fs from "node:fs";
const files=["src/views/ShopView.tsx","src/views/ProductView.tsx","src/views/CheckoutView.tsx","src/views/TrackOrderView.tsx","src/components/layout/LanguageGate.tsx","src/components/layout/LanguageSwitcher.tsx"];
for(const file of files){
 let text=fs.readFileSync(file,"utf8").replaceAll("text-slate-400","text-slate-600");
 if(["ProductView.tsx","CheckoutView.tsx","LanguageSwitcher.tsx"].some(name=>file.endsWith(name)))text=text.replaceAll("text-slate-500","text-slate-600");
 fs.writeFileSync(file,text);
}
