// Every step change of every Finals skill: nothing vanishes in place. Each leaving token either travels into a token of
// the new line (lands where one sits) or crossfades with the token that replaces it, and takes on that token's color.
import { chromium } from "playwright";
const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);await p.evaluate(([c,s])=>{if(c)window.__ids=CH6_IDS;if(s)window.__sh=s.split("/").map(Number)},[process.env.CH6,process.env.SH]);
const r=await p.evaluate(()=>{const keys=(window.__ids||FIN_IDS).flatMap(d=>LESSONS[d]).filter((_,i)=>!window.__sh||i%window.__sh[1]===window.__sh[0]);let merges=0,vanish=[],noLand=[],colorBad=[],travel=0,steps=0;
 const xy=t=>{const m=String(t).match(/translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/);return m?[+m[1],+m[2]]:null};
 for(const k of keys)for(let i=0;i<25;i++){sk[k]={r:1,t:1,xp:[0,50,90][i%3],rec:[1]};const q=GEN[k]();delete sk[k];if(q.type||!q.walk)continue;
  RRWalkFx.play({p:q,pk:{idk:true},steps:q.walk,here:-1});const lines=[RRWalkFx._parse(q.ex).text,...q.walk.map(w=>RRWalkFx._parse(w[0]).text)].filter(Boolean);
  RRWalkFx._setLine(lines[0]);for(let s=1;s<lines.length;s++){window.__wfxLog=[];RRWalkFx._setLine(lines[s]);steps++;
   const now=[...document.querySelectorAll("#wfx .wtk")].filter(e=>e.style.opacity==="1").map(e=>({p:xy(e.style.transform),c:e.classList.contains("ans")?"ans":e.classList.contains("nw")?"nw":""}));
   for(const L of __wfxLog){if(L.k==="vanish"){vanish.push(k+": "+L.t+" in "+lines[s]);continue}merges++;const a=xy(L.from),z=xy(L.to);if(a&&z&&Math.hypot(a[0]-z[0],a[1]-z[1])>2)travel++;
    const T=L.into,tp=T&&xy(T.style.transform);if(!T||!T.isConnected||T.style.opacity!=="1"||!tp||Math.hypot(tp[0]-z[0],tp[1]-z[1])>1)noLand.push(k+": "+L.t+" -> nowhere in "+lines[s]);else{const tc=T.classList.contains("ans")?"ans":T.classList.contains("nw")?"nw":"";if(tc!==(L.c||""))colorBad.push(k+": "+L.t+" "+L.c+" vs "+tc)}}}
  RRWalkFx.close()}
 window.__wfxLog=null;return {steps,merges,travel,vanish:vanish.slice(0,5),nv:vanish.length,noLand:noLand.slice(0,5),nl:noLand.length,colorBad:colorBad.slice(0,5),nc:colorBad.length}});
console.log(JSON.stringify(r,null,1));const fail=r.nv+r.nl+r.nc+(r.merges<50?1:0);console.log(fail?"FAILED":"all ok",errs.slice(0,2));await b.close();
