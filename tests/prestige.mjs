// Dec 24: Chapter 6 on Home, prestige (offer, harder rules, keeps coins) and how it syncs between two devices.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();let server=null;
const dev=async()=>{const ctx=await b.newContext({viewport:{width:393,height:852},colorScheme:"dark"});
  await ctx.route(/netlify\.app/,async r=>{const q=JSON.parse(r.request().postData()||"{}"),o={ok:true,user:"rrtestp"};if(q.action==="get")o.save=server;if(q.action==="put")server=q.save;
    await r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify(o)})});
  await ctx.addInitScript(()=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();const S=(k,v)=>localStorage.setItem("rootrush_"+k,JSON.stringify(v));
    S("econ",{coins:500,owned:[],equipped:{},t:1,migr:true});S("reset52_v1",true);S("finSel",true);S("acct",{user:"rrtestp",token:"x"});S("runs",7);S("fallOn",true);S("skills",{fvert:{r:9,t:9,xp:90,rec:[1]}})});
  const p=await ctx.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(1300);return p};
const A=await dev(),B=await dev();
const h=await A.evaluate(()=>({d:selDay,eye:heroEye.textContent,ch:[...document.querySelectorAll("#chaps button")].map(x=>x.textContent),n:document.querySelectorAll("#dsw button").length,up:!!document.querySelector(".prg-up")}));
ok(h.d==="H1"&&/Chapter 6 · Section 1 of 7/.test(h.eye)&&h.n===7,"opens on Chapter 6 "+JSON.stringify(h));ok(!h.up,"no prestige button before mastery");
const f=await A.evaluate(()=>{document.querySelectorAll("#chaps button")[1].click();return{d:selDay,n:document.querySelectorAll("#dsw button").length,x:xpOf("fvert")}});ok(f.d==="F1"&&f.n===6&&f.x===90,"Fall review keeps its sections and progress "+JSON.stringify(f));
// master the chapter, bonuses marked
await A.evaluate(()=>{CH6_IDS.forEach(d=>LESSONS[d].forEach(k=>{sk[k]={r:12,t:12,xp:100,m:true,rec:[1,1]}}));learnedBy.H1=[0];setDay("H1");home()});await A.waitForTimeout(1500);
const m=await A.evaluate(()=>({up:(document.querySelector(".prg-up")||{}).textContent,coins:econ.coins,done:chapDone("H"),f:chapDone("F")}));ok(m.up==="Prestige I"&&m.done&&!m.f,"offer appears when the chapter is mastered");
if(process.env.SHOT)await A.screenshot({path:process.env.SHOT+"/pg1.png"});
await B.evaluate(()=>pushCloud());await B.waitForTimeout(700);ok(await B.evaluate(()=>chapDone("H")),"other device sees the mastered chapter");
await A.click(".prg-up");await A.waitForTimeout(400);if(process.env.SHOT)await A.screenshot({path:process.env.SHOT+"/pg2.png"});await A.click("#pgGo");await A.waitForTimeout(1500);
const st=p=>p.evaluate(()=>({prg:JSON.stringify(prg),sk:LESSONS.H1.concat(LESSONS.H7).filter(k=>xpOf(k)).length,pass:CH6_IDS.filter(d=>passed[d]).length,coins:econ.coins,fv:xpOf("fvert"),l:(learnedBy.H1||[]).length}));
const a=await st(A);ok(a.prg==='{"H":1}'&&!a.sk&&!a.pass&&a.coins===m.coins&&a.fv===90&&a.l===1,"prestige restarts only that chapter, keeps coins and lessons "+JSON.stringify(a));
await B.evaluate(()=>pushCloud());await B.waitForTimeout(900);const bb=await st(B);ok(bb.prg==='{"H":1}'&&!bb.sk&&!bb.pass&&bb.fv===90,"the other device follows "+JSON.stringify(bb));
await A.evaluate(()=>pushCloud());await A.waitForTimeout(900);const a2=await st(A);ok(!a2.sk&&!a2.pass,"old progress does not come back");
// harder: steps wait behind a button and halve the gain
const ask=async()=>{await A.evaluate(()=>{setDay("H1");start({skill:"xgrow"});st.ltDone=true;st.time=170});await A.waitForTimeout(400)};
await ask();ok(await A.evaluate(()=>!!document.querySelector(".stp-ask")&&!document.querySelector(".stp-b")),"steps wait behind a button");
const g1=await A.evaluate(()=>{const x=xpOf(st.cur.key);const k=st.cur.key;pickIdx(st.cur.opts.indexOf(st.cur.c));return xpOf(k)-x});ok(g1===8,"right answer gives 8, not 10 ("+g1+")");
await A.waitForTimeout(500);await ask();const g2=await A.evaluate(()=>{const k=st.cur.key,x=xpOf(k);document.querySelector(".stp-ask").click();const n=document.querySelectorAll(".stp-b button").length;pickIdx(st.cur.opts.indexOf(st.cur.c));return[n,xpOf(k)-x]});ok(g2[0]>=3&&g2[1]===4,"with steps it gives half ("+g2+")");
const c=await A.evaluate(()=>["log₂(8)","log(1000)","ln(e^2)","2ln(5)","log(0)","3e"].map(s=>Math.round(cEval(s)*1000)/1000));ok(JSON.stringify(c)==="[3,3,2,3.219,null,8.155]","calculator logs "+JSON.stringify(c));
ok(!A.errs.length&&!B.errs.length,"no page errors "+A.errs+B.errs);console.log(fails?fails+" FAILED":"all ok");await b.close();
