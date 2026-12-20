import { CX, CY, height, project, makeCam, rings, runway } from './world.js';
import { audio } from './audio.js';
import { drawScene, drawPlane, drawShadow, drawHorizonGauge, drawAltimeter, drawMinimap } from './render.js';

const $ = id => document.getElementById(id);
const cv=$('scene'), ctx = cv.getContext('2d');
const hori=$('hori'), altc=$('altdial'), map=$('map');

let mode='title', shot=null, paused=false, nextRing=0, score=0;
let t0=0, pausedAt=0, pausedMs=0, last=0, stallTimer=0;
const plane = { x:0, y:160, z:1580, heading:0, pitch:0, roll:0, speed:0, throttle:0.7, vs:0 };
const keys = {}; let drag=null;

function chaseCam(){
  const fx=-Math.sin(plane.heading), fz=-Math.cos(plane.heading);
  return makeCam(plane.x-fx*150, plane.y+28, plane.z-fz*150, plane.heading, 0.08-plane.pitch*0.15);
}
function frame(){
  const cam = mode==='title' ? makeCam(150,190,1340,0,-0.12) : chaseCam();
  drawScene(ctx, cam, nextRing);
  if(mode!=='title'){
    drawShadow(ctx,cam,plane.x,plane.z,1.2);
    drawPlane(ctx,CX,CY+135,1.55,plane.roll,plane.pitch,plane.speed);
  }
}

