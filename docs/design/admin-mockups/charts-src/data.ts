export const metrics = ['revenue','profit','orders'] as const
export type Metric = typeof metrics[number]
export type Ranking = 'units'|'revenue'|'profit'
export type Range = [number,number] // Start included, end excluded, in shop days.
export type Preset = keyof typeof periods
export type Day = ReturnType<typeof sample>
export const periods = { today:[49,50], week:[43,50], thirty:[20,50], month:[30,50], last:[0,30] } satisfies Record<string,Range>
export const clamp = (v:number,lo:number,hi:number) => Math.min(hi,Math.max(lo,v))

// Fixed, offline examples in shop calendar days. UTC is used only for date arithmetic.
export const today = '2026-12-20';
export const trackingStart = '2026-12-19';
const dayMs = 86400000;
const shift = (day:string,n:number) => new Date(Date.parse(day) + n*dayMs).toISOString().slice(0,10);
const span = (a:string,b:string) => 1 + (Date.parse(b)-Date.parse(a))/dayMs;
type Values = [number, number|null, number, number, number, number]
const recent:Values[] = [
  // Revenue, gross profit, placed, completed, failed, cancelled.
  [1450000,292000,9,4,0,0],[680000,154000,6,2,0,0],[820000,0,4,0,1,0],
  [1150000,308000,8,4,0,1],[550000,-43000,4,2,0,0],[1220000,391000,8,6,0,0],[797200,197000,6,3,0,0],
  [650000,134000,6,2,0,0],[1060000,235000,8,4,0,0],[360000,null,0,1,0,1],
  [1390000,345000,10,5,0,0],[480000,-72000,4,2,1,0],[1784200,516000,12,5,0,0],[301930,66000,5,1,0,0]
];
function sample(day:string) {
  const n = span('2026-09-01',day);
  const seed = (k:number) => ((n*k + n*n*17) % 97);
  const quiet = n%11 === 0;
  const older:Values = quiet ? [0,0,0,0,0,0] : [
    (320 + seed(37)*13)*1000, n%13 === 0 ? null : (seed(43)*5-48)*1000,
    2+seed(9)%11, 1+seed(26)%5, Number(n%8===0), Number(n%9===0)
  ];
  const [revenue,profit,orders,completed,failed,cancelled] = recent[recent.length-span(day,today)] ?? older;
  return {day,revenue,profit,orders,completed,failed,cancelled};
}

