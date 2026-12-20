import { AnimatePresence, motion } from 'motion/react'
import { TrimRange } from './TrimRange'
import React, { useLayoutEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { clamp, initialDay, metrics, periods, series, stats, today, words, type Copy, type Day, type Metric, type Preset, type Range } from './data'
import { Plot, Minis } from './Visuals'
import { Operations, Pipeline } from './Operations'
import { fadePage, reduce, Figure, Segment, Swap } from './UI'
import './charts.css'
import './motion.css'

export interface Panel {
  c: Copy
  current: Day[]
  previous: Day[]
  compare: boolean
  metric: Metric
  index: number
  select: (i:number)=>void
}
const sun = <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>
const moon = <path d="M21 14A9.4 9.4 0 0 1 10 3 9.4 9.4 0 1 0 21 14Z"/>

function App(){
  const [sw,language]=useState(false)
  const [theme,palette]=useState('light')
  const [metric,measure]=useState<Metric>('revenue')
  const [compare,toggle]=useState(true)
  const [preset,choose]=useState<Preset|'custom'>('week')
  const [range,setRange]=useState<Range>(periods.week)
  const [cursor,inspect]=useState(initialDay(periods.week))
  const c=useMemo(()=>words(sw),[sw])
  const {t,labels}=c
  const {current,previous}=useMemo(()=>series(range),[range])
  useLayoutEffect(()=>{
    document.documentElement.lang=sw?'sw':'en'
    document.documentElement.dataset.theme=theme
  },[theme,sw])
  function changeRange(next:Range,name:Preset|'custom'='custom'){
    fadePage()
    setRange(next)
    choose(name)
    inspect(initialDay(next))
  }
  const index=cursor-range[0]
  const select=(i:number)=>{
    const next=clamp(range[0]+i,range[0],range[1]-1)
    if(next!==cursor){fadePage();inspect(next)}
  }
  const panel={c,current,previous,compare,metric,index,select}
  return <>
    <header><div className="wrap between">
      <div className="brand row">
        <svg className="logo" aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M4 19v-6M12 19V4M20 19V9"/></svg>
        Jojo Usafi <h1>{t('Overview','Muhtasari')}</h1>
      </div>
      <div className="settings row">
        <p id="stamp">{t('Sample data','Data ya majaribio')} · {c.date(today)} 2026 · 12:08 EAT</p>
        <button id="lang" aria-label={t('Switch to Kiswahili','Badilisha hadi Kiingereza')} onClick={()=>{fadePage(true);language(!sw)}}>{sw?'EN':'SW'}</button>
        <Segment id="palette" name={t('Theme','Mandhari')} value={theme} choose={v=>{if(v!==theme){fadePage(true);palette(v)}}}
          items={['light','dark'].map((id,i)=>({id,label:<><svg className="icon" aria-hidden viewBox="0 0 24 24">{i?moon:sun}</svg><span>{i?t('Dark','Giza'):t('Light','Angavu')}</span></>}))}/>
      </div>
    </div></header>
    <main className="wrap">
      <div className="primary">
        <section className="card" id="daily" aria-labelledby="dailyTitle">
          <div className="between heading">
            <h2 id="dailyTitle">{t('Daily trend','Mwenendo wa kila siku')}</h2>
            <button id="compare" role="switch" aria-checked={compare} onClick={()=>{fadePage();toggle(!compare)}}>
              <i aria-hidden/>{t('Compare','Linganisha')}
            </button>
          </div>
          <TrimRange c={c} value={range} preset={preset} change={changeRange} previous={previous} compare={compare}/>
          <div className="between metricRow">
            <Segment id="metrics" name={t('Metric','Kipimo')} value={metric}
              items={metrics.map(id=>({id,label:labels[id]}))} choose={id=>{if(id!==metric){fadePage();measure(id as Metric)}}}/>
            <small id="basis"><Swap text={c.basis[metric]}/></small>
          </div>
          <Trend {...panel}/>
        </section>
        <Pipeline c={c} current={current}/>
      </div>
      <Minis {...panel}/>
      <Operations c={c} current={current}/>
    </main>
  </>
}

function Trend(p:Panel){
  const {c,current,previous,compare,metric:k,index,select}=p
  const {t,amount,dayName,labels,date}=c
  const row=current[index], prior=previous[index], a=row[k], b=prior[k]
  const first=stats(current,k), before=stats(previous,k)
  const diff=c.change(a,b,k)
  const names=[t('Current','Sasa'),t('Previous period','Kipindi kilichopita'),t('Change','Badiliko'),t('Website tracking','Ufuatiliaji wa tovuti')]
  const values=[...current,...(compare?previous:[])].map(d=>d[k])
  const spoken=[labels[k],dayName(row.day),amount(a,k),...(compare?[names[1],dayName(prior.day),amount(b,k),names[2],diff.text,diff.pct]:[]),names[3],c.tracking(row.day)].join(', ')
  const field=(label:React.ReactNode,value:React.ReactNode,tone='',show=true)=>
    <div className={'datum '+(!show?'off':'')} aria-hidden={!show}><dt>{typeof label==='string'?<Swap text={label}/>:label}</dt><dd className={tone}>{value}</dd></div>
  const marker=(type:string)=><i className={'mark '+type} aria-hidden/>
  return <>
    <div id="legend" className="row">
      <AnimatePresence initial={false} mode="popLayout">
        {([
          ['',names[0],true],['prior',names[1],compare],['partial',c.partial(),current.at(-1)?.day===today],
          ['loss',t('Loss','Hasara'),current.some(d=>(d[k]??0)<0)],['zero',t('Zero','Sifuri'),values.includes(0)],
          ['missing',c.noCost(),values.includes(null)]
        ] as const).map(([type,label,show])=>show&&<motion.span key={type} className="key" layout="position"
          initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduce()?0:.22}}>
          {marker(type)}{label}
        </motion.span>)}
      </AnimatePresence>
    </div>
    <dl id="readout" data-compare={compare}>
      {field(<>{marker(a==null?'missing':a===0?'zero':a<0?'loss':row.day===today?'partial':'')}<Swap text={dayName(row.day)}/></>,<Figure text={amount(a,k)}/>,a!=null&&a<0?'negative':'')}
      {field(<>{marker('prior')}<Swap text={dayName(prior.day)}/></>,<Figure text={amount(b,k)}/>,'',compare)}
      {field(names[2],<><Figure text={diff.text}/> <small><Figure text={diff.pct}/></small></>,diff.tone,compare)}
    </dl>
    <Plot {...p} spoken={spoken}/>
    <div className="sr" role="status" aria-atomic="true">{spoken}</div>
    <div className="between chart-tools">
      <span id="help">{t('Hover, tap or use arrows','Gusa au tumia mishale')}</span>
      <div id="stepper" className="row">
        {[-1,0,1].map(step=>step?<button key={step} onClick={()=>select(index+step)}
          id={step===1?'next':'back'} disabled={!current[index+step]}
          aria-label={step===1?t('Next day','Siku inayofuata'):t('Previous day','Siku iliyotangulia')}>
          <svg aria-hidden className="icon" viewBox="0 0 24 24"><path d={step===1?'m9 6 6 6-6 6':'m15 6-6 6 6 6'}/></svg>
        </button>:<span key="position" id="position"><Figure text={index+1+' / '+current.length}/></span>)}
      </div>
    </div>
    <dl id="summary" data-compare={compare}>
      {field(first.gap?t('Known profit','Faida inayojulikana'):t('Period total','Jumla'),<Figure text={amount(first.total,k)}/>)}
      {field(before.gap?t('Previous · known','Awali · inayojulikana'):names[1],<Figure text={amount(before.total,k)}/>,'',compare)}
      {field(<Swap text={t('Best day','Siku bora')+(first.best?' · '+date(first.best.day):'')}/>,<Figure text={first.best?amount(first.best[k],k):'—'}/>)}
    </dl>
    <p className="sub" id="note"><Swap text={first.gap || (compare && before.gap)?t('Unknown costs are excluded from profit totals.','Jumla ya faida haijumuishi mauzo yenye gharama zisizojulikana.'):
      !first.best?t('No activity in this period.','Hakuna shughuli katika kipindi hiki.'):''}/></p>
    <div className="below-chart">
      <p className="sub" id="coverageNote"><Swap text={[names[3],date(row.day),c.tracking(row.day)].join(' · ')}/></p>
      <details id="data"><summary>{t('Daily data table','Jedwali la kila siku')}</summary>
        <table id="values"><caption className="sr">{labels[k]} · {c.period(current)}</caption>
          <thead><tr>{names.map((name,j)=>(compare||!j||j===3)&&<th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody key={[k,compare,current[0].day,current.length].join('-')}>{current.map((d,i)=>{
            const old=previous[i], change=c.change(d[k],old[k],k)
            return <tr key={d.day} className={i===index?'selected':''}>
              <th scope="row" data-label={names[0]}>{dayName(d.day)}<small>{amount(d[k],k)}</small></th>
              {compare&&<><td data-label={names[1]}>{date(old.day,true)}<small>{amount(old[k],k)}</small></td>
                <td data-label={names[2]} className={change.tone}>{change.text}<small>{change.pct}</small></td></>}
              <td data-label={names[3]}>{c.tracking(d.day)}</td>
            </tr>
          })}</tbody>
        </table>
      </details>
    </div>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
