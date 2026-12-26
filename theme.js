// Champion Ring (Dec 24): draws the stones and rings theme.css cannot, and plays the stone-setting moments.
// It only watches the page (MutationObserver) and never replaces an app function, so the app runs the same without this file.
(()=>{
  "use strict";
  const MASTER_POP_MS=1200,SECTION_MS=3200,PRESTIGE_MS=4200;   // how long each moment stays; a tap ends it sooner
  const FONTS="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&family=Nunito:wght@600..900&display=swap";
  // Archivo has no superscript minus: only that sign and its neighbours come from Fira Sans (about 2 KB)
  const SIGNS="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@500&display=swap&text="+encodeURIComponent("⁻ˣₑ⁰¹⁴⁵⁶⁷⁸⁹ⁿ");
  const RANKS=[[0,"Square one"],[6000,"Root apprentice"],[12000,"Exponent ace"],[18000,"Radical legend"]];
  // one cut, stone and metal per prestige level. ramp: brightest facet to darkest
  const LEVELS=[{cut:"emerald",stone:"Coral",metal:"platinum",ramp:["#ffc3a3","#f58d63","#d85a30","#a63a17","#5f1c09"]},
    {cut:"hex",stone:"Amber",metal:"bronze",ramp:["#fff0b8","#ffcf4d","#eda312","#b26f06","#683c02"]},
    {cut:"cushion",stone:"Emerald",metal:"yellow gold",ramp:["#c5ffdc","#53d892","#159a5a","#0b6a3d","#053a21"]},
    {cut:"marquise",stone:"Sapphire",metal:"blue steel",ramp:["#cfeaff","#5fb4f0","#1c7cc4","#0f5187","#072c4d"]},
    {cut:"radiant",stone:"Black opal",metal:"rose gold",ramp:["#ffd9ec","#e879b4","#6b3550","#33202c","#160e14"]},
    {cut:"oval",stone:"Diamond",metal:"black",ramp:["#ffffff","#f1fbff","#c9e2ea","#8fb2be","#4e6c78"]}];
  const WHITE=["#ffffff","#e4ebe8","#b7c4be","#81918a","#4a5a53"],ROMAN=["","I","II","III","IV","V"];
  const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg";
  const mq=q=>window.matchMedia?matchMedia(q):{matches:false},darkQ={matches:true}/* always dark, student request */,calmQ=mq("(prefers-reduced-motion:reduce)");
  const safe=f=>(...a)=>{try{return f(...a)}catch(e){}};

  // ---------- fonts ----------
  const link=(href)=>{const l=document.createElement("link");l.rel="stylesheet";l.href=href;document.head.appendChild(l)};
  link(FONTS);
  if(window.fetch&&/^https?:$/.test(new URL(SIGNS).protocol))fetch(SIGNS).then(r=>r.ok?r.text():"").then(t=>{if(!t)return;const s=document.createElement("style");s.textContent=t.replace(/'Fira Sans'/g,"'RR Signs'").replace(/font-weight:\s*500/g,"font-weight:400 800");document.head.appendChild(s)}).catch(()=>{});

  // ---------- icons ----------
  const COIN=typeof IC==="object"?IC.coin:"",LOCK='<rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',PAPER='<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 9h6M9 13h6"/>',HEAD='<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>';
  const ico=(p,c)=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${p}</svg>`;
  const EMO={"🪙":ico(COIN,"coin"),"🔒":ico(LOCK,"lock-i"),"📄":ico(PAPER,"coin"),"🎰":"","👤":ico(HEAD,"")},EMO_RE=/🪙|🔒|📄|🎰|👤/;
  function icons(root){if(!root||!EMO_RE.test(root.textContent))return;const w=document.createTreeWalker(root,4),hit=[];while(w.nextNode())if(EMO_RE.test(w.currentNode.nodeValue))hit.push(w.currentNode);
    hit.forEach(n=>{const s=document.createElement("span");s.style.display="contents";s.innerHTML=n.nodeValue.replace(/[&<]/g,c=>c==="&"?"&amp;":"&lt;").replace(/(🪙|🔒|📄|🎰|👤) ?/g,(m,e)=>EMO[e]+(m.length>e.length&&EMO[e]?" ":""));n.replaceWith(s)})}

  // ---------- soft stones ----------
  // Smooth rounded stones (Dec 26: the student found the hard facets tiring). The stone fills from the left with progress.
  const SOFTEN=.16;   // how much the stone colors are toned down: 0 = full color, .3 = very quiet
  const polar=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*2*Math.PI)),sp=(v,e)=>Math.sign(v)*Math.abs(v)**e,sq=e=>(w,h)=>polar(48,t=>[w*sp(Math.cos(t),e),h*sp(Math.sin(t),e)]);
  const CUTS={emerald:sq(.5),hex:(w,h)=>[[-w+h*.8,-h],[w-h*.8,-h],[w,0],[w-h*.8,h],[-w+h*.8,h],[-w,0]],cushion:sq(.7),marquise:(w,h)=>[...Array(24).keys()].map(i=>{const x=1-i/12;return[w*x,h*(1-x*x)]}).concat([...Array(24).keys()].map(i=>{const x=-1+i/12;return[w*x,-h*(1-x*x)]})),radiant:sq(.32),oval:sq(1)};
  const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,k)=>{const x=hx(a),y=hx(b);return"#"+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,"0")).join("")};
  // outline of a point list with its corners rounded
  const outline=(a,r)=>{const n=a.length,to=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1,k=Math.min(r,d*.5)/d;return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k].map(v=>v.toFixed(1)).join(" ")};return a.map((p,i)=>(i?"L":"M")+to(p,a[(i+n-1)%n])+"Q"+p.map(v=>v.toFixed(1)).join(" ")+" "+to(p,a[(i+1)%n])).join("")+"Z"};
  const shape=(cut,w,h)=>outline(CUTS[cut](w,h),h*.45),box=(w,h,r)=>`M${-w+r} ${-h}H${w-r}Q${w} ${-h} ${w} ${-h+r}V${h-r}Q${w} ${h} ${w-r} ${h}H${-w+r}Q${-w} ${h} ${-w} ${h-r}V${-h+r}Q${-w} ${-h} ${-w+r} ${-h}Z`;
  let gid=0;const grad=id=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${[0,.28,.52,.78,1].map((o,i)=>`<stop offset="${o}" style="stop-color:var(--m${i+1})"/>`).join("")}</linearGradient>`;
  const RAMPS=[...LEVELS.map(L=>L.ramp),WHITE],soft=c=>mix(c,"#12211c",SOFTEN),shared=document.createElementNS(NS,"svg"),clips={};
  // shared pictures parts: the metal gradient (follows --m1..--m5, so a new prestige metal needs no redraw), one color per stone, one outline per shape
  safe(()=>{const d=shared;d.setAttribute("width","0");d.setAttribute("height","0");d.setAttribute("aria-hidden","true");d.style.cssText="position:absolute;pointer-events:none";
    d.innerHTML=`<defs>${grad("rrM")}${RAMPS.map((r,i)=>`<linearGradient id="rrG${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${soft(mix(r[1],r[2],.35))}"/><stop offset="1" stop-color="${soft(mix(r[2],r[3],.35))}"/></linearGradient>`).join("")}</defs>`;document.body.appendChild(d)})();
  const clip=(cut,w,h)=>{const id=`rrC_${cut}_${String(w).replace(".","_")}`;if(!clips[id]){clips[id]=1;const c=document.createElementNS(NS,"clipPath");c.id=id;c.innerHTML=`<path d="${shape(cut,w,h)}"/>`;shared.firstChild.appendChild(c)}return id};
  const SLICES=14;
  function gem(cut,w,h,ramp,pct,step){const n=RAMPS.indexOf(ramp),bar=(x,ww,a)=>`<rect x="${x.toFixed(1)}" y="${-h}" width="${ww.toFixed(1)}" height="${2*h}" fill="url(#rrG${n})"${a}/>`;
    return `<g clip-path="url(#${clip(cut,w,h)})"><rect x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" fill="${mix(ramp[2],"#1f352d",.88)}"/>${step?Array.from({length:SLICES},(_,i)=>bar(-w+2*w*i/SLICES,2*w/SLICES+1,` class="f" style="animation-delay:${(step.at+i*step.gap*1.7).toFixed(0)}ms"`)).join(""):bar(-w,2*w*pct/100,' class="lit"')}</g>`}
  // progress on a stone: only the width of the lit part changes
  function relight(g,L,pct,mode,w=127,h=54){const k=L.cut+mode;if(g._cut!==k){g._cut=k;g._lit=pct;g.innerHTML=gem(L.cut,w,h,L.ramp,pct);return}
    if(g._lit===pct)return;g._lit=pct;g.querySelector(".lit").setAttribute("width",(2*w*pct/100).toFixed(1))}
  const WHITE_CUT={cut:"emerald",ramp:WHITE};
  const memo=new Map(),keep=(k,f)=>{if(!memo.has(k)){if(memo.size>300)memo.clear();memo.set(k,f())}return memo.get(k)};
  // a skill stone: a pale stone in the current metal
  const small=p=>keep("s"+p,()=>`<svg viewBox="-28 -20 56 40" aria-hidden="true"><path d="${shape("emerald",27,19)}" ${p>0?'fill="url(#rrM)"':'style="fill:var(--unset)"'}/><path d="${shape("emerald",25,17)}" style="fill:var(--well)"/><g>${gem("emerald",23.5,15.5,WHITE,p)}</g></svg>`);
  const lvlNow=()=>{try{const c=chapOf(selDay);return Math.min(5,Math.max(0,+prg[c]||0))}catch(e){return 0}};
  // the ring face: metal box, words cut into it, the numeral on both shoulders, the main stone in the middle
  function face(n,pct,top,bot,o={}){const L=LEVELS[n],m=o.id||"rrM",t=(x,y,s,w)=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" style="fill:var(--ink);font-family:var(--sl);font-weight:800">${w}</text>`;
    return `<g class="${o.band||""}"><path d="${box(169,92,58)}" style="fill:var(--card)" stroke="url(#${m})" stroke-width="4"/><path d="${shape(L.cut,133,60)}" style="fill:var(--well)"/>${top?t(0,-69,16,top):""}${bot?t(0,81,16,bot):""}${n?t(-150,6,ROMAN[n].length>2?13:17,ROMAN[n])+t(150,6,ROMAN[n].length>2?13:17,ROMAN[n]):""}</g><g class="${o.gem||""}">${pct<0?"":gem(L.cut,127,54,L.ramp,pct,o.step)}</g>`}
  const alone=(n,pct,o={})=>{const id="rrM_"+(++gid);return `<svg viewBox="-172 -95 344 190" data-prg="${n}" aria-hidden="true"><defs>${grad(id)}</defs>${face(n,pct,o.top||"",o.bot||"",{...o,id})}</svg>`};
  const cap=n=>n?`<b>Prestige ${ROMAN[n]}</b> ${LEVELS[n].stone} in ${LEVELS[n].metal}`:"";
  const mk=(id,tag,cls,put)=>{let e=$(id);if(!e){e=tag==="svg"?document.createElementNS(NS,"svg"):document.createElement(tag);e.id=id;e.setAttribute("class",cls);put(e)}return e};
  const put=(e,k,f)=>{if(e._k===k)return;e._k=k;e.innerHTML=f()};
  const px=k=>lvl(k)===3?100:(sk[k]&&sk[k].t)?Math.round(xpOf(k)):0;

  // ---------- Home ----------
  const show=(e,on)=>{const d=on?"":"none";if(e&&e.style.display!==d)e.style.display=d};   // write only when it changes: a needless write costs a layout
  function ring(){
    const n=lvlNow(),R=document.documentElement;if(R.dataset.prg!==String(n))R.dataset.prg=n;
    const ks=LESSONS[selDay]||[],prog=document.querySelector(".hero .prog");if(!prog)return;["rFace","rStones"].forEach(i=>show($(i),ks.length));if(!ks.length){show($("rCap"),0);return}
    $("start").classList.toggle("long",$("start").textContent.length>14);const rd=$("road");if(rd)rd.previousElementSibling.classList.toggle("gone",rd.classList.contains("hidden"));
    const v=ks.map(px),tot=v.reduce((a,b)=>a+b,0)/ks.length,m=v.filter(x=>x===100).length,L=LRN().length,d=LD().length,mode=darkQ.matches;
    const e=mk("rFace","svg","ring",x=>prog.before(x));e.setAttribute("viewBox","-172 -95 344 190");e.setAttribute("role","img");
    put(e,[n,m,ks.length,d,L,mode].join(),()=>{e.setAttribute("aria-label",`${m} of ${ks.length} skills mastered, ${d} of ${L} lessons done`+(n?`, prestige ${ROMAN[n]}`:""));return face(n,-1,`${m} of ${ks.length} skills mastered`,`${d} of ${L} lessons done`)});
    relight(e.lastElementChild,LEVELS[n],tot,mode);
    const c=mk("rCap","div","prg-cap",x=>prog.before(x));put(c,String(n),()=>cap(n));show(c,n);
    const u=mk("rStones","ul","stones",x=>prog.before(x));while(u.children.length>ks.length)u.lastChild.remove();while(u.children.length<ks.length)u.appendChild(document.createElement("li"));
    ks.forEach((k,i)=>{const li=u.children[i],w=v[i]===100?"mastered":v[i]?v[i]+" of 100":"not started",lit=v[i]?Math.ceil(v[i]/100*24):0;put(li,k,()=>`<i></i><span>${TAGS[k]}</span><small>${w}</small>`);const g=li.firstChild;put(g,mode,()=>small(0));const fr=g.firstChild.firstElementChild,f=lit?"fill:url(#rrM)":"fill:var(--unset)";if(fr.getAttribute("style")!==f)fr.setAttribute("style",f);relight(g.firstChild.lastElementChild,WHITE_CUT,lit*100/24,mode,23.5,15.5);const s=li.lastChild.firstChild;if(s.nodeValue!==w)s.nodeValue=w})}
  function tabs(){for(const b of $("dsw").children){const x=b.firstChild;if(!x||x.nodeType!==3)continue;const m=x.nodeValue.match(/^(.*?) · (.*)$/);if(!m)continue;if(m[2].includes("✓")){b.classList.add("set");b.setAttribute("aria-label",x.nodeValue.replace("✓","complete"))}
    const n=document.createElement("b");n.textContent=m[1].replace(/^Day /,"");x.nodeValue=m[2].replace(" ✓","");b.prepend(n)}}
  const on=(e,f,o)=>{if(!e)return;const g=safe(f),mo=new MutationObserver(()=>{g();mo.takeRecords()});mo.observe(e,o);return mo},KIDS={childList:true},DEEP={childList:true,characterData:true,subtree:true},CLS={attributes:true,attributeFilter:["class"]};
  const pane=p=>document.querySelector(`#home .hpane[data-p="${p}"]`),shown=p=>p&&p.classList.contains("on");
  let byName=null;
  function skillRows(){if(!shown(pane("skills")))return;if(!byName){byName={};SKILLS.forEach(S=>{byName[S.n]=S.k})}
    document.querySelectorAll("#skills .sk-h").forEach(h=>{if(h.querySelector("svg"))return;const k=byName[h.querySelector(".sk-n").textContent]||Object.keys(byName).filter(n=>h.querySelector(".sk-n").innerHTML===n).map(n=>byName[n])[0];h.insertAdjacentHTML("afterbegin",small(k?px(k):0));const p=h.querySelector(".pill");if(p&&p.textContent==="Now")p.classList.add("now")})}
  function podium(){document.querySelectorAll("#stats .blk").forEach(b=>b.classList.toggle("first",b.textContent.trim()==="1"))}

  // ---------- result, training ----------
  function result(){
    const box=$("eScore").parentElement,quiz=/\//.test($("eScore").textContent),sc=+$("eScore").textContent.replace(/\D/g,"")||0,n=lvlNow();let cur=0;RANKS.forEach((r,i)=>{if(sc>=r[0])cur=i});
    const nx=RANKS[cur+1],pc=quiz?100:nx?(sc-RANKS[cur][0])/(nx[0]-RANKS[cur][0])*100:100,e=mk("eStone","svg","estone",x=>box.prepend(x));e.setAttribute("viewBox","-172 -95 344 190");e.setAttribute("aria-hidden","true");
    put(e,[n,pc,cur,quiz,darkQ.matches].join(),()=>face(n,pc,quiz?"Quiz":RANKS[cur][1],quiz?"":nx?`${(nx[0]-sc).toLocaleString()} to ${nx[1]}`:"Top rank"));
    const u=mk("eRanks","ul","ranks",x=>box.append(x));u.style.display=quiz?"none":"";$("eRank").style.display=quiz?"block":"";
    put(u,[cur,darkQ.matches].join(),()=>RANKS.map((r,i)=>`<li class="${i===cur?"got cur":i<cur?"got":""}">${small(i<=cur?100:0)}${r[1]}</li>`).join(""))}
  function train(){const t=TAGS&&$("trT").textContent.replace(/^Let's fix /,""),k=Object.keys(TAGS).find(k=>TAGS[k]===t),h=$("trT").parentElement;mk("trStone","div","tstone",x=>h.prepend(x)).innerHTML=small(k?px(k):0)}

  // ---------- popups and moments ----------
  // Mastered: the skill's stone drops into its setting inside the popup plate, over the score. The run goes on underneath.
  const claws=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>`<circle class="claw" style="--cx:${a*7}px;--cy:${b*7}px" cx="${a*39}" cy="${b*25}" r="4.500" fill="url(#rrM)"/>`).join("");
  const setting=()=>`<svg class="sett" viewBox="-56 -40 112 80" aria-hidden="true"><path d="${shape("emerald",54,38)}" fill="url(#rrM)"/><path d="${shape("emerald",49,33)}" style="fill:var(--well)"/><g class="fall">${gem("emerald",45,29,WHITE,100)}</g><g clip-path="url(#${clip("emerald",45,29)})"><polygon class="glint" style="opacity:0" points="-10,-34 4,-34 -6,34 -20,34" fill="#fff" fill-opacity=".45"/></g>${claws}</svg>`;
  const pop=$("pop");let popMo=null,popT2=0;
  function onPop(){
    if(!pop.firstChild)return;const txt=pop.textContent;pop.dataset.tone=/--bad/.test(pop.style.color)?"bad":"";clearTimeout(popT2);icons(pop);
    const bits=[...pop.childNodes].filter(n=>n.nodeName==="DIV"),big=bits.find(d=>/ mastered!$/.test(d.textContent)),num=document.createElement("span"),box=document.createElement("div");num.className="num";box.className="bits";
    bits.forEach(d=>box.appendChild(d));while(pop.firstChild)num.appendChild(pop.firstChild);pop.append(num);if(bits.length)pop.append(box);pop.classList.toggle("set",!!big);
    if(big){big.className="bigline";box.prepend(big);if(!calmQ.matches){pop.insertAdjacentHTML("afterbegin",setting());popT2=setTimeout(()=>pop.classList.remove("on"),MASTER_POP_MS+150)}}
    const g=txt.match(/^Prestige (I|II|III|IV|V)$/);if(g)prestigeMoment(ROMAN.indexOf(g[1]))}
  document.addEventListener("pointerdown",()=>{if(pop&&pop.classList.contains("set"))pop.classList.remove("on")},{passive:true,capture:true});
  // full-screen moments (never during a run): a tap anywhere ends them
  function moment(html,ms){if(calmQ.matches)return;document.querySelectorAll(".moment").forEach(x=>x.remove());const d=document.createElement("div");d.className="moment";d.setAttribute("role","status");d.innerHTML=html+"<small>Tap to go on</small>";let gone=0;
    const bye=()=>{if(gone++)return;d.classList.add("bye");setTimeout(()=>d.remove(),230)};d.addEventListener("click",bye);document.body.appendChild(d);setTimeout(bye,ms);return d}
  function sectionMoment(){const h=$("eHead").textContent;if(!/complete!/.test(h)||$("end").classList.contains("hidden"))return;const d=st.day,ks=LESSONS[d]||[],n=lvlNow(),c=chapOf(d),all=c&&chapDone(c)&&(+prg[c]||0)<5;
    moment(alone(n,100,{step:{at:250,gap:34},top:`${ks.length} of ${ks.length} skills mastered`,bot:DAYS[d].t.length<34?DAYS[d].t:""})+`<h2 class="late" style="animation-delay:1.2s">${h.replace(/!.*/,"")}</h2><ul class="stones late" style="animation-delay:1.4s">${ks.map(k=>`<li>${small(100)}${TAGS[k]}</li>`).join("")}</ul>${all?`<p class="late" style="animation-delay:1.7s">Every section is set. Prestige ${ROMAN[(+prg[c]||0)+1]} is waiting on Home.</p>`:""}`,SECTION_MS+(all?1000:0))}
  function prestigeMoment(n){const O=LEVELS[n-1],N=LEVELS[n],id="rrM_"+(++gid),io="rrM_"+(++gid);if(!O||!N)return;
    moment(`<svg viewBox="-172 -95 344 190" aria-hidden="true"><g data-prg="${n}"><defs>${grad(id)}</defs>${face(n,100,`Prestige ${ROMAN[n]}`,"Chapter 6",{id,gem:"swap fresh"})}</g><g data-prg="${n-1}"><defs>${grad(io)}</defs>${face(n-1,100,"","",{id:io,band:"band-old",gem:"swap old"})}</g></svg><h2 class="late" style="animation-delay:1.7s">Prestige ${ROMAN[n]}</h2><p class="late" style="animation-delay:1.9s">${N.stone}, set in ${N.metal}. Chapter 6 starts over, harder. This ring is yours.</p>`,PRESTIGE_MS)}
  function sheet(){const s=$("prgSheet");if(s.classList.contains("hidden"))return;const n=ROMAN.indexOf($("pgT").textContent.replace("Prestige ",""));if(n<1)return;const o=s.querySelector(".pv")||s.insertBefore(document.createElement("div"),s.firstChild);o.className="pv";o.innerHTML=alone(n,100)+`<div class="prg-cap" style="margin:0 0 6px">${LEVELS[n].stone} in ${LEVELS[n].metal}</div>`}

  // ---------- the calculator button lives in the header of a run and of a lesson ----------
  function calcSpot(){const b=$("calcBtn"),run=!$("game").classList.contains("hidden"),q=run?$("quit"):$("lCount");if(!q||!b)return;b.classList.add("inbar");b.setAttribute("aria-label","Calculator");if(run){if(b.nextElementSibling!==q)q.before(b)}else if(b.previousElementSibling!==q)q.after(b)}

  const all=()=>{safe(ring)();safe(tabs)();safe(skillRows)()};
  {const mo=new MutationObserver(()=>{safe(ring)();safe(tabs)();safe(skillRows)();mo.takeRecords()});["dsw","mTxt","learnTxt","chaps","skills"].forEach(i=>{if($(i))mo.observe($(i),KIDS)})}   // one watcher for Home, so one redraw per home()
  on(pane("skills"),skillRows,CLS);on($("stats"),podium,KIDS);
  on($("eScore"),result,KIDS);on($("eHead"),sectionMoment,KIDS);on($("eCoins"),()=>icons($("eCoins")),KIDS);on($("trT"),train,KIDS);on($("prgSheet"),sheet,CLS);on($("game"),calcSpot,CLS);on($("tpBtn"),()=>icons($("tpBtn")),DEEP);
  on($("profileMount"),()=>icons($("profileMount")),{childList:true,subtree:true});on($("profBtn"),()=>icons($("profBtn")),KIDS);on($("real"),()=>icons($("real")),{childList:true,subtree:true});on(pop,onPop,KIDS);
  const sheets=document.querySelectorAll(".sheet"),dim=()=>document.body.classList.toggle("rr-dim",[...sheets].some(s=>!s.classList.contains("hidden")));sheets.forEach(s=>on(s,dim,CLS));
  safe(()=>{icons($("tpBtn"));icons($("profBtn"));document.querySelectorAll(".how").forEach(icons)})();safe(podium)();safe(calcSpot)();all();
  if(darkQ.addEventListener)darkQ.addEventListener("change",()=>{all();document.querySelectorAll("#skills .sk-h svg").forEach(s=>s.remove());safe(skillRows)();if(!$("end").classList.contains("hidden"))safe(result)()});
  window.RRTheme={gem,face,alone,small,moment,sectionMoment,prestigeMoment,LEVELS};
})();
