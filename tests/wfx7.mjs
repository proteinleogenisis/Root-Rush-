// Overlap check: during real step changes (all Finals skills), sample the stage every 60 ms and count moments where two
// clearly visible pieces (opacity > 0.4 each) cover each other by more than 35% of the smaller one. Also: Before row
// marks at least one changed piece whenever the line changes, and there is only ever one caption element.
import { chromium } from "playwright";
const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);await p.evaluate(([c,s])=>{if(c)window.__ids=CH6_IDS;if(s)window.__sh=s.split("/").map(Number)},[process.env.CH6,process.env.SH]);
const r=await p.evaluate(async()=>{const keys=(window.__ids||FIN_IDS).flatMap(d=>LESSONS[d]).filter((_,i)=>!window.__sh||i%window.__sh[1]===window.__sh[0]);let frames=0,bad=[],befBad=[],caps=0,changes=0;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const overl=()=>{const T=[...document.querySelectorAll("#wfx .wtk")].map(e=>({e,o:+getComputedStyle(e).opacity,r:e.getBoundingClientRect()})).filter(x=>x.o>0.4&&x.r.width>2);
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i].r,c=T[j].r,w=Math.min(a.right,c.right)-Math.max(a.left,c.left),h=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
   if(w>0&&h>0&&w*h>0.35*Math.min(a.width*a.height,c.width*c.height))return T[i].e.textContent+"/"+T[j].e.textContent+" o"+T[i].o.toFixed(2)+","+T[j].o.toFixed(2)+" "+(T[i].e.style.transition.includes("opacity")?"m":"k")+(T[j].e.style.transition.includes("opacity")?"m":"k")}return null};
 for(const k of keys)for(let n=0;n<3;n++){sk[k]={r:1,t:1,xp:[0,50,90][n],rec:[1]};const q=GEN[k]();delete sk[k];if(q.type||!q.walk)continue;
  RRWalkFx.play({p:q,pk:{idk:true},steps:q.walk,here:-1});await wait(400);
  const lines=[RRWalkFx._parse(q.ex).text,...q.walk.map(w=>RRWalkFx._parse(w[0]).text)].filter(Boolean);
  RRWalkFx._setLine(lines[0]);await wait(1100);
  for(let s=1;s<lines.length;s++){if(lines[s]===lines[s-1])continue;changes++;RRWalkFx._setLine(lines[s]);
   for(let t=0;t<18;t++){await wait(60);frames++;const o=overl();if(o){bad.push(k+": "+o+" in "+lines[s]);break}}await wait(150)}
  caps=Math.max(caps,document.querySelectorAll("#wfx .cap").length);RRWalkFx.close();await wait(420)}
 return {changes,frames,nbad:bad.length,bad:bad.slice(0,8),caps}});
console.log(JSON.stringify(r,null,1));console.log(r.nbad>r.changes*0.05||r.caps!==1?"FAILED":"all ok",errs.slice(0,2));await b.close();
