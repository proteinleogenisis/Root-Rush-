// Animated walkthrough: opens on a wrong answer, plays, shows Got it, closes into the next question; screenshots along the way.
import { chromium } from "playwright";
const b=await chromium.launch();let fail=0;const F=m=>{fail++;console.log("FAIL",m)};
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:"dark"});await ctx.route(/netlify\.app/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto(process.env.URL||"file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const KEY=process.env.K||"fzero",DAY=process.env.D||"F4",XP=+(process.env.XP||45);
await p.evaluate(([k,d,xp])=>{home();LESSONS[d].forEach(x=>{sk[x]=x===k?{r:1,t:1,xp,rec:[1]}:{r:10,t:10,xp:100,m:true,rec:[1]}});setDay(d);
 const o=GEN[k];GEN[k]=()=>{let q;for(let i=0;i<300;i++){q=o();if(!q._method&&!q._recipe&&q._next==null&&q.walk&&q.walk.length>=3)break}return q};start();GEN[k]=o},[KEY,DAY,XP]);
await p.waitForTimeout(400);
const t0=await p.evaluate(()=>st.time);
const wrong=await p.evaluate(()=>{const i=st.cur.opts.findIndex(x=>x!==st.cur.c);pickIdx(i);return {q:st.cur.ex,c:st.cur.c,n:st.wkAll.length}});
console.log("question",wrong.q.replace(/<[^>]+>/g,"").slice(0,60),"answer",wrong.c,"steps",wrong.n);
const shots=[700,3300,5600,7900];let last=0;for(const [i,t] of shots.entries()){await p.waitForTimeout(t-last);last=t;await p.screenshot({path:"wfx"+(i+1)+".png"})}
if(!await p.$("#wfx.on"))F("overlay not open");
const goVis=await p.evaluate(()=>getComputedStyle(document.querySelector("#wfx .end")).opacity);if(+goVis>0.5)F("Got it showed too early");
await p.waitForFunction(()=>document.querySelector("#wfx .end.on"),null,{timeout:40000}).catch(()=>F("never finished"));
await p.waitForTimeout(700);await p.screenshot({path:"wfx4.png"});
const tMid=await p.evaluate(()=>st.time);if(Math.abs(tMid-(t0-3))>0.1)F("timer moved during the animation: "+t0+" -> "+tMid);
await p.click("#wfx .txtb");await p.waitForTimeout(600);await p.screenshot({path:"wfx5.png"});
await p.click("#wfx .side .st:nth-of-type(2)");await p.waitForTimeout(3500);
await p.waitForFunction(()=>document.querySelector("#wfx .end.on"),null,{timeout:10000}).catch(()=>F("replay step never finished"));
await p.click("#wfx .go");await p.waitForTimeout(700);
if(await p.$("#wfx"))F("overlay still there after Got it");
const after=await p.evaluate(()=>({paused:st.paused,locked:st.locked}));if(after.paused||after.locked)F("did not move to the next question "+JSON.stringify(after));
console.log(fail?fail+" FAILED":"all ok",errs.slice(0,3));await b.close();
