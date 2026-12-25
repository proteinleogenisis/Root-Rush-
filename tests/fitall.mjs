// Layout check (iPhone WebKit): at every step of a sample of every Finals skill, nothing in the walkthrough overlaps the
// dots/hint/pause row and nothing runs off the bottom of the screen.
import { webkit, devices } from "playwright";
const b=await webkit.launch();const p=await b.newPage({...devices["iPhone 14 Pro"],viewport:{width:393,height:852},colorScheme:"dark"});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);await p.evaluate(([c,s])=>{if(c)window.__ids=CH6_IDS;if(s)window.__sh=s.split("/").map(Number)},[process.env.CH6,process.env.SH]);
const r=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const keys=(window.__ids||FIN_IDS).flatMap(d=>LESSONS[d]).filter((_,i)=>!window.__sh||i%window.__sh[1]===window.__sh[0]);const bad=[];let shots=0;
 for(const k of keys)for(let n=0;n<1;n++){sk[k]={r:1,t:1,xp:[50][n],rec:[1]};const q=GEN[k]();delete sk[k];if(q.type||!q.walk)continue;
  RRWalkFx.play({p:q,pk:{idk:true},steps:q.walk,here:-1});await wait(2400);
  for(let s=0;s<q.walk.length+1;s++){await wait(1300);shots++;const R=document.getElementById("wfx");if(!R)break;const H=innerHeight;
   const dots=R.querySelector(".dots").getBoundingClientRect(),pz=R.querySelector(".pz");const pr=pz.getBoundingClientRect();
   for(const sel of [".og",".mis",".bef",".cap",".aft",".stg",".gr svg",".gr table"]){const e=R.querySelector(sel);if(!e||!e.offsetParent&&sel!==".og")continue;const r=e.getBoundingClientRect();if(r.height<2)continue;
    const g=e.closest(".gr"),vis=g&&getComputedStyle(g).overflow==="hidden"?Math.min(r.bottom,g.getBoundingClientRect().bottom):r.bottom;
    if(vis>dots.top+1)bad.push(k+" step "+s+": "+sel+" runs into the dots ("+Math.round(vis)+">"+Math.round(dots.top)+")");}
   if(getComputedStyle(pz).display!=="none"&&R.querySelector(".hint").getBoundingClientRect().bottom>pr.top+1)bad.push(k+" step "+s+": hint under pause");
   if(pr.bottom>H)bad.push(k+": pause off screen");
   const sw=R.querySelector(".stg").getBoundingClientRect();if(sw.right>innerWidth+1)bad.push(k+": line off the right edge");
   const st=R.querySelector(".stg");st.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,clientX:300,clientY:400}));st.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,clientX:100,clientY:402}))}
  RRWalkFx.close();await wait(420)}
 return {shots,nbad:bad.length,bad:[...new Set(bad)].slice(0,10)}});
console.log(JSON.stringify(r,null,1));console.log(r.nbad?"FAILED":"all ok",errs.slice(0,2));await b.close();
