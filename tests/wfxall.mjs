// Every Finals skill: every walkthrough line parses, tokenizes and fits the phone (at most 3 rows); every player opens and closes cleanly.
import { chromium } from "playwright";
const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);await p.evaluate(([c,s])=>{if(c)window.__ids=CH6_IDS;if(s)window.__sh=s.split("/").map(Number)},[process.env.CH6,process.env.SH]);
const r=await p.evaluate(()=>{const out={};const bad=[];const keys=(window.__ids||FIN_IDS).flatMap(d=>LESSONS[d]).filter((_,i)=>!window.__sh||i%window.__sh[1]===window.__sh[0]);
 for(const k of keys)for(const xp of [0,50,90])for(let i=0;i<40;i++){sk[k]={r:1,t:1,xp,rec:[1]};let q;try{q=GEN[k]()}catch(e){bad.push(k+" gen "+e.message);continue}delete sk[k];
  if(q.type||!q.walk)continue;RRWalkFx.play({p:q,pk:{text:q.w[0]},steps:q.walk,here:-1});
  let rows=0,blocks=0;for(const [m] of q.walk){const P=RRWalkFx._parse(m);if(P.block)blocks++;if(!P.text)continue;
   if(/undefined|NaN/.test(P.text))bad.push(k+" text "+P.text);const L=RRWalkFx._setLine(P.text);const nrow=Math.round(L.h/(L.fs*1.5));rows=Math.max(rows,nrow);if(nrow>3)bad.push(k+" "+nrow+" rows: "+P.text)}
  RRWalkFx.close();out[k]=out[k]||{n:0,maxRows:0,withPic:0};out[k].n++;out[k].maxRows=Math.max(out[k].maxRows,rows);if(blocks)out[k].withPic++}
 return {out,bad:bad.slice(0,8),nbad:bad.length}});
for(const k in r.out)console.log(k,JSON.stringify(r.out[k]));console.log("bad",r.nbad,r.bad,errs.slice(0,3));await b.close();
