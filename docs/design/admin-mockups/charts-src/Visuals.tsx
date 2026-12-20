import { motion, AnimatePresence } from 'motion/react'
import { reduce } from './UI'
import React, { useLayoutEffect, useRef, useState } from 'react'
import { metrics, scale, stats, tickText, today, trackingStart, type Metric } from './data'
import type { Panel } from './main'
import { Figure, Swap } from './UI'

function slider({index,current,select}:Panel, label:string, value:string) {
  const count=current.length
  const point=(e:React.PointerEvent<HTMLDivElement>)=>{
    const b=e.currentTarget.getBoundingClientRect()
    select(Math.floor((e.clientX-b.left)*count/b.width))
  }
  return {role:'slider',tabIndex:0,'aria-label':label,'aria-valuetext':value,
    'aria-valuemin':1,'aria-valuemax':count,'aria-valuenow':index+1,
    onPointerMove:point,onPointerDown:point,
    onKeyDown(e:React.KeyboardEvent) {
      const target:Record<string,number>={ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1,Home:0,End:count-1}
      if(target[e.key]!==undefined){e.preventDefault();select(target[e.key])}
    }}
}

// Stable date keys keep the same bar across overlapping date ranges.
// A signed path keeps the first two vertices on the baseline even when the
// end crosses zero. Motion retargets the live path on an interrupted tween.
function column(center:number,width:number,base:number,end:number){
  const l=center-width/2, r=center+width/2
  const curve=Math.min(3,width*.16,Math.abs(end-base)/2)
  const corner=end+Math.sign(base-end)*curve
  return 'M'+l+' '+base+' L'+r+' '+base+' L'+r+' '+corner+
    ' Q'+r+' '+end+' '+(r-curve)+' '+end+' L'+(l+curve)+' '+end+
    ' Q'+l+' '+end+' '+l+' '+corner+' Z'
}
function useTravel(){
  const reduced=reduce()
  return {duration:reduced?0:.39,ease:[.23,.82,.27,1] as const}
}
export function Plot(p:Panel & {spoken:string}) {
  const {current,previous,compare,metric,index,c}=p
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(700)
  const travel=useTravel()
  const [ready,setReady]=useState(false)
  useLayoutEffect(()=>{
    const el=ref.current!
    resize(el.clientWidth)
    const obs=new ResizeObserver(()=>resize(el.clientWidth))
    obs.observe(el)
    const frame=requestAnimationFrame(()=>setReady(true))
    return ()=>{obs.disconnect();cancelAnimationFrame(frame)}
  },[])
  const tween=ready?travel:{duration:0}
  const {ticks,y}=scale(metric,current,previous,compare)
  const height=188
  const zero=y(0)*height/100
  const count=current.length, slot=width/count
  const size=Math.min(49,slot*(compare?.32:.56))
  const space=compare?(size+Math.min(5,slot*.11))/2:0
  const dates=Math.min(count,Math.max(2,Math.floor(width/65)))
  const labels=new Set(Array.from({length:dates},(_,i)=>Math.round(i*(count-1)/Math.max(1,dates-1))))
  function bar(value:number|null, i:number, prior:boolean) {
    const x=slot*(i+.5)+(prior?space:-space)
    const top=y(value??0)*height/100
    const color=prior?'var(--compare)':(value??0)<0?'var(--negative)':'var(--accent)'
    const id=current[i].day+(prior?'prev':'now')
    const delay=tween.duration?Math.min(i*.006,.06):0
    if(value==null||value===0) {
      const r=Math.max(1.4,Math.min(4,size*.46))
      const mark=value==null?'M'+(x-r)+' '+(zero-r)+' l'+2*r+' '+2*r+' M'+(x+r)+' '+(zero-r)+' l'+(-2*r)+' '+2*r:
        'M'+(x-r)+' '+zero+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0'
      return <motion.path key={id+(value==null?'missing':'zero')} initial={{opacity:0}} animate={{d:mark,opacity:1}}
        exit={{opacity:0}} transition={tween} d={mark} stroke={value==null?'var(--warning)':color}
        strokeWidth={r<2?1:1.7} fill={value==null?'none':'var(--surface)'}/>
    }
    const flat=column(x,size,zero,zero)
    return <motion.path key={id} data-day={current[i].day} className={prior?'prior':'present'}
      initial={{d:flat,opacity:0}} animate={{d:column(x,size,zero,top),opacity:1}}
      variants={{leave:(baseline:number)=>({d:column(x,size,baseline,baseline),opacity:0,transition:{duration:tween.duration*.8}})}}
      exit="leave"
      transition={{...tween,delay}}
      fill={!prior&&current[i].day===today?'url(#partial)':color} stroke={prior?color:'none'}
      strokeWidth={Math.min(1,size*.35)} fillOpacity={prior?.22:1}/>
  }
  const highlight=column((index+.5)*slot,Math.min(140,Math.max(2,slot-2)),height+8,-8)
  return <div ref={ref} id="plot" aria-describedby="help" {...slider(p,c.labels[metric],p.spoken)}>
    <svg aria-hidden width="100%" height="100%" overflow="visible">
      <defs>
        <pattern id="partial" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--accent)"/><rect width="2" height="6" fill="var(--surface)" opacity=".66"/>
        </pattern>
      </defs>
      <motion.path className="highlight" initial={false} animate={{d:highlight}} transition={tween} fill="var(--accent-soft)"/>
      <AnimatePresence initial={false}>
        {ticks.map(n=>{
          const id=Math.round(n/(ticks[0]-ticks[1]))
          const offset=y(n)*height/100
          return <motion.g key={id} className={n===0?'baseline':'gridline'}
            initial={{opacity:0,y:zero}} animate={{opacity:1,y:offset}} exit={{opacity:0,y:zero}} transition={tween}>
            <line x2={width} stroke={n===0?'var(--compare)':'var(--grid)'}/>
            <AnimatePresence initial={false}>
              <motion.text key={n} x={-8} y={4} textAnchor="end" initial={{opacity:0}} animate={{opacity:1}}
                exit={{opacity:0}} transition={{duration:tween.duration*.55}}>{tickText(n,metric)}</motion.text>
            </AnimatePresence>
          </motion.g>
        })}
      </AnimatePresence>
      <AnimatePresence initial={false} custom={zero}>
        {current.map((d,i)=>bar(d[metric],i,false))}
        {compare && previous.map((d,i)=>bar(d[metric],i,true))}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {current.map((d,i)=>labels.has(i) && <motion.text key={d.day} initial={{opacity:0}}
          animate={{opacity:1,attrX:Math.max(19,Math.min(width-19,slot*(i+.5)))}} exit={{opacity:0}}
          transition={tween} y={height+26} textAnchor="middle" className={i===index?'emphasis':''}>{c.date(d.day)}</motion.text>)}
      </AnimatePresence>
    </svg>
  </div>
}

