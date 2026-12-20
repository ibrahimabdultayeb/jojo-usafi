import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {Button,Sheet,Toggle,SaveState} from '@/components/admin/ui'
import {AdminToastProvider,useAdminToast} from '@/components/admin/motion/Toast'
import {CountTo} from '@/components/admin/motion/CountTo'
import {AnimatedList} from '@/components/ui/AnimatedList'
import {ChartBar,ChartLine} from '@/components/admin/motion/ChartDraw'
function Fixture(){
 const [state,s]=useState('idle'),[open,o]=useState(false),[range,r]=useState(false),[remove,d]=useState(false),[busy,b]=useState(false)
 const {toast}=useAdminToast()
 window.act=(key)=>flushSync(()=>{
 if(key==='notify')toast({message:'Settings Saved'})
 else if(key==='error')toast({message:'Failed',error:true,retry:()=>window.retried=true})
 else if(key==='sheet')o(true)
 else if(key==='lock')b(!busy)
 else if(key==='range')r(true)
 else if(key==='remove')d(true)
 else s(key)
 })
 return <div style={{width:320,margin:'24px auto'}}>
 <Button onClick={()=>window.clicks=(window.clicks||0)+1} state={state} full>Save Changes</Button>
 <div style={{fontSize:26,margin:'12px 0'}}>TSh <CountTo value={range?186400:73400}/></div>
 <AnimatedList exit reorder setKey={String(range)} items={range?['Paid','Ready']:['Pending','New']} getKey={x=>x}>{x=><div className="item">{x}</div>}</AnimatedList>
 <div style={{height:16}}/>
 <AnimatedList exit reorder items={remove?['Stock','Delivery']:['Stock','Price','Delivery']} getKey={x=>x}>{x=><div className="item">{x}</div>}</AnimatedList>
 <Toggle checked={range} onChange={r} label="Available"/>
 <SaveState state={range?'saved':'saving'}/>
 <table><AnimatedList exit reorder as="tbody" items={remove?['A','C']:['A','B','C']} getKey={x=>x}>{x=><td>{x}</td>}</AnimatedList></table>
 <svg width="160" height="40"><ChartBar x={0} y={5} width={10} height={30} fill="white"/><ChartLine d="M20 25 L90 5 L150 20" fill="none" stroke="white"/></svg>
 <Sheet open={open} busy={busy} onClose={()=>o(false)} title="Edit Details"><input placeholder="Product"/><Button>Save</Button></Sheet>
 </div>
}
createRoot(document.querySelector('#root')).render(<AdminToastProvider><Fixture/></AdminToastProvider>)