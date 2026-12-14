import { chromium } from "playwright";
const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const out={};let bad=[];const ex={};for(const k of ["ffac","fcube","fqsol","fpops","fdiv","fcmul","fqf","fvert","fpev","fdisc","fpar","fend"])for(const xp of [0,50,90])for(let i=0;i<300;i++){sk[k]={r:1,t:1,xp,rec:[1]};const q=GEN[k]();delete sk[k];
 const t=q._method?"method":q._recipe?"recipe":q._next!=null?"pick":"full";const key=k+" xp"+xp;out[key]=out[key]||{};out[key][t]=(out[key][t]||0)+1;
 const all=[q.c,...q.w];if(new Set(all).size!==4||all.some(x=>/undefined|NaN/.test(String(x)))||(xp<80&&!q._method&&!/class="fml/.test(q.q)&&["ffac","fcube","fqsol","fpops","fdiv","fcmul","fqf","fvert","fpev","fdisc","fpar","fend"].includes(k)))bad.push(k+" "+t+" "+q.ex+" "+JSON.stringify(all).slice(0,120)+(/fml rule/.test(q.q)?"":" NO-RULE"));
 if(t==="method"&&/fml/.test(q.q))bad.push("method shows card "+q.ex);if(t==="method"&&!ex[k+q.c]){ex[k+q.c]=1;bad.length<0||0;out.samples=(out.samples||[]);out.samples.push(k+" | "+q.ex.replace(/<[^>]+>/g,"")+" => "+q.c+"  [x: "+q.w.join(" / ")+"]")}}
 return {out,bad:bad.slice(0,6),nbad:bad.length}});
for(const k in r.out)if(k!=="samples")console.log(k,JSON.stringify(r.out[k]));console.log(r.out.samples.join("\n"));console.log("bad",r.nbad,r.bad,errs.slice(0,2));await b.close();
