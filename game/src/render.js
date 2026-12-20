import { CX, CY, FOV, height, project, fields, trees, houses, church,
  lighthouse, birds, rings, guideLights, runway, lake, river, worldScreen } from './world.js';

const FOG=[236,160,90], MAXD=4000;
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=c=>'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')';
const fog=(c,d)=>{const f=1-Math.exp(-(d*d)*1.6e-7);return mix(c,FOG,f)};
const TINT={4:[182,154,76],5:[150,120,66],6:[112,134,68],7:[168,158,96]};

function drawSky(ctx){
  const g=ctx.createLinearGradient(0,0,0,CY+10);
  g.addColorStop(0,'#241548');g.addColorStop(.5,'#7c3f72');g.addColorStop(.8,'#e8864a');g.addColorStop(1,'#ffc069');
  ctx.fillStyle=g;ctx.fillRect(0,0,1280,CY+10);
  const s=ctx.createRadialGradient(CX,CY-30,6,CX,CY-30,240);
  s.addColorStop(0,'rgba(255,244,190,.95)');s.addColorStop(.2,'rgba(255,206,120,.5)');s.addColorStop(1,'rgba(255,160,80,0)');
  ctx.fillStyle=s;ctx.fillRect(0,0,1280,CY+10);
}

function drawGround(ctx){
  const g=ctx.createLinearGradient(0,CY,0,800);
  g.addColorStop(0,'#e0a06a');g.addColorStop(.18,'#a89a56');g.addColorStop(.55,'#6f8a4c');g.addColorStop(1,'#4a6c3e');
  ctx.fillStyle=g;ctx.fillRect(0,CY,1280,800-CY);
}

function drawWater(ctx,cam){
  const pts=[];for(const p of river.pts){const pr=project(cam,p.x,-5,p.z);if(pr&&pr.d<MAXD)pts.push(pr);}
  if(pts.length>2){ctx.fillStyle=css(fog([40,102,138],500));
    ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);
    for(let i=pts.length-1;i>=0;i--)ctx.lineTo(pts[i].x,pts[i].y+4);
    ctx.closePath();ctx.fill();}
  const lp=project(cam,lake.x,-5,lake.z);
  if(lp&&lp.d<MAXD){ctx.fillStyle=css(fog([40,102,138],400));ctx.beginPath();
    ctx.ellipse(lp.x,lp.y,lake.rx*lp.s,lake.ry*lp.s*.32,0,0,7);ctx.fill();}
}

function drawFields(ctx,cam){
  for(const f of fields){
    const dx=f.x-cam.x,dz=f.z-cam.z,d2=dx*dx+dz*dz; if(d2>MAXD*MAXD) continue;
    if(height(f.x,f.z)<.5) continue;
    const s=f.s;
    const q=[[f.x-s/2,f.z-s/2],[f.x+s/2,f.z-s/2],[f.x+s/2,f.z+s/2],[f.x-s/2,f.z+s/2]]
      .map(p=>project(cam,p[0],height(p[0],p[1])+.5,p[1])).filter(Boolean);
    if(q.length<4) continue;
    ctx.fillStyle=css(fog(TINT[f.c]||TINT[4],Math.sqrt(d2)));
    ctx.beginPath();ctx.moveTo(q[0].x,q[0].y);ctx.lineTo(q[1].x,q[1].y);
    ctx.lineTo(q[2].x,q[2].y);ctx.lineTo(q[3].x,q[3].y);ctx.closePath();ctx.fill();
  }
}

function sprite(ctx,cam,x,y,z,fn){
  const p=project(cam,x,y,z); if(!p||p.d>MAXD) return;
  const k=p.s/FOV*130; ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);fn();ctx.restore();
}
function drawScenery(ctx,cam){
  for(const t of trees) sprite(ctx,cam,t.x,height(t.x,t.z),t.z,()=>{ctx.fillStyle='#2c5834';ctx.fillRect(-2,-t.s,4,t.s);ctx.beginPath();ctx.arc(0,-t.s,3.5,0,7);ctx.fillStyle='#3a7340';ctx.fill();});
  for(const h of houses) sprite(ctx,cam,h.x,height(h.x,h.z),h.z,()=>{ctx.fillStyle=['#e0d0a8','#c8b088','#ead8b4'][h.c];ctx.fillRect(-h.w/2,-7,h.w,7);ctx.beginPath();ctx.moveTo(-h.w/2,-7);ctx.lineTo(h.w/2,-7);ctx.lineTo(0,-13);ctx.closePath();ctx.fillStyle='#8a3c30';ctx.fill();});
  sprite(ctx,cam,church.x,height(church.x,church.z),church.z,()=>{ctx.fillStyle='#d8c8a0';ctx.fillRect(-7,-14,14,14);ctx.beginPath();ctx.moveTo(-7,-14);ctx.lineTo(7,-14);ctx.lineTo(0,-26);ctx.closePath();ctx.fillStyle='#5a3c30';ctx.fill();ctx.fillStyle='#e8d8a8';ctx.fillRect(-1.3,-30,2.6,5);});
  sprite(ctx,cam,lighthouse.x,height(lighthouse.x,lighthouse.z),lighthouse.z,()=>{ctx.fillStyle='#f0e8d8';ctx.fillRect(-4,-40,8,40);ctx.fillStyle='#d03030';ctx.fillRect(-4,-32,8,6);ctx.fillRect(-4,-18,8,6);ctx.fillStyle='#ffd020';ctx.fillRect(-2.5,-44,5,5);});
  for(const b of birds) sprite(ctx,cam,b.x,b.y,b.z,()=>{ctx.strokeStyle='#2a2430';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(0,-4,6,0);ctx.stroke();});
}

