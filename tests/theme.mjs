// Champion Ring look (theme.css, theme.js). WebKit, no network except Google Fonts, invented progress only.
//   node theme.mjs                 every part side by side (3 screen sizes x dark and light, speed, and two planted mistakes)
//   node theme.mjs phone dark      one part. SHOT=folder saves a picture of every screen. ONLY=text runs matching screens
// Checks on every screen: page errors, sideways scrolling, text cut off in buttons, buttons under 44px, text contrast.
// Contrast is read from the picture itself: the page is photographed with its text hidden, and each text color is compared with the
// pixels that were behind it (10th percentile), so gradients, facets and pictures count too.
import { webkit } from "playwright";import { spawn } from "child_process";import fs from "fs";
import { fileURLToPath, pathToFileURL } from "url";
const URL0=process.env.URL||pathToFileURL(fileURLToPath(new globalThis.URL("../index.html",import.meta.url))).href;
const SIZES={phone:[393,852],small:[375,667],ipad:[820,1180]},NEED=4.5,NEED_MATH=7,MIN_BTN=43.5,SLOWER_MAX=1.2;
const MATH="#ex,#opts .opt,.l-problem,#lCard .opt,#wfx .wtk,#wfx .pty,#wfx .og .q,.hk-ans";
const [,,A1,A2]=process.argv,SHOT=process.env.SHOT,ONLY=process.env.ONLY;

if(!A1){const parts=[];for(const s of Object.keys(SIZES))for(const c of["dark","light"])parts.push([s,c]);parts.push(["sabotage"],["moments"]);
  const go=p=>new Promise(r=>{const t=Date.now(),c=spawn(process.execPath,[fileURLToPath(import.meta.url),...p],{env:process.env});let o="";c.stdout.on("data",d=>o+=d);c.stderr.on("data",d=>o+=d);c.on("close",x=>r({p:p.join(" "),x,o,t:Date.now()-t}))});
  const res=await Promise.all(parts.map(go));res.push(await go(["speed"]));   // speed runs alone: eight browsers at once would drown a 20% difference
  res.forEach(r=>console.log(`== ${r.p} (${Math.round(r.t/1000)}s)\n${r.o.trim()}`));const bad=res.filter(r=>r.x);console.log(bad.length?bad.length+" PARTS FAILED":"all parts ok");process.exit(bad.length?1:0)}

const b=await webkit.launch();let fails=0;const say=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails++};
async function open(size,scheme,{motion="reduce",noTheme=false,scale=1}={}){
  const [width,height]=SIZES[size],c=await b.newContext({viewport:{width,height},deviceScaleFactor:scale,isMobile:true,hasTouch:true,colorScheme:scheme,reducedMotion:motion});
  await c.route(u=>!/^(file|data)/.test(u.protocol)&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)&&!URL0.startsWith(u.origin),r=>r.abort());
  if(noTheme)await c.route(/theme\.(css|js)/,r=>r.abort());
  await c.addInitScript(()=>{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;const S=(k,v)=>localStorage.setItem("rootrush_"+k,JSON.stringify(v));if(!localStorage.length){S("reset52_v1",true);S("finSel",true)}});
  const p=await c.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e)));await p.goto(URL0);await p.waitForTimeout(500);
  await p.evaluate(()=>{saveEcon=()=>{};persist=()=>{};saveLocal=()=>{};
    window.T={
      seed(o={}){const {sec="H3",full=[],part={},lv=0}=o;document.querySelectorAll(".sheet").forEach(x=>x.classList.add("hidden"));if(calcOpen)toggleCalc(false);if(window.RRWalkFx&&RRWalkFx.stop)RRWalkFx.stop();document.querySelectorAll("#wfx,.moment").forEach(x=>x.remove());pop.classList.remove("on");
        sk={};passed={};learnedBy={};prg=lv?{H:lv}:{};runs=o.runs??9;hist=(o.hist??[3100,5200,4700,6900,8450]).map((s,i)=>({id:i,score:s,focus:i===2?"x":null,d:"2026-12-2"+i,day:"H1"}));acct=null;renderAcct();openSkill=null;
        full.forEach(d=>LESSONS[d].forEach(k=>{sk[k]={t:14,r:12,xp:100,m:true,rec:[1,1,1]}}));Object.entries(part).forEach(([k,v])=>{sk[k]={t:9,r:Math.round(v/12)+1,xp:v,rec:[1,0,1,1]}});
        bestBy={[sec]:{best:o.best??8450,dur:150}};day.last=o.fresh?null:dayKey(new Date(Date.now()-864e5));day.streak=o.fresh?0:4;econ.coins=o.coins??1240;econ.stage=o.stage??2;econ.owned=[];econ.equipped={};learnedBy[sec]=o.learned??[0];selDay=sec;hTab=o.tab||"today";home()},
      mid(x){this.seed({full:["H1","H2"],part:{xlform:60},...x})},
      q(k,fit){start({skill:k});for(let i=0;i<80&&!(st.cur&&!st.cur.type&&(!fit||fit()));i++)next();st.score=1850;st.streak=4;st.right=9;st.total=10;st.time=128;st.ltDone=true;$("sc").textContent="1,850";hudCombo()},
      right(){pickIdx(st.cur.opts.indexOf(st.cur.c))},wrong(){pickIdx(st.cur.opts.findIndex(o=>o!==st.cur.c))}}});
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);return p}

