// Race Watch markup: the Home dial, the result dial, the numbers behind the three subdials, and square-cut icons.
(()=>{
  const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg";
  const RANKS=[[0,"Square one"],[6000,"Root apprentice"],[12000,"Exponent ace"],[18000,"Radical legend"]],DIAL_MAX=24000;
  Object.assign(IC,{play:'<path d="M7 4v16l12-8z" fill="currentColor" stroke="none"/>',
    book:'<path d="M12 6v14M12 6L3 4v14l9 2 9-2V4zM6 8.2l3 .7M6 11.7l3 .7M18 8.2l-3 .7M18 11.7l-3 .7"/>',
    check:'<path d="M4 3h16v18H4zM8 12.5l3 3 5.5-7"/>',
    coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M12 9v6"/>',
    trophy:'<path d="M12 3v4M9.5 2h5M18 6l1.6 1.6"/><circle cx="12" cy="14" r="7.5"/><path d="M12 14V9.5"/>'});
  document.querySelectorAll("#home .hs svg").forEach((s,i)=>s.innerHTML=IC[["coin","flame","trophy"][i]]);
  const P=(r,pct)=>{const a=pct/100*2*Math.PI-Math.PI/2;return [r*Math.cos(a),r*Math.sin(a)].map(n=>n.toFixed(2))};
  const arc=(r,a,b)=>{if(b-a>=99.99)b=a+99.99;const[x,y]=P(r,a),[u,v]=P(r,b);return `M${x} ${y}A${r} ${r} 0 ${b-a>50?1:0} 1 ${u} ${v}`};
  const steel='<defs><linearGradient id="stl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e6e4"/><stop offset=".3" stop-color="#6b716e"/><stop offset=".52" stop-color="#c4c9c6"/><stop offset=".75" stop-color="#4b504e"/><stop offset="1" stop-color="#a5aba8"/></linearGradient></defs>';
  const bezel=steel+'<circle r="147" fill="none" stroke="url(#stl)" stroke-width="6"/><circle r="143" fill="none" stroke="#000" stroke-width="1.5"/>';
  const ticks=(n,big,r)=>{let s="";for(let i=0;i<n;i++){const B=i%big===0,[x,y]=P(r,i/n*100),[u,v]=P(r-(B?9:5),i/n*100);s+=`<path d="M${x} ${y}L${u} ${v}" stroke="${B?"#f3f2ec":"#7d827f"}" stroke-width="${B?2:1}"/>`}return s};
  const hand=(p,a,b)=>`<g transform="rotate(${p*3.6})"><path d="M-3.4 ${-a}L-1.6 ${-b+12}L0 ${-b}L1.6 ${-b+12}L3.4 ${-a}Z" fill="#d85a30"/></g>`;
  const sub=(x,v,frac,l,n)=>`<g transform="translate(${x} 34)"><circle r="31" fill="#101212" stroke="#6d7371"/><path d="${arc(27,0,100)}" stroke="#343937" stroke-width="4" fill="none" stroke-dasharray="${(2*Math.PI*27/n-2).toFixed(2)} 2"/>${frac>0?`<path d="${arc(27,0,Math.min(100,frac*100))}" stroke="#cfe3b4" stroke-width="4" fill="none" stroke-dasharray="${(2*Math.PI*27/n-2).toFixed(2)} 2"/>`:""}<text y="1" text-anchor="middle" font-size="18" font-weight="600">${v}</text><text y="14" text-anchor="middle" font-size="13" style="fill:#b9bdb8;font-stretch:75%">${l}</text></g>`;
  function dial(){
    const ks=LESSONS[selDay]||[],n=ks.length;if($("wDial"))$("wDial").style.display=n?"":"none";if(!n)return;
    const x=ks.map(k=>lvl(k)===3?100:Math.min(100,(sk[k]&&sk[k].t)?xpOf(k):0)),tot=x.reduce((a,b)=>a+b,0)/n,m=ks.filter(k=>lvl(k)===3).length;
    let s=bezel+ticks(100,10,139);
    for(let i=0;i<100;i+=10){const[a,b]=P(120,i);s+=`<text x="${a}" y="${+b+4.5}" text-anchor="middle" font-size="13" font-weight="500">${i}</text>`}
    const g=n>1?1.4:0;ks.forEach((k,i)=>{const a=i*100/n+g/2,w=100/n-g;s+=`<path d="${arc(102,a,a+w)}" stroke="#343937" stroke-width="8" fill="none"/>`;if(x[i]>0)s+=`<path d="${arc(102,a,a+w*x[i]/100)}" stroke="#cfe3b4" stroke-width="8" fill="none"/>`});
    const L=LRN().length,d=LD().length;
    s+=`<text y="-36" text-anchor="middle" font-size="46" font-weight="600">${m}<tspan font-size="26" style="fill:#a7aba6" dx="3">/ ${n}</tspan></text><text y="-17" text-anchor="middle" font-size="14" style="fill:#a7aba6">skills mastered</text>`;
    s+=sub(-35,`${d}/${L}`,d/L,"lessons",L)+sub(35,liveStreak(),(liveStreak()%7)/7,"streak",7);
    s+=hand(tot,80,113);
    let e=$("wDial");if(!e){e=document.createElementNS(NS,"svg");e.id="wDial";e.setAttribute("class","wdial");e.setAttribute("viewBox","-150 -150 300 300");e.setAttribute("role","img");document.querySelector(".hero .prog").before(e)}
    e.setAttribute("aria-label",`${m} of ${n} skills mastered, ${Math.round(tot)} percent of this section`);e.innerHTML=s}
  function tabs(){document.querySelectorAll("#dsw button").forEach(b=>{if(b.querySelector("b"))return;const m=b.innerHTML.match(/^(.*?) · (.*)$/);if(m)b.innerHTML=`<b>${m[1].replace(/^Day /,"")}</b>${m[2]}`})}
  function endDial(){
    const sc=+$("eScore").textContent.replace(/\D/g,"")||0,quiz=/\//.test($("eScore").textContent);let e=$("wEnd");
    if(!e){e=document.createElementNS(NS,"svg");e.id="wEnd";e.setAttribute("class","wend");e.setAttribute("viewBox","-150 -150 300 300");e.setAttribute("aria-hidden","true");$("eHead").before(e)}
    const pc=v=>Math.min(100,v/DIAL_MAX*100);let s=bezel+ticks(96,4,139);
    if(!quiz)RANKS.forEach(([v,t],i)=>{const a=pc(v)+.8,b=pc(RANKS[i+1]?RANKS[i+1][0]:DIAL_MAX)-.8,on=sc>=v,up=i===0||i===3,r=up?112:119;
      s+=`<path d="${arc(103,a,b)}" stroke="#343937" stroke-width="4" fill="none"/>`;if(on)s+=`<path d="${arc(103,a,Math.min(b,Math.max(a+.1,pc(sc))))}" stroke="#cfe3b4" stroke-width="4" fill="none"/>`;
      const[x,y]=P(r,up?a:b),[u,w]=P(r,up?b:a);s+=`<path id="rk${i}" d="M${x} ${y}A${r} ${r} 0 0 ${up?1:0} ${u} ${w}" fill="none"/><text font-size="13" font-weight="600" text-anchor="middle" style="fill:${on?"#f3f2ec":"#a7aba6"}"><textPath href="#rk${i}" startOffset="50%">${t}</textPath></text>`});
    if(!quiz)s+=hand(pc(sc),84,110);e.innerHTML=s}
  function hud(){const S=document.querySelectorAll("#game .stat"),w=e=>parseFloat(e.style.width)||0;if(!S[2])return;
    const set=(e,v)=>{v=String(Math.round(v));if(e.style.getPropertyValue("--v")!==v)e.style.setProperty("--v",v)};
    const s=+$("sc").textContent.replace(/\D/g,"")||0,best=(typeof st!=="undefined"&&st&&st.gBest)||RANKS[1][0];set(S[0],Math.min(100,s/best*100));set(S[1],w($("mt")));set(S[2],w($("tf")));
    S[2].style.setProperty("--c",w($("tf"))<6&&!(st&&st.quiz)?"var(--coral)":"var(--root)")}
  const on=(e,f,o)=>e&&new MutationObserver(f).observe(e,o);
  const home1=()=>{dial();tabs()};
  on($("dsw"),tabs,{childList:true});on($("mTxt"),home1,{childList:true,characterData:true,subtree:true});on($("hDay"),dial,{childList:true});
  on($("eScore"),endDial,{childList:true});
  ["tf","mt"].forEach(i=>on($(i),hud,{attributes:true,attributeFilter:["style"]}));on($("sc"),hud,{childList:true});
  try{home1()}catch(e){}
})();