function drawRings(ctx,cam,nextIdx){
  const arr=rings.map((rg,i)=>({rg,i,c:project(cam,rg.x,rg.y,rg.z)})).filter(o=>o.c&&o.c.d>0&&o.c.d<MAXD);
  arr.sort((a,b)=>b.c.d-a.c.d);
  for(const o of arr){
    const c=o.c,rg=o.rg,rad=Math.min(rg.r*c.s,90); if(rad<1.5) continue;
    const nx=o.i===nextIdx;
    if(nx){const g=ctx.createLinearGradient(c.x,c.y-rg.y*c.s,c.x,c.y);
      g.addColorStop(0,'rgba(255,224,120,0)');g.addColorStop(1,'rgba(255,210,120,.6)');
      ctx.fillStyle=g;ctx.fillRect(c.x-rad*.35,c.y-rg.y*c.s,rad*.7,rg.y*c.s);}
    ctx.strokeStyle=nx?'rgba(255,222,132,.95)':'rgba(120,214,178,.45)';
    ctx.lineWidth=nx?3.5:2; ctx.shadowColor=nx?'#ffd060':'transparent'; ctx.shadowBlur=nx?16:0;
    ctx.beginPath();ctx.ellipse(c.x,c.y,rad,rad*.92,0,0,7);ctx.stroke(); ctx.shadowBlur=0;
    ctx.fillStyle=nx?'#ffe9a0':'#bfe8d8'; ctx.beginPath();ctx.arc(c.x,c.y,3,0,7);ctx.fill();
  }
}

function drawRunway(ctx,cam){
  const {x,z,len,w,elev}=runway;
  const c=[[x-w/2,z+len/2],[x+w/2,z+len/2],[x+w/2,z-len/2],[x-w/2,z-len/2]]
    .map(p=>project(cam,p[0],elev,p[1])).filter(Boolean);
  if(c.length===4){ctx.fillStyle=css(fog([126,126,126],Math.abs(c[0].d)));
    ctx.beginPath();ctx.moveTo(c[0].x,c[0].y);ctx.lineTo(c[1].x,c[1].y);ctx.lineTo(c[2].x,c[2].y);ctx.lineTo(c[3].x,c[3].y);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(240,240,240,.7)';ctx.lineWidth=2;
    for(const k of[.25,.5,.75]){const zk=z+len/2-len*k,a=project(cam,x-w/2,elev,zk),b=project(cam,x+w/2,elev,zk);
      if(a&&b){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}}
  for(const gl of guideLights){const p=project(cam,gl.x,gl.y,gl.z); if(!p)continue;
    ctx.fillStyle='rgba(255,180,80,.9)';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(2,3*p.s),0,7);ctx.fill();}
}

export function drawScene(ctx,cam,nextIdx){
  drawSky(ctx);drawGround(ctx);drawWater(ctx,cam);drawFields(ctx,cam);
  drawScenery(ctx,cam);drawRings(ctx,cam,nextIdx);drawRunway(ctx,cam);
}

