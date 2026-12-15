// Pause button: pausing holds the step (no advance for 2x a step), Play carries on, a swipe while paused moves one step and stays paused.
import { chromium } from "playwright";
const b=await chromium.launch();let fail=0;const F=m=>{fail++;console.log("FAIL",m)};
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:false});const errs=[];p.on("pageerror",e=>errs.push(String(e)));
await p.goto("file:///C:/Users/leoin/Root-Rush/index.html");await p.waitForTimeout(800);
await p.evaluate(()=>RRWalkFx.play({p:{ex:"x² + 5x + 6",c:"(x + 2)(x + 3)",why:""},pk:{idk:true},here:-1,steps:[["x² + 5x + 6","a"],["(x + 2)(x + 3) ","b"],["(x + 2)(x + 3)","c"]]}));
const on=()=>p.evaluate(()=>document.querySelectorAll("#wfx .dots i.on").length);
const lbl=()=>p.evaluate(()=>document.querySelector("#wfx .pz").textContent);
await p.waitForTimeout(2000);const a=await on();if(a!==1)F("step 1 not showing: "+a);
if(await lbl()!=="Pause")F("label not Pause");
await p.click("#wfx .pz");if(await lbl()!=="Play")F("label not Play after pause");
await p.waitForTimeout(7500);if(await on()!==a)F("advanced while paused: "+await on());
await p.screenshot({path:"pz.png"});
// swipe left while paused: one step, still paused
await p.mouse.move(300,500);await p.mouse.down();await p.mouse.move(100,505,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
if(await on()!==a+1)F("swipe while paused did not move one step: "+await on());if(await lbl()!=="Play")F("swipe unpaused it");
await p.waitForTimeout(4500);if(await on()!==a+1)F("advanced after swipe while paused");
await p.click("#wfx .pz");if(await lbl()!=="Pause")F("label not Pause after play");
await p.waitForTimeout(4200);if(await on()!==3)F("did not continue after play: "+await on());
await p.waitForTimeout(3600);const endOn=await p.evaluate(()=>document.querySelector("#wfx .end").classList.contains("on")&&getComputedStyle(document.querySelector("#wfx .pz")).display==="none");
if(!endOn)F("end screen did not show / pause button not hidden at end");
console.log(fail?fail+" FAILED":"all ok",errs.slice(0,2));await b.close();
