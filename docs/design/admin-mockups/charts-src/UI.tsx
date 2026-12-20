import React from 'react'

export function Figure({text}:{text:string}) {return <>{text}</>}
export function Swap({text}:{text:string}) {return <>{text}</>}

type Options = { id:string; name:string; value:string; items:{id:string;label:React.ReactNode}[]; choose:(v:string)=>void }
export function Segment({id,name,value,items,choose}:Options) {
  return <div className="group" id={id} role="group" aria-label={name}>
    {items.map(item=><button key={item.id} data-item={item.id} aria-pressed={value===item.id} onClick={()=>choose(item.id)}>{item.label}</button>)}
  </div>
}
