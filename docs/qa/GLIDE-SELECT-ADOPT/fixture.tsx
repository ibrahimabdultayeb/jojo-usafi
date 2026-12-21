// Isolated local component exercise. No application session or database.
import {useState} from "react";
import {createRoot} from "react-dom/client";
import GlideSelect from "@/components/ui/GlideSelect";

const options=Array.from({length:40},(_,n)=>({
  value:String(n),label:"Item "+n,disabled:n===1,tag:"Tag "+n,
}));

function Example({size}:{size:"sm"|"md"|"lg"}) {
  const [value,setValue]=useState("0");
  return <GlideSelect options={options} size={size} ariaLabel={size} radius={16} menuWidth={240}
    align={size==="lg"?"right":"left"} rememberPosition={size!=="sm"} showTags={size!=="md"}
    value={value} onChange={setValue}/>;
}
function Demo(){
  return <>
    <Example size="sm"/><Example size="md"/><Example size="lg"/>
    <GlideSelect ariaLabel="Busy" value="0" options={options} busy onChange={()=>{}}/>
    <GlideSelect ariaLabel="Disabled" value="0" options={options} disabled onChange={()=>{}}/>
  </>;
}
createRoot(document.getElementById("app")!).render(<Demo/>);
