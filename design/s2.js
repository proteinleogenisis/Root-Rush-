// Clothbound Book markup: ribbon, engraved figure, contents list with leaders, thumb index labels, and the rosette on the bookplate.
(()=>{
  const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg",RIB_MIN=34,RIB_MAX=176,TOC_FIG_MAX=5;
  Object.assign(IC,{play:'<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    coin:'<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="7" stroke-dasharray="1 1.6"/><path d="M12 8.5v7M10.6 9.5l1.4-1M10.4 15.5h3.2"/>',
    trophy:'<circle cx="12" cy="9" r="6"/><circle cx="12" cy="9" r="3"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
    flame:'<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2.5-7 1.5 1 2.5 1 2.5-4z" fill="currentColor"/>'});
  document.querySelectorAll("#home .hs svg").forEach((s,i)=>{s.setAttribute("stroke-width","1.4");s.innerHTML=IC[["coin","flame","trophy"][i]]});
  // one figure per section, drawn from the real function (x and y in graph units)
  const C=(f,a,b)=>{let d="";for(let i=0;i<=80;i++){const x=a+(b-a)*i/80,y=f(x);if(Math.abs(y)<4.3)d+=(d?"L":"M")+(x*13).toFixed(1)+" "+(-y*12).toFixed(1)}return `<path d="${d}" stroke-width="2"/>`};
  const T=(x,y,t)=>`<text x="${x*13}" y="${-y*12}" fill="currentColor" stroke="none" font-size="15" font-style="italic">${t}</text>`,Dt=(x,y)=>`<circle cx="${x*13}" cy="${-y*12}" r="3.2" fill="currentColor"/>`;
  const FIG={Graphs:C(x=>.35*(x-2)**2-2.5,-3,7)+'<path d="M26 -48V48" stroke-dasharray="4 3"/>'+Dt(2,-2.5)+T(2.5,-3.7,"(h, k)")+T(-11.5,2.2,"a(x − h)² + k"),
    Complex:`<path d="M0 0L52 -30" stroke-width="2"/><path d="M52 -30V0M52 -30H0" stroke-dasharray="4 3"/>`+Dt(4,2.5)+T(4.5,2.7,"a + bi"),
    Polynomials:C(x=>.12*(x+4)*x*(x-4),-5.5,5.5)+Dt(-4,0)+Dt(0,0)+Dt(4,0),
    Factoring:'<path d="M-60 -34H60V34H-60ZM-10 -34V34M-60 4H60" stroke-width="1.5"/>'+T(-3.5,1,"x²")+T(1.5,1,"3x")+T(-3.5,-2,"2x")+T(1.8,-2,"6"),
    Quadratics:C(x=>.25*(x+3)*(x-3),-5,5)+Dt(-3,0)+Dt(3,0)+T(-6.2,-1.4,"x₁")+T(3.7,-1.4,"x₂"),
    Radicals:C(x=>1.3*Math.sqrt(x),0,10)+C(x=>-1.3*Math.sqrt(-x),-10,0)+T(6,1.2,"√x")};
  const DEF=C(x=>Math.pow(1.6,x)-1,-10,3.5)+'<path d="M-150 12H150" stroke-dasharray="4 3"/>'+T(3.6,2.5,"bˣ");
  const mk=(id,cls,vb,before)=>{let e=$(id);if(!e){e=document.createElementNS(NS,"svg");e.id=id;e.setAttribute("class",cls);e.setAttribute("viewBox",vb);e.setAttribute("aria-hidden","true");before.before(e)}return e};
  function tabs(){document.querySelectorAll("#dsw button").forEach(b=>{if(b.querySelector("small"))return;const m=b.textContent.match(/^(?:Day )?(.*?) · (.*)$/);if(m){b.setAttribute("aria-label",b.textContent);b.innerHTML=`${m[1]}<small>${m[2]}</small>`}})}
  function page(){
    const ks=LESSONS[selDay]||[],n=ks.length,hero=document.querySelector(".hero");["ribbon","plate","toc"].forEach(i=>{if($(i))$(i).style.display=n?"":"none"});if(!n)return;
    const px=k=>lvl(k)===3?100:(sk[k]&&sk[k].t)?Math.round(xpOf(k)):0,tot=ks.reduce((a,k)=>a+px(k),0)/n,cur=curSkill(selDay);
    let r=$("ribbon");if(!r){r=document.createElement("div");r.id="ribbon";r.className="ribbon";r.setAttribute("aria-hidden","true");hero.prepend(r)}r.style.setProperty("--rb",RIB_MIN+(RIB_MAX-RIB_MIN)*tot/100+"px");
    const e=mk("plate","plate","-165 -56 330 112",document.querySelector(".hero .prog"));e.style.display=n>TOC_FIG_MAX?"none":"";
    let h="";for(let i=-12;i<=12;i++)h+=`<path d="M${i*13} -2.500V2.5" stroke-width=".8"/>`;for(let i=-4;i<=4;i++)h+=`<path d="M-2.5 ${i*12}H2.5" stroke-width=".8"/>`;
    const name=DAYS[selDay].short;e.innerHTML=`<g fill="none" stroke="currentColor" stroke-width="1" font-family="Old Standard TT,serif">${name==="Factoring"?"":`<path d="M-165 0H165M0 -54V54"/>${h}`}${FIG[name]||DEF}</g>`;
    let t=$("toc");if(!t){t=document.createElement("ol");t.id="toc";t.className="toc";document.querySelector(".hero .prog").before(t)}
    t.innerHTML=ks.map(k=>{const v=px(k);return `<li class="${v===100?"done":k===cur?"now":""}"><b>${TAGS[k]}</b><i></i><span>${v===100?"mastered":v?v+" of 100":"not started"}</span></li>`}).join("")}
  // guilloche: the same kind of curve engraved on banknotes and certificates
  function plate(){
    const e=mk("eRos","rosette","-75 -75 150 150",$("eHead"));let s="";
    for(let j=0;j<9;j++){let d="";for(let i=0;i<=360;i++){const a=i*Math.PI/180,r=54+13*Math.sin(12*a+j*2*Math.PI/9);d+=(i?"L":"M")+(r*Math.cos(a)).toFixed(2)+" "+(r*Math.sin(a)).toFixed(2)}s+=`<path d="${d}Z"/>`}
    for(let j=0;j<6;j++){let d="";for(let i=0;i<=360;i++){const a=i*Math.PI/180,r=34+5*Math.sin(16*a+j*Math.PI/3);d+=(i?"L":"M")+(r*Math.cos(a)).toFixed(2)+" "+(r*Math.sin(a)).toFixed(2)}s+=`<path d="${d}Z"/>`}
    e.innerHTML=`<g fill="none" stroke="#24406b" stroke-width=".55"><circle r="72"/><circle r="70"/>${s}<circle r="27" stroke-width="1"/></g><path d="M-15 3l5-3 7 13L4 -15H16" fill="none" stroke="#1a1b20" stroke-width="2.6"/>`}
  const on=(e,f,o)=>e&&new MutationObserver(f).observe(e,o);
  const all=()=>{page();tabs()};
  on($("dsw"),tabs,{childList:true});on($("mTxt"),all,{childList:true,characterData:true,subtree:true});on($("eScore"),plate,{childList:true});
  try{all()}catch(e){}
})();
