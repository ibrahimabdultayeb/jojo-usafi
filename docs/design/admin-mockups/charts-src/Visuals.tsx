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

export function Plot(p:Panel & {spoken:string}) {
  const {current,previous,compare,metric,index,c}=p
  const ref=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(700)
  useLayoutEffect(()=>{
    const el=ref.current!
    resize(el.clientWidth)
    const obs=new ResizeObserver(()=>resize(el.clientWidth))
    obs.observe(el)
    return ()=>obs.disconnect()
  },[])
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
    const fill=prior?'var(--compare)':(value??0)<0?'var(--negative)':'var(--accent)'
    return <g key={current[i].day+(prior?'prev':'now')} className={prior?'prior':'present'}>
      {value==null ? <text x={x} y={zero+4} textAnchor="middle" fill="var(--warning)">×</text>
        :value===0 ? <circle cx={x} cy={zero} r={Math.min(4,size/2)} stroke={fill} fill="var(--surface)" strokeWidth="1.6"/>
        :<rect x={x-size/2} y={Math.min(zero,top)} width={size} height={Math.abs(top-zero)}
          rx={Math.min(3,size*.15)} fill={current[i].day===today&&!prior?'url(#partial)':fill}
          stroke={prior?fill:'none'} fillOpacity={prior?.22:1}/>}
    </g>
  }
  return <div ref={ref} id="plot" aria-describedby="help" {...slider(p,c.labels[metric],p.spoken)}>
    <svg aria-hidden width="100%" height="100%" overflow="visible">
      <defs>
        <pattern id="partial" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--accent)"/><rect width="2" height="6" fill="var(--surface)" opacity=".66"/>
        </pattern>
      </defs>
      <rect className="highlight" x={index*slot+1} y={-8} width={slot-2} height={height+16} rx={6} fill="var(--accent-soft)"/>
      {ticks.map((n,j)=><g key={j} transform={'translate(0 '+y(n)*height/100+')'}>
        <line x2={width} stroke={n===0?'var(--compare)':'var(--grid)'}/>
        <text x={-8} y={4} textAnchor="end">{tickText(n,metric)}</text>
      </g>)}
      {current.map((d,i)=>bar(d[metric],i,false))}
      {compare && previous.map((d,i)=>bar(d[metric],i,true))}
      {current.map((d,i)=>labels.has(i) && <text key={d.day} x={Math.max(19,Math.min(width-19,slot*(i+.5)))} y={height+26}
        textAnchor="middle" className={i===index?'emphasis':''}>{c.date(d.day)}</text>)}
    </svg>
  </div>
}

function Spark({panel:p,k}:{panel:Panel;k:Metric}) {
  const {current,previous,compare,index}=p
  const {y}=scale(k,current,previous,compare)
  const x=(j:number)=>current.length===1?50:2+96*j/(current.length-1)
  const h=(v:number|null)=>6+y(v??0)*.4
  return <svg aria-hidden>
    <line x2="100%" y1={h(0)} y2={h(0)} stroke="var(--compare)"/>
    {current.map((row,j)=>{
      const n=row[k], prev=current[j-1]?.[k]
      return <g key={row.day}>
        {prev!=null&&n!=null&&<line x1={x(j-1)+'%'} y1={h(prev)} x2={x(j)+'%'} y2={h(n)} stroke="var(--accent)" strokeWidth="2"/>}
        {n==null?<text x={x(j)+'%'} y={h(n)+4} textAnchor="middle" fill="var(--warning)">×</text>:
          <circle cx={x(j)+'%'} cy={h(n)} r={j===current.length-1?4:2} fill={n<0?'var(--negative)':'var(--accent)'}/>}
      </g>
    })}
    <circle className="ring" cx={x(index)+'%'} cy={h(current[index][k])} r="6" stroke="var(--text)" strokeWidth="1.6" fill="none"/>
  </svg>
}

export function Minis(p:Panel){
  const {c,current,index,compare,previous}=p
  const {t,date,amount,tracking,dayName}=c
  const currentDay=current[index], last=current.at(-1)!.day
  const titles={revenue:t('Revenue collected','Mapato yaliyokusanywa'),profit:c.labels.profit,orders:t('Orders placed','Maagizo yaliyowekwa'),tracking:t('Website tracking','Ufuatiliaji wa tovuti')}
  const count=current.filter(d=>d.day>=trackingStart).length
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
          {web?current.map((d,i)=><i key={d.day} className={(d.day>=trackingStart?'tracked ':'')+(i===index?'picked':'')}/>):<Spark panel={p} k={k}/>}
        </div>
        <div className="between dates"><Swap text={date(current[0].day)}/><Swap text={current.length===1?'':(last===today?c.partial()+' · ':'')+date(last)}/></div>
        <div className="reading between"><Swap text={dayName(currentDay.day)}/><Figure text={value}/></div>
        <p className="sr">{current.map(d=>dayName(d.day)+' · '+(web?tracking(d.day):amount(d[k],k))).join('. ')}</p>
      </article>
    })}
  </section>
}
