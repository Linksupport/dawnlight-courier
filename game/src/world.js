// Dawnlight Courier — terrain/course data + projection helpers.
export const W = 1280, H = 800, CX = 640, CY = 400;
export const FOV = 700;            // focal length (px) for perspective
export const SEA = 0;              // sea level y
export const RANGE = 2400;         // world half-extent for minimap/clipping

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
export const R = mulberry32(20261220); // deterministic world seed

// ---- Terrain ----
export function valleyX(z){ return 130*Math.sin(z*0.0009) + 70*Math.sin(z*0.0023+1.3); }
export function height(x,z){
  let h = 30 + 26*Math.sin(x*0.0017+z*0.0011) + 12*Math.sin(x*0.0031-z*0.0027);
  const dx = x - valleyX(z);
  h -= 34*Math.exp(-dx*dx/(2*160*160));          // carved valley
  const adx = Math.abs(dx);
  if (adx < 26) h = Math.min(h, SEA-5 - 3*Math.cos(adx*0.0604)); // river ribbon
  const lx=(x-lake.x)/lake.rx, lz=(z-lake.z)/lake.ry;
  if (lx*lx+lz*lz < 1) h = Math.min(h, SEA-5);   // lake
  if (z > 1750) h = SEA - 8;                     // open sea to the south
  return Math.max(h, -10);
}
export function groundTint(x,z){
  const h = height(x,z);
  if (h < SEA+0.5) return 1;                     // water
  if (h > 72) return 3;                          // high pine hills
  const dx = x - valleyX(z);
  if (Math.abs(dx) < 90) return 2;               // valley pasture
  return 4 + ((Math.floor(x*0.013)+Math.floor(z*0.013)) & 3);  // patchwork
}

// ---- Water ----
export const river = { pts: [], width: 22 };
for (let z = 1700; z >= -1100; z -= 60) river.pts.push({ x: valleyX(z)*0.35, z });
export const lake = { x: -240, z: 160, rx: 210, ry: 130 };

// ---- Fields (patchwork) ----
export const fields = [];
{
  let i = 0;
  while (i < 220) {
    const x = (R()*2-1)*2000, z = (R()*2-1)*2000;
    if (height(x,z) < SEA+0.5 || z > 1750) continue;
    if (height(x,z) > 72) continue;
    const s = 90 + R()*160;
    fields.push({ x, z, s, c: 4 + (i%3) });
    i++;
  }
}

// ---- Scenery sprites (billboards) ----
export const trees = [], houses = [];
{
  let i = 0;
  while (i < 260) {
    const x = (R()*2-1)*2000, z = (R()*2-1)*2000;
    const h = height(x,z);
    if (h > 40 && h < 78 && z < 1750) { trees.push({ x, z, s: 6+R()*8 }); i++; }
  }
  i = 0;
  while (i < 30) {
    const x = (R()*2-1)*2000, z = (R()*2-1)*2000;
    if (height(x,z) < 18 && z < 1750) { houses.push({ x, z, w: 16+R()*10, c: (i%3) }); i++; }
  }
}
export const church = { x: 110, z: -1120, h: 34 };
export const lighthouse = { x: 40, z: 1680, h: 42 };
export const birds = [ {x:-300,z:-200,y:120},{x:-260,z:-160,y:130},{x:-340,z:-120,y:122} ];

// ---- Course ----
export const rings = [
  { x:0,   z:1580, y:170, r:60 },
  { x:140, z:1200, y:160, r:60 },
  { x:-80, z:900,  y:150, r:58 },
  { x:150, z:600,  y:140, r:56 },
  { x:-50, z:330,  y:130, r:54 },
  { x:120, z:60,   y:125, r:54 },
  { x:-90, z:-200, y:115, r:52 },
  { x:70,  z:-470, y:105, r:50 },
  { x:-40, z:-720, y:85,  r:48 },
  { x:0,   z:-930, y:55,  r:44 },
];
export const runway = { x: 0, z: -1150, heading: 0, len: 260, w: 42, elev: 8 };
export const guideLights = [];
for (let i = 0; i < 7; i++) guideLights.push({ x: 0, z: -980 - i*30, y: 16 - i*1.1 });

// ---- Camera & projection ----
// heading 0 = north (-z). pitch: camera nose-down (positive looks down at ground).
export function makeCam(x, y, z, heading, pitch){
  const fx = -Math.sin(heading), fz = -Math.cos(heading);
  const rx = -Math.cos(heading), rz =  Math.sin(heading);
  return { x, y, z, fx, fz, rx, rz, cp: Math.cos(pitch), sp: Math.sin(pitch) };
}
export function project(cam, wx, wy, wz){
  const dx = wx-cam.x, dy = wy-cam.y, dz = wz-cam.z;
  const f = dx*cam.fx + dz*cam.fz;         // forward (into scene)
  const r = dx*cam.rx + dz*cam.rz;         // right
  const d = f*cam.cp - dy*cam.sp;          // depth along view axis
  if (d < 2) return null;
  const up = f*cam.sp + dy*cam.cp;         // "up" in view space (pitch tilt)
  const s = FOV/d;
  return { x: CX + r*s, y: CY - up*s, s, d };
}
export function worldScreen(wx, wz){  // minimap mapping
  return { x: 90 + wx/2000*88, y: 90 + wz/2000*88 };
}
