// Champion Ring (Dec 24): draws the stones and rings theme.css cannot, and plays the stone-setting moments.
// It only watches the page (MutationObserver) and never replaces an app function, so the app runs the same without this file.
(()=>{
  "use strict";
  const MASTER_POP_MS=1200,SECTION_MS=3200,PRESTIGE_MS=4200;   // how long each moment stays; a tap ends it sooner
  const FONTS="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&family=Hepta+Slab:wght@500..900&display=swap";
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
  const COIN='<path d="M8.500 3.500h7l5 5v7l-5 5h-7l-5-5v-7zM12 8v8"/>',LOCK='<path d="M6 11h12v9H6zM8.500 11V8l2-3h3l2 3v3"/>',PAPER='<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>',HEAD='<path d="M9 3h6l3 3v5l-3 3H9l-3-3V6zM4 21l2-4h12l2 4"/>';
  const ico=(p,c)=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${p}</svg>`;
  const IC_OLD=safe(()=>({...IC}))();
  safe(()=>{Object.assign(IC,{play:'<path d="M12 3l8 9-8 9-8-9z" fill="currentColor" stroke="none"/>',book:'<path d="M4 5l3-2h13v18H7l-3-2zM8 3v18M11.500 8H17M11.500 12H17"/>',check:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12l3 3 5.500-6"/>',
    coin:COIN,trophy:'<path d="M9 3h6l2 3-2 3H9L7 6z"/><path d="M9.500 9.200a6.500 6.500 0 1 0 5 0"/>',flame:'<path d="M12 2l5.500 9-2 9h-7l-2-9zM12 9l2 5-2 6-2-6z"/>'});
    /* Home was drawn before this file loaded: swap the icons already on the page */
    if(IC_OLD){const norm=h=>{const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.innerHTML=h;return g.innerHTML},by=new Map(Object.keys(IC_OLD).filter(k=>IC[k]!==IC_OLD[k]).map(k=>[norm(IC_OLD[k]),IC[k]]));
      document.querySelectorAll("svg.ic").forEach(e=>{const n=by.get(e.innerHTML);if(n)e.innerHTML=n})}
    document.querySelectorAll("#home .hs svg").forEach((s,i)=>{s.innerHTML=IC[["coin","flame","trophy"][i]]});const g=document.querySelector("#gCoinBox svg");if(g)g.innerHTML=COIN})();
  const EMO={"🪙":ico(COIN,"coin"),"🔒":ico(LOCK,"lock-i"),"📄":ico(PAPER,"coin"),"🎰":"","👤":ico(HEAD,"")},EMO_RE=/🪙|🔒|📄|🎰|👤/;
  function icons(root){if(!root||!EMO_RE.test(root.textContent))return;const w=document.createTreeWalker(root,4),hit=[];while(w.nextNode())if(EMO_RE.test(w.currentNode.nodeValue))hit.push(w.currentNode);
    hit.forEach(n=>{const s=document.createElement("span");s.style.display="contents";s.innerHTML=n.nodeValue.replace(/[&<]/g,c=>c==="&"?"&amp;":"&lt;").replace(/(🪙|🔒|📄|🎰|👤) ?/g,(m,e)=>EMO[e]+(m.length>e.length&&EMO[e]?" ":""));n.replaceWith(s)})}

  // ---------- cut stones ----------
  // Every facet is shaded by how much it faces the light (upper left). pct lights the facets one by one, clockwise.
  const polar=(n,f)=>Array.from({length:n},(_,i)=>f(-Math.PI*.75+i/n*2*Math.PI)),sp=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  const oct=(w,h,c)=>[[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]];
  const CUTS={emerald:(w,h)=>oct(w,h,Math.min(w,h)*.47),hex:(w,h)=>[[-w+h*.8,-h],[w-h*.8,-h],[w,0],[w-h*.8,h],[-w+h*.8,h],[-w,0]],
    cushion:(w,h)=>polar(16,t=>[w*sp(Math.cos(t),.55),h*sp(Math.sin(t),.55)]),marquise:(w,h)=>polar(12,t=>{const x=Math.cos(t);return[w*x,h*Math.sign(Math.sin(t))*(1-x*x)]}).map(p=>Math.abs(p[1])<.01?[p[0],0]:p),
    radiant:(w,h)=>{const c=h*.16;return[[-w+c,-h],[-w*.33,-h],[w*.33,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[w*.33,h],[-w*.33,h],[-w+c,h],[-w,h-c],[-w,-h+c]]},oval:(w,h)=>polar(16,t=>[w*Math.cos(t),h*Math.sin(t)])};
  const BRILLIANT={marquise:1,radiant:1,oval:1};
  const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,k)=>{const x=hx(a),y=hx(b);return"#"+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,"0")).join("")};
  const unlit=r=>r.map(c=>darkQ.matches?mix(c,"#0b1814",r===WHITE?.84:.74):mix(c,"#eef1ef",r===WHITE?.62:.66));
  const P=a=>a.map(q=>q[0].toFixed(1)+","+q[1].toFixed(1)).join(" ");
  // cutStone: the facets of one cut (their outline and tone 0..4), worked out once
  const cuts={};
  function cutStone(cut,w,h){const key=cut+w;if(cuts[key])return cuts[key];
    const O=CUTS[cut](w,h),n=O.length,F=[],at=(k,A)=>(A||O).map(p=>[p[0]*k,p[1]*k]),nx=i=>(i+1)%n;let T;
    if(BRILLIANT[cut]){const M=at(.74,O.map((p,i)=>[(p[0]+O[nx(i)][0])/2,(p[1]+O[nx(i)][1])/2]));T=at(.46);
      for(let i=0;i<n;i++)F.push([[O[i],O[nx(i)],M[i]],.0],[[M[i],O[nx(i)],M[nx(i)]],-.26],[[T[nx(i)],M[i],M[nx(i)]],.2],[[T[i],T[nx(i)],M[i]],-.12])}
    else{const R=[1,.8,.59,.38].map(k=>at(k));T=R[3];for(let i=0;i<n;i++)for(let r=0;r<3;r++)F.push([[R[r][i],R[r][nx(i)],R[r+1][nx(i)],R[r+1][i]],r===1?-.26:r===2?.15:0])}
    const tw=Math.max(...T.map(p=>p[0])),th=Math.max(...T.map(p=>p[1]));
    return cuts[key]={table:P(T),shine:P(T.map(([x,y])=>x+y*tw/th*.6<0?[x,y]:[(x-y*tw/th*.6)*.45,(y-x*th/tw*.6)*.45])),
      facets:F.map(([p,d],i)=>{const x=p.reduce((a,q)=>a+q[0]/w,0),y=p.reduce((a,q)=>a+q[1]/h,0),l=.5-.5*(x*.55+y*.83)/(Math.hypot(x,y)||1)+d+((i*7)%4-1.5)*.05;return[P(p),Math.max(0,Math.min(4,Math.round((1-l)*4)))]})}}
  const WHITE_CUT={cut:"emerald",ramp:WHITE},LIT="rgba(255,255,255,.35)",litOf=(S,pct)=>pct>=100?S.facets.length+1:Math.round(pct/100*S.facets.length),edge=()=>darkQ.matches?"rgba(190,215,204,.24)":"rgba(40,70,58,.26)";
  function gem(cut,w,h,ramp,pct,step){const S=cutStone(cut,w,h),need=litOf(S,pct),off=unlit(ramp),line=edge(),C=need>S.facets.length?ramp:off;
    return S.facets.map(([p,t],i)=>`<polygon points="${p}" fill="${(i<need?ramp:off)[t]}" stroke="${i<need?LIT:line}" stroke-width=".6"${step?` class="f" style="animation-delay:${(step.at+i*step.gap).toFixed(0)}ms"`:""}/>`).join("")+`<polygon points="${S.table}" fill="${C[1]}"/><polygon points="${S.shine}" fill="${C[0]}" opacity=".6"/>`}
  // progress on the main stone: only the facets that changed are repainted
  function relight(g,L,pct,mode,w=127,h=54){const S=cutStone(L.cut,w,h),n=S.facets.length,need=litOf(S,pct),k=L.cut+mode;if(g._cut!==k){g._cut=k;g._lit=need;g.innerHTML=gem(L.cut,w,h,L.ramp,pct);return}
    if(g._lit===need)return;const off=unlit(L.ramp),line=edge(),c=g.children;for(let i=Math.min(g._lit,need);i<Math.min(n,Math.max(g._lit,need));i++){const on=i<need;c[i].setAttribute("fill",(on?L.ramp:off)[S.facets[i][1]]);c[i].setAttribute("stroke",on?LIT:line)}
    if((need>n)!==(g._lit>n)){const C=need>n?L.ramp:off;c[n].setAttribute("fill",C[1]);c[n+1].setAttribute("fill",C[0])}g._lit=need}
  // shared metal gradient: its colors follow --m1..--m5, so the prestige metal needs no redraw
  let gid=0;const grad=id=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${[0,.28,.52,.78,1].map((o,i)=>`<stop offset="${o}" style="stop-color:var(--m${i+1})"/>`).join("")}</linearGradient>`;
  safe(()=>{const d=document.createElementNS(NS,"svg");d.setAttribute("width","0");d.setAttribute("height","0");d.setAttribute("aria-hidden","true");d.style.cssText="position:absolute;pointer-events:none";d.innerHTML=`<defs>${grad("rrM")}</defs>`;document.body.appendChild(d)})();
  const memo=new Map(),keep=(k,f)=>{k+=darkQ.matches;if(!memo.has(k)){if(memo.size>300)memo.clear();memo.set(k,f())}return memo.get(k)};
  // a skill stone: a white emerald cut in the current metal
  const small=p=>keep("s"+p,()=>`<svg viewBox="-28 -20 56 40" aria-hidden="true"><polygon points="${P(oct(27,19,9))}" ${p>0?'fill="url(#rrM)"':'style="fill:var(--unset)"'}/><polygon points="${P(oct(24.5,16.5,8))}" style="fill:var(--well)"/>${gem("emerald",23.5,15.5,WHITE,p)}</svg>`);
  const lvlNow=()=>{try{const c=chapOf(selDay);return Math.min(5,Math.max(0,+prg[c]||0))}catch(e){return 0}};
  // the ring face: metal box, words cut into it, the numeral on both shoulders, the main stone in the middle
  function face(n,pct,top,bot,o={}){const L=LEVELS[n],m=o.id||"rrM",t=(x,y,s,w)=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" style="fill:var(--mt);font-family:var(--sl);font-weight:800">${w}</text>`;
    return `<g class="${o.band||""}"><polygon points="${P(oct(171,94,42))}" fill="url(#${m})"/><polygon points="${P(oct(166,89,40))}" fill="none" style="stroke:var(--mt)" stroke-opacity=".55" stroke-width="1.2"/><polygon points="${P(CUTS[L.cut](134,61))}" style="fill:var(--mt)" fill-opacity=".5"/><polygon points="${P(CUTS[L.cut](131,58))}" style="fill:var(--well)"/>${top?t(0,-69,16,top):""}${bot?t(0,81,16,bot):""}${n?t(-150,6,ROMAN[n].length>2?13:17,ROMAN[n])+t(150,6,ROMAN[n].length>2?13:17,ROMAN[n]):""}</g><g class="${o.gem||""}">${pct<0?"":gem(L.cut,127,54,L.ramp,pct,o.step)}</g>`}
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
    ks.forEach((k,i)=>{const li=u.children[i],w=v[i]===100?"mastered":v[i]?v[i]+" of 100":"not started",lit=v[i]?Math.ceil(v[i]/100*24):0;put(li,k,()=>`<i></i><span>${TAGS[k]}</span><small>${w}</small>`);const g=li.firstChild;put(g,mode,()=>{const x=small(0);return x.slice(0,x.indexOf("<polygon",x.indexOf("--well")))+"<g></g></svg>"});const fr=g.firstChild.firstElementChild,f=lit?"fill:url(#rrM)":"fill:var(--unset)";if(fr.getAttribute("style")!==f)fr.setAttribute("style",f);relight(g.firstChild.lastElementChild,WHITE_CUT,lit*100/24,mode,23.5,15.5);const s=li.lastChild.firstChild;if(s.nodeValue!==w)s.nodeValue=w})}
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
  const claws=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>`<polygon class="claw" style="--cx:${a*7}px;--cy:${b*7}px" points="${P([[a*49,b*25],[a*40,b*34],[a*31,b*25],[a*40,b*16]])}" fill="url(#rrM)" />`).join("");
  const setting=()=>`<svg class="sett" viewBox="-56 -40 112 80" aria-hidden="true"><defs><clipPath id="rrClip"><polygon points="${P(oct(45,30,14))}"/></clipPath></defs><polygon points="${P(oct(54,38,18))}" fill="url(#rrM)"/><polygon points="${P(oct(48,32,15))}" style="fill:var(--well)"/><g class="fall">${gem("emerald",45,29,WHITE,100)}</g><g clip-path="url(#rrClip)"><polygon class="glint" style="opacity:0" points="-10,-34 4,-34 -6,34 -20,34" fill="#fff"/></g>${claws}</svg>`;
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
