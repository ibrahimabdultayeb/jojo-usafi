// The extra run modifies only responses delivered to its own test context.
// These literal seams are specific to Next 15.5.25 and the 8ca5a194 production build.
import assert from "node:assert/strict";

function inject(source, edits) {
  for (const [needle, replace] of edits) {
    assert.equal(source.split(needle).length, 2, "Wrong build for " + needle);
    source = source.replace(needle, replace);
  }
  return source;
}

export async function trace(ctx, arm) {
  await ctx.addInitScript(() => {
    window.lt = (...args) => console.log("LT " + JSON.stringify([Date.now(),...args]));
    let overlay = false;
    new MutationObserver(() => {
      const next = !!document.querySelector(".workspace-loader-overlay");
      if (next !== overlay) window.lt("overlay",overlay = next);
    }).observe(document, {subtree:true,childList:true});
    document.addEventListener("click", e => window.lt("earlyAdd", !!window.jojoPendingAdds,
      !!e.target.closest?.("button[data-pending-add][aria-busy=true]"), !!history.state?.jojoPanel), true);
  });
  await ctx.route(/\/_next\/static\/chunks\/(2619|7822)-[a-f0-9]+\.js$/, async route => {
    assert(["http://127.0.0.1:3402","http://127.0.0.1:34104"].includes(new URL(route.request().url()).origin));
    const response = await route.fetch({maxRedirects:0});
    let body = await response.text();
    if (body.includes("dispatchNavigateAction)(")) {
      body = inject(body, [
        ['onClick(e){M||', 'onClick(e){window.lt("React.onClick",D,e.defaultPrevented,e.nativeEvent.which,!!U);M||'],
        ['if(e.preventDefault(),i){let e=!1;', 'if(e.preventDefault(),window.lt("Next.onNavigate?",!!i),i){let e=!1;'],
        ['if(i({preventDefault:()=>{e=!0}}),e)return', 'if(i({preventDefault:()=>{e=!0}}),window.lt("onNavigate.prevented",e),e)return'],
        ['(0,d.dispatchNavigateAction)(r||t,', 'window.lt("dispatchNavigateAction",r||t);(0,d.dispatchNavigateAction)(r||t,'],
      ]);
    } else {
      body = inject(body, [
        ['onNavigate:()=>{l=d}', 'onNavigate:()=>{window.lt("ShopReturnLink");l=d}'],
        ['if(l&&t)return l(n,!0),()=>l(n,!1)', 'if(l&&t)return window.lt("pending",true),l(n,!0),()=>{window.lt("pending",false);l(n,!1)}'],
        ['g=null!=(t=d.prefetch)?t:!!w&&null;', 'g=null!=(t=d.prefetch)?t:' + (arm==="cold" ? "false" : "!!w&&null") + ';if(f==="/checkout")window.lt("prefetch",g,w,!!c);'],
        ['function v(e){var t;return(!!l||!!o&&!!u())', 'function v(e){var t;window.lt("deferPanelNavigation",!!l||!!o&&!!u());return(!!l||!!o&&!!u())'],
        ['(d.replace?v.replace:v.push)(f,{scroll:d.scroll})', 'window.lt("panel-resume",f);(d.replace?v.replace:v.push)(f,{scroll:d.scroll})'],
      ]);
    }
    await route.fulfill({response,body});
  });
}