// ---------- the screens: [name, set up, wait ms, long page?] ----------
const STEPS=()=>document.querySelectorAll(".stp-b button").length>=3;
const SCREENS=[
  ["home new",()=>T.seed({sec:"H1",fresh:1,runs:0,hist:[],best:0,coins:0,stage:0,learned:[]}),200,1],
  ["home",()=>T.mid(),200,1],
  ["home section done",()=>T.mid({sec:"H2",learned:[0,1,2]}),200,1],
  ["home prestige ready",()=>T.seed({sec:"H7",full:CH6_IDS}),200,1],
  ["home prestige 2",()=>T.mid({lv:2}),200,1],
  ["home popup",()=>{T.mid();popup('Daily bonus<div style="font-size:18px">+40 🪙 · 5-day streak</div>',"var(--pow)",9e3)},300],
  ["skills",()=>{T.mid({tab:"skills"});document.querySelectorAll("#skills .sk-h")[0].click()},500,1],
  ["skills locked row",()=>{T.mid({tab:"skills"});document.querySelectorAll("#skills .sk-h")[2].click()},500],
  ["progress new",()=>T.seed({sec:"H1",fresh:1,hist:[],tab:"more"}),200,1],
  ["progress",()=>T.mid({tab:"more"}),900,1],
  ["how to play",()=>{T.seed({sec:"H1",fresh:1,hist:[],tab:"more"});const d=document.querySelector("details.how");d.open=true;d.scrollIntoView()},300,1],
  ["learn",()=>{T.mid({learned:[]});openLearn(0)},500,1],
  ["learn steps",()=>{T.mid({learned:[0]});openLearn(1);lStep=LRN()[1].steps.length;renderLearn()},500,1],
  ["learn answer",()=>{T.mid({learned:[0]});openLearn(1);const L=LRN()[1];lStep=L.steps.length;lState={order:[0,1,2,3].slice(0,L.chk.o.length),tried:[(L.chk.a+1)%L.chk.o.length],ok:true};renderLearn()},500,1],
  ["learn graph",()=>{T.mid({sec:"H4",learned:[0]});openLearn(1);lStep=1;renderLearn()},900,1],
  ["learn done",()=>{T.mid({learned:LEARN_ALL()});openLearn(99)},300],
  ["countdown",()=>{T.mid();T.q("xlform");$("cd").textContent="3";$("cd").classList.remove("hidden")},200],
  ["rush",()=>{T.mid();T.q("xgrow")},400,1],
  ["rush log",()=>{T.mid();T.q("xlform")},400,1],
  ["rush graph",()=>{T.mid({sec:"H4"});T.q("xgkey")},700,1],
  ["rush model",()=>{T.mid({sec:"H6"});T.q("xmtype")},700,1],
  ["rush solve",()=>{T.mid({sec:"H5"});T.q("xsame")},700,1],
  ["rush step",()=>{T.mid({sec:"H5"});T.q("xsame");const n=RRSteps.next(),b=[...document.querySelectorAll(".stp-b button")].find(x=>x.textContent===n);if(b)b.click()},1400,1],
  ["rush prestige steps",()=>{T.mid({lv:3});T.q("xlform")},400,1],
  ["rush right",()=>{T.mid();T.q("xlform");next=()=>{};T.right()},300],
  ["rush mastered",()=>{T.mid({part:{xlform:95}});T.q("xlform");next=()=>{};T.right()},300],
  ["rush calculator",()=>{T.mid();T.q("xlform");toggleCalc(true);"8^(2÷3)".split("").forEach(k=>cKey(k));cKey("=")},300],
  ["rush paper",()=>{T.mid();T.q("xlform");toggleCalc(true);$("tpBtn").click()},300],
  ["rush paper only",()=>{T.mid();T.q("xlform");toggleCalc(true);$("pOnly").click()},300],
  ["walkthrough",()=>{if(document.body.classList.contains("paper-only"))$("pOnly").click();T.mid();T.q("xlform");T.wrong()},1500],
  ["walkthrough paused",()=>{T.mid({sec:"H5"});T.q("xsame");T.wrong();setTimeout(()=>{const z=document.querySelector("#wfx .pz");if(z)z.click()},1800)},2700],
  ["walkthrough graph",()=>{T.mid({sec:"H4"});T.q("xgmove");T.wrong()},8000],
  ["walkthrough text",()=>{T.mid();T.q("xlform");T.wrong();setTimeout(()=>document.querySelector("#wfx .txtb").click(),300)},1300],
  ["walkthrough end",()=>{T.mid();T.q("xlform");T.wrong();setTimeout(()=>{const e=document.querySelector("#wfx .end");e.classList.add("on");document.querySelector("#wfx .pz").classList.add("hide")},300)},1300],
  ["wrong, steps on page",()=>{T.mid();T.q("xlform");RRWalkFx.play=()=>{};T.wrong();st.wkN=st.wkAll.length;renderWalkSteps()},700,1],
  ["wrong, first step",()=>{T.mid();T.q("xgrow");RRWalkFx.play=()=>{};T.wrong()},700,1],
  ["lightning",()=>{T.mid();T.q("xlform");startLightning();pop.classList.remove("on")},400,1],
  ["lightning wrong",()=>{T.mid();T.q("xlform");startLightning();ltAnswer(!st.lt.t)},500,1],
  ["result",()=>{T.mid();T.q("xlform");st.score=9200;st.right=17;st.total=19;st.maxStreak=11;st.elapsed=170;st.coinsRun=185;finish();show("end");pop.classList.remove("on")},300,1],
  ["result low",()=>{T.mid({lv:5});T.q("xlform");st.score=300;st.right=1;st.total=6;st.maxStreak=1;st.coinsRun=-12;st.miss={xlform:5};finish();show("end");pop.classList.remove("on")},300,1],
  ["training",()=>{T.mid({part:{xlform:40,xleval:70,xlinv:70}});sk.xlform.rec=[0,0,1,0,0,1,0,0];selDay="H3";showTrain({k:"xlform",d:"H3",acc:.25,oAcc:.86})},300,1],
  ["homework empty",()=>{T.mid();localStorage.removeItem("rootrush_hkLast");openCheck()},200,1],
  ["homework answer",()=>{T.mid();openCheck();$("hkIn").value="2(x+3)^3 − 5 = 49";hkRun();const d=document.querySelector(".hk-st");if(d)d.open=true},300,1],
  ["homework unfinished",()=>{T.mid();openCheck();$("hkIn").value="2(x+";hkRun()},200,1],
  ["account sign in",()=>{T.mid();acOpen(true);$("acErr").textContent="Wrong username or password."},300],
  ["account new",()=>{T.mid();acOpen(true);$("acTabNew").click()},300],
  ["account signed in",()=>{T.mid();$("acctSheet").classList.remove("hidden");$("acOut").classList.add("hidden");$("acIn").classList.remove("hidden");$("acName").textContent="tester"},300],
  ["settings",()=>{T.mid();$("setBtn").click()},300],
  ["prestige sheet",()=>{T.seed({sec:"H7",full:CH6_IDS});prestigeOffer("H")},300],
  ["prestige sheet 5",()=>{T.seed({sec:"H7",full:CH6_IDS,lv:4});prestigeOffer("H")},300],
  ["profile poor",()=>{T.mid({stage:0,coins:120});openProfile()},400,1],
  ["profile can buy",()=>{T.mid({stage:3,coins:9e8});openProfile()},400,1],
  ["profile look back",()=>{T.mid({stage:4,coins:500});openProfile();document.querySelector(".pf-rung.done").click()},400],
  ["profile top",()=>{T.mid({stage:99,coins:5e6});openProfile()},400],
];

