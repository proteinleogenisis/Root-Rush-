// Dec 5: progressive learning. A day's skills open one at a time in the order the lessons teach them; Rush asks only the current one.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();
  localStorage.setItem("rootrush_econ",JSON.stringify({coins:100,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true");localStorage.setItem("rootrush_finSel","true");localStorage.setItem("rootrush_oldDays","true");
  localStorage.setItem("rootrush_passed",JSON.stringify({"5.1":true,"5.2":true,"5.3":true}));localStorage.setItem("rootrush_selDay",JSON.stringify("5.4"))});
const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(500);
const s0=await p.evaluate(()=>({day:selDay,ord:skillOrder("5.4"),cur:curSkill("5.4"),m:masteredCount("5.4"),mTxt:$("mTxt").textContent,mix:$("rushMix").textContent}));
console.log(JSON.stringify(s0));
ok(s0.day==="5.4"&&s0.m===0,"setup: on Day 4, nothing mastered");
ok(s0.ord.length===5&&s0.cur===s0.ord[0],"current skill is the first one the lessons teach ("+s0.cur+")");
ok(/Now: /.test(s0.mTxt)&&/current skill/.test(s0.mix),"Home names the current skill");
await p.evaluate(()=>{setTab("skills");openSkill=skillOrder("5.4")[2];renderSkills()});await p.waitForTimeout(200);
const sk=await p.evaluate(()=>({locked:LESSONS["5.4"].filter(skillLocked).length,dom:document.querySelectorAll("#skills .sk.locked").length,practice:!!document.querySelector("#skills .sk-b .practice"),txt:(document.querySelector("#skills .sk-b")||{}).textContent||""}));
ok(sk.locked===4&&sk.dom>=4,"Skills tab: the other 4 Day 4 skills are locked ("+sk.locked+", "+sk.dom+" rows grayed incl. Day 5)");
ok(!sk.practice&&/Locked/.test(sk.txt),"a locked skill has no Practice button and says why");
// Rush: answer every question right
const ans=()=>p.evaluate(()=>{const c=st.cur;const k=c.key;if(c.type==="order")c.steps.forEach(x=>tapTile(x,document.createElement("button")));else pickIdx(c.type==="line"?c.segs.indexOf(c.ans):c.opts.indexOf(c.c));return k});
await p.evaluate(()=>{home();start()});await p.waitForTimeout(300);
const keys=[],tags=[];const first=s0.cur,second=s0.ord[1];
for(let i=0;i<16;i++){const st0=await p.evaluate(()=>({k:st.cur.key,tg:$("tg").textContent,mode:st.mode}));if(st0.mode!=="main"){await p.evaluate(()=>{st.mode="main";st.ltDone=true;next()});continue}
  keys.push(st0.k);tags.push(st0.tg);const qn=await p.evaluate(()=>st.qn);await ans();await p.waitForTimeout(80);await p.evaluate(q=>{if(!st.done&&st.mode==="main"&&st.qn===q)next()},qn);}
console.log(keys.join(" "));
const cut=keys.indexOf(second);
ok(keys.slice(0,10).every(k=>k===first),"the first 10 questions are all the current skill");
ok(cut===10&&keys.slice(10).every(k=>k===second),"after mastering it (10 right) Rush moves to the next skill only");
ok(/New skill unlocked/.test(tags[10]||""),"the first question of the new skill says New skill unlocked ("+tags[10]+")");
const r=await p.evaluate(()=>{finish();const o=skillOrder("5.4");const a=lvl(o[0])===3;sk[o[0]].xp=50;sk[o[0]].m=false;return{a,cur:curSkill("5.4"),o0:o[0]}});
ok(r.a&&r.cur===r.o0,"an earlier skill that drops below mastery becomes current again");
const d=await p.evaluate(()=>{passed["5.4"]=true;return{cur:curSkill("5.4"),lk:LESSONS["5.4"].some(skillLocked)}});
ok(d.cur===null&&!d.lk,"a completed day has nothing locked");
ok(!errs.length,"no page errors "+errs);
console.log(fails?fails+" FAILED":"all ok");await b.close();
