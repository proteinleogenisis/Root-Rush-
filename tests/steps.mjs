// Step buttons on a real iPhone-size page: for every Finals sheet problem, tap the right steps and check the buttons, the
// work and the answers fit, the work ends in "Done", and tapping the right answer then counts. SHOT=<folder> saves pictures.
import { webkit, devices } from "playwright";
const W=+process.env.W||393,H=+process.env.H||852,SHOT=process.env.SHOT,ONLY=process.env.ONLY&&process.env.ONLY.split(",").map(Number);
const b=await webkit.launch();const p=await b.newPage({...devices["iPhone 14 Pro"],viewport:{width:W,height:H},colorScheme:process.env.CS||"dark"});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto(process.env.URL||"file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
await p.evaluate(()=>{start({skill:"ffac"});});await p.waitForTimeout(600);
let nums=[];for(let i=1;i<=70;i++)if(!(i>=38&&i<=44)&&(!ONLY||ONLY.includes(i)))nums.push(i);
// CH6=1: the Chapter 6 question types instead (ch6/); SH=i/n runs every n-th one so parts can run side by side
if(process.env.CH6)nums=(await p.evaluate(()=>{const s=new Set();CH6_IDS.flatMap(d=>LESSONS[d]).forEach(k=>{for(let i=0;i<120;i++)s.add(GEN[k]()._n)});return[...s].sort((a,b)=>a-b)})).filter(n=>!ONLY||ONLY.includes(n));
if(process.env.SH){const[i,m]=process.env.SH.split("/").map(Number);nums=nums.filter((_,j)=>j%m===i)}
const bad=[],low=[];let tall=0,taps=0;
for(const n of nums){
 const ok=await p.evaluate(n=>{const g=GEN;let q=null,k;for(k of (n>70?CH6_IDS:FIN_IDS).flatMap(d=>LESSONS[d])){if(k==="fpar"||n<71&&!window.RRSheet[k])continue;for(let i=0;i<90&&!q;i++){const t=n>70?FIN_UNITS[k].gen():RRSheet[k]();if(t._n===n)q=t;else if(i>4&&n>70&&Math.floor(t._n/10)!==Math.floor(n/10))break}if(q)break}
  if(!q)return 0;st.ltDone=true;st.ltPending=false;st.time=170;st.paused=false;st.fix=null;st.queue=[];const o=RRSheet[k],g0=GEN[k];RRSheet[k]=()=>q;GEN[k]=()=>({...q});st.queue=[{key:k,at:0}];sk[k]={r:0,t:0,xp:20};next();RRSheet[k]=o;GEN[k]=g0;return st.cur._n===n?1:0},n);
 if(!ok){bad.push("#"+n+" could not be asked");continue}
 const chk=async w=>{const r=await p.evaluate(()=>{const o=[];const c=document.getElementById("qc").getBoundingClientRect();document.querySelectorAll("#stp button,#stp .stp-l,#stp svg").forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.left<c.left-1||r.right>c.right+1||e.scrollWidth>e.clientWidth+2&&e.tagName!=="svg"))o.push(e.textContent.slice(0,40))});const L=[...document.querySelectorAll("#stp .stp-b,#stp .stp-l,#stp svg")].map(e=>e.getBoundingClientRect().bottom);const d=document.querySelector(".stp-b");if(d&&!d.offsetHeight)L.push(document.getElementById("opts").getBoundingClientRect().bottom);return{o,h:Math.max(...L)+scrollY}});if(r.o.length)bad.push(`#${n} ${w} sticks out: ${r.o[0]}`);if(r.h>H)low.push(`#${n} ${w} ${Math.round(r.h)}`);tall=Math.max(tall,r.h)};
 await chk("start");if(SHOT)await p.screenshot({path:`${SHOT}/${n}-0.png`});let i=0;
 for(;i<9;i++){const l=await p.evaluate(()=>RRSteps.next());if(!l)break;taps++;await p.evaluate(l=>[...document.querySelectorAll(".stp-b button")].find(b=>b.textContent===l).click(),l);await p.waitForTimeout(1100);await chk("step "+(i+1));
  if(SHOT){await p.waitForTimeout(900);await p.screenshot({path:`${SHOT}/${n}-${i+1}.png`})}}
 const e=await p.evaluate(()=>{const m=document.querySelector(".stp-m").textContent,v=getComputedStyle(document.getElementById("opts")).display;const r=st.right;pickIdx(st.cur.opts.indexOf(st.cur.c));return{m,v,up:st.right-r,left:document.querySelectorAll(".stp-b").length}});
 if(!/^Done/.test(e.m)||e.v==="none"||e.up!==1||e.left)bad.push("#"+n+" end "+JSON.stringify(e));await p.waitForTimeout(420)}
// wrong step: free, says so, and lights the right one after two
await p.evaluate(()=>{st.ltDone=true;st.ltPending=false;st.time=170;const q=RRSheet.ffac();st.queue=[{key:"ffac",at:0}];const o=GEN.ffac;GEN.ffac=()=>q;sk.ffac={r:0,t:0,xp:20};next();GEN.ffac=o});
const w=await p.evaluate(()=>{const R=RRSteps.next(),x=[...document.querySelectorAll(".stp-b button")],no=x.find(b=>b.textContent!==R),s=[st.score,st.time,sk.ffac.xp,econ.coins];no.click();const m=document.querySelector(".stp-m").textContent;no.click();
 return{m,hint:x.filter(b=>b.classList.contains("hint")).map(b=>b.textContent+"="+R),same:Math.abs(st.time-s[1])<.5&&st.score===s[0]&&sk.ffac.xp===s[2]&&econ.coins===s[3]}});
if(!/^Not/.test(w.m)||w.hint.length!==1||!w.same)bad.push("wrong step "+JSON.stringify(w));
console.log(nums.length,"problems",taps,"taps; tallest card bottom",Math.round(tall),"of",H);console.log("needs a scroll:",low.length,low.slice(0,12).join(" | "));console.log(bad.slice(0,20).join("\n"));console.log(bad.length||errs.length||!taps?"FAILED":"all ok",errs.slice(0,2));await b.close();