const history = Array.from({length:100},(_,i)=>sample(shift(today,i-99)))
export const days = history.slice(50)
export function series([a,b]:Range) {
  const current=days.slice(a,b)
  const previous=history.slice(50+a-(b-a),50+a)
  return {current,previous}
}
export const initialDay = ([a,b]:Range) => Math.max(a,b-(b===50 ? 2 : 1))
export const isMoney = (key:string) => key!=='orders' && key!=='units'
const num = new Intl.NumberFormat('en-TZ')
const sign = (n:number) => n<0?'−':n>0?'+':''
export function words(sw:boolean) {
  const t = (en:string,ki:string)=> sw?ki:en
  const labels = {
    revenue:t('Revenue','Mapato'), profit:t('Gross profit','Faida ghafi'), orders:t('Orders','Maagizo'),
    today:t('Today','Leo'), week:t('7 days','Siku 7'), thirty:t('30 days','Siku 30'), month:t('This month','Mwezi huu'),
    last:t('Last month','Mwezi uliopita'), custom:t('Custom','Maalum')
  };
  const basis = {
    revenue:t('Collected by payment date · TSh','Kwa tarehe ya malipo · TSh'),
    profit:t('Completed sales with known costs · TSh','Mauzo yaliyokamilika yenye gharama zinazojulikana · TSh'),
    orders:t('By placement date, excluding cancellations','Kwa tarehe ya agizo, bila yaliyoghairiwa')
  };

  const noCost = () => t('Cost unknown','Gharama haijulikani');
  function amount(n:number|null,key:Metric|Ranking,signed=false) {
    if (n==null) return noCost();
    return (signed || n<0 ? sign(n) : '') + (isMoney(key) ? 'TSh ' : '') + num.format(Math.abs(n));
  }
  function change(a:number|null,b:number|null,key:Metric) {
    if (a==null || b==null) return {text:t('Unavailable','Haipatikani'),tone:'',pct:''};
    const diff = a-b;
    const pct = b===0 ? '' : sign(diff)+Number((Math.abs(diff/b)*100).toFixed(1))+'%';
    return {text:amount(diff,key,true),tone:diff===0?'':diff>0?'positive':'negative',pct};
  }
  const short = new Intl.DateTimeFormat(t('en-GB','sw-TZ'),{day:'numeric',month:'short',timeZone:'UTC'})
  const full = new Intl.DateTimeFormat(t('en-GB','sw-TZ'),{day:'numeric',month:'short',weekday:'short',timeZone:'UTC'})
  const long = new Intl.DateTimeFormat(t('en-GB','sw-TZ'),{dateStyle:'long',timeZone:'UTC'})
  const date = (day:string, weekday=false) => (weekday ? full : short).format(new Date(day))
  function period(rows:Day[]) {
    const a=rows[0].day, b=rows.at(-1)!.day;
    return (a===b?'':(a.slice(0,7)===b.slice(0,7) ? Number(a.slice(-2)) : date(a))+'–')+date(b)+' '+b.slice(0,4);
  }
  const partial = () => t('Today so far','Leo hadi sasa');
  const dayName = (day:string) => day===today ? date(day)+' · '+partial() : date(day,true);
  function tracking(day:string) {
    if(day<trackingStart) return t('Not tracked yet','Bado haijafuatiliwa');
    if(day===trackingStart) return t('From 04:45 EAT','Kuanzia 04:45 EAT');
    return day===today?t('Until 12:08 EAT','Hadi 12:08 EAT'):t('Tracked','Imefuatiliwa');
  }
  return {t,labels,basis,noCost,amount,change,date,period,partial,dayName,tracking,long:(d:string)=>long.format(new Date(d))}
}
export type Copy = ReturnType<typeof words>
export function stats(rows:Day[],key:Metric) {
  let sum=0, best=null, gap=false;
  for (const row of rows) {
    if (row[key]==null) { gap=true; continue; }
    sum+=row[key];
    if (row[key]===0 && !(key==='profit' && row.completed)) continue;
    if (!best || row[key]>best[key]!) best=row;
  }
  return {total:gap && !best ? null:sum,best,gap};
}
// A common signed, zero-inclusive scale for the two periods and their mini.
export function scale(key:Metric,current:Day[],previous:Day[],compare:boolean) {
  const values = [...current,...(compare?previous:[])].map(d=>d[key]).filter((x):x is number => x!=null);
  const low = Math.min(0,...values), high = Math.max(0,...values);
  const rough = Math.max(1,(high-low)/4);
  const mag = 10**Math.floor(Math.log10(rough));
  const step = [1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=rough && Number.isInteger(x)) ?? 10*mag;
  const bottom = Math.floor(low/step)*step, top = high===low ? 4 : Math.ceil(high/step)*step;
  const ticks = [];
  for (let tick=top;tick>=bottom;tick-=step) ticks.push(tick);
  return {ticks,y:(n:number)=>100*(top-n)/(top-bottom)};
}
export function tickText(n:number,key:Metric) {
  if (!isMoney(key)) return String(n);
  const v=Math.abs(n);
  return (n<0?'−':'')+(v>=1e6?v/1e6+'M':v>=1e3?v/1e3+'K':v);
}

export const products=[
  ['EP01-A02','Multix Multipurpose Detergent Lemon Fresh 5L'],
  ['EP20-A09','Zaptic Antiseptic 250ML'],
  ['EP01-C06','Multix Multipurpose Detergent Orange Fresh 750ML'],
  ['EP09-H02','Softi Handwash Oud 5L'],
  ['EP14-A04','Zero Stain Acidic Tile & Grout Cleaner 1L'],
  ['EP01-B06','Multix Multipurpose Detergent Lime Fresh 750ML'],
  ['EP08-A02','Oxy Bleach Colors 5L']
];
export function sellerRows(current:Day[]) {
  const rows=products.map(product=>({product,units:0,revenue:0,profit:null as number|null}));
  const units=[46,38,31,22,19,12,8];
  const sales=[30,13,17,21,8,6,5], profit=[25,19,27,13,9,5,2];
  for (const d of current) {
    if (!d.completed) continue;
    const n=span('2026-09-01',d.day);
    // Split only the sample's completed sales across the example catalogue.
    const distribute=(total:number,weights:number[])=>{
      const sum=weights.reduce((a,b)=>a+b,0);
      let part=0;
      return weights.map(w=>{
        const before=Math.round(total*part/sum);
        part+=w;
        return Math.round(total*part/sum)-before;
      });
    };
    const revenueTotal=Math.max(280000*d.completed,(d.profit??0)*2);
    const revenues=distribute(revenueTotal,sales);
    const profits=d.profit==null ? null:distribute(d.profit,profit);
    rows.forEach((row,j)=>{
      const completedBefore=[0,2,6,7,12,14,19][span('2026-12-14',d.day)-1];
      const volume=completedBefore==null ? 1+(n*(7-j))%9 :
        Math.round(units[j]*(completedBefore+d.completed)/20)-Math.round(units[j]*completedBefore/20);
      row.units+=Math.max(1,volume);
      row.revenue+=revenues[j];
      if (profits) row.profit=(row.profit??0)+profits[j];
    });
  }
  return rows.filter(r=>r.units);
}
