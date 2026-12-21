import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { WebsiteContent } from "@/lib/admin/settings";
import * as websiteDraft from "@/lib/admin/website-draft";
import { fill, getDictionary } from "@/lib/i18n";

type ToggleProps = { label: string; hint: string; checked: boolean };
function toggles(overrides: Partial<WebsiteContent> = {}) {
  const captured: ToggleProps[] = [];
  const base = JSON.parse(readFileSync("docs/qa/UI-03/fixtures/settings-rows.json", "utf8")).baseRow;
  const content = { ...Object.fromEntries(Object.entries(base).map(([key,value]) => [key.replace(/_([a-z])/g, (_,c:string) => c.toUpperCase()), value])), ...overrides };
  const Container = ({ children }: { children?: React.ReactNode }) => React.createElement("div",null,children);
  const modules: Record<string, unknown> = {
    react: React,
    "next/navigation": { useRouter: () => ({ refresh: () => {} }) },
    "../AdminState": { AdminNotice: Container },
    // Motion pieces render their children (or nothing) here; motion is covered by the G2 strips.
    "../motion/Appear": { Appear: Container },
    "@/components/ui/AnimatedList": { AnimatedList: Container },
    "../motion/Toast": { useAdminToast: () => ({ toast: () => () => {}, copy: {} }) },
    "../settings/motion-parts": { NoticeSlot: () => null, Flash: Container,
      useFlash: () => [new Set(), () => {}], useG2Copy: () => ({ draftSaved: "Draft Saved" }) },
    "@/components/admin/kit/AdminIcon": { AdminIcon: () => null },
    "@/lib/admin/permissions": { can: () => true },
    "@/lib/admin/website-actions": {
      saveWebsiteDraftAction: () => { throw new Error("No writes permitted in render test"); },
      publishWebsiteAction: () => { throw new Error("No writes permitted in render test"); },
      discardWebsiteDraftAction: () => { throw new Error("No writes permitted in render test"); },
    },
    "@/lib/admin/website-draft": websiteDraft,
    "@/components/admin/ui": { Badge: Container, Button: Container, Sheet: Container, Card: Container, Field: Container, SaveState: () => null, SectionTitle: Container,
      Toggle: (props: ToggleProps) => { captured.push(props); return null; }, inputClass: "" },
    // ADMIN-I18N: the screen reads the admin's language; English here, as before.
    "@/components/admin/AdminLocale": { useAdminCopy: () => getDictionary("en") },
    "@/lib/i18n": { fill },
  };
  const code=ts.transpileModule(readFileSync("src/components/admin/website/WebsiteSettings.tsx","utf8"),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:false}}).outputText;
  const exports: { WebsiteSettings?: React.ComponentType<Record<string,unknown>> } = {};
  new Function("require","exports","React",code)((id:string)=>{
    if(!(id in modules))throw new Error("Unexpected dependency: "+id);
    return modules[id];
  },exports,React);
  renderToStaticMarkup(React.createElement(exports.WebsiteSettings!,{content,role:"owner"}));
  return captured;
}
it("shows only the two bands and six real sections in page order",()=>{
 expect(toggles().map(t=>t.label)).toEqual(["Show the strip","Show the promotion band","Brand logos","Shop by need","Featured products and Surfex video","How ordering works","Closing band"]);
});
it("binds each section switch to the matching stored field",()=>{
 const keys=["showBrands","showCategories","showFeatured","showHowItWorks","showDeliveryBanner"] as const;
 for(const [index,key] of keys.entries()){
  const controls=toggles({[key]:false}).slice(2);
  expect(controls.map(t=>t.checked)).toEqual(keys.map((_,i)=>i!==index));
 }
});
it("describes the hand-picked shelf independently of product flags",()=>{
 expect(toggles()[4].hint).toBe("The shelf of six hand-picked products and the Surfex video below it. These products are chosen in the website design, not by the Featured or Best seller switches on a product.");
});
it.each([
 {promoBannerVisible:false,promoBannerEn:"TEST",expected:"Hidden."},
 {promoBannerVisible:true,promoBannerEn:null,promoBannerSw:null,expected:"Switched on, but nothing appears until a promotion is written below."},
 {promoBannerVisible:true,promoBannerEn:"  ",promoBannerSw:" ",expected:"Switched on, but nothing appears until a promotion is written below."},
 {promoBannerVisible:true,promoBannerEn:"TEST",expected:"Customers see it just below the top of the homepage."},
 {promoBannerVisible:true,promoBannerSw:"JARIBIO",expected:"Customers see it just below the top of the homepage."},
])("promotion hint matches visibility and text: $expected",({expected,...content})=>{
 expect(toggles(content)[1].hint).toBe(expected);
});
