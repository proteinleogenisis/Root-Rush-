// Dec 11: Finals week day. Top of Home, every skill works at every tier, easy-to-hard order, gets harder as mastery grows.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
await ctx.route(/netlify\.app/,r=>r.abort());
await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();
  localStorage.setItem("rootrush_econ",JSON.stringify({coins:100,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true");
  localStorage.setItem("rootrush_passed",JSON.stringify({"5.1":true,"5.2":true,"5.3":true}));localStorage.setItem("rootrush_selDay",JSON.stringify("5.4"))});
const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(700);
const h=await p.evaluate(()=>({day:selDay,eye:$("heroEye").textContent,title:$("heroTitle").textContent,first:($("dsw").firstElementChild||{}).textContent,
  keys:LESSONS.F,ord:skillOrder("F"),cur:curSkill("F"),units:Object.keys(FIN_UNITS).length,les:LEARNS.F.length,ls:LESSON_SKILL.F.length,mTxt:$("mTxt").textContent}));
console.log(JSON.stringify(h));
ok(h.units===15,"all four unit files loaded (15 new skills, got "+h.units+")");
ok(h.day==="F"&&/Finals week/.test(h.eye)&&/Finals/.test(h.first),"Finals is picked and is the top of Home ("+h.eye+" / "+h.first+")");
ok(h.keys.length===19&&JSON.stringify(h.ord)===JSON.stringify(h.keys),"19 skills, lesson order = easy-to-hard order");
ok(h.cur==="fpar"&&/Now: Parent functions/.test(h.mTxt),"starts with the easiest skill: parent functions");
ok(h.les===h.ls&&h.les>=19,"every Learn lesson maps to a skill ("+h.les+" lessons)");
// every skill at every tier: 150 questions each, 4 distinct choices, nothing broken
const g=await p.evaluate(()=>{const out=[];LESSONS.F.forEach(k=>{[0,45,85].forEach(xp=>{sk[k]={r:1,t:1,xp,rec:[1]};let bad="";
  for(let i=0;i<150&&!bad;i++){let q;try{q=GEN[k]()}catch(e){bad="throws "+e.message;break}
    const ch=q.type==="order"||q.type==="line"?["x","y","z","w"]:[q.c,...(q.w||[])];
    if(new Set(ch).size<4&&q.type!=="order"&&q.type!=="line")bad="choices "+JSON.stringify(ch);
    if(/NaN|undefined|\[object/.test(q.q+ch.join("|")+JSON.stringify(q.walk||"")))bad="junk "+q.q}
  if(bad)out.push(k+"@"+xp+": "+bad)})});LESSONS.F.forEach(k=>delete sk[k]);return out});
ok(!g.length,"every Finals skill makes good questions at all 3 tiers "+g.slice(0,5).join(" ; "));
// tiers follow mastery: spy on the unit generator
const t=await p.evaluate(()=>{const S=FIN_UNITS.ffac,seen=[],o=S.gen;S.gen=x=>{seen.push(x);return o(x)};
  [0,39,40,79,80,100].forEach(xp=>{sk.ffac={r:1,t:1,xp,rec:[1]};GEN.ffac()});S.gen=o;delete sk.ffac;return seen});
ok(JSON.stringify(t)==="[0,0,1,1,2,2]","questions get harder as mastery grows (tiers "+t+")");
const tr=await p.evaluate(()=>{const seen=new Set();sk.froot={r:1,t:1,xp:0,rec:[1]};const o=GEN.bottom;let n=0;GEN.bottom=()=>{n++;return o()};for(let i=0;i<20;i++)GEN.froot();GEN.bottom=o;delete sk.froot;return n});
ok(tr===20,"a chapter 5 review skill starts with its easiest question type ("+tr+"/20)");
// lightning: at least 5 per skill
const lt=await p.evaluate(()=>LESSONS.F.map(k=>[k,LTF_SK.filter(s=>s.includes(k)).length]).filter(([k,n])=>n<5));
ok(!lt.length,"every Finals skill has at least 5 lightning items "+JSON.stringify(lt));
// Rush on Finals asks only the current skill, at tier 0 first
await p.evaluate(()=>{home();start()});await p.waitForTimeout(300);
const r=[];for(let i=0;i<6;i++){const s=await p.evaluate(()=>({k:st.cur.key,m:st.mode}));if(s.m!=="main"){await p.evaluate(()=>{st.mode="main";st.ltDone=true;next()});continue}r.push(s.k);
  const qn=await p.evaluate(()=>st.qn);await p.evaluate(()=>{const c=st.cur;if(c.type==="order")c.steps.forEach(x=>tapTile(x,document.createElement("button")));else pickIdx(c.type==="line"?c.segs.indexOf(c.ans):c.opts.indexOf(c.c))});
  await p.waitForTimeout(60);await p.evaluate(q=>{if(!st.done&&st.mode==="main"&&st.qn===q)next()},qn)}
ok(r.length>=5&&r.every(k=>k==="fpar"),"Finals Rush asks only parent functions first ("+r.join(",")+")");
await p.evaluate(()=>finish());await p.waitForTimeout(400);
// Learn tab: open each Finals lesson without errors
const l=await p.evaluate(()=>{home();const bad=[];for(let i=0;i<LEARNS.F.length;i++){try{openLearn(i);for(let s=0;s<8;s++){lStep=s;renderLearn()}}catch(e){bad.push(i+": "+e.message)}}return bad});
ok(!l.length,"every Finals lesson opens "+l.join(";"));
// other days still work
const o=await p.evaluate(()=>{setDay("5.4");return{d:selDay,eye:$("heroEye").textContent}});
ok(o.d==="5.4"&&/Day 4/.test(o.eye),"Day 4 still opens ("+o.eye+")");
await p.evaluate(()=>setDay("F"));await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT||"finals.png"});
ok(!errs.length,"no page errors "+errs.slice(0,3));
console.log(fails?fails+" FAILED":"all ok");await b.close();