function Spark({panel:p,k}:{panel:Panel;k:Metric}) {
  const {current,previous,compare,index}=p
  const travel=useTravel()
  const {y}=scale(k,current,previous,compare)
  const x=(j:number)=>current.length===1?'50%':(2+96*j/(current.length-1))+'%'
  const h=(v:number|null)=>6+y(v??0)*.4
  const end=current.at(-1)![k]
  // Mini vertices correspond by ordinal, even for two disjoint periods.
  // Do not draw an edge if either of its daily costs is missing.
  return <svg aria-hidden>
    <motion.line x2="100%" initial={false} animate={{y1:h(0),y2:h(0)}} transition={travel} stroke="var(--compare)"/>
    <AnimatePresence initial={false}>
      {current.map((row,j)=>{
        const n=row[k], prev=current[j-1]?.[k]
        if(prev==null||n==null)return null
        return <motion.line key={j} initial={{opacity:0,x1:x(j-1),x2:x(j),y1:h(0),y2:h(0)}}
          animate={{opacity:1,x1:x(j-1),x2:x(j),y1:h(prev),y2:h(n)}} exit={{opacity:0,y1:h(0),y2:h(0)}}
          transition={travel} stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"/>
      })}
    </AnimatePresence>
    <AnimatePresence initial={false}>
      {current.map((row,j)=>{
        const n=row[k]
        return n==null?<motion.text key={j+'gap'} initial={{opacity:0}}
          animate={{attrX:x(j),attrY:h(null)+4,opacity:1}} exit={{opacity:0}} transition={travel}
          textAnchor="middle" fill="var(--warning)">×</motion.text>:
          <motion.circle key={j} initial={{opacity:0,cx:x(j),cy:h(0)}} animate={{cx:x(j),cy:h(n),opacity:1}}
            exit={{opacity:0,cy:h(0)}} transition={travel} r="2" fill={n<0?'var(--negative)':'var(--accent)'}/>
      })}
    </AnimatePresence>
    <motion.circle initial={false} animate={{cx:x(current.length-1),cy:h(end),opacity:end==null?0:1}} transition={travel}
      r="4" fill={(end??0)<0?'var(--negative)':'var(--accent)'}/>
    <motion.circle className="ring" initial={false} animate={{cx:x(index),cy:h(current[index][k])}} transition={travel}
      r="6" stroke="var(--text)" strokeWidth="1.6" fill="none"/>
  </svg>
}

