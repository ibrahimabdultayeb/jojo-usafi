// Adapted from React Bits Trim Range by David Haz. See THIRD_PARTY_NOTICES.md.
// The source's time interval becomes a half-open interval of Tanzania shop days.
import React, { useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { clamp, days, periods, type Copy, type Day, type Range, type Preset } from './data'
import { Segment, Swap } from './UI'
import './trim.css'

const total=days.length
const pct=(day:number)=>day/total*100+'%'
const position=(day:number)=>day/total*100+'cqw'
const max=Math.max(...days.map(d=>d.revenue))
const ticks=[0,7,14,21,30,37,43,49]
type Part=0|1|'range'
type Drag={id:number; part:Part; x:number; width:number; initial:Range; last:Range}
type Props={
  c:Copy; value:Range; preset:Preset|'custom'; compare:boolean; previous:Day[]
  change:(range:Range,preset?:Preset|'custom')=>void
}
function shift([lo,hi]:Range,part:Part,delta:number):Range {
  const snap=Math.round(delta)
  if(part===0) return [clamp(lo+snap,0,hi-1),hi]
  if(part===1) return [lo,clamp(hi+snap,lo+1,total)]
  const offset=clamp(snap,-lo,total-hi)
  return [lo+offset,hi+offset]
}
export function TrimRange({c,value,preset,change,previous,compare}:Props) {
  const [start,finish]=value, length=finish-start
  const {t,long,date}=c
  const first=days[start].day,last=days[finish-1].day
  const dates=date(first)+(length>1?' – '+date(last):'')+' 2026'
  const duration=t(length+(length===1?' day':' days'),'Siku '+length)
  const [active,setActive]=useState<Part|null>(null)
  const drag=useRef<Drag|null>(null)
  const startButton=useRef<HTMLButtonElement>(null)
  const reduced=useReducedMotion()
  const transition={duration:reduced?0:active!=null?.095:.4,ease:[.22,.85,.27,1] as const}

  function apply(next:Range,old:Range) {
    if(next[0]!==old[0]||next[1]!==old[1])change(next)
  }
  function down(e:PointerEvent<HTMLDivElement>){
    if (!e.isPrimary || e.button!==0 || drag.current) return
    const box=e.currentTarget.getBoundingClientRect()
    const where=(e.clientX-box.left)/box.width*total
    const handle=(e.target as Element).closest<HTMLElement>('[data-trim]')
    const part:Part=handle?.dataset.trim==='start'?0:handle?.dataset.trim==='end'?1:
      handle || (where>=start && where<=finish)?'range':where<start?0:1
    e.currentTarget.setPointerCapture(e.pointerId)
    const next=handle||part==='range'?value:shift(value,part,where-value[part])
    drag.current={id:e.pointerId,part,x:e.clientX,width:box.width,initial:next,last:next}
    setActive(part)
    apply(next,value)
  }
  function move(e:PointerEvent<HTMLDivElement>){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    const next=shift(d.initial,d.part,(e.clientX-d.x)/d.width*total)
    apply(next,d.last)
    d.last=next
  }
  function release(e:PointerEvent<HTMLDivElement>){
    if(drag.current?.id!==e.pointerId)return
    if(e.type==='pointerup')move(e)
    drag.current=null
    setActive(null)
  }
  function key(e:KeyboardEvent,part:Part){
    const step=e.shiftKey?7:1
    const delta:Record<string,number>={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,Home:-total,End:total}
    if(delta[e.key]===undefined)return
    e.preventDefault()
    apply(shift(value,part,delta[e.key]),value)
  }
  function choose(id:string){
    if(id==='custom') {
      change(value,'custom')
      startButton.current?.focus()
    } else change(periods[id as Preset],id as Preset)
  }
  const instruction=t('Drag either end or move the selection','Buruta ukingo au sogeza kipindi')
  return <section className="range-band" aria-label={t('Date range','Kipindi')}>
    <div className="between interval">
      <strong><Swap text={dates+' · '+duration}/></strong>
      <small aria-hidden={!compare}><Swap text={t('vs ','dhidi ya ')+c.period(previous)}/></small>
    </div>
    <Segment id="ranges" name={t('Date presets','Vipindi')} value={preset}
      items={[...Object.keys(periods),'custom'].map(id=>({id,label:c.labels[id as Props['preset']]}))} choose={choose}/>
    <div className="timeline" role="group" aria-label={t('Daily revenue history','Historia ya mapato ya kila siku')}>
      <div className="ruler" aria-hidden>
        {ticks.map(i=><span key={i} className={[0,14,30,49].includes(i)?'major':''} style={{left:pct(i+.5)}}>{date(days[i].day)}</span>)}
      </div>
      <span id="trimInfo" className="sr">{instruction}. {t('Arrow keys move one day. Shift and an arrow move seven.','Tumia mishale kusogeza siku moja, au Shift na mshale kwa siku saba.')}</span>
      <div id="trim" onPointerDown={down} onPointerMove={move} onPointerUp={release}
        onPointerCancel={release} onLostPointerCapture={release}>
        <motion.div aria-hidden className="selection" initial={false} animate={{x:pct(start),scaleX:length/total}} transition={transition}/>
        <div className="samples" aria-hidden>
          {days.map((d,i)=><i key={d.day} style={{height:d.revenue/max*100+'%'}}>
            <motion.b initial={false} animate={{opacity:i>=start&&i<finish?1:0}} transition={{duration:reduced?0:.18}}/>
          </i>)}
        </div>
        {([0,1] as const).map(i=>
          <motion.div className="boundary" key={i} initial={false} animate={{x:position(i?finish:start)}} transition={transition}>
            <button type="button" ref={i?undefined:startButton} role="slider" data-trim={i?'end':'start'}
              aria-label={i?t('End date','Tarehe ya mwisho'):t('Start date','Tarehe ya kwanza')}
              aria-describedby="trimInfo" aria-valuemin={i?start+1:1} aria-valuemax={i?total:finish}
              aria-valuenow={i?finish:start+1} aria-valuetext={long(i?last:first)} onKeyDown={e=>key(e,i)}>
              <motion.span initial={false} animate={{scaleX:!reduced&&(active===i||active==='range')?1.14:1}} transition={{duration:.15}}>
                <svg viewBox="0 0 12 24" aria-hidden><path d="M4 5v14M8 5v14"/></svg>
              </motion.span>
            </button>
          </motion.div>)}
        <motion.div className="boundary" initial={false} animate={{x:position((start+finish)/2)}} transition={transition}>
          <button type="button" role="slider" data-trim="range" aria-label={t('Move selected dates','Sogeza kipindi')}
            aria-describedby="trimInfo" aria-valuemin={1} aria-valuemax={total-length+1} aria-valuenow={start+1}
            aria-valuetext={long(first)+' – '+long(last)} onKeyDown={e=>key(e,'range')}>
            <svg viewBox="0 0 24 12" aria-hidden><path d="M2 6h20M6 2 2 6l4 4m12-8 4 4-4 4"/></svg>
          </button>
        </motion.div>
      </div>
    </div>
    <div className="range-help between"><span>{t('Daily revenue','Mapato ya kila siku')}</span><span>{instruction}</span></div>
  </section>
}
