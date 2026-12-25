// "How" panels (Dec 14): on an iPhone-size WebKit screen, for samples of every Finals skill at every tier, every How
// panel fits inside its area (nothing cut off, nothing past the right edge), and every number row in it adds up
// (checked here with its own arithmetic, not the app's). Also counts how many questions get at least one panel.
import { webkit, devices } from "playwright";
const b=await webkit.launch();const p=await b.newPage({...devices["iPhone 14 Pro"],viewport:{width:393,height:852},colorScheme:"dark"});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const r=await p.evaluate(async([si,sn])=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));FIN_TEST_ONLY=false;/* sheet questions bring their own pictures (viz.js); How panels are for the older generators */const keys=FIN_IDS.flatMap(d=>LESSONS[d]).filter((_,i)=>i%sn===si);const bad=[];let panels=0,rowsChecked=0,qs=0,withHow=0;
 // independent arithmetic: numbers, + − · ( ) ² ³ and implicit multiply, through JS itself
 const js=t=>t.replace(/−/g,"-").replace(/·/g,"*").replace(/(\d|\))\s*\(/g,"$1*(").replace(/\)\s*(\d)/g,")*$1").replace(/(\d+|\([^()]*\))²/g,"($1)**2").replace(/(\d+|\([^()]*\))³/g,"($1)**3");
 const val=t=>{if(!/^[\d\s+\-−·()²³]+$/.test(t))return null;try{const v=Function("return ("+js(t)+")")();return isFinite(v)?v:null}catch(e){return null}};
 for(const k of keys)for(const xp of [10,50,90])for(let n=0;n<1;n++){sk[k]={r:1,t:1,xp,rec:[1]};const q=GEN[k]();delete sk[k];if(q.type||!q.walk)continue;qs++;
  RRWalkFx.play({p:q,pk:{idk:true},steps:q.walk,here:-1});await wait(500);let got=0;
  for(let s=0;s<q.walk.length+2;s++){const R=document.getElementById("wfx");if(!R)break;const how=R.querySelector(".gr .how");
   if(how&&getComputedStyle(R.querySelector(".gr")).opacity>0.5){await wait(3200);got=1;panels++;const g=R.querySelector(".gr").getBoundingClientRect(),h=how.getBoundingClientRect();
    if(h.bottom>g.bottom+1)bad.push(k+" step "+s+": panel cut off at the bottom ("+Math.round(h.bottom)+">"+Math.round(g.bottom)+")");
    if(how.scrollWidth>how.clientWidth+1||h.right>innerWidth)bad.push(k+" step "+s+": panel too wide");
    for(const row of how.querySelectorAll(".hr")){const t=row.textContent.replace(/\u00a0/g," ").replace(/[✓✗]/g,"").trim();
     for(const part of t.split(/\s{2,}/)){const sides=part.split(" = ").map(x=>x.trim());if(sides.length<2)continue;const vs=sides.map(val);if(vs.some(v=>v==null))continue;rowsChecked++;
      if(vs.some(v=>Math.abs(v-vs[0])>1e-9))bad.push(k+": row does not add up: "+part)}}}
   const st=R.querySelector(".stg");st.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,clientX:300,clientY:400}));st.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,clientX:100,clientY:402}));await wait(700)}
  withHow+=got;RRWalkFx.close();await wait(420)}
 return {qs,withHow,panels,rowsChecked,nbad:bad.length,bad:[...new Set(bad)].slice(0,12)}},(process.env.SH||"0/1").split("/").map(Number));
console.log(JSON.stringify(r,null,1));console.log(r.nbad||!r.rowsChecked?"FAILED":"all ok",errs.slice(0,2));await b.close();