export function Minis(p:Panel){
  const {c,current,index,compare,previous}=p
  const {t,date,amount,tracking,dayName}=c
  const currentDay=current[index], last=current.at(-1)!.day
  const titles={revenue:t('Revenue collected','Mapato yaliyokusanywa'),profit:c.labels.profit,orders:t('Orders placed','Maagizo yaliyowekwa'),tracking:t('Website tracking','Ufuatiliaji wa tovuti')}
  const count=current.filter(d=>d.day>=trackingStart).length
  const travel=useTravel()
  return <section className="minis" id="minis" aria-label="KPI">
    {([...metrics,'tracking'] as const).map(k=>{
      const web=k==='tracking'
      const value=web?tracking(currentDay.day):amount(currentDay[k],k)
      const total=web?(count?t(count+' of '+current.length+' days','Siku '+count+' kati ya '+current.length):t('Not tracked yet','Bado haijafuatiliwa')):amount(stats(current,k).total,k)
      const context=web?t('Tracking began ','Ilianza ')+date(trackingStart)+' · 04:45 EAT':
        !compare?c.basis[k]:(k==='profit'?t('Known costs · ','Gharama zilizopo · '):'')+t('Previous ','Awali ')+amount(stats(previous,k).total,k)
      return <article className="card mini" key={k} data-mini={k}>
        <h3>{titles[k]}</h3><strong><Figure text={total}/></strong><p className="sub"><Figure text={context}/></p>
        <div className={'spark '+(web?'coverage':'')} {...slider(p,titles[k],dayName(currentDay.day)+' '+value)}>
          {web?<div className="cells">
            <AnimatePresence initial={false}>
              {current.map((d,i)=><motion.i key={d.day} className={d.day>=trackingStart?'tracked':''}
                initial={{opacity:0}} animate={{opacity:1,x:i/current.length*100+'%',scaleX:1/current.length}}
                exit={{opacity:0}} transition={travel}/>)}
            </AnimatePresence>
            <motion.b className="cell-ring" initial={false} animate={{x:index/current.length*100+'%',scaleX:1/current.length}} transition={travel}/>
          </div>:<Spark panel={p} k={k}/>}
        </div>
        <div className="between dates"><Swap text={date(current[0].day)}/><Swap text={current.length===1?'':(last===today?c.partial()+' · ':'')+date(last)}/></div>
        <div className="reading between"><Swap text={dayName(currentDay.day)}/><Figure text={value}/></div>
        <p className="sr">{current.map(d=>dayName(d.day)+' · '+(web?tracking(d.day):amount(d[k],k))).join('. ')}</p>
      </article>
    })}
  </section>
}
