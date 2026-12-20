import React, { useState } from 'react'
import { products, sellerRows, type Copy, type Day, type Ranking } from './data'
import { motion, AnimatePresence } from 'motion/react'
import { fadePage, reduce, Figure, Segment, Swap } from './UI'

type Props = { c:Copy; current:Day[] }
function Rail({share,tone=''}:{share:number;tone?:string}){
  return <span className="rail" aria-hidden><motion.i className={tone} initial={{scaleX:reduce()?share:0}} animate={{scaleX:share}}
    transition={{duration:reduce()?0:.4,ease:[.23,.82,.27,1]}}/></span>
}
export function Pipeline({c,current}:Props) {
  const {t}=c
  const minutes=t('min','dk')
  const sum=(key:'completed'|'failed'|'cancelled'|'orders')=>current.reduce((n,row)=>n+row[key],0)
  type Stage=[string,number,string,string?]
  const queue:Stage[]=[
    [t('New','Mapya'),5,'≈38 '+minutes],
    [t('Confirmed','Yamethibitishwa'),2,'≈16 '+minutes],
    [t('Preparing','Yanaandaliwa'),14,'≈30 '+minutes],
    [t('Out for delivery','Yanasafirishwa'),3,t('≈1.2 h','≈saa 1.2')]
  ]
  const outcomes:Stage[]=[
    [t('Completed','Yamekamilika'),sum('completed'),'','good'],
    [t('Delivery failed','Yameshindikana'),sum('failed'),'','bad'],
    [t('Cancelled','Yameghairiwa'),sum('cancelled'),'','neutral']
  ]
  function stages(label:string,rows:Stage[],live=false){
    const total=rows.reduce((n,row)=>n+row[1],0)
    return <>
      <div className="between block-label"><b>{label} · <Figure text={String(total)}/></b>
        <span>{live?t('Median time','Muda wa kati'):t('Share','Sehemu')}</span></div>
      <ul className="stages">{rows.map(([name,n,time,tone],i)=>{
        const ratio=total?n/total:0
        return <li key={i} className="stage"><span>{name}</span><b><Figure text={String(n)}/></b>
          <small><Figure text={live?(sum('orders')?time:'—'):total?Number((100*ratio).toFixed(1))+'%':'—'}/></small>
          <Rail share={ratio} tone={tone}/>
        </li>
      })}</ul>
    </>
  }
  return <section className="card" id="pipeline" aria-labelledby="pipelineTitle">
    <div className="heading"><h2 id="pipelineTitle">{t('Order pipeline','Hatua za maagizo')}</h2>
      <p className="sub">{t('Each bar shows a share of its group.','Kila upau unaonyesha sehemu ya kundi lake.')}</p></div>
    <div id="stages">{stages(t('Right now','Hivi sasa'),queue,true)}{stages(t('Finished in period','Katika kipindi hiki'),outcomes)}</div>
  </section>
}

function Identity({product:[sku,name]}:{product:string[]}) {
  return <span className="identity">{name}<small>{sku}</small></span>
}
const stock=[[1,6,1],[3,22,5],[5,14,6],[6,0,0]]
export function Operations({c,current}:Props){
  const {t,amount}=c
  const [by,rank]=useState<Ranking>('units')
  const rows=sellerRows(current)
  const total=rows.reduce((n,r)=>n+(r[by]??0),0)
  const shareable=total>0 && !rows.some(r=>(r[by]??0)<0)
  const names={units:t('Units','Idadi'),revenue:t('Revenue','Mapato'),profit:t('Profit','Faida')}
  const basis=by==='units'?t('Share of all units sold','Sehemu ya idadi yote iliyouzwa'):
    by==='revenue'?t('Share of completed product sales','Sehemu ya mauzo yaliyokamilika'):
      t('Share of gross profit with known costs','Sehemu ya faida yenye gharama zinazojulikana')
  rows.sort((a,b)=>(b[by]??-Infinity)-(a[by]??-Infinity))
  return <div className="pair">
    <section className="card" id="sellers" aria-labelledby="sellerTitle">
      <div className="heading between">
        <div><h2 id="sellerTitle">{t('Best sellers','Bidhaa zinazouzwa zaidi')}</h2><p className="sub"><Swap text={c.period(current)}/></p></div>
        <Segment id="ranking" name={t('Rank by','Panga kwa')} items={Object.entries(names).map(([id,label])=>({id,label}))} value={by} choose={id=>{if(id!==by){fadePage();rank(id as Ranking)}}}/>
      </div>
      <p id="sellerBasis" className="sub" role="status"><Swap text={!rows.length?t('No completed sales in this period.','Hakuna mauzo katika kipindi hiki.'):shareable?basis:
        t('Shares unavailable for losses or unknown totals.','Asilimia hazipatikani kwa hasara au jumla isiyojulikana.')}/></p>
      <ol id="products"><AnimatePresence initial={false} mode="popLayout">{rows.slice(0,5).map((row,j)=>{
        const n=row[by], share=shareable&&n!=null?n/total:null
        return <motion.li layout="position" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduce()?0:.38,ease:[.23,.82,.27,1]}} key={row.product[0]} data-sku={row.product[0]}>
          <span className="rank"><Figure text={String(j+1)}/></span><Identity product={row.product}/>
          <span className={'number '+((n??0)<0?'negative':'')}>
            <Figure text={amount(n,by)+(by==='units'?t(' units',' vipande'):'')}/>
            <small><Figure text={share==null?'—':Number((share*100).toFixed(1))+'%'}/></small>
          </span><Rail share={share??0}/>
        </motion.li>
      })}</AnimatePresence></ol>
    </section>
    <section className="card" id="inventory" aria-labelledby="stockTitle">
      <div className="heading"><h2 id="stockTitle">{t('Stock watch','Bidhaa zinazokaribia kuisha')}</h2>
        <p className="sub">{t('Estimated cover at the last 30 days’ sales pace','Makadirio kulingana na mauzo ya siku 30 zilizopita')}</p></div>
      <div className="between sub" id="stockScale"><span>{t('0 days','Siku 0')}</span><span>{t('7 days of cover','Akiba ya siku 7')}</span></div>
      <ul id="stock">{stock.map(([index,available,days])=>
        <li key={index}><Identity product={products[index]}/><span className={'number '+(days?'warn':'negative')}>
          <Figure text={days?t('≈'+days+(days===1?' day':' days'),'≈siku '+days):t('Out of stock','Zimeisha')}/>
          <small><Figure text={t(available+' left','Zilizopo '+available)}/></small></span>
          <Rail share={days/7} tone="low"/>
        </li>)}</ul>
    </section>
  </div>
}
