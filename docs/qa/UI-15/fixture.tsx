import { useState } from "react";
import { createRoot } from "react-dom/client";
import { LocaleProvider } from "../../../src/lib/i18n/client";
import { Spinner } from "../../../src/components/ui/Spinner";
import { SubmitButton } from "../../../src/components/ui/SubmitButton";
import { AdminLoadingState } from "../../../src/components/admin/AdminState";
import { Button } from "../../../src/components/admin/ui";
import { FilterTabs } from "../../../src/components/ui/FilterTabs";
import GlideSelect from "../../../src/components/ui/GlideSelect";
import "../../../src/app/globals.css";
import "../../../src/app/(admin)/admin/admin.css";
const query=new URLSearchParams(location.search);
const locale=query.get("locale")==="sw"?"sw":"en";
function Fixture(){
 const [busy,setBusy]=useState(query.has("busy"));
 const [result,setResult]=useState("");
 async function action(){ setBusy(true); try { await new Promise(resolve=>window.setTimeout(resolve,1000)); setResult("Completed fixture only"); } finally {setBusy(false);} }
 if(query.has("workspace")) return <LocaleProvider locale={locale}><div className="admin-workspace" data-sidebar-collapsed={query.has("collapsed")}>
 <aside className="admin-sidebar">Isolated navigation</aside><div className="admin-main-column"><header className="admin-desktop-header">Isolated fixture</header><header className="admin-mobile-header">Isolated fixture</header><main className="admin-content"><div className="admin-route-content"><AdminLoadingState label={locale==="sw"?"Inapakia…":"Loading…"} /></div></main></div></div></LocaleProvider>;
 return <LocaleProvider locale={locale}><div style={{padding:32,maxWidth:1100,margin:"auto"}}>
 <h1>UI-15 isolated component fixture — no database / no authentication</h1>
 <p>Real components; synthetic pending states. Before uses source at dbebb94.</p>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:32,marginTop:32}}>
 <section><h2>Inline / icon action</h2><Spinner /><Spinner size="medium" /></section>
 <section><h2>Submit label and progress</h2><form action={action}><SubmitButton className="admin-auth-submit">Submit fixture</SubmitButton></form><p role="status">{result}</p></section>
 <section><h2>Admin button / sync / save</h2><Button busy={busy} onClick={action}>Save fixture</Button></section>
 <section><h2>Sort</h2><GlideSelect ariaLabel="Fixture sort" value="one" onChange={()=>void action()} busy={busy} options={[{value:"one",label:"Featured"},{value:"two",label:"Price"}]}/></section>
 <section><h2>Filters</h2><FilterTabs label="Fixture filters" value="one" busy={busy} onChange={()=>void action()} items={[{value:"one",label:"All"},{value:"two",label:"Kitchen"}]}/></section>
 <section style={{height:260,position:"relative"}}><h2>Admin workspace</h2><div style={{position:"relative",height:210,overflow:"hidden"}}><div className="admin-workspace" style={{minHeight:0,height:"100%"}}><AdminLoadingState label="Loading fixture" /></div></div></section>
 </div></div></LocaleProvider>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
