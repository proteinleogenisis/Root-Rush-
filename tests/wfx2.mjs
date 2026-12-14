// Spaces between words, swipe skips (left = next, right = back), and tokens move only by transform (no font-size changes).
import { chromium } from "playwright";
const b=await chromium.launch();let fail=0;const F=m=>{fail++;console.log("FAIL",m)};
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
await p.evaluate(()=>RRWalkFx.play({p:{ex:"h(x) = x³ + 4x² + 4x",c:"−2, 0",why:"w"},pk:{text:"2"},here:-1,
 steps:[["h(x) = x³ + 4x² + 4x","Factor completely"],["h(x) = x(x + 2)²","Pull out x"],["Set each factor equal to 0","Zero product rule"],["x = 0 or x + 2 = 0","Two small equations"],["−2, 0","The answer"]]}));
const dots=()=>p.evaluate(()=>document.querySelectorAll("#wfx .dots i.on").length);
await p.waitForTimeout(2600);const d0=await dots();
const swipe=async(dx)=>{await p.mouse.move(200,500);await p.mouse.down();await p.mouse.move(200+dx/2,505);await p.mouse.move(200+dx,505);await p.mouse.up();await p.waitForTimeout(300)};
await swipe(-120);const d1=await dots();if(d1!==d0+1)F("swipe left did not skip ahead: "+d0+" -> "+d1);
await swipe(-120);const d2=await dots();if(d2!==d1+1)F("second swipe "+d1+" -> "+d2);
await p.waitForTimeout(1300);
const gaps=await p.evaluate(()=>{const es=[...document.querySelectorAll("#wfx .wtk")].filter(e=>e.style.opacity!=="0").map(e=>{const r=e.getBoundingClientRect();return [e.textContent,r.left,r.right]}).sort((a,b)=>a[1]-b[1]);
 const out=[];for(let i=1;i<es.length;i++)out.push(es[i-1][0]+"|"+es[i][0]+":"+Math.round(es[i][1]-es[i-1][2]));return out});
console.log("gaps",gaps.join(" "));
const wordGaps=gaps.filter(g=>/^[a-zA-Z]+\|[a-zA-Z0-9]+:/.test(g)).map(g=>+g.split(":")[1]);if(!wordGaps.length||Math.min(...wordGaps)<4)F("words touch: "+gaps.join(" "));
await swipe(120);const d3=await dots();if(d3!==d2-1)F("swipe right did not go back: "+d2+" -> "+d3);
const fsz=await p.evaluate(()=>[...new Set([...document.querySelectorAll("#wfx .wtk")].map(e=>getComputedStyle(e).fontSize))]);if(fsz.length!==1)F("font sizes vary: "+fsz);
const tr=await p.evaluate(()=>getComputedStyle(document.querySelector("#wfx .wtk")).transitionProperty);if(/font-size/.test(tr))F("font-size still animates");
for(let i=0;i<6;i++)await swipe(-120);
const endOn=await p.evaluate(()=>!!document.querySelector("#wfx .end.on"));if(!endOn)F("swiping past the last step did not finish");
console.log(fail?fail+" FAILED":"all ok",errs.slice(0,2));await b.close();