// ---------- the measuring ----------
const layout=()=>{const W=innerWidth,out={over:[],cut:[],small:[]},vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=="hidden"&&+c.opacity>.05},nm=e=>(e.id?"#"+e.id:"."+String(e.className.baseVal??e.className).split(" ").join("."))+" "+(e.textContent||"").trim().slice(0,22);
  const top=document.querySelector("#wfx,.moment")||document.querySelector(".sheet:not(.hidden)")||document.body;
  if(document.documentElement.scrollWidth>W+1)out.over.push("page is "+document.documentElement.scrollWidth+" wide on "+W);
  top.querySelectorAll("*").forEach(e=>{if(e.closest("svg,.mh,#casino,#drunk,.cz-strip,.moment")&&e.tagName!=="svg"||!vis(e))return;const r=e.getBoundingClientRect();if((r.right>W+1.5||r.left<-1.5)&&!e.closest(".mh,#drunk,.cz-strip,.fall,#wfx .side:not(.on)")){let q=e.parentElement,h=0;while(q&&!h){h=/auto|scroll/.test(getComputedStyle(q).overflowX);q=q.parentElement}if(!h)out.over.push(nm(e)+" "+Math.round(r.left)+".."+Math.round(r.right))}});
  top.querySelectorAll("button").forEach(b=>{if(!vis(b)||b.closest("#casino,.cz-strip,#wfx .side:not(.on)")||b.classList.contains("cz-strip")||b.classList.contains("inbar"))return;const r=b.getBoundingClientRect();
    const w=document.createTreeWalker(b,4);while(w.nextNode()){const n=w.currentNode;if(!n.nodeValue.trim()||n.parentElement.closest(".mh,svg"))continue;const g=document.createRange();g.selectNodeContents(n);const t=g.getBoundingClientRect();if(t.width&&(t.left<r.left-1||t.right>r.right+1||t.top<r.top-3||t.bottom>r.bottom+3)){out.cut.push(nm(b));break}}
    if(r.height<44-.5||r.width<34)out.small.push(nm(b)+" "+Math.round(r.width)+"x"+Math.round(r.height))});
  return out};
