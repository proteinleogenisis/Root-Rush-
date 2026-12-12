// Dec 11: phone + iPad on one account must see each other's progress. Fake account server (same contract as server/).
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
let server={save:null,puts:0};
const b=await chromium.launch();
async function device(name,vp){const ctx=await b.newContext({viewport:vp});
  await ctx.route(/netlify\.app/,async r=>{const body=JSON.parse(r.request().postData()||"{}");let out={ok:true,user:"rrtestsync"};
    if(body.action==="get"||body.action==="login")out.save=server.save?JSON.parse(JSON.stringify(server.save)):null;
    if(body.action==="put"){server.save=body.save;server.puts++}
    await r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify(out)})});
  await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();
    localStorage.setItem("rootrush_econ",JSON.stringify({coins:0,owned:[],equipped:{},t:1,migr:true}));localStorage.setItem("rootrush_reset52_v1","true");localStorage.setItem("rootrush_finSel","true");localStorage.setItem("rootrush_oldDays","true");
    localStorage.setItem("rootrush_prst",String(Date.UTC(2026,10,20,18)));localStorage.setItem("rootrush_acct",JSON.stringify({user:"rrtestsync",token:"x"}));
    localStorage.setItem("rootrush_passed",JSON.stringify({"5.1":true,"5.2":true,"5.3":true}));localStorage.setItem("rootrush_selDay",JSON.stringify("5.4"))});
  const p=await ctx.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(900);p.ctx=ctx;p.nm=name;return p}
const fg=async p=>{await p.evaluate(()=>{Object.defineProperty(document,"visibilityState",{value:"visible",configurable:true});document.dispatchEvent(new Event("visibilitychange"))});await p.waitForTimeout(900)};
const ans=p=>p.evaluate(()=>{const c=st.cur;if(c.type==="order")c.steps.forEach(x=>tapTile(x,document.createElement("button")));else pickIdx(c.type==="line"?c.segs.indexOf(c.ans):c.opts.indexOf(c.c))});
async function rushRight(p,n,finishIt=true){await p.evaluate(()=>{home();start()});await p.waitForTimeout(300);
  for(let i=0;i<n;i++){const m=await p.evaluate(()=>st.mode);if(m!=="main"){await p.evaluate(()=>{st.mode="main";st.ltDone=true;next()});continue}
    const qn=await p.evaluate(()=>st.qn);await ans(p);await p.waitForTimeout(60);await p.evaluate(q=>{if(!st.done&&st.mode==="main"&&st.qn===q)next()},qn)}
  if(finishIt)await p.evaluate(()=>finish());await p.waitForTimeout(1200)}
const state=p=>p.evaluate(()=>({k:skillOrder("5.4")[0],xp:(sk[skillOrder("5.4")[0]]||{}).xp||0,t:(sk[skillOrder("5.4")[0]]||{}).t||0,m:masteredCount("5.4"),lrn:(learnedBy["5.4"]||[]).length,coins:econ.coins,runs}));

const phone=await device("phone",{width:390,height:844}),ipad=await device("ipad",{width:820,height:1180});
ok(server.puts>=1,"setup: both devices signed in and uploaded ("+server.puts+" uploads)");
// 1. phone plays a full Rush, iPad comes back to the app
await rushRight(phone,6);const a=await state(phone);await fg(ipad);const a2=await state(ipad);console.log("phone",JSON.stringify(a),"ipad",JSON.stringify(a2));
ok(a.xp>0&&a2.xp===a.xp&&a2.t===a.t,"phone's finished Rush shows on the iPad");
ok(a2.coins===a.coins&&a.coins>0,"coins match ("+a.coins+" / "+a2.coins+")");
// 2. iPad finishes a Learn lesson, phone comes back
await ipad.evaluate(()=>{learnedBy["5.4"]=[...new Set([...(learnedBy["5.4"]||[]),0])];persist()});await ipad.waitForTimeout(1500);await fg(phone);
ok((await state(phone)).lrn>=1,"iPad's finished lesson shows on the phone");
// 3. phone answers mid-Rush, then the app is closed (iOS kills it) before the run ends
await rushRight(phone,5,false);const mid=await state(phone);await phone.ctx.close();
await fg(ipad);const c2=await state(ipad);console.log("mid-run phone",JSON.stringify(mid),"ipad",JSON.stringify(c2));
ok(c2.t===mid.t,"answers from a Rush that was closed early still reach the iPad ("+mid.t+" vs "+c2.t+")");
// 4. iPad was open the whole time on a non-Home screen and keeps playing: its upload must not erase the phone's work
const tot=p=>p.evaluate(()=>LESSONS["5.4"].reduce((a,k)=>a+((sk[k]||{}).t||0),0));const t0=await tot(ipad);
await rushRight(ipad,4);const d=await state(ipad),t1=await tot(ipad);ok(d.t>=mid.t&&t1>t0,"iPad keeps the phone's answers after its own Rush ("+t0+" -> "+t1+")");
ok(server.save.skills[d.k].t===d.t,"the account holds the combined progress");
// 5. both open, iPad just sits on Home (no app switch): it picks up the phone's progress within SYNC_EVERY_MS
const phone2=await device("phone2",{width:390,height:844});await ipad.evaluate(()=>home());await rushRight(phone2,4);const want=await tot(phone2);
await ipad.waitForTimeout(32000);ok(await tot(ipad)===want,"an iPad left open on Home catches up on its own ("+want+")");
const line=await ipad.evaluate(()=>$("sync").textContent);ok(/Synced with account rrtestsync/.test(line),"Home says it synced: "+line);
// 6. a device that isn't signed in says so on Home
const lone=await device("lone",{width:390,height:844});const l=await lone.evaluate(()=>{acSignedOut();setSync("local");home();return{t:$("sync").textContent,c:getComputedStyle($("sync")).color}});
ok(/Not signed in/.test(l.t)||/Signed out/.test(l.t),"a signed-out device warns on Home: "+l.t);
ok(!phone.errs.length&&!ipad.errs.length,"no page errors "+phone.errs+ipad.errs);
console.log(fails?fails+" FAILED":"all ok");await b.close();
