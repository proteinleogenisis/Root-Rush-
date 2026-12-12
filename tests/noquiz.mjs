// Final quizzes removed: mastering every skill of a day completes it and unlocks the next; no quiz UI anywhere.
import { chromium } from "playwright";
const URL=process.env.URL||new URL("../index.html",import.meta.url).href;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();localStorage.setItem("rootrush_finSel","true");localStorage.setItem("rootrush_oldDays","true");localStorage.setItem("rootrush_selDay",JSON.stringify("5.1"));localStorage.setItem("rootrush_econ",JSON.stringify({coins:100,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true")});
const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(500);
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const noQuiz=async(where)=>{const t=await p.evaluate(()=>document.body.innerText);ok(!/final quiz|take the quiz/i.test(t),`${where}: no quiz text or button`)};
ok(await p.evaluate(()=>!dayUnlocked("5.2")&&!passed["5.1"]),"setup: Day 2 locked");
await noQuiz("Home (fresh)");
// every Day 1 skill mastered except "entry", one answer away
await p.evaluate(()=>{LESSONS["5.1"].forEach(k=>sk[k]={r:9,t:9,xp:100,m:true,rec:[1,1,1]});sk.entry={r:9,t:9,xp:MX-MX_GAIN,rec:[1]};home()});await p.waitForTimeout(300);
ok(await p.evaluate(()=>!dayUnlocked("5.2")),"one skill short: Day 2 still locked");
await noQuiz("Home (almost mastered)");
const c0=await p.evaluate(()=>{start("entry");for(let i=0;i<200&&st.cur.key!=="entry";i++)next();return econ.coins});
await p.evaluate(()=>{const c=st.cur;if(c.type==="order")c.steps.forEach(x=>tapTile(x,document.createElement("button")));else pickIdx(c.type==="line"?c.segs.indexOf(c.ans):c.opts.indexOf(c.c))});
await p.waitForTimeout(500);await p.evaluate(()=>finish());await p.waitForTimeout(600);
const e=await p.evaluate(()=>({head:$("eHead").textContent,again:$("again").textContent,passed:!!passed["5.1"],un:dayUnlocked("5.2"),coins:econ.coins}));
console.log(JSON.stringify(e));
ok(e.passed&&e.un,"mastering the last skill completes Day 1 and unlocks Day 2");
ok(/Day 1 complete/.test(e.head)&&/Day 2 unlocked/.test(e.head),"end screen says Day 1 complete, Day 2 unlocked");
ok(e.again==="Go to Day 2","end button goes to Day 2");
ok(e.coins-c0>=500,`day bonus paid once (${e.coins-c0} coins this run)`);
await noQuiz("end screen");
await p.evaluate(()=>$("again").click());await p.waitForTimeout(400);
ok(await p.evaluate(()=>selDay==="5.2"&&curScreen==="home"),"Go to Day 2 opens Day 2");
// lose and regain mastery: no second bonus
const r=await p.evaluate(()=>{delete passed["5.1"];const c=econ.coins;completeDays();return{again:econ.coins-c,passed:!!passed["5.1"]}});
ok(r.passed&&r.again===0,"completing Day 1 again pays no second bonus");
await p.evaluate(()=>{selDay="5.1";home();setTab("real")});await p.waitForTimeout(400);await noQuiz("Real life tab");
await p.evaluate(()=>{setTab("more")});await p.waitForTimeout(300);
ok(await p.evaluate(()=>/the day is complete and the next day unlocks/.test(document.body.innerHTML)),"How to play explains the new rule");
console.log("errs",errs,fails?fails+" FAILED":"all ok");await b.close();
