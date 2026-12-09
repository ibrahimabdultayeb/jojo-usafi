import React, { useCallback, useState } from "react";
import type { CartItem } from "../../../src/lib/cart";
import type { CheckoutState, PlacedOrderSummary } from "../../../src/lib/commerce/state";
import { emptyCheckoutState } from "../../../src/lib/commerce/state";
import type { CartLine, Quote } from "../../../src/lib/commerce/checkout";

declare global {
  interface Window {
    ui07: { mode:string; quote:string; calls:Record<string,string>[]; uuidCount:number; replayed:boolean[]; quoteCalls:string[] };
  }
}
window.ui07 = {mode:"success",quote:"ok",calls:[],uuidCount:0,replayed:[],quoteCalls:[]};
const uuid = crypto.randomUUID.bind(crypto);
crypto.randomUUID = () => {window.ui07.uuidCount++;return uuid() as `${string}-${string}-${string}-${string}-${string}`;};
function read(key:string, fallback:string) {try{return sessionStorage.getItem(key)??fallback;}catch{return fallback;}}
export function useCart() {
  const [empty,setEmpty]=useState(read("mock.empty","no")==="yes");
  const clear=useCallback(()=>{sessionStorage.setItem("mock.cleared","yes");setEmpty(true);},[]);
  const items = empty ? [] : [{product:{sku:"FIXTURE-ONLY",name:"Today's fixture product",family:"Today's fixture product",packSize:"1L"},quantity:2,lineTotal:99999}] as unknown as CartItem[];
  return {items,count:empty?0:2,hydrated:true,clear};
}
export function useShowroomMotion() {return {reduced:true};}
export function useWhatsAppLink() {return null;}
export default function GlideSelect(props:{id?:string;name?:string;ariaLabel:string;value:string;onChange:(value:string)=>void;disabled?:boolean;required?:boolean;options:{value:string;label:string}[]}) {
  return <select id={props.id} name={props.name} aria-label={props.ariaLabel} value={props.value} onChange={event=>props.onChange(event.target.value)} disabled={props.disabled} required={props.required}>
    {props.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
  </select>;
}
export async function quoteAction(lines:CartLine[], zoneSlug:string|null):Promise<Quote> {
  window.ui07.quoteCalls.push(window.ui07.quote);
  if(window.ui07.quote==="fail") throw Error("Mock quote unavailable");
  const available=window.ui07.quote==="zero"?0:20;
  return {ok:available>0,items:lines.map(line=>({product_id:"fixture",sku:line.sku,product_name:"Today's fixture product",variant:null,pack_size:"1L",brand_name:"Fixture",quantity:line.quantity,unit_price:99999,line_total:99999,available,orderable:true,in_stock:available>0})),
    subtotal_tzs:99999,discount_tzs:0,delivery_fee_tzs:0,total_tzs:99999,zone:zoneSlug?{id:"fixture",slug:zoneSlug,name:"Today's zone",fee_tzs:0,free_delivery:true}:null,
    problems:[],quoted_at:"fixture"};
}
export async function placeOrderAction(_previous:CheckoutState,data:FormData):Promise<CheckoutState> {
  const payload=Object.fromEntries([...data.entries()].map(([key,value])=>[key,String(value)]));
  const saved=JSON.parse(sessionStorage.getItem("jojo.checkout-attempt.v1")??"null");
  if(!saved || saved.key!==payload.attemptKey || JSON.stringify(saved.intent.cart)!==payload.cart) throw Error("Not persisted before dispatch");
  window.ui07.calls.push(payload);
  const history=JSON.parse(read("mock.history","[]")) as Record<string,string>[];
  history.push(payload);sessionStorage.setItem("mock.history",JSON.stringify(history));
  const code=window.ui07.mode==="validation"?"VALIDATION_ERROR":window.ui07.mode==="rejected"?"CHECKOUT_REJECTED":window.ui07.mode==="conflict"?"ATTEMPT_CONFLICT":window.ui07.mode==="invalid"?"ATTEMPT_KEY_INVALID":null;
  if(code) return {...emptyCheckoutState,attemptKey:code==="ATTEMPT_KEY_INVALID"?null:payload.attemptKey,code,error:"Mock "+code};
  const orders=JSON.parse(read("mock.orders","{}")) as Record<string,PlacedOrderSummary>;
  const replayed=Boolean(orders[payload.attemptKey]);
  const placed=orders[payload.attemptKey]??{
    orderNumber:"FIXTURE-ORDER-"+(Object.keys(orders).length+1),subtotalTzs:12000,deliveryFeeTzs:345,totalTzs:12345,
    zoneName:"Saved fixture zone",address:payload.address,paymentPreference:payload.paymentPreference,
    items:[{sku:"FIXTURE-ONLY",name:"Saved fixture product",packSize:"1L",quantity:2,lineTotal:12000}],
  };
  orders[payload.attemptKey]=placed;sessionStorage.setItem("mock.orders",JSON.stringify(orders));
  if(window.ui07.mode==="hold") return new Promise(()=>{});
  if(window.ui07.mode==="lost") throw Error("Mock response lost after commit");
  window.ui07.replayed.push(replayed);
  return {...emptyCheckoutState,attemptKey:payload.attemptKey,replayed,placed};
}