const HIDE="*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}svg text,svg tspan{fill:transparent!important;stroke:none!important}input::placeholder{color:transparent!important}#wfx .pk::after{display:none!important}";   // (the strike through your wrong pick is a mark on the text, not its background)
const texts=MATH=>{const cv=document.createElement("canvas").getContext("2d",{willReadFrequently:true}),rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle="#000";cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},out=[],w=document.createTreeWalker(document.body,4),H=innerHeight,W=innerWidth;
  while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.nodeValue.trim()||e.closest(".mh,script,style,#casino,#drunk,.cz-strip,.pf-av svg,.pf-nav svg,.pf-rav svg,.profbtn"))continue;const g=document.createRange();g.selectNodeContents(n);let r=g.getBoundingClientRect();if(e.closest("svg"))r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.top<0||r.bottom>H||r.left<0||r.right>W)continue;
    const c=getComputedStyle(e);if(c.visibility==="hidden"||c.fontSize==="0px")continue;const lowEl=document.elementFromPoint(r.left+r.width/2,r.bottom-2),topEl=document.elementFromPoint(r.left+r.width/2,r.top+1),under=x=>{const s=x&&x.closest(".calc,.pop,.htabs,#learn>div:first-child,#lAnim");return s&&!s.contains(e)};if(under(lowEl)||under(topEl))continue;   // half under a sheet, popup or sticky row
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!hit||!(e.contains(hit)||(hit.contains(e)&&!/^(BODY|HTML|SECTION)$/.test(hit.tagName)&&!hit.classList.contains("wrap"))||(e.closest("svg")&&hit.closest("svg")===e.closest("svg"))||/^(SECTION)$/.test(hit.tagName)&&hit.contains(e)))continue;
    let op=1;for(let q=e;q&&q.nodeType===1;q=q.parentElement)op*=+getComputedStyle(q).opacity;if(op<.05)continue;const f=rgb(e.closest("svg")?c.fill:c.color);out.push({t:n.nodeValue.trim().slice(0,24),s:(e.closest("[id]")||{}).id+" ."+String(e.className.baseVal??e.className).split(" ")[0],r:[r.left+1,r.top+r.height*.2,r.width-2,r.height*.6],f:f.slice(0,3),a:f[3]*op,m:!!e.closest(MATH)})}
  return out};
