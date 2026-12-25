import assert from "node:assert/strict";
const origin="http://127.0.0.1:3180", delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f,label){for(let i=0;i<100;i++){try{const r=await f();if(r)return r;}catch{}await delay(150);}throw Error(label+" timed out");}
await until(async()=> (await fetch(origin+"/api/public/plans")).ok,"local Next server");
const page=await until(async()=> (await (await fetch("http://127.0.0.1:9222/json/list")).json()).find(x=>x.type==="page"),"Chrome CDP");
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
let seq=0;const pending=new Map(),requests=[];
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+" timed out"));},10000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});}
ws.addEventListener("message",event=>{
  const m=JSON.parse(event.data);
  if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}return;}
  if(m.method==="Network.requestWillBeSent")requests.push(m.params.request.url);
  if(m.method==="Fetch.requestPaused"){
    const {requestId,request}=m.params;const u=new URL(request.url);
    const op=u.origin===origin&&u.pathname==="/api/analytics/event"
      ? send("Fetch.fulfillRequest",{requestId,responseCode:204,responseHeaders:[{name:"Content-Length",value:"0"}]})
      : u.origin===origin?send("Fetch.continueRequest",{requestId}):send("Fetch.failRequest",{requestId,errorReason:"BlockedByClient"});
    void op.catch(()=>{});
  }
});
const ev=async expression=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error("browser evaluation failed");return r.result.value;};
const click=label=>ev("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==="+JSON.stringify(label)+");if(!b)return false;b.click();return true})()");
const telemetry=()=>requests.filter(u=>u.includes("/api/analytics/event")||/googletagmanager\.com|google-analytics\.com/.test(u));
try{
  await send("Network.enable");await send("Page.enable");await send("Runtime.enable");await send("Fetch.enable",{patterns:[{urlPattern:"*"}]});
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url:origin+"/"});
  await until(()=>ev("!![...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Accept analytics')"),"consent banner");
  assert.equal(telemetry().length,0);
  await until(()=>click("Accept analytics"),"grant click");
  await until(()=>ev("localStorage.getItem('ayzo_analytics_consent')==='granted'"),"stored grant");
  await until(()=>telemetry().some(u=>u.includes("/api/analytics/event")),"first-party event");
  await until(()=>click("Analytics preferences"),"settings");
  await until(()=>click("Withdraw analytics consent"),"withdrawal");
  await until(()=>ev("localStorage.getItem('ayzo_analytics_consent')==='denied' && window['ga-disable-G-FHVK63YV5E']===true && sessionStorage.getItem('ayzo_product_analytics_session_v1')===null"),"withdrawn state");
  await delay(300);const count=telemetry().length;
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send("Page.reload");
  await until(()=>ev("document.readyState==='complete' && !![...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Analytics preferences')"),"mobile viewport");
  await delay(300);assert.equal(telemetry().length,count);
  await ev("localStorage.setItem('ayzo_analytics_consent','granted')");
  const oldCount=telemetry().length,code="12345678-1234-4234-8234-123456789abc."+"A".repeat(43);
  await send("Page.navigate",{url:origin+"/evidence-share#"+code});
  await until(()=>ev("location.pathname==='/evidence-share' && document.readyState==='complete' && document.body.innerText.includes('Open shared evidence')"),"share viewer");
  // SSR markup can appear before React hydrates; retry only until the first handler clears the fragment.
  await until(async()=>{if(await ev("location.hash===''"))return true;await click("Open shared evidence");return false;},"share fragment cleared by handler");
  await until(()=>ev("document.querySelector('[role=alert]')?.innerText.includes('unavailable')"),"disabled response alert");
  assert.equal(telemetry().length,oldCount);
  assert.ok(!requests.some(u=>u.includes(code)));
  console.log("P1_BROWSER_PASS "+JSON.stringify({desktopConsent:true,withdrawal:true,mobileViewport:true,shareNoTelemetry:true,fragmentNotSent:true,scope:"local Chrome; external telemetry intercepted; not native or authenticated staging"}));
}finally{ws.close();}
