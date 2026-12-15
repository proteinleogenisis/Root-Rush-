// Independent check of the recipe questions: the right answer is right and every wrong choice is wrong.
import { chromium } from "playwright";
const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
const qs=await p.evaluate(()=>{FIN_TEST_ONLY=false;const out=[];for(const k of ["fcube","fqf","fdisc","fcmul","fvert","fdiv","fpev"].filter(k=>typeof GEN[k]==="function"))for(let i=0;i<500;i++){sk[k]={r:1,t:1,xp:(i%2)*45,rec:[1]};const q=GEN[k]();if(q._recipe)out.push({k,kind:q._recipe,q:q.q.replace(/<[^>]+>/g," "),ex:q.ex,c:q.c,w:q.w,in:q._in,walk:q.walk.map(s=>s[0])});delete sk[k]}return out});
const js=s=>s.replace(/−/g,"-").replace(/([a-z]|\d+)²/g,"($1**2)").replace(/([a-z]|\d+)³/g,"($1**3)").replace(/²/g,"**2").replace(/³/g,"**3").replace(/(\d)([a-z(])/g,"$1*$2").replace(/\)([a-z(\d])/g,")*$1").replace(/([a-z])\(/g,"$1*(").replace(/·/g,"*");
const ev=(s,v,x)=>Function(v,"return "+js(s))(x);
const num=s=>+s.replace(/−/g,"-");
let fail=0,n=0;const F=(m)=>{fail++;if(fail<8)console.log("FAIL",m)};const by={};
for(const q of qs){n++;by[q.k+":"+q.kind]=(by[q.k+":"+q.kind]||0)+1;const all=[q.c,...q.w];if(new Set(all).size!==4)F("dup "+JSON.stringify(q));
 const right=s=>{switch(q.kind){
  case "b":{const N=+q.q.match(/b³ = (\d+)/)[1];return num(s)**3===N}
  case "a":{const m=q.q.match(/a³ = (\d+)([a-z])³/);const t=s.match(/^(\d*)([a-z])$/);return !!t&&t[2]===m[2]&&(+t[1]||1)**3===+m[1]}
  case "signs":case "join":{const src=q.kind==="signs"?q.ex:q.q.split(". Write")[0].replace(/^\s*Recipe\s*/,"").trim();const v=(src.match(/[a-z]/)||["x"])[0];return [2,3,-1.5,5].every(x=>Math.abs(ev(src,v,x)-ev(s,v,x))<1e-6)}
  case "first":case "second":{const T=q.ex.split(/ (?=[+−] )/).map(t=>t.replace(/ /g,"").replace(/^\+/,""));const v=(q.ex.match(/[a-z]/)||["x"])[0];const pair=q.kind==="first"?T.slice(0,2):T.slice(2);
    // the shared factor g is right if pair/g gives the same bracket for both halves (inside(first) == inside(second))
    const inside=(pr,g)=>[2,3,5].map(x=>(ev(pr[0],v,x)/ev(g,v,x))+"|"+(ev(pr[1],v,x)/ev(g,v,x)));
    const g1=q.kind==="first"?s:null;const other=q.walk.find(l=>/\)\s*[+−]\s*[^()]*\(/.test(l));const m=other.replace(/−/g,"-").match(/^(.+?)\((.+?)\) ([+-]) (.+?)\((.+?)\)$/);const br=m[2];
    return [2,3,5].every(x=>Math.abs((ev(pair[0],v,x)+ev(pair[1],v,x))-ev(s,v,x)*ev(br,v,x))<1e-6)}
  case "abc":{const {a,b:bb,c}=q.in;return s===`a = ${a<0?"−":""}${Math.abs(a)}, b = ${bb<0?"−":""}${Math.abs(bb)}, c = ${c<0?"−":""}${Math.abs(c)}`}
  case "D":{const {a,b:bb,c}=q.in;return num(s)===bb*bb-4*a*c}
  case "count":{const D=num(q.ex);return s===(D>0?"Two real solutions":D===0?"One real solution":"Two imaginary solutions")}
  case "plug":{const {a,b:bb,c}=q.in;const D=bb*bb-4*a*c;const m=s.replace(/−/g,"-").match(/^x = \((-?\d+) ± (\d+)\)\/(-?\d+)$/);return !!m&&+m[1]===-bb&&(+m[2])**2===D&&+m[3]===2*a}
  case "i2":{const n=num(q.ex.replace(/i² = \?/,"").trim()||"1");return /^[−\d]+$/.test(s)&&num(s)===-n}
  case "h":{const m=q.q.replace(/−/g,"-").match(/a = (-?\d+), b = (-?\d+)/);return s.replace(/−/g,"-")==="x = "+(-(+m[2])/(2*+m[1]))}
  case "k":{const m=q.ex.replace(/−/g,"-").match(/x ([+-]) (\d+)/);return num(s)===(m[1]==="-"?+m[2]:-m[2])}
  case "pow":{const m=q.ex.replace(/−/g,"-").match(/\((-?\d+)\)([²³])/);return num(s)===(+m[1])**(m[2]==="²"?2:3)}
  default:F("unknown kind "+q.kind);return false}};
 try{if(!right(q.c))F("right answer wrong: "+q.k+" "+q.kind+" "+q.ex+" | "+q.q+" -> "+q.c);q.w.forEach(w=>{if(right(w))F("wrong choice is right: "+q.k+" "+q.kind+" "+q.ex+" -> "+w)})}catch(e){F("check error "+q.kind+" "+e.message+" "+q.c)}}
console.log(JSON.stringify(by));console.log(n+" recipe questions, "+(fail?fail+" FAILED":"all ok"),errs.slice(0,2));await b.close();
