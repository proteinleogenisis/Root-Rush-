// Dec 16: the student's account restarts every skill once. Phone + iPad full of old progress, fake account server also full of it.
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "url";
const URL=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const b=await chromium.launch();const OLD=Date.UTC(2026,10,20,18);
const KEYS=["fvert","fend","fqf","fqsol","ffac","gshift"];
const skills=Object.fromEntries(KEYS.map(k=>[k,{r:20,t:25,xp:100,m:true,rec:[1,1,1]}]));
const learnedBy={"5.1":[0,1],F1:[0,1],F2:[0],F3:[0,1],F3div2:[1],finRm1:[1],"5.3v2":[1]};
const passed={"5.1":true,"5.2":true,F1:true};
async function run(user){
  let server={save:{v:1,passed,runs:40,bestBy:{F1:{best:900,dur:60}},day:{streak:6,last:null},skills,hist:[],learnedBy,prst:OLD,updated:1}};
  const dev=async()=>{const ctx=await b.newContext({viewport:{width:393,height:852}});
    await ctx.route(/netlify\.app/,async r=>{const q=JSON.parse(r.request().postData()||"{}"),o={ok:true,user};if(q.action==="get")o.save=server.save;if(q.action==="put")server.save=q.save;
      await r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify(o)})});
    await ctx.addInitScript(a=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();const S=(k,v)=>localStorage.setItem("rootrush_"+k,JSON.stringify(v));
      S("econ",{coins:120,owned:[],equipped:{},t:1,migr:true});S("reset52_v1",true);S("finSel",true);S("prst",a.OLD);S("acct",{user:a.user,token:"x"});S("skills",a.skills);S("passed",a.passed);S("learnedBy",a.learnedBy);S("runs",40);S("selDay","F2")},{OLD,user,skills,passed,learnedBy});
    const p=await ctx.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e)));await p.goto(URL);await p.waitForTimeout(1500);return p};
  const state=p=>p.evaluate(()=>({sk:Object.values(sk).filter(o=>o&&(o.t||o.xp||o.m)).length,passed:Object.keys(passed).filter(d=>passed[d]).length,
    learned:Object.keys(learnedBy).filter(k=>LEARNS[k]&&learnedBy[k].length).length,coins:econ.coins,runs,day:selDay,bak:Object.keys((LS.get("prstBak",{})||{}).skills||{}).length}));
  const phone=await dev(),s1=await state(phone),ipad=await dev(),s2=await state(ipad);
  return{phone,ipad,s1,s2,get server(){return server.save},state}}
const a=await run("nuggetloss");console.log(JSON.stringify(a.s1),JSON.stringify(a.s2));
for(const[n,s]of[["phone",a.s1],["iPad",a.s2]]){ok(!s.sk&&!s.passed&&!s.learned,n+": skills, days and lessons all back to zero");ok(s.coins===120&&s.runs===40,n+": coins and run count kept");ok(s.day==="H1",n+": starts on Chapter 6, section 1");ok(s.bak===KEYS.length,n+": old progress backed up on the device")}
// new progress after the reset survives reloads and reaches the other device
await a.phone.evaluate(()=>{sk.fvert={r:3,t:3,xp:30,rec:[1,1,1]};learnedBy.F3=[1,2];persist()});await a.phone.waitForTimeout(1500);
ok(Object.keys(a.server.skills).filter(k=>a.server.skills[k].t).join()==="fvert","account save holds only the new progress");
for(const p of[a.phone,a.ipad]){await p.reload();await p.waitForTimeout(1500);const r=await p.evaluate(()=>({t:sk.fvert&&sk.fvert.t,l:(learnedBy.F3||[]).join(),o:Object.keys(sk).filter(k=>sk[k].t).length}));ok(r.t===3&&r.l==="1,2"&&r.o===1,"new progress kept after reload, old stays gone "+JSON.stringify(r))}
if(process.env.SHOT)await a.ipad.screenshot({path:process.env.SHOT});
ok(!a.phone.errs.length&&!a.ipad.errs.length,"no page errors "+a.phone.errs+a.ipad.errs);
const o=await run("rrtest1");ok(o.s1.sk===KEYS.length&&o.s1.passed===3,"other accounts untouched "+JSON.stringify(o.s1));
console.log(fails?fails+" FAILED":"all ok");await b.close();
