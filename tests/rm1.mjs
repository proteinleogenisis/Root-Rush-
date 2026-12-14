// Removing cubes/grouping and dividing: no trace in play, and finished lessons keep pointing at the same lesson.
import { chromium } from "playwright";
const b=await chromium.launch();const errs=[];let fail=0;const F=m=>{fail++;console.log("FAIL",m)};
const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/netlify\.app/,r=>r.abort());const p=await ctx.newPage();p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const old=await p.evaluate(()=>({F3:FIN_OLD_LS.F3,F4:FIN_OLD_LS.F4,t3:LEARNS.F3.map(l=>l.title||l.t),t4:LEARNS.F4.map(l=>l.title||l.t)}));
if(!old.F4.some(a=>a[0]==="fcube")||!old.F3.some(a=>a[0]==="fdiv"))F("old layout lost removed skills");
// an old save: every F3 and F4 lesson finished except one fzero and one fpops lesson
const keep3=old.F3.map((a,i)=>i).filter(i=>!(old.F3[i][0]==="fpops"&&old.F3[i][1]===0));const keep4=old.F4.map((a,i)=>i).filter(i=>!(old.F4[i][0]==="fzero"&&old.F4[i][1]===1));
await p.evaluate(([a,c])=>{localStorage.setItem("rootrush_learnedBy",JSON.stringify({F3:a,F4:c,F3div2:[1]}))},[keep3,keep4]);await p.reload();await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const out={};for(const d of ["F1","F2","F3","F4","F5","F6"])out[d]={skills:LESSONS[d],ls:LESSON_SKILL[d].map(a=>a[0])};out.L=learnedBy;
  const q=[];for(const d of ["F3","F4"]){setDay(d);for(let i=0;i<60;i++){const k=pick(LESSONS[d]);q.push(k)}}
  out.genOk=["fcube","fdiv"].map(k=>!!GEN[k]);out.inSkills=SKILLS.filter(s=>["fcube","fdiv"].includes(s.k)).length;out.lt=LTF_SK.flat().filter(k=>["fcube","fdiv"].includes(k)).length;return out});
for(const d of ["F1","F2","F3","F4","F5","F6"]){if(r[d].skills.some(k=>["fcube","fdiv"].includes(k))||r[d].ls.some(k=>["fcube","fdiv"].includes(k)))F(d+" still has removed skill")}
if(r.inSkills||r.lt)F("skills list or lightning still has them "+r.inSkills+" "+r.lt);
const n3=r.F3.ls.length,n4=r.F4.ls.length;
const want3=r.F3.ls.map((k,i)=>i).filter(i=>!(r.F3.ls[i]==="fpops"&&r.F3.ls.indexOf("fpops")===i)),want4=r.F4.ls.map((k,i)=>i).filter(i=>!(r.F4.ls[i]==="fzero"&&i===r.F4.ls.indexOf("fzero")+1));
const eq=(a,b)=>JSON.stringify([...a].sort((x,y)=>x-y))===JSON.stringify(b);
if(!eq(r.L.F3,want3))F("F3 remap "+JSON.stringify(r.L.F3)+" want "+JSON.stringify(want3));
if(!eq(r.L.F4,want4))F("F4 remap "+JSON.stringify(r.L.F4)+" want "+JSON.stringify(want4));
console.log("F3",r.F3.skills.join(","),n3,"lessons; F4",r.F4.skills.join(","),n4,"lessons");
await p.reload();await p.waitForTimeout(600);const again=await p.evaluate(()=>learnedBy);if(!eq(again.F3,want3)||!eq(again.F4,want4))F("second load changed it");
console.log(fail?fail+" FAILED":"all ok",errs.slice(0,2));await b.close();