function elapsed(){ return (performance.now()-t0-pausedMs)/1000; }
function fmt(s){ return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'); }
function step(dt){
  const k=keys;
  if(k['KeyW']||k['ShiftLeft']||k['ShiftRight']) plane.throttle=Math.min(1,plane.throttle+0.6*dt);
  if(k['KeyS']||k['ControlLeft']||k['ControlRight']) plane.throttle=Math.max(0,plane.throttle-0.6*dt);
  let pt=0, rt=0;
  if(k['ArrowUp'])pt=-1; if(k['ArrowDown'])pt=1;
  if(k['ArrowLeft']||k['KeyA'])rt=1; if(k['ArrowRight']||k['KeyD'])rt=-1;
  if(drag){ pt+=drag.py*0.008; rt+=drag.px*0.008; }
  plane.pitch += ((pt*0.5)-plane.pitch)*Math.min(1,dt*2.5);
  plane.roll += ((rt*1.0)-plane.roll)*Math.min(1,dt*3);
  plane.speed += ((plane.throttle*95+16)-plane.speed)*Math.min(1,dt*0.8) - plane.pitch*12*dt;
  if(plane.speed<32 && plane.pitch>0.05){ plane.pitch=Math.max(0,plane.pitch-0.8*dt); stallTimer=0.4; }
  plane.vs = plane.speed*Math.sin(plane.pitch*0.9);
  plane.x += -Math.sin(plane.heading)*plane.speed*dt;
  plane.z += -Math.cos(plane.heading)*plane.speed*dt;
  plane.y += plane.vs*dt;
  plane.heading += plane.roll*0.9*Math.min(1,plane.speed/55)*dt/(0.3+plane.speed*0.02);
  if(stallTimer>0) stallTimer-=dt;
  if(plane.y-height(plane.x,plane.z)<=0.5) touch();
  if(nextRing<rings.length){ const r=rings[nextRing];
    if(Math.abs(plane.x-r.x)<r.r && Math.abs(plane.z-r.z)<r.r && Math.abs(plane.y-r.y)<r.r){
      audio.chime(); score+=100+Math.max(0,Math.round(100-elapsed())); nextRing++; } }
  audio.setEngine(plane.throttle,plane.speed); audio.setWind(plane.speed);
}
function onRunway(){ const rw=runway; return Math.abs(plane.x-rw.x)<rw.w/2 && Math.abs(plane.z-rw.z)<rw.len/2; }
function touch(){
  if(nextRing>=rings.length && onRunway() && plane.speed<45 && Math.abs(plane.roll)<0.3 && Math.abs(plane.pitch)<0.15 && plane.vs>-14){ land(); return; }
  crash(nextRing>=rings.length?'Touched down too hard':'Hit the ground before the runway');
}
function crash(reason){ mode='crash'; audio.crash(); showPanel('Crashed',reason,'Retry'); }
function land(){
  const e=elapsed(); mode='win'; audio.thump(); audio.fanfare();
  score+=1000+Math.max(0,Math.round(3000-e*3));
  const gr=e<100?'S':e<150?'A':e<220?'B':'C';
  let best=localStorage.getItem('dc_best');
  if(best==null||e<+best){ localStorage.setItem('dc_best',e); best=e; }
  showPanel('Landed!','<div class="grade">'+gr+'</div><p class="stat">Time <b>'+fmt(e)+'</b> &middot; Rings <b>'+nextRing+'/10</b><br>Score <b>'+score+'</b> &middot; Best <b>'+fmt(+best)+'</b></p>','Fly Again');
}

function compassStrip(){
  let s=''; for(let d=-360;d<=720;d+=30){ const h=((d%360)+360)%360; s+=h===0?'N ':h===90?'E ':h===180?'S ':h===270?'W ':(h/10)+' '; }
  $('compassStrip').textContent=s; $('compassStrip').style.transform='translateX('+(180-(((plane.heading*57.3)%360)+360)%360)+'px)';
}
function updateHUD(){
  const alt=Math.max(0,plane.y-height(plane.x,plane.z));
  $('alt').textContent=Math.round(alt); $('spd').textContent=Math.round(plane.speed);
  $('vs').textContent=(plane.vs>0?'+':'')+Math.round(plane.vs*100);
  $('rings').textContent=nextRing+'/10'; $('score').textContent=score; $('time').textContent=fmt(elapsed());
  $('hdg').textContent=String(Math.round((((plane.heading*57.3)%360)+360)%360)).padStart(3,'0');
  const th=Math.round(plane.throttle*100); $('thrFill').style.width=th+'%'; $('thrLabel').textContent='THR '+th+'%';
  compassStrip(); $('stallTag').classList.toggle('hidden',stallTimer<=0);
  const nx=nextRing<rings.length?rings[nextRing]:null;
  if(nx){ let d=Math.atan2(nx.x-plane.x,-(nx.z-plane.z))-plane.heading; while(d>Math.PI)d-=6.283; while(d<-Math.PI)d+=6.283;
    $('arrow').style.transform='rotate('+d+'rad)'; $('dist').textContent=Math.round(Math.hypot(nx.x-plane.x,nx.z-plane.z))+' m'; }
  else { $('arrow').style.opacity=0; $('dist').textContent=''; }
  drawHorizonGauge(hori,plane.roll,plane.pitch);
  drawAltimeter(altc,alt);
  drawMinimap(map,{plane,nextRing:nextRing<rings.length?nextRing:null});
}

function showPanel(title,body,btn){
  $('panelTitle').textContent=title; $('panelBody').innerHTML=body; $('panelBtn').textContent=btn;
  $('panel').classList.remove('hidden');
}
function hidePanel(){ $('panel').classList.add('hidden'); }
function titlePanel(){
  let best=localStorage.getItem('dc_best');
  showPanel('Dawnlight Courier',
    '<p>Fly your mail plane through <b>10 glowing rings</b>, then land on the village runway.</p>'+
    '<p><span class="k">W/S</span> throttle &nbsp; <span class="k">&#8593;&#8595;</span> pitch &nbsp; <span class="k">&#8592;&#8594;</span> bank<br>'+
    '<span class="k">drag</span> steer &nbsp; <span class="k">wheel</span> throttle<br>'+
    '<span class="k">P</span> pause &nbsp; <span class="k">M</span> mute &nbsp; <span class="k">R</span> restart</p>'+
    (best?('<p class="stat">Best time <b>'+fmt(+best)+'</b></p>'):''),'Start');
}
function start(){
  Object.assign(plane,{x:0,y:150,z:1600,heading:0,pitch:0,roll:0,speed:0,throttle:0.7,vs:0});
  nextRing=0; score=0; t0=performance.now(); pausedMs=0; stallTimer=0;
  hidePanel(); mode='play'; $('hud').classList.remove('hidden');
  audio.resume(); audio.startEngine(); audio.startWind();
}

addEventListener('keydown',e=>{ keys[e.code]=true;
  if(e.code==='KeyM'){ audio.setMute(!audio.isMuted()); $('muteTag').classList.toggle('hidden',!audio.isMuted()); }
  if(mode==='play'||mode==='pause'){ if(e.code==='KeyP'||e.code==='Escape') togglePause(); if(e.code==='KeyR') start(); }
  if(mode==='win'||mode==='crash'){ if(e.code==='Enter'||e.code==='Space') start(); }
  e.preventDefault();
});
addEventListener('keyup',e=>{ keys[e.code]=false; });
cv.addEventListener('mousedown',e=>{ drag={x:e.clientX,y:e.clientY,px:0,py:0}; audio.resume(); });
addEventListener('mousemove',e=>{ if(drag){ drag.px=e.clientX-drag.x; drag.py=e.clientY-drag.y; } });
addEventListener('mouseup',()=>{ drag=null; });
addEventListener('wheel',e=>{ plane.throttle=Math.max(0,Math.min(1,plane.throttle-(e.deltaY>0?0.08:-0.08))); },{passive:true});
$('panelBtn').addEventListener('click',()=>{ audio.resume(); start(); });
$('pause').addEventListener('click',togglePause);

function togglePause(){
  if(paused){ paused=false; pausedMs+=performance.now()-pausedAt; $('pause').classList.add('hidden'); mode='play'; }
  else { paused=true; pausedAt=performance.now(); mode='pause'; $('pause').classList.remove('hidden'); }
}

const q=new URLSearchParams(location.search).get('shot');
if(q){ hidePanel(); $('hud').classList.remove('hidden'); mode='play'; t0=performance.now();
  if(q==='title'){ mode='title'; titlePanel(); $('hud').classList.add('hidden'); }
  else if(q==='play'){ const r=rings[5];
    Object.assign(plane,{x:60,y:150,z:250,heading:Math.atan2(60-r.x,250-r.z),pitch:0.06,roll:0.4,speed:78,throttle:0.8}); nextRing=5; }
  else if(q==='land'){ Object.assign(plane,{x:0,y:30,z:-980,heading:0,pitch:0.02,roll:0,speed:55,throttle:0.5}); nextRing=10; }
  else if(q==='win'){ Object.assign(plane,{x:0,y:10,z:-1140,heading:0,pitch:0,roll:0,speed:0,throttle:0}); nextRing=10; score=2400;
    showPanel('Landed!','<div class="grade">S</div><p class="stat">Time <b>1:35</b> &middot; Rings <b>10/10</b><br>Score <b>2400</b></p>','Fly Again'); }
}

function loop(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  if(mode==='play') step(dt);
  frame();
  if(mode==='play') updateHUD();
  requestAnimationFrame(loop);
}
last=performance.now();
audio.ensure();
if(!q) titlePanel();
requestAnimationFrame(loop);
