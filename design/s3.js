// Champion Ring markup: step-cut stones drawn facet by facet, the ring face on Home, skill stones, and the four rank stones.
(()=>{
  const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg";
  const RANKS=[[0,"Square one"],[6000,"Root apprentice"],[12000,"Exponent ace"],[18000,"Radical legend"]];
  Object.assign(IC,{play:'<path d="M12 3l8 9-8 9-8-9z" fill="currentColor" stroke="none"/>',
    book:'<path d="M4 5l3-2h13v18H7l-3-2zM8 3v18M11.5 8H17M11.5 12H17"/>',check:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12l3 3 5.5-6"/>',
    coin:'<path d="M8.5 3.500h7l5 5v7l-5 5h-7l-5-5v-7zM12 8v8"/>',trophy:'<path d="M9 3h6l2 3-2 3H9L7 6z"/><path d="M9.5 9.200a6.5 6.5 0 1 0 5 0"/>',
    flame:'<path d="M12 2l5.5 9-2 9h-7l-2-9zM12 9l2 5-2 6-2-6z"/>'});
  document.querySelectorAll("#home .hs svg").forEach((s,i)=>s.innerHTML=IC[["coin","flame","trophy"][i]]);
  // Emerald cut: 3 rings of 8 facets around a flat table. Each facet is shaded by how much it faces the light (upper left).
  const oct=(w,h,c)=>[[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]];
  const TONE={coral:["#ffc3a3","#f58d63","#d85a30","#a63a17","#5f1c09"],white:["#ffffff","#e4ebe8","#b7c4be","#81918a","#4a5a53"],ember:["#7a3a24","#5f2816","#481c0e","#35140a","#260e07"],dark:["#2b4a41","#203a33","#182e28","#12241f","#0d1a16"]};
  const LIGHT=[.72,.35,.05,.12,.2,.55,.8,1],ORDER=[0,1,2,3,4,5,6,7];
  function gem(w,h,c,tone,pct){
    const R=[1,.8,.58,.38].map((k,i)=>oct(w*k+(i?w*.02*i:0),h*k,c*(1-.16*i))),need=pct>=100?25:Math.round(pct/100*24);let s="",n=0;const off=tone==="coral"?"ember":"dark",p=a=>a.map(q=>q[0].toFixed(1)+","+q[1].toFixed(1)).join(" ");
    for(const i of ORDER)for(let r=0;r<3;r++){const j=(i+1)%8,l=LIGHT[i]+(r===1?-.28:r===2?.16:0)+((i*7+r*5)%4)*.05,lit=n++<need,T=TONE[lit?tone:off],t=T[Math.max(0,Math.min(4,Math.round((1-l)*4)))];
      s+=`<polygon points="${p([R[r][i],R[r][j],R[r+1][j],R[r+1][i]])}" fill="${t}" stroke="${lit?"rgba(255,255,255,.35)":off==="ember"?"rgba(240,140,100,.3)":"rgba(160,190,178,.28)"}" stroke-width=".6"/>`}
    const T=TONE[need>=25?tone:off],t=R[3];s+=`<polygon points="${p(t)}" fill="${T[1]}"/><polygon points="${p([t[7],t[0],t[1],[t[1][0]-w*.24,t[4][1]],[t[7][0],t[6][1]]])}" fill="${T[0]}" opacity=".55"/>`;return s}
  const metal='<defs><linearGradient id="pt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8f7"/><stop offset=".28" stop-color="#909d97"/><stop offset=".5" stop-color="#e3e8e5"/><stop offset=".76" stop-color="#7b8983"/><stop offset="1" stop-color="#cdd5d1"/></linearGradient></defs>';
  const pts=a=>a.map(q=>q.join(",")).join(" ");
  const mk=(id,tag,cls,put)=>{let e=$(id);if(!e){e=tag==="svg"?document.createElementNS(NS,"svg"):document.createElement(tag);e.id=id;e.setAttribute("class",cls);put(e)}return e};
  const small=(tone,p)=>`<svg viewBox="-28 -20 56 40" aria-hidden="true">${metal.replace('id="pt"','id="ptS"')}<polygon points="${pts(oct(27,19,9))}" fill="${p>0?"url(#pt)":"#3a554c"}"/><polygon points="${pts(oct(24.5,16.5,8))}" fill="#06120e"/>${gem(23.5,15.5,7.5,tone,p)}</svg>`;
  function ring(){
    const ks=LESSONS[selDay]||[],n=ks.length;["rFace","rStones"].forEach(i=>{if($(i))$(i).style.display=n?"":"none"});if(!n)return;const prog=document.querySelector(".hero .prog");
    const px=k=>lvl(k)===3?100:(sk[k]&&sk[k].t)?Math.round(xpOf(k)):0,tot=ks.reduce((a,k)=>a+px(k),0)/n,m=ks.filter(k=>lvl(k)===3).length,L=LRN().length,d=LD().length;
    const e=mk("rFace","svg","ring",x=>prog.before(x));e.setAttribute("viewBox","-172 -95 344 190");e.setAttribute("role","img");e.setAttribute("aria-label",`${m} of ${n} skills mastered, ${d} of ${L} lessons done`);
    let s=metal+`<polygon points="${pts(oct(171,94,42))}" fill="url(#pt)"/><polygon points="${pts(oct(166,89,40))}" fill="none" stroke="#0c1c17" stroke-width="1.2"/><polygon points="${pts(oct(134,61,27))}" fill="#4d5c55"/><polygon points="${pts(oct(131,58,26))}" fill="#06120e"/>${gem(127,54,25,"coral",tot)}`;
    s+=`<g font-family="Hepta Slab,serif" font-weight="800" font-size="16" fill="#0c1c17" text-anchor="middle"><text y="-69">${m} of ${n} skills mastered</text><text y="81">${d} of ${L} lessons done</text></g>`;
    e.innerHTML=s;
    const u=mk("rStones","ul","stones",x=>prog.before(x));u.innerHTML=ks.map(k=>{const v=px(k);return `<li>${small("white",v)}${TAGS[k]}<small>${v===100?"mastered":v?v+" of 100":"not started"}</small></li>`}).join("")}
  function tabs(){document.querySelectorAll("#dsw button").forEach(b=>{if(b.querySelector("b"))return;const m=b.innerHTML.match(/^(.*?) · (.*)$/);if(m)b.innerHTML=`<b>${m[1].replace(/^Day /,"")}</b>${m[2]}`})}
  function result(){
    const quiz=/\//.test($("eScore").textContent),sc=+$("eScore").textContent.replace(/\D/g,"")||0,box=$("eScore").parentElement;let cur=0;RANKS.forEach((r,i)=>{if(sc>=r[0])cur=i});
    const e=mk("eStone","svg","estone",x=>box.prepend(x));e.setAttribute("viewBox","-105 -60 210 120");e.setAttribute("aria-hidden","true");
    const nx=RANKS[cur+1],pc=quiz?100:nx?(sc-RANKS[cur][0])/(nx[0]-RANKS[cur][0])*100:100;
    e.innerHTML=metal+`<polygon points="${pts(oct(104,59,30))}" fill="url(#pt)"/><polygon points="${pts(oct(97,52,27))}" fill="#06120e"/>${gem(94,49,26,"coral",pc)}`;
    const u=mk("eRanks","ul","ranks",x=>box.append(x));u.style.display=quiz?"none":"";$("eRank").style.display=quiz?"block":"";
    u.innerHTML=RANKS.map((r,i)=>`<li class="${i===cur?"got cur":i<cur?"got":""}">${small("white",i<=cur?100:0)}${r[1]}</li>`).join("")}
  const on=(e,f,o)=>e&&new MutationObserver(f).observe(e,o),all=()=>{ring();tabs()};
  on($("dsw"),tabs,{childList:true});on($("mTxt"),all,{childList:true,characterData:true,subtree:true});on($("learnTxt"),ring,{childList:true});on($("eScore"),result,{childList:true});
  try{all()}catch(e){}
})();