const measure=async({png,list,W})=>{const im=new Image();im.src="data:image/png;base64,"+png;await im.decode();const c=document.createElement("canvas");c.width=im.width;c.height=im.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0);const k=im.width/W,D=x.getImageData(0,0,im.width,im.height).data;
  const lin=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4},L=q=>.2126*lin(q[0])+.7152*lin(q[1])+.0722*lin(q[2]);
  return list.map(o=>{const v=[];for(let i=0;i<14;i++)for(let j=0;j<5;j++){const px=Math.min(im.width-1,Math.max(0,Math.round((o.r[0]+o.r[2]*(i+.5)/14)*k))),py=Math.min(im.height-1,Math.max(0,Math.round((o.r[1]+o.r[3]*(j+.5)/5)*k))),q=(py*im.width+px)*4,bg=[D[q],D[q+1],D[q+2]],f=o.f.map((z,n)=>z*o.a+bg[n]*(1-o.a)),a=L(f),b=L(bg);v.push((Math.max(a,b)+.05)/(Math.min(a,b)+.05))}v.sort((a,b)=>a-b);return{...o,k:v[7]}})};
const helper=await(await b.newContext()).newPage();
async function contrast(p,long){const out=[],[W,H]=[p.viewportSize().width,p.viewportSize().height],sheet=await p.evaluate(()=>!!document.querySelector("#wfx,.moment,.sheet:not(.hidden),body.calc-open"));let y=await p.evaluate(()=>scrollY),max=long&&!sheet?await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight):y;if(long&&!sheet)y=0;const seen=new Set;
  for(let i=0;i<9;i++){if(long&&!sheet)await p.evaluate(v=>scrollTo(0,v),y);await p.evaluate(h=>{let s=document.getElementById("tHide")||document.head.appendChild(Object.assign(document.createElement("style"),{id:"tHide"}));s.textContent="#pop{pointer-events:auto!important}";void h},HIDE);
    const list=(await p.evaluate(texts,MATH)).filter(o=>{const k=o.t+o.s+Math.round(o.r[1]+y);return!seen.has(k)&&seen.add(k)});await p.evaluate(h=>{document.getElementById("tHide").textContent+=h},HIDE);const png=(await p.screenshot({animations:"allow"})).toString("base64");await p.evaluate(()=>{document.getElementById("tHide").textContent=""});
    out.push(...await helper.evaluate(measure,{png,list,W}));if(y>=max-2)break;y=Math.min(max,y+H*.75)}
  return out}

