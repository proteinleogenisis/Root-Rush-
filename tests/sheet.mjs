// Finals questions copy the review sheet (Dec 15). In the real page: every sheet problem except 38-44 shows up, the two
// removed skills stay gone, no caption says "trinomial" on a line that is not three terms, no 4-term polynomial is asked
// to be factored, every step picture draws, and no question still comes from the old generators.
import { webkit, devices } from "playwright";
const b=await webkit.launch();const p=await b.newPage({...devices["iPhone 14 Pro"],viewport:{width:393,height:852},colorScheme:"dark"});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const bad=new Set(),seen=new Set(),types={};let n=0,viz=0;const txt=h=>{const d=document.createElement("div");d.innerHTML=String(h);d.querySelectorAll("svg,.fml").forEach(x=>x.remove());return d.textContent.trim()};
 const nTerms=s=>{s=s.replace(/^[a-z]\(x\) = /,"").replace(/ = 0$/,"");return /[()=]/.test(s)||!/x/.test(s)?0:s.split(/ [+−] /).length};
 const keys=FIN_IDS.flatMap(d=>LESSONS[d]);if(keys.some(k=>["fcube","fdiv"].includes(k)))bad.add("a removed skill is back");
 const el=document.createElement("div");el.style.cssText="position:fixed;left:0;top:0;width:357px;height:380px";document.body.appendChild(el);
 for(const k of keys)for(let i=0;i<300;i++){n++;let q;try{q=GEN[k]()}catch(e){bad.add(k+" throws "+e);break}
  if(k!=="fpar"){if(!q._n){bad.add(k+": not a sheet question: "+txt(q.ex));continue}seen.add(q._n)}
  if(q._n>=38&&q._n<=44)bad.add("removed problem "+q._n);
  if(["ffac","fqsol","fzero"].includes(k)&&nTerms(txt(q.ex))>3)bad.add(k+": 4 terms to factor: "+txt(q.ex));
  if(new Set([q.c,...q.w].map(txt)).size!==4)bad.add(k+": choices repeat");
  for(const s of q.walk){const t=nTerms(txt(s[0]));if(/trinomial/i.test(s[1])&&t&&t!==3)bad.add(k+": says trinomial on "+txt(s[0]));
   if(s[1].split(/\s+/).length>10)bad.add(k+": long caption "+s[1]);
   if(s[2]){viz++;types[s[2].t]=(types[s[2].t]||0)+1;if(i<25){el.innerHTML="";const o=RRViz.render(el,s[2],{});if(!o||!el.childElementCount)bad.add(k+": picture did not draw: "+JSON.stringify(s[2]))}}}
 }el.remove();
 const want=[];for(let i=1;i<=70;i++)if(!(i>=38&&i<=44))want.push(i);const miss=want.filter(i=>!seen.has(i));if(miss.length)bad.add("never asked: #"+miss.join(", #"));
 return{n,viz,types,covered:seen.size,nbad:bad.size,bad:[...bad].slice(0,15)}});
console.log(JSON.stringify(r,null,1));console.log(r.nbad||errs.length||!r.viz?"FAILED":"all ok",errs.slice(0,2));await b.close();
