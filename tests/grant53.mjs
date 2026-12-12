// Nov 30: Day 3 marked complete once for the student's account; no coins paid; other accounts untouched.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();
async function run(user){const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/netlify\.app/,r=>r.abort());
  await ctx.addInitScript(u=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();
    localStorage.setItem("rootrush_econ",JSON.stringify({coins:120,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true");localStorage.setItem("rootrush_finSel","true");localStorage.setItem("rootrush_oldDays","true");
    localStorage.setItem("rootrush_prst",String(Date.UTC(2026,10,20,18)));localStorage.setItem("rootrush_acct",JSON.stringify({user:u,token:"x"}));
    localStorage.setItem("rootrush_skills",JSON.stringify({gshift:{r:2,t:5,xp:30,rec:[1,0,1,0,0]}}))},user);
  const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(600);
  const s=await p.evaluate(()=>({p3:!!passed["5.3"],u4:dayUnlocked("5.4"),m:LESSONS["5.3"].every(k=>lvl(k)===3),gs:sk.gshift&&sk.gshift.t,lrn:(learnedBy["5.3"]||[]).length,nL:LEARNS["5.3"].length,coins:econ.coins,
    after:(()=>{const c=econ.coins;completeDays();return econ.coins-c})()}));
  await p.reload();await p.waitForTimeout(500);const again=await p.evaluate(()=>{if(sk.gparent){sk.gparent.m=false;sk.gparent.xp=50}saveLocal();return 1});
  await p.reload();await p.waitForTimeout(500);const once=await p.evaluate(()=>lvl("gparent"));
  await ctx.close();return{...s,once,errs}}
const a=await run("nuggetloss");console.log(JSON.stringify(a));
ok(a.p3&&a.u4,"nuggetloss: Day 3 complete, Day 4 unlocked");
ok(a.m,"nuggetloss: all 6 Day 3 skills mastered");
ok(a.gs===6,"existing skill history kept (tries 5 -> 6)");
ok(a.lrn===a.nL,"all Day 3 lessons marked learned");
ok(a.coins===120&&a.after===0,"no coins paid for it");
ok(a.once===2,"runs only once: a later mastery loss is not undone");
ok(!a.errs.length,"no page errors "+a.errs);
const o=await run("rrtest1");ok(!o.p3&&!o.m,"other accounts untouched");
console.log(fails?fails+" FAILED":"all ok");await b.close();