async function sweep(size,scheme){
  let p=await open(size,scheme,{scale:SHOT?2:1}),n=0,worst={k:99},worstM={k:99},low=[],small=new Set;const t0=Date.now();if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
  await p.evaluate(()=>{window.LEARN_ALL=()=>LESSON_SKILL.H3?LESSON_SKILL.H3.map((_,i)=>i):[0,1,2,3];window._next=next;window._play=RRWalkFx.play});const bad={over:[],cut:[]};
  for(const [name,f,ms,long] of SCREENS){if(ONLY&&!name.includes(ONLY))continue;n++;
    await p.evaluate(()=>{next=window._next;RRWalkFx.play=window._play;document.querySelectorAll("#wfx").forEach(x=>x.remove());if(st)st.done=true});
    try{await p.evaluate(f)}catch(e){p.errs.push(name+": "+String(e).slice(0,160))}await p.waitForTimeout(ms);
    if(SHOT)await p.screenshot({path:`${SHOT}/${size}-${scheme}-${name.replace(/\W+/g,"_")}.png`,fullPage:!!process.env.FULL&&!!long});
    const l=await p.evaluate(layout);l.over.forEach(x=>bad.over.push(name+": "+x));l.cut.forEach(x=>bad.cut.push(name+": "+x));l.small.forEach(x=>small.add(x));
    for(const o of await contrast(p,long)){if(o.m){if(o.k<worstM.k)worstM={...o,name}}else if(o.k<worst.k)worst={...o,name};if(o.k<(o.m?NEED_MATH:NEED))low.push(`${name}: "${o.t}" (${o.s}) ${o.k.toFixed(2)}`)}}
  const T=`${size} ${scheme}: `;say(!p.errs.length,T+n+" screens, page errors "+(p.errs.length?p.errs.slice(0,6).join(" | "):0));say(!bad.over.length,T+"nothing wider than the screen"+(bad.over.length?": "+bad.over.slice(0,12).join(" | "):""));
  say(!bad.cut.length,T+"no cut text in buttons"+(bad.cut.length?": "+bad.cut.slice(0,12).join(" | "):""));say(!small.size,T+"buttons at least 44px high"+(small.size?": "+[...small].slice(0,14).join(" | "):""));
  say(!low.length,T+`contrast: lowest text ${worst.k.toFixed(2)} ("${worst.t}", ${worst.name}), lowest math ${worstM.k.toFixed(2)} ("${worstM.t}", ${worstM.name})`+(low.length?`\n     ${low.length} too low: `+[...new Set(low)].slice(0,+process.env.N||25).join("\n     "):""));return{low,bad}}

if(A1==="speed"){
  // Home and next() with the theme and with its two files blocked, taking turns so a busy computer hits both. Each run includes the watchers and layout.
  const P={theme:await open("phone","dark"),plain:await open("phone","dark",{noTheme:true})},run=p=>p.evaluate(async()=>{const med=a=>a.sort((x,y)=>x-y)[a.length>>1],go=async(f,n)=>{const t=[];for(let i=0;i<n;i++){const a=performance.now();f();await Promise.resolve();await 0;void document.body.offsetHeight;t.push(performance.now()-a);await new Promise(r=>setTimeout(r,0))}return t.reduce((x,y)=>x+y,0)/n};
    T.mid();const h=await go(home,40),pr=Object.keys(sk);let i=0;const c=await go(()=>{sk.xlform.xp=10*(i++%10);home()},40);T.q("xlform");const x=await go(()=>next(),120);return[h,c,x]});
  const R={theme:[],plain:[]};for(let i=0;i<7;i++)for(const k of i%2?["theme","plain"]:["plain","theme"])R[k].push(await run(P[k]));const med=(k,j)=>R[k].map(r=>r[j]).sort((a,b)=>a-b)[3];
  ["Home, same progress","Home, new progress each time","Rush next()"].forEach((n,j)=>{const a=med("theme",j),c=med("plain",j);say(a<=c*SLOWER_MAX,`${n}: ${a.toFixed(2)} ms with the theme, ${c.toFixed(2)} ms without (${a>=c?"+":""}${Math.round((a/c-1)*100)}%)`)})}
else if(A1==="sabotage"){
  // planted mistakes: the checks above must catch both
  const p=await open("phone","dark");await p.evaluate(()=>{T.mid()});await p.waitForTimeout(200);let l=await p.evaluate(layout),c=(await contrast(p,1)).filter(o=>o.k<(o.m?NEED_MATH:NEED));say(!l.over.length&&!l.cut.length&&!c.length,"clean Home passes first");
  await p.evaluate(()=>{const s=document.createElement("style");s.id="bad";s.textContent="#home .tiles{width:460px}";document.head.appendChild(s)});l=await p.evaluate(layout);say(l.over.length>0,"planted overflow is caught: "+l.over[0]);
  await p.evaluate(()=>{document.getElementById("bad").textContent=".hero-t{color:#4a5a53}"});c=(await contrast(p,1)).filter(o=>o.k<NEED);say(c.length===1,"planted low contrast is caught: "+(c[0]?`"${c[0].t}" ${c[0].k.toFixed(2)}`:"no"));
  await p.evaluate(()=>{document.getElementById("bad").textContent="#start{width:90px;white-space:nowrap}"});l=await p.evaluate(layout);say(l.cut.length>0,"planted cut button text is caught: "+l.cut[0])}
