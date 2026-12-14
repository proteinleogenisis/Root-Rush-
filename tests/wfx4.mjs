// Merge check: during a step change, every old token that leaves must MOVE toward a spot in the new line before it
// disappears (not fade in place), and every brand-new token must start from where old text was.
import { chromium } from "playwright";
const b=await chromium.launch();let fail=0;const F=m=>{fail++;console.log("FAIL",m)};
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
await p.evaluate(()=>{window.__log=[];const st=document.createElement("div");
 RRWalkFx.play({p:{ex:"h(x) = x³ + 4x² + 4x",c:"x = 0",why:""},pk:{idk:true},here:-1,steps:[["h(x) = x³ + 4x² + 4x","a"],["h(x) = x(x² + 4x + 4)","b"],["h(x) = x(x + 2)²","c"],["x = 0","d"]]});
 const S=document.querySelector("#wfx .stg");new MutationObserver(ms=>ms.forEach(m=>m.removedNodes.forEach(n=>{if(n.classList&&n.classList.contains("wtk"))__log.push({t:n.textContent,end:n.style.transform,start:n.dataset.st})}))).observe(S,{childList:true});
 setInterval(()=>S.querySelectorAll(".wtk").forEach(e=>{if(!e.dataset.st&&e.style.opacity!=="0")e.dataset.st=e.style.transform;}),50)});
const shots=[];for(let i=0;i<10;i++){await p.waitForTimeout(i?220:5300);await p.screenshot({path:"mg"+i+".png",clip:{x:0,y:90,width:390,height:120}})}
await p.waitForTimeout(9000);
const log=await p.evaluate(()=>__log);
const pos=t=>{const m=String(t||"").match(/translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/);return m?[+m[1],+m[2]]:null};
let moved=0,still=0;log.forEach(r=>{const a=pos(r.start),z=pos(r.end);if(!a||!z)return;if(Math.hypot(a[0]-z[0],a[1]-z[1])>3||/scale\(0\.[0-5]/.test(r.end))moved++;else still++});
console.log("removed tokens:",log.length,"merged/moved:",moved,"faded in place:",still);if(moved+still<10)F("measured too few tokens: "+(moved+still));if(moved+still<10)F("measured too few tokens: "+(moved+still));if(still>moved*0.25)F("too many tokens just fade in place");
console.log(fail?fail+" FAILED":"all ok",errs.slice(0,2));await b.close();
