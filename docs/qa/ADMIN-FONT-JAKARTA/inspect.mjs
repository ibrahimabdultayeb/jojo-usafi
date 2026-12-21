// Runs inside Chromium. Record structural identifiers only, never order or login text.
export function inspect() {
  const all = (s, root=document) => [...root.querySelectorAll(s)];
  const clipped = new WeakMap();
  function hidden(el) {
    if(!el) return false;
    if(!clipped.has(el)) {
      const style=getComputedStyle(el);
      clipped.set(el,style.clipPath==="inset(50%)" || style.clip!=="auto" || hidden(el.parentElement));
    }
    return clipped.get(el);
  }
  const visible = el => !hidden(el) && el.checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
    !el.closest('.sr-only,.kit-sr,[inert],.rubber-segment__thumb,.kit-counter__strip,script,style,noscript') &&
    el.getBoundingClientRect().width > 1;
  const id = el => (el.tagName+"."+String(el.getAttribute("class")||"").split(" ").slice(0,2).join(".")).replace(/__[A-Za-z0-9_-]{5,}__/g,".");
  const issue = new Set(), weights = new Set(), families = new Set(), wrapped = new Set();
  // The raw DOM rect of a row scrolled outside a list can intersect the next
  // card. Only compare painted areas, still checking the entire list for overflow.
  const limits=new WeakMap();
  function clip(el) {
    if(!el || el===document.body) return {top:-Infinity,bottom:Infinity,left:-Infinity,right:Infinity};
    if(!limits.has(el)) {
      const p=clip(el.parentElement), s=getComputedStyle(el);
      if(s.overflowX==="visible" && s.overflowY==="visible") limits.set(el,p);
      else {
        const b=el.getBoundingClientRect();
        limits.set(el,{
          left:s.overflowX==="visible"?p.left:Math.max(b.left,p.left),
          right:s.overflowX==="visible"?p.right:Math.min(b.right,p.right),
          top:s.overflowY==="visible"?p.top:Math.max(b.top,p.top),
          bottom:s.overflowY==="visible"?p.bottom:Math.min(b.bottom,p.bottom),
        });
      }
    }
    return limits.get(el);
  }
  const rects = [];
  let boxes=0, digits=0, segments=0, maxEdge=0;
  for (const el of all("body *")) {
    const texts = [...el.childNodes].filter(n=>n.nodeType===3 && n.textContent.trim());
    if (!texts.length || !visible(el)) continue;
    const tag=id(el), style=getComputedStyle(el);
    if (style.clipPath==="inset(50%)" || style.clip!=="auto") continue;
    families.add(style.fontFamily.split(",")[0]);
    weights.add(style.fontWeight);
    boxes++;
    if(texts.some(t=>/\d/.test(t.textContent))) {
      digits++;
      if(!style.fontVariantNumeric.includes("tabular-nums")) issue.add("digits "+tag);
    }
    if(el.clientWidth>1 && el.scrollWidth>el.clientWidth) {
      // The collapsed profile's absolutely positioned chevron overhangs the avatar.
      // Check its initials directly instead of treating the icon as text.
      const range=document.createRange();
      const bounds=el.getBoundingClientRect();
      if(!el.matches("button.admin-avatar") || texts.some(node=>{
        range.selectNodeContents(node);
        const r=range.getBoundingClientRect();
        return r.left<bounds.left || r.right>bounds.right;
      })) issue.add("width "+tag+" +"+(el.scrollWidth-el.clientWidth));
    }
    if(el.clientHeight>1 && el.scrollHeight>el.clientHeight+1 && /hidden|clip/.test(style.overflowY))
      issue.add("height "+tag+" +"+(el.scrollHeight-el.clientHeight));
    const control=el.closest('button,.admin-badge,.admin-nav-count,[role=button],.admin-link-button,[class*="badge" i]');
    for (const node of texts) {
      const range=document.createRange();
      range.selectNodeContents(node);
      const lines=[...range.getClientRects()].filter(r=>r.width>1 && r.height>2);
      if(control && lines.length>1 && lines.at(-1).top>lines[0].top+3) wrapped.add(id(control)+" "+tag);
      for(const r of lines) {
        if(el.closest(".kit-counter__digit")) continue;
        const area=el.closest('.admin-sidebar,.admin-bottom-nav,.admin-mobile-header,.admin-desktop-header,main,[role=dialog]') || document.body;
        const c=clip(el);
        const left=Math.max(c.left,r.left),right=Math.min(c.right,r.right);
        const top=Math.max(c.top,r.top),bottom=Math.min(c.bottom,r.bottom);
        if(right>left+1 && bottom>top+2) rects.push({el,r:{left,right,top,bottom,height:r.height},area,tag});
      }
    }
  }
  rects.sort((a,b)=>a.r.top-b.r.top);
  for (const [i,a] of rects.entries()) {
    for(let j=i+1;j<rects.length && rects[j].r.top<a.r.bottom-2;j++){
      const b=rects[j];
      if(a.el===b.el || a.area!==b.area) continue;
      const dx=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left);
      const dy=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
      if(dx>2 && dy>Math.min(a.r.height,b.r.height)*.32) issue.add("overlap "+a.tag+" / "+b.tag);
    }
  }
  for(const active of all('.rubber-segment__item[aria-checked=true]').filter(visible)) {
    const thumb=active.parentElement.querySelector(".rubber-segment__thumb");
    const t=thumb.getBoundingClientRect(), a=active.getBoundingClientRect();
    const clip=getComputedStyle(thumb).clipPath;
    const [top,right=top,,left=right]=clip.split("round")[0].match(/[\d.]+/g)?.map(Number)??[];
    const delta=Math.max(Math.abs(t.left+left-a.left),Math.abs(t.right-right-a.right));
    if(!Number.isFinite(delta) || delta>=1) issue.add("pill "+clip+" error "+delta);
    else maxEdge=Math.max(maxEdge,delta);
    segments++;
  }
  for(const el of all(".kit-counter__digit").filter(visible)){
    const strip=el.querySelector(".kit-counter__strip");
    if(strip && Math.abs(strip.getBoundingClientRect().height/10-el.getBoundingClientRect().height)>=.5) issue.add("digit height");
  }
  if(document.documentElement.scrollWidth>innerWidth) issue.add("page width");
  const sidebar=all(".admin-sidebar nav a,.admin-sidebar nav .admin-branch-head").filter(el=>el.offsetHeight);
  return {boxes,digits,segments,maxEdge,rows:sidebar.map(el=>el.offsetHeight).join(","),
    weights:[...weights].sort().join(","),families:[...families].join(","),wrapped:[...wrapped],issues:[...issue]};
}
