// Dec 11: Finals week day. Top of Home, every skill works at every tier, easy-to-hard order, gets harder as mastery grows.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
await ctx.route(/netlify\.app/,r=>r.abort());
await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();
  localStorage.setItem("rootrush_econ",JSON.stringify({coins:100,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true");localStorage.setItem("rootrush_ch6Sel","true");localStorage.setItem("rootrush_fallOn","true");
  localStorage.setItem("rootrush_passed",JSON.stringify({"5.1":true,"5.2":true,"5.3":true}));localStorage.setItem("rootrush_selDay",JSON.stringify("5.4"))});
const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(700);
const h=await p.evaluate(()=>({day:selDay,eye:$("heroEye").textContent,btns:[...document.querySelectorAll("#dsw button")].map(b=>b.textContent),
  all:FIN_IDS.flatMap(d=>LESSONS[d]),cur:curSkill("F1"),units:Object.keys(FIN_UNITS).length,les:FIN_IDS.every(d=>LEARNS[d].length===LESSON_SKILL[d].length&&LEARNS[d].length>=LESSONS[d].length),mTxt:$("mTxt").textContent}));
console.log(JSON.stringify(h));
ok(h.units===30,"all unit files loaded (15 Finals + 15 Chapter 6 skills, got "+h.units+")");
ok(h.day==="F1"&&/Section 1 of 6/.test(h.eye),"opens on Finals section 1 ("+h.eye+")");
ok(h.btns.length===6&&!h.btns.some(t=>/Day/.test(t)),"top row = 6 Finals sections, no old days ("+h.btns.join(" | ")+")");
ok(h.all.length===17&&new Set(h.all).size===17&&!h.all.includes("fcube")&&!h.all.includes("fdiv"),"17 skills across the sections, cubes and dividing removed");
ok(h.cur==="fpar"&&/Now: Parent functions/.test(h.mTxt),"section 1 starts with the easiest skill: parent functions");
ok(h.les,"every section's lessons map to its skills");
const gr=await p.evaluate(()=>{FIN_TEST_ONLY=false;let a=0,z=0;for(let i=0;i<200;i++){sk.fpar={r:1,t:1,xp:50,rec:[1]};if(/<svg/.test(GEN.fpar().ex))a++;sk.fzero={r:1,t:1,xp:90,rec:[1]};const q=GEN.fzero();if(/Crosses|Touches/.test(q.ex))z=-999;if(/<svg/.test(q.ex))z++}delete sk.fpar;delete sk.fzero;return{a,z}});
ok(gr.a===200&&gr.z>0,"graph questions draw the graph, never describe it in words ("+JSON.stringify(gr)+")");
// every skill at every tier: 150 questions each, 4 distinct choices, nothing broken
const g=await p.evaluate(()=>{const out=[];FIN_IDS.flatMap(d=>LESSONS[d]).forEach(k=>{[0,45,85].forEach(xp=>{sk[k]={r:1,t:1,xp,rec:[1]};let bad="";
  for(let i=0;i<150&&!bad;i++){let q;try{q=GEN[k]()}catch(e){bad="throws "+e.message;break}
    const ch=q.type==="order"||q.type==="line"?["x","y","z","w"]:[q.c,...(q.w||[])];
    if(new Set(ch).size<4&&q.type!=="order"&&q.type!=="line")bad="choices "+JSON.stringify(ch);
    if(/NaN|undefined|\[object/.test(q.q+ch.join("|")+JSON.stringify(q.walk||"")))bad="junk "+q.q}
  if(bad)out.push(k+"@"+xp+": "+bad)})});FIN_IDS.flatMap(d=>LESSONS[d]).forEach(k=>delete sk[k]);return out});
ok(!g.length,"every Finals skill makes good questions at all 3 tiers "+g.slice(0,5).join(" ; "));
// tiers follow mastery: spy on the unit generator
const t=await p.evaluate(()=>{FIN_TEST_ONLY=false;const S=FIN_UNITS.ffac,seen=[],o=S.gen;S.gen=x=>{seen.push(x);return o(x)};
  [0,39,40,79,80,100].forEach(xp=>{sk.ffac={r:1,t:1,xp,rec:[1]};GEN.ffac()});S.gen=o;delete sk.ffac;return seen});
ok(JSON.stringify(t)==="[0,0,1,1,2,2]","questions get harder as mastery grows (tiers "+t+")");
// Dec 14: test-only mode (student: "just questions that would be on the test"): every question review-sheet level, no warm-up types
const to=await p.evaluate(()=>{FIN_TEST_ONLY=true;let low=0,extra=0,n=0;const keys=FIN_IDS.flatMap(d=>LESSONS[d]);for(const k of keys)for(const xp of [0,30,60,95])for(let i=0;i<15;i++){sk[k]={r:1,t:1,xp,rec:[1]};if(finTier(k)!==2)low++;const q=GEN[k]();n++;if(q._recipe||q._method||q._next||/RECIPE|NEXT STEP|PICK THE WORK|What do you do/i.test(String(q.q)))extra++;delete sk[k]}return{low,extra,n}});
ok(to.low===0&&to.extra===0&&to.n>500,"test-only: every Finals question is review-sheet level, no recipe/method/pick-the-work ("+JSON.stringify(to)+")");
const tr=await p.evaluate(()=>{FIN_TEST_ONLY=false;const seen=new Set();sk.froot={r:1,t:1,xp:0,rec:[1]};const o=GEN.bottom;let n=0;GEN.bottom=()=>{n++;return o()};for(let i=0;i<20;i++)GEN.froot();GEN.bottom=o;delete sk.froot;return n});
ok(tr===20,"a chapter 5 review skill starts with its easiest question type ("+tr+"/20)");
// lightning: at least 5 per skill
const lt=await p.evaluate(()=>FIN_IDS.flatMap(d=>LESSONS[d]).map(k=>[k,LTF_SK.filter(s=>s.includes(k)).length]).filter(([k,n])=>n<5));
ok(!lt.length,"every Finals skill has at least 5 lightning items "+JSON.stringify(lt));
// Rush on Finals asks only the current skill, at tier 0 first
await p.evaluate(()=>{home();start()});await p.waitForTimeout(300);
const r=[];for(let i=0;i<6;i++){const s=await p.evaluate(()=>({k:st.cur.key,m:st.mode}));if(s.m!=="main"){await p.evaluate(()=>{st.mode="main";st.ltDone=true;next()});continue}r.push(s.k);
  const qn=await p.evaluate(()=>st.qn);await p.evaluate(()=>{const c=st.cur;if(c.type==="order")c.steps.forEach(x=>tapTile(x,document.createElement("button")));else pickIdx(c.type==="line"?c.segs.indexOf(c.ans):c.opts.indexOf(c.c))});
  await p.waitForTimeout(60);await p.evaluate(q=>{if(!st.done&&st.mode==="main"&&st.qn===q)next()},qn)}
ok(r.length>=5&&r.every(k=>k==="fpar"),"Finals Rush asks only parent functions first ("+r.join(",")+")");
await p.evaluate(()=>finish());await p.waitForTimeout(400);
// Learn tab: open each Finals lesson without errors
const l=await p.evaluate(()=>{home();const bad=[];for(const d of FIN_IDS){setDay(d);for(let i=0;i<LEARNS[d].length;i++){try{openLearn(i);for(let s=0;s<8;s++){lStep=s;renderLearn()}}catch(e){bad.push(d+" "+i+": "+e.message)}}}return bad});
ok(!l.length,"every Finals lesson opens "+l.join(";"));
// other days still work
const o=await p.evaluate(()=>{setDay("F5");return{d:selDay,c:curSkill("F5"),eye:$("heroEye").textContent}});
ok(o.d==="F5"&&o.c==="fqsol"&&/Section 5/.test(o.eye),"another section opens on its own first skill ("+o.c+")");
await p.evaluate(()=>setDay("F1"));await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT||"finals.png"});
ok(!errs.length,"no page errors "+errs.slice(0,3));
console.log(fails?fails+" FAILED":"all ok");await b.close();