else if(A1==="moments"){
  // stone set (in the run), section done, prestige: they play, a tap ends them, reduced motion skips them, the run is not held up
  if(SHOT)fs.mkdirSync(SHOT,{recursive:true});const p=await open("phone",A2||"dark",{motion:"no-preference",scale:SHOT?2:1}),frames=async(n,sel,ts)=>{if(!SHOT)return;for(const t of ts){await p.evaluate(([sel,t])=>document.querySelector(sel).getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=t}),[sel,t]);await p.screenshot({path:`${SHOT}/m-${n}-${t}.png`})}await p.evaluate(sel=>document.querySelector(sel)?.getAnimations({subtree:true}).forEach(a=>a.play()),sel)};
  const master=p=>p.evaluate(async()=>{T.mid({part:{xlform:95}});T.q("xlform");const q=st.qn,a=performance.now();T.right();while(st.qn===q&&performance.now()-a<3000)await new Promise(r=>setTimeout(r,5));return{ms:Math.round(performance.now()-a),svg:!!pop.querySelector(".sett"),q:pop.getBoundingClientRect().bottom<=$("qt").getBoundingClientRect().top}});
  const m=await master(p);say(m.svg&&m.q&&m.ms<600,`stone set plays over the score, question uncovered, next question after ${m.ms} ms`);await frames("mastered",".pop",[150,450,900,1200]);await master(p);
  await p.touchscreen.tap(100,240);say(await p.evaluate(()=>!pop.classList.contains("on")),"a tap ends it");
  await master(p);const t0=Date.now();await p.waitForFunction(()=>!pop.classList.contains("on"));say(Date.now()-t0<1500,`it ends by itself (${Date.now()-t0} ms after the next question)`);
  const section=()=>p.evaluate(()=>{T.seed({sec:"H7",full:["H1","H2","H3","H4","H5","H6"],part:{xlsolve:95}});sk.xlprop={t:9,r:9,xp:100,m:true,rec:[1]};T.q("xlsolve");T.right();finish()}),gone=()=>p.waitForFunction(()=>!document.querySelector(".moment"),null,{timeout:6000}).then(()=>1,()=>0);
  await section();await p.waitForTimeout(60);say(await p.evaluate(()=>/complete/.test(document.querySelector(".moment")?.textContent||"")),"section done plays on the result screen");await frames("section",".moment",[600,1100,2300]);await p.touchscreen.tap(200,500);say(await gone(),"a tap ends it");
  const pres=()=>p.evaluate(()=>{T.seed({sec:"H7",full:CH6_IDS,lv:1});prestigeOffer("H");$("pgGo").click()});await pres();await p.waitForTimeout(60);say(await p.evaluate(()=>/Prestige II/.test(document.querySelector(".moment")?.textContent||"")&&prg.H===2&&document.documentElement.dataset.prg==="2"),"prestige plays, metal changes with it");await frames("prestige",".moment",[300,850,1400,2600]);say(await gone(),"it ends by itself");
  const c=await open("phone","dark"),r=await master(c);await c.evaluate(()=>{T.seed({sec:"H7",full:CH6_IDS});prestigeOffer("H");$("pgGo").click()});await c.waitForTimeout(100);say(!r.svg&&await c.evaluate(()=>!document.querySelector(".moment")&&prg.H===1),"reduced motion: no animation, everything still counts");
  if(SHOT)for(let n=0;n<6;n++){await c.evaluate(n=>T.mid({lv:n,part:{xlform:100,xleval:80,xlinv:30}}),n);await c.waitForTimeout(150);await c.screenshot({path:`${SHOT}/prg-${n}-home.png`});await c.evaluate(()=>{T.q("xlinv");st.score=14200;st.right=17;st.total=19;st.coinsRun=185;finish();show("end");pop.classList.remove("on")});await c.waitForTimeout(150);await c.screenshot({path:`${SHOT}/prg-${n}-end.png`})}
  say(!p.errs.length&&!c.errs.length,"page errors "+(p.errs.concat(c.errs).join(" | ")||0))}
else await sweep(A1,A2||"dark");
await b.close();console.log(fails?fails+" FAILED":"all ok");process.exit(fails?1:0);