export function drawPlane(ctx,sx,sy,scale,roll,pitch,spd){
  ctx.save();ctx.translate(sx,sy);
  ctx.rotate(roll*1.1);ctx.scale(scale,scale*(1-Math.max(-.4,Math.min(.4,pitch))*.35));
  ctx.fillStyle='#c83228';ctx.beginPath();
  ctx.moveTo(-120,-2);ctx.lineTo(-12,-8);ctx.lineTo(-12,8);ctx.lineTo(-120,2);ctx.lineTo(-12,0);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(120,-2);ctx.lineTo(12,-8);ctx.lineTo(12,8);ctx.lineTo(120,2);ctx.lineTo(12,0);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(-12,-8);ctx.lineTo(12,-8);ctx.lineTo(12,8);ctx.lineTo(-12,8);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c83228';ctx.beginPath();ctx.moveTo(-56,26);ctx.lineTo(-10,16);ctx.lineTo(-10,22);ctx.lineTo(-56,30);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(56,26);ctx.lineTo(10,16);ctx.lineTo(10,22);ctx.lineTo(56,30);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e8dcc0';ctx.fillRect(-10,16,20,6);
  ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(-16,-6);ctx.lineTo(16,-6);ctx.lineTo(28,22);ctx.lineTo(-28,22);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c83228';ctx.beginPath();ctx.moveTo(-4,22);ctx.lineTo(4,22);ctx.lineTo(6,40);ctx.lineTo(-6,40);ctx.closePath();ctx.fill();
  ctx.fillStyle='#3a6a8a';ctx.beginPath();ctx.ellipse(0,-8,9,6,0,0,7);ctx.fill();
  ctx.fillStyle='rgba(170,170,185,.5)';ctx.beginPath();ctx.ellipse(0,-12,6,16*(1+spd*.006),0,0,7);ctx.fill();
  ctx.restore();
}

export function drawShadow(ctx,cam,x,z,scale){
  const p=project(cam,x,height(x,z)+.4,z); if(!p) return;
  ctx.fillStyle='rgba(30,20,30,.32)';ctx.beginPath();ctx.ellipse(p.x,p.y,40*scale,11*scale,0,0,7);ctx.fill();
}

export function drawHorizonGauge(c,roll,pitch){
  const g=c.getContext('2d'); g.clearRect(0,0,150,150); g.save(); g.translate(75,75);
  g.beginPath();g.arc(0,0,64,0,7);g.fillStyle='rgba(20,12,40,.92)';g.fill();
  g.save();g.rotate(roll);g.beginPath();g.rect(-90,-90,180,180);g.clip();
  const dy=Math.max(-60,Math.min(60,pitch*55));
  g.fillStyle='#5a86c8';g.fillRect(-90,-90,180,90+dy);
  g.fillStyle='#b8905a';g.fillRect(-90,dy,180,180);
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(-90,dy);g.lineTo(90,dy);g.stroke();g.restore();
  g.strokeStyle='#e8dcc0';g.lineWidth=3;g.beginPath();g.arc(0,0,64,0,7);g.stroke();
  g.rotate(roll);g.strokeStyle='#ffd060';g.lineWidth=3;
  g.beginPath();g.moveTo(-28,0);g.lineTo(-6,0);g.moveTo(6,0);g.lineTo(28,0);g.stroke();
  g.beginPath();g.arc(0,0,12,0,7);g.stroke();g.restore();
}

export function drawAltimeter(c,alt){
  const g=c.getContext('2d'); g.clearRect(0,0,150,150); g.save(); g.translate(75,75);
  g.beginPath();g.arc(0,0,64,0,7);g.fillStyle='rgba(20,12,40,.92)';g.fill();
  g.strokeStyle='#e8dcc0';g.lineWidth=3;g.stroke();
  for(let i=0;i<10;i++){const a=i*.6283-2.356;g.strokeStyle='#c9b38a';g.lineWidth=1;
    g.beginPath();g.moveTo(Math.cos(a)*56,Math.sin(a)*56);g.lineTo(Math.cos(a)*50,Math.sin(a)*50);g.stroke();}
  const a=(alt/2000)*2.094-2.618;g.strokeStyle='#ffd060';g.lineWidth=3;
  g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*44,Math.sin(a)*44);g.stroke();
  g.fillStyle='#ffd88a';g.font='bold 12px monospace';g.textAlign='center';g.fillText(Math.round(alt)+'',0,34);g.restore();
}

export function drawMinimap(c,st){
  const g=c.getContext('2d'); g.clearRect(0,0,180,180);
  g.fillStyle='rgba(20,12,40,.85)';g.fillRect(0,0,180,180);
  g.strokeStyle='rgba(200,160,120,.4)';
  for(const rg of rings){const p=worldScreen(rg.x,rg.z);g.beginPath();g.arc(p.x,p.y,2.5,0,7);g.stroke();}
  const rp=worldScreen(runway.x,runway.z);g.fillStyle='#8a8a8a';g.fillRect(rp.x-2,rp.y-6,4,12);
  const nx=st.nextRing!=null?rings[st.nextRing]:null;
  if(nx){const p=worldScreen(nx.x,nx.z);g.fillStyle='#ffd060';g.beginPath();g.arc(p.x,p.y,4,0,7);g.fill();}
  const pp=worldScreen(st.plane.x,st.plane.z);
  g.save();g.translate(pp.x,pp.y);g.rotate(st.plane.heading);
  g.fillStyle='#fff';g.beginPath();g.moveTo(0,-6);g.lineTo(4,5);g.lineTo(-4,5);g.closePath();g.fill();g.restore();
}
