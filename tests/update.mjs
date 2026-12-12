// Dec 11: a phone running an old copy reloads itself (on Home only) when the site has a newer version; no reload loop.
import { chromium } from "playwright";
import fs from "fs";import path from "path";import { fileURLToPath } from "url";
const ROOT=process.env.RR||path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
let fails=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
const OLD="Sat, 12 Dec 2026 01:00:00 GMT",NEW="Sat, 12 Dec 2026 02:00:00 GMT";let serverLM=OLD,gets=[];
const b=await chromium.launch();
async function run(midRush){const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/netlify\.app/,r=>r.abort());
  await ctx.route(/^https:\/\/rr\.test\//,async r=>{const u=new URL(r.request().url());let f=u.pathname.replace(/^\/app\//,"")||"index.html";
    if(r.request().method()==="HEAD")return r.fulfill({status:200,headers:{"Last-Modified":serverLM},body:""});
    if(f==="index.html")gets.push(u.search);
    const body=fs.readFileSync(path.join(ROOT,f));await r.fulfill({status:200,headers:{"Last-Modified":f==="index.html"&&u.search.startsWith("?v=")?NEW:OLD,"Content-Type":f.endsWith(".js")?"text/javascript":"text/html"},body})});
  await ctx.addInitScript(m=>{if(sessionStorage.getItem("s"))return;sessionStorage.setItem("s","1");localStorage.clear();if(m)localStorage.setItem("rootrush_x","1")},midRush);
  const p=await ctx.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));gets=[];serverLM=OLD;
  await p.goto("https://rr.test/app/");await p.waitForTimeout(1500);
  const same=await p.evaluate(()=>location.search);ok(same==="","setup: same version on the server, no reload ("+same+")");
  serverLM=NEW;if(midRush)await p.evaluate(()=>{start()});
  await p.evaluate(()=>{upLast=0;updateCheck()});await p.waitForTimeout(2500);
  const s=await p.evaluate(()=>location.search);await ctx.close();return{s,gets:[...gets],errs}}
const a=await run(false);console.log(JSON.stringify(a));
ok(a.s.startsWith("?v="),"newer version on the server: Home reloads with a fresh URL");
ok(a.gets.length===2,"reloads once, no loop ("+a.gets.join(",")+")");
const c=await run(true);ok(c.s==="","never reloads in the middle of a Rush");
ok(!a.errs.length&&!c.errs.length,"no page errors "+a.errs+c.errs);
console.log(fails?fails+" FAILED":"all ok");await b.close();
