import React, { useLayoutEffect, useRef } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { Counter } from '../../../../src/components/admin/kit/Counter'

// Keep a single outgoing paint for instant geometry changes in reduced mode.
// A local snapshot avoids a second interactive React tree or losing keyboard focus.
export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let lastPaint = -Infinity
export function fadePage(force=false) {
  if(!force&&!reduce())return
  const now=performance.now()
  if (now-lastPaint<28) return
  lastPaint=now
  const root=document.getElementById('root')!
  const old=root.cloneNode(true) as HTMLElement
  old.removeAttribute('id')
  old.inert=true
  old.setAttribute('aria-hidden','true')
  old.className='outgoing'
  old.dataset.theme=document.documentElement.dataset.theme
  old.style.top=-scrollY+'px'
  old.style.width=root.clientWidth+'px'
  document.body.appendChild(old)
  const fade=old.animate([{opacity:1},{opacity:0}],{duration:120,easing:'linear'})
  fade.onfinish=fade.oncancel=()=>old.remove()
}

// Retain just the outgoing label while a new one fades in, without affecting sizing.
export function Swap({text}:{text:string}){
  const el=useRef<HTMLSpanElement>(null)
  useLayoutEffect(()=>{
    const node=el.current!
    const last=node.textContent
    if(last===text)return
    const outgoing=node.previousElementSibling
    if(outgoing?.classList.contains('before'))outgoing.remove()
    node.textContent=text
    if(reduce())return
    if(!last) {
      node.animate([{opacity:0},{opacity:1}],{duration:115})
      return
    }
    const ghost=node.cloneNode(false) as HTMLElement
    ghost.textContent=last
    ghost.setAttribute('aria-hidden','true')
    ghost.className='before'
    node.before(ghost)
    const fade=ghost.animate([{opacity:1},{opacity:0}],{duration:85})
    fade.onfinish=fade.oncancel=()=>ghost.remove()
    node.animate([{opacity:0},{opacity:1}],{duration:115})
  },[text])
  return <span className="swap"><span ref={el}/></span>
}

export function Figure({text}:{text:string}) {
  // Keep odometers mounted for each numeric part, including "2 of 7 days".
  const parts=text.split(/([0-9]+(?:[.,][0-9]+)*)/)
  return <span className="figure">{parts.map((part,i)=>i%2
    ? <Counter key={i} value={Number(part.replaceAll(',',''))} format={()=>part}/>
    : <Swap key={i} text={part}/>)}</span>
}

type Options = { id:string; name:string; value:string; items:{id:string;label:React.ReactNode}[]; choose:(v:string)=>void }

// Adapted from src/components/ui/RubberSegment.tsx. Retain its independent
// leading and trailing edges, use a transform instead of clipping a duplicate
// label set, and measure both axes so a phone can use a second row.
export function Segment({id,name,value,items,choose}:Options) {
  const group=useRef<HTMLDivElement>(null)
  const left=useMotionValue(0), right=useMotionValue(0), top=useMotionValue(0)
  const scaleX=useTransform(()=>Math.max(.01,(right.get()-left.get())/100))
  const first=useRef(true)
  const reduced=useReducedMotion()
  useLayoutEffect(()=>{
    const base=group.current!
    const active=base.querySelector<HTMLElement>('[aria-pressed=true]')!
    function measure(){
      const l=active.offsetLeft,r=l+active.offsetWidth,y=active.offsetTop
      if(reduced||first.current) {
        left.jump(l); right.jump(r); top.jump(y)
        first.current=false
        return
      }
      const forward=l>=left.get()
      const travel={type:'spring' as const,duration:.34,bounce:0}
      animate(left,l,{...travel,duration:forward?.38:.29})
      animate(right,r,{...travel,duration:forward?.29:.38})
      animate(top,y,travel)
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(base)
    observer.observe(active)
    return ()=>observer.disconnect()
  },[left,right,top,value,reduced])
  function key(e:React.KeyboardEvent,i:number){
    const j=({ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:items.length-1} as Record<string,number>)[e.key]
    if(j===undefined)return
    e.preventDefault()
    const target=(j+items.length)%items.length
    group.current!.querySelectorAll('button')[target].focus()
    choose(items[target].id)
  }
  return <div ref={group} className="group" id={id} role="group" aria-label={name}>
    <motion.i className="rubber" style={{x:left,y:top,scaleX,originX:0}} aria-hidden/>
    {items.map((item,i)=><button key={item.id} data-item={item.id} aria-pressed={value===item.id}
      tabIndex={value===item.id?0:-1} onKeyDown={e=>key(e,i)} onClick={()=>choose(item.id)}>{item.label}</button>)}
  </div>
}
