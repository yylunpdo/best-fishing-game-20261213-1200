// Golden Hour Reel renderer: painted sky/water, species-true fish, dock angler,
// HUD pills, spot/quest card, catch log + tackle shop panels, tension meter, overlays.
import { SPECIES, SPOTS, TIMES, BAITS, GEAR, WEATHERS, rarityOf } from './data.js';
import { WATER_Y, logSpeciesCount, logValue, questProgress, spotUnlocked } from './engine.js';

export const W = 1280, H = 720;
const FONT = '"Segoe UI", system-ui, sans-serif';
export const clickRegions = []; // rebuilt each frame: {x,y,w,h,action,arg}

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, alpha = 0.78) {
  c.save(); c.fillStyle = `rgba(6,26,44,${alpha})`; rr(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = 'rgba(255,214,150,.45)'; c.lineWidth = 1.6; c.stroke(); c.restore();
}
function text(c, str, x, y, size = 18, color = '#fff7e8', align = 'left', weight = 700) {
  c.save(); c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
  c.fillStyle = color; c.fillText(str, x, y); c.restore();
}
function pill(c, x, y, label, value, color = '#ffd34d') {
  c.save(); c.font = `800 19px ${FONT}`;
  const w = c.measureText(`${label} ${value}`).width + 30;
  c.fillStyle = 'rgba(6,26,44,.78)'; rr(c, x, y, w, 38, 19); c.fill();
  c.strokeStyle = 'rgba(255,214,150,.4)'; c.lineWidth = 1.4; c.stroke();
  text(c, `${label} `, x + 15, y + 20, 17, '#cfe8f7'); 
  const lw = c.measureText(`${label} `).width;
  text(c, value, x + 15 + lw, y + 20, 19, color);
  c.restore(); return w + 10;
}

// A fish that looks like its species: palette, pattern, fin, tail wag.
export function drawFish(c, s, x, y, len, dir = 1, wag = 0, alpha = 1) {
  const hgt = len * (s.id === 'sunfish' ? 0.72 : s.id === 'oarfish' ? 0.2 : 0.42);
  c.save(); c.translate(x, y); c.scale(dir, 1); c.globalAlpha = alpha;
  if (s.pattern === 'glow') { c.shadowColor = s.fin; c.shadowBlur = 22; }
  // tail
  c.fillStyle = s.fin; c.beginPath();
  const tw = Math.sin(wag) * len * 0.08;
  c.moveTo(-len * 0.42, 0); c.lineTo(-len * 0.68, -hgt * 0.62 + tw);
  c.lineTo(-len * 0.6, 0); c.lineTo(-len * 0.68, hgt * 0.62 + tw); c.closePath(); c.fill();
  // body
  const grad = c.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, s.body); grad.addColorStop(0.62, s.body); grad.addColorStop(1, s.belly);
  c.fillStyle = grad; c.beginPath();
  c.moveTo(-len * 0.46, 0);
  c.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.34, -hgt * 0.3);
  c.quadraticCurveTo(len * 0.56, -hgt * 0.08, len * 0.56, 0);
  c.quadraticCurveTo(len * 0.56, hgt * 0.12, len * 0.3, hgt * 0.34);
  c.quadraticCurveTo(-len * 0.12, hgt * 0.6, -len * 0.46, 0); c.fill();
  c.shadowBlur = 0;
  // patterns, clipped to the body
  c.save(); c.clip(); c.fillStyle = s.fin; c.globalAlpha = alpha * 0.75;
  if (s.pattern === 'stripes') for (let i = 0; i < 5; i++) {
    c.save(); c.translate(-len * 0.3 + i * len * 0.16, 0); c.rotate(0.35);
    c.fillRect(-len * 0.028, -hgt * 0.6, len * 0.056, hgt * 0.75); c.restore();
  } else if (s.pattern === 'bands') for (let i = 0; i < 3; i++)
    c.fillRect(-len * 0.26 + i * len * 0.26, -hgt * 0.62, len * 0.11, hgt * 1.24);
  else if (s.pattern === 'spots') for (let i = 0; i < 14; i++) {
    const px = -len * 0.38 + ((i * 37) % 80) / 100 * len, py = -hgt * 0.34 + ((i * 53) % 68) / 100 * hgt;
    c.beginPath(); c.arc(px, py, len * 0.035, 0, 7); c.fill();
  } else if (s.pattern === 'glow') for (let i = 0; i < 6; i++) {
    c.fillStyle = s.fin; c.beginPath();
    c.arc(-len * 0.34 + i * len * 0.15, hgt * 0.14, len * 0.032, 0, 7); c.fill();
  }
  c.restore();
  // dorsal + pectoral fins
  c.fillStyle = s.fin; c.globalAlpha = alpha;
  c.beginPath(); c.moveTo(-len * 0.12, -hgt * 0.42); c.lineTo(len * 0.08, -hgt * 0.78);
  c.lineTo(len * 0.24, -hgt * 0.36); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(len * 0.12, hgt * 0.22); c.lineTo(-len * 0.04, hgt * 0.58);
  c.lineTo(len * 0.3, hgt * 0.36); c.closePath(); c.fill();
  if (s.id === 'marlin' || s.id === 'archer') { // bill / snout
    c.strokeStyle = s.fin; c.lineWidth = Math.max(2, len * 0.03);
    c.beginPath(); c.moveTo(len * 0.54, -hgt * 0.05); c.lineTo(len * 0.92, -hgt * 0.16); c.stroke();
  }
  if (s.id === 'catfish') { c.strokeStyle = s.belly; c.lineWidth = 2;
    for (const dy of [-0.12, 0.05, 0.2]) { c.beginPath();
      c.moveTo(len * 0.5, hgt * dy); c.quadraticCurveTo(len * 0.72, hgt * (dy + 0.18), len * 0.86, hgt * (dy + 0.4)); c.stroke(); } }
  if (s.id === 'angler' || s.id === 'lantern') { // lure light
    c.strokeStyle = s.fin; c.lineWidth = 2.4; c.beginPath();
    c.moveTo(len * 0.3, -hgt * 0.4); c.quadraticCurveTo(len * 0.62, -hgt * 0.9, len * 0.78, -hgt * 0.55); c.stroke();
    c.fillStyle = '#ffe98a'; c.shadowColor = '#ffd34d'; c.shadowBlur = 18;
    c.beginPath(); c.arc(len * 0.78, -hgt * 0.52, len * 0.06, 0, 7); c.fill(); c.shadowBlur = 0;
  }
  // eye + gill + mouth
  c.fillStyle = '#fff'; c.beginPath(); c.arc(len * 0.36, -hgt * 0.14, len * 0.055, 0, 7); c.fill();
  c.fillStyle = '#10202e'; c.beginPath(); c.arc(len * 0.38, -hgt * 0.14, len * 0.03, 0, 7); c.fill();
  c.strokeStyle = 'rgba(10,30,45,.45)'; c.lineWidth = Math.max(1.6, len * 0.016);
  c.beginPath(); c.arc(len * 0.2, 0, hgt * 0.34, -1.1, 1.1); c.stroke();
  c.beginPath(); c.moveTo(len * 0.56, hgt * 0.06); c.lineTo(len * 0.44, hgt * 0.12); c.stroke();
  c.restore();
}

function drawSky(c, g) {
  const spot = SPOTS[g.spot], night = g.time === 3, dusk = g.time === 2;
  const grad = c.createLinearGradient(0, 0, 0, WATER_Y);
  const sky = night ? ['#101c44', '#24356e', '#4a4a8c'] : dusk ? ['#7a3a7e', '#ff7a5e', '#ffd98a'] : spot.sky;
  grad.addColorStop(0, sky[0]); grad.addColorStop(0.55, sky[1]); grad.addColorStop(1, sky[2]);
  c.fillStyle = grad; c.fillRect(0, 0, W, WATER_Y);
  // sun / moon with halo
  const sx = g.time === 0 ? 1010 : g.time === 1 ? 760 : 950, sy = g.time === 1 ? 96 : 300;
  const halo = c.createRadialGradient(sx, sy, 8, sx, sy, 190);
  halo.addColorStop(0, night ? 'rgba(220,228,255,.85)' : 'rgba(255,236,170,.95)');
  halo.addColorStop(0.25, night ? 'rgba(160,175,255,.35)' : 'rgba(255,190,90,.5)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(sx, sy, 195, 0, 7); c.fill();
  c.fillStyle = night ? '#f2f0ff' : '#fff3b0';
  c.beginPath(); c.arc(sx, sy, night ? 34 : 46, 0, 7); c.fill();
  if (night) { c.fillStyle = 'rgba(16,28,68,.9)'; c.beginPath(); c.arc(sx + 20, sy - 10, 30, 0, 7); c.fill();
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) { const x = (i * 173) % W, y = (i * 97) % 330;
      c.globalAlpha = 0.35 + ((i * 29) % 60) / 100; c.fillRect(x, y, 2.2, 2.2); }
    c.globalAlpha = 1; }
  // clouds drifting
  c.fillStyle = night ? 'rgba(70,84,140,.55)' : 'rgba(255,246,230,.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + g.t * (6 + i * 2)) % (W + 260)) - 130, cy = 56 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      c.beginPath(); c.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.62, 0, 0, 7); c.fill();
    }
  }
  // birds
  c.strokeStyle = night ? 'rgba(200,210,255,.7)' : 'rgba(60,40,60,.75)'; c.lineWidth = 2.6;
  for (let i = 0; i < 5; i++) {
    const bx = 420 + i * 130 + Math.sin(g.t * 0.4 + i) * 24, by = 92 + (i % 3) * 30 + Math.sin(g.t * 2 + i * 2) * 5;
    const flap = Math.sin(g.t * 7 + i * 1.7) * 7;
    c.beginPath(); c.moveTo(bx - 15, by + flap); c.quadraticCurveTo(bx, by - 6, bx, by);
    c.quadraticCurveTo(bx, by - 6, bx + 15, by + flap); c.stroke();
  }
  // distant islands + lighthouse / mangrove silhouettes
  c.fillStyle = night ? '#16224c' : g.spot === 1 ? '#1d5c46' : '#5e4a7a';
  c.beginPath(); c.moveTo(560, WATER_Y);
  c.quadraticCurveTo(720, WATER_Y - 96, 880, WATER_Y - 40);
  c.quadraticCurveTo(1040, WATER_Y - 110, 1280, WATER_Y - 34);
  c.lineTo(1280, WATER_Y); c.closePath(); c.fill();
  if (g.spot === 0) { // lighthouse on the point
    const lx = 902, ly = WATER_Y - 52;
    c.fillStyle = '#f4f0e6'; c.fillRect(lx, ly - 92, 26, 92);
    c.fillStyle = '#e83a3a'; c.fillRect(lx, ly - 92, 26, 18); c.fillRect(lx, ly - 52, 26, 16);
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(lx + 13, ly - 102, 10, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,220,120,.20)'; c.beginPath();
    c.moveTo(lx + 13, ly - 102); c.lineTo(lx - 260, ly - 40); c.lineTo(lx - 260, ly + 26); c.closePath(); c.fill();
  }
  if (g.spot === 1) { // mangrove canopy + roots
    c.fillStyle = '#14523c';
    for (let i = 0; i < 7; i++) { const x = 600 + i * 104;
      c.beginPath(); c.ellipse(x, WATER_Y - 92 - (i % 3) * 22, 78, 40, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 6;
    for (let i = 0; i < 12; i++) { const x = 580 + i * 60;
      c.beginPath(); c.moveTo(x, WATER_Y - 58); c.quadraticCurveTo(x + 16, WATER_Y - 20, x + 30, WATER_Y + 8); c.stroke(); }
  }
  if (g.spot === 2) { // moonlit cliffs + glowing plankton shore
    c.fillStyle = '#0e1838'; c.beginPath(); c.moveTo(1020, WATER_Y);
    c.lineTo(1120, WATER_Y - 150); c.lineTo(1220, WATER_Y - 90); c.lineTo(1280, WATER_Y - 120);
    c.lineTo(1280, WATER_Y); c.closePath(); c.fill();
  }
}

function drawWater(c, g) {
  const spot = SPOTS[g.spot], night = g.time === 3;
  const grad = c.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, spot.sea[0]); grad.addColorStop(0.45, spot.sea[1]); grad.addColorStop(1, spot.sea[2]);
  c.fillStyle = grad; c.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  c.save(); c.globalAlpha = night ? 0.35 : 0.55; c.fillStyle = night ? '#cfd8ff' : '#ffe9a0';
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 8 + i * 6.4, spread = 26 + i * 3.4;
    const x = 950 + Math.sin(i * 12.9 + g.t * 2.2) * spread;
    c.fillRect(x, y, 16 + (i % 5) * 7, 2.6);
  }
  c.restore();
  // light rays
  c.save(); c.globalAlpha = night ? 0.07 : 0.13; c.fillStyle = '#fff6d8';
  for (let i = 0; i < 5; i++) { const x = 520 + i * 150 + Math.sin(g.t * 0.5 + i) * 18;
    c.beginPath(); c.moveTo(x, WATER_Y); c.lineTo(x + 44, WATER_Y);
    c.lineTo(x + 120, H); c.lineTo(x - 30, H); c.closePath(); c.fill(); }
  c.restore();
  // surface waves
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4; c.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.045 + g.t * 3.1) * 3.2 + Math.sin(x * 0.013 - g.t * 1.7) * 2.4;
    x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2;
  for (let row = 0; row < 4; row++) { c.beginPath();
    for (let x = 330; x <= W; x += 22) {
      const y = WATER_Y + 26 + row * 34 + Math.sin(x * 0.05 + g.t * 2.4 + row * 2) * 2.6;
      x === 330 ? c.moveTo(x, y) : c.lineTo(x, y);
    } c.stroke(); }
  // seabed: coral, kelp, rocks, shells
  c.fillStyle = g.spot === 1 ? '#4a3a26' : night ? '#0a1c38' : '#0d4a66';
  c.beginPath(); c.moveTo(320, H); c.quadraticCurveTo(760, H - 58, W, H - 26);
  c.lineTo(W, H); c.closePath(); c.fill();
  for (let i = 0; i < 16; i++) {
    const x = 400 + i * 56 + ((i * 41) % 30), base = H - 12 - ((i * 29) % 26);
    if (g.spot === 1 || i % 3 === 2) { // kelp / reeds swaying
      c.strokeStyle = i % 2 ? '#2ea87a' : '#57c84d'; c.lineWidth = 5; c.beginPath();
      c.moveTo(x, base);
      c.quadraticCurveTo(x + Math.sin(g.t * 1.8 + i) * 16, base - 52, x + Math.sin(g.t * 1.8 + i + 1) * 24, base - 96);
      c.stroke();
    } else { // coral fans
      c.strokeStyle = ['#ff7a9e', '#ff9e5e', '#c792ff'][i % 3]; c.lineWidth = 5; c.lineCap = 'round';
      for (let b = -2; b <= 2; b++) { c.beginPath(); c.moveTo(x, base);
        c.quadraticCurveTo(x + b * 12, base - 30, x + b * 20, base - 52 - Math.abs(b) * -6); c.stroke(); }
    }
  }
  // bubbles
  c.fillStyle = 'rgba(220,245,255,.65)';
  for (let i = 0; i < 26; i++) {
    const x = 380 + ((i * 131) % 860), y = H - ((g.t * (18 + (i % 5) * 7) + i * 47) % 250);
    c.beginPath(); c.arc(x + Math.sin(g.t * 2 + i) * 5, y, 1.8 + (i % 3), 0, 7); c.fill();
  }
  // ripples
  c.strokeStyle = 'rgba(255,255,255,.8)';
  for (const r of g.ripples) { c.globalAlpha = Math.max(0, r.life) * 0.85; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 7); c.stroke(); }
  c.globalAlpha = 1;
}

function drawDockAngler(c, g) {
  // wooden dock
  c.fillStyle = '#6e4a2c'; c.fillRect(0, WATER_Y + 66, 348, 20);
  c.fillStyle = '#8a5f36';
  for (let x = 4; x < 348; x += 44) c.fillRect(x, WATER_Y + 60, 38, 12);
  c.fillStyle = '#54381f';
  for (const x of [36, 150, 268, 326]) c.fillRect(x, WATER_Y + 82, 16, 120);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2;
  for (let x = 44; x < 348; x += 44) { c.beginPath(); c.moveTo(x, WATER_Y + 60); c.lineTo(x, WATER_Y + 86); c.stroke(); }
  // tackle box + bucket of fish + lantern
  c.fillStyle = '#e83a3a'; rr(c, 52, WATER_Y + 22, 74, 40, 7); c.fill();
  c.fillStyle = '#b82a2a'; rr(c, 52, WATER_Y + 22, 74, 13, 7); c.fill();
  c.strokeStyle = '#7a1c1c'; c.lineWidth = 4; c.beginPath();
  c.arc(89, WATER_Y + 22, 20, Math.PI, 0); c.stroke();
  c.fillStyle = '#c8d2da'; c.beginPath();
  c.moveTo(140, WATER_Y + 26); c.lineTo(196, WATER_Y + 26); c.lineTo(188, WATER_Y + 62); c.lineTo(148, WATER_Y + 62);
  c.closePath(); c.fill();
  drawFish(c, SPECIES[1], 172, WATER_Y + 18, 46, 1, g.t * 9);
  text(c, `${g.catches} caught`, 168, WATER_Y + 50, 13, '#274b63', 'center', 800);
  // angler
  const ax = 258, ay = WATER_Y + 60, lean = g.phase === 'fight' ? -10 - g.fight.tension * 0.08 : g.phase === 'power' ? 8 : 0;
  c.strokeStyle = '#2c4a63'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ax, ay - 62); c.lineTo(ax - 14, ay - 4); c.stroke();      // legs
  c.beginPath(); c.moveTo(ax + 4, ay - 62); c.lineTo(ax + 26, ay - 4); c.stroke();
  c.fillStyle = '#ff8a3c'; rr(c, ax - 20 + lean * 0.4, ay - 128, 46, 72, 14); c.fill(); // vest
  c.fillStyle = '#ffd34d'; c.fillRect(ax - 20 + lean * 0.4, ay - 96, 46, 9);
  c.fillStyle = '#f2c49b'; c.beginPath(); c.arc(ax + 4 + lean * 0.5, ay - 148, 21, 0, 7); c.fill(); // head
  c.fillStyle = '#2ea87a'; c.beginPath(); c.ellipse(ax + 4 + lean * 0.5, ay - 162, 34, 10, -0.08, 0, 7); c.fill(); // hat
  c.fillRect(ax - 12 + lean * 0.5, ay - 182, 34, 22);
  c.fillStyle = '#10202e'; c.beginPath(); c.arc(ax + 15 + lean * 0.5, ay - 148, 3, 0, 7); c.fill();
  c.strokeStyle = '#b8724a'; c.lineWidth = 3; c.beginPath();
  c.arc(ax + 12 + lean * 0.5, ay - 138, 8, 0.2, 2.2); c.stroke();
  // rod, bent by tension / power
  const handX = ax + 34 + lean * 0.4, handY = ay - 104;
  const bend = g.phase === 'fight' ? g.fight.tension * 0.55 : g.phase === 'power' ? g.power * 34 : 8;
  const tipX = handX + 168 - bend * 0.35, tipY = handY - 128 + bend;
  c.strokeStyle = '#f2c49b'; c.lineWidth = 11;
  c.beginPath(); c.moveTo(ax + 16 + lean * 0.4, ay - 112); c.lineTo(handX, handY); c.stroke();
  c.strokeStyle = '#3a2a4a'; c.lineWidth = 6; c.beginPath();
  c.moveTo(handX - 26, handY + 20);
  c.quadraticCurveTo(handX + 92, handY - 96 + bend * 0.4, tipX, tipY); c.stroke();
  c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(handX + 6, handY + 12, 11, 0, 7); c.fill(); // reel
  c.strokeStyle = '#8a6d2f'; c.lineWidth = 3; c.beginPath(); c.arc(handX + 6, handY + 12, 11, 0, 7); c.stroke();
  return { tipX, tipY };
}

function lineTarget(g) {
  if (g.phase === 'fight' && g.fight) {
    const leap = g.fight.leap, arc = Math.sin(Math.min(1, 1 - leap + 0.28) * Math.PI);
    return { x: g.fight.x, y: leap > 0 ? WATER_Y - 26 - arc * 118 : WATER_Y + 34, fish: true, leap };
  }
  if (g.bobber) return { x: g.bobber.x, y: g.bobber.y + (g.bobber.dip > 0 ? 9 : 0), fish: false };
  return null;
}

function drawLineAndFish(c, g, tip) {
  const target = lineTarget(g);
  if (g.phase === 'caught' && g.caughtCard) { // trophy held high beside the dock
    const s = g.caughtCard.species, len = 120 + Math.min(150, g.caughtCard.kg * 5);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY);
    c.quadraticCurveTo(430, 250, 452, 318); c.stroke();
    drawFish(c, s, 452, 352, len, 1, g.t * 10);
    return;
  }
  if (!target) return;
  const tension = g.phase === 'fight' ? g.fight.tension : 30;
  const mouthX = target.fish ? target.x - (92 + Math.min(170, g.fish.kg * 4.6)) * 0.52 : target.x;
  const sag = g.phase === 'fight' ? Math.max(4, 46 - tension * 0.45) : 40;
  for (const [style, width] of [['rgba(16,32,46,.55)', 4.6], [tension > 94 ? '#ff5f6e' : '#ffffff', 2.6]]) {
    c.strokeStyle = style; c.lineWidth = width;
    c.beginPath(); c.moveTo(tip.tipX, tip.tipY);
    c.quadraticCurveTo((tip.tipX + mouthX) / 2, Math.min(target.y, tip.tipY) + sag, mouthX, target.y - 4);
    c.stroke();
  }
  if (target.fish) {
    const s = g.fish.species, len = 92 + Math.min(170, g.fish.kg * 4.6);
    c.save(); c.translate(target.x, target.y);
    c.rotate(target.leap > 0 ? -0.5 + (1 - target.leap) * 0.9 : Math.sin(g.t * 6) * 0.08);
    c.translate(-target.x, -target.y);
    drawFish(c, s, target.x, target.y, len, -1, g.t * 13);
    c.restore();
    // hook sparkle at the mouth
    c.fillStyle = '#fff'; c.beginPath(); c.arc(target.x - len * 0.52, target.y - 6, 4, 0, 7); c.fill();
  } else if (g.phase !== 'castFly') {
    // bobber: red/white, bait shrimp below
    const bob = Math.sin(g.t * 3.4) * 3;
    c.fillStyle = '#e83a3a'; c.beginPath(); c.arc(target.x, target.y + bob, 11, Math.PI, 0); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(target.x, target.y + bob, 11, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(target.x, target.y + bob + 10); c.lineTo(target.x + 4, target.y + 52); c.stroke();
    text(c, BAITS[g.bait].icon, target.x + 6, target.y + 62, 22, '#fff', 'center');
    if (g.phase === 'wait' && g.fish) { // shadow circling under the bobber
      const a = g.t * 1.6, sx = target.x + Math.cos(a) * 74, sy = WATER_Y + 58 + Math.sin(a * 2) * 12;
      drawFish(c, g.fish.species, sx, sy, 96, Math.cos(a) > 0 ? -1 : 1, g.t * 8, 0.55);
    }
  } else {
    c.fillStyle = '#e83a3a'; c.beginPath(); c.arc(target.x, target.y, 9, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(target.x, target.y + 4, 9, 0, Math.PI); c.fill();
  }
  if (g.phase === 'bite') {
    const pulse = 1 + Math.sin(g.t * 18) * 0.16;
    c.save(); c.translate(target.x, WATER_Y - 96); c.scale(pulse, pulse);
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
    c.strokeStyle = '#e83a3a'; c.lineWidth = 5; c.stroke();
    text(c, '!', 0, 2, 52, '#c81e1e', 'center', 900); c.restore();
    text(c, 'STRIKE! SPACE', target.x, WATER_Y - 148, 30, '#ffd34d', 'center', 900);
  }
}

function drawHud(c, g) {
  // title ribbon
  panel(c, 14, 12, 520, 52, 0.72);
  text(c, '🎣 GOLDEN HOUR REEL', 30, 32, 25, '#ffd34d');
  text(c, '24 species · tension fights · bait shop · trophy log', 30, 54, 15, '#cfe8f7', 'left', 600);
  let x = 548;
  x += pill(c, x, 14, '🪙', `${g.coins}`);
  x += pill(c, x, 14, '🐟 caught', `${g.catches}`, '#7fe3a8');
  x += pill(c, x, 14, '🔥 combo', `×${g.combo}`, '#ff9e5e');
  pill(c, x, 14, '⭐ score', `${g.score}`, '#c792ff');
  // left card: spot / time / weather / quest / bait
  panel(c, 14, 76, 308, 196);
  const spot = SPOTS[g.spot];
  text(c, `📍 ${spot.name}`, 30, 100, 23, '#fff');
  text(c, spot.blurb, 30, 126, 14.5, '#cfe8f7', 'left', 600);
  text(c, `${TIMES[g.time].icon} ${TIMES[g.time].label} · Day ${g.day}`, 30, 152, 17, '#ffe9a0');
  text(c, `${WEATHERS[g.weather].icon} ${WEATHERS[g.weather].label}`, 30, 178, 16, '#b8ffe9');
  const qp = questProgress(g);
  if (qp) {
    text(c, `🎯 ${qp.quest.text}`, 30, 208, 16, '#fff');
    c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, 30, 224, 200, 12, 6); c.fill();
    c.fillStyle = '#7fe3a8'; rr(c, 30, 224, 200 * Math.min(1, qp.prog / qp.quest.goal), 12, 6); c.fill();
    text(c, `${qp.prog}/${qp.quest.goal} · +${qp.quest.reward}🪙`, 240, 230, 15, '#7fe3a8');
  } else text(c, '🏆 All quests done — legend!', 30, 214, 17, '#ffd34d');
  const bait = BAITS[g.bait];
  text(c, `Bait: ${bait.icon} ${bait.name}${g.baitStock[g.bait] === Infinity ? '' : ` ×${g.baitStock[g.bait]}`}`,
       30, 254, 16, '#ffd9ec');
  // spot switch buttons under the card
  SPOTS.forEach((sp, i) => {
    const bx = 14 + i * 104, by = 280, unlocked = spotUnlocked(g, i);
    c.fillStyle = i === g.spot ? 'rgba(255,211,77,.92)' : 'rgba(6,26,44,.78)';
    rr(c, bx, by, 98, 34, 10); c.fill();
    c.strokeStyle = 'rgba(255,214,150,.45)'; c.lineWidth = 1.4; c.stroke();
    text(c, unlocked ? sp.name.split(' ')[0] + ' ' + (sp.name.split(' ')[1] || '') : `🔒 ${sp.unlock}🐟`,
         bx + 49, by + 18, 13.5, i === g.spot ? '#10202e' : '#cfe8f7', 'center', 800);
    clickRegions.push({ x: bx, y: by, w: 98, h: 34, action: 'spot', arg: i });
  });
  // right card: catch log mini + shop teaser (the day's worth, always visible)
  panel(c, 958, 76, 308, 262);
  text(c, '📖 CATCH LOG', 974, 100, 21, '#ffd34d');
  text(c, `${logSpeciesCount(g)}/24 species · worth ${logValue(g)}🪙`, 974, 126, 15.5, '#cfe8f7', 'left', 600);
  if (g.lastCatches.length === 0) text(c, 'No fish yet — first cast!', 974, 158, 16, '#fff');
  g.lastCatches.slice(0, 4).forEach((lc, i) => {
    const y = 156 + i * 34;
    drawFish(c, lc.species, 1006, y, 52, 1, g.t * 6 + i);
    text(c, lc.species.name, 1042, y - 8, 15.5, rarityOf(lc.species.rarity).color);
    text(c, `${lc.kg} kg · +${lc.coins}🪙`, 1042, y + 11, 13.5, '#cfe8f7', 'left', 600);
  });
  c.strokeStyle = 'rgba(255,214,150,.35)'; c.beginPath(); c.moveTo(974, 296); c.lineTo(1250, 296); c.stroke();
  text(c, `🛒 Tackle Shop [B]  ·  Log [L]`, 974, 316, 16, '#ffe9a0');
  clickRegions.push({ x: 958, y: 300, w: 150, h: 34, action: 'shop' });
  clickRegions.push({ x: 1116, y: 300, w: 150, h: 34, action: 'log' });
  // gear strip bottom-left
  panel(c, 14, 646, 430, 60, 0.72);
  text(c, `${GEAR.rod.icon} ${GEAR.rod.tiers[g.gear.rod]}`, 28, 668, 15.5, '#fff');
  text(c, `${GEAR.reel.icon} ${GEAR.reel.tiers[g.gear.reel]} · ${GEAR.line.icon} ${GEAR.line.tiers[g.gear.line]}`,
       28, 692, 15.5, '#cfe8f7', 'left', 600);
}

function drawMeter(c, g) {
  const x = 470, y = 648, w = 560, h = 30;
  if (g.phase === 'power') {
    panel(c, x - 16, y - 52, w + 32, 104, 0.82);
    text(c, 'CAST POWER — release in the green sweet zone!', x + w / 2, y - 30, 20, '#fff', 'center', 900);
    c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, x, y, w, h, 9); c.fill();
    c.fillStyle = 'rgba(127,227,168,.85)'; c.fillRect(x + w * 0.72, y, w * 0.2, h);
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57c8ff'); grad.addColorStop(0.7, '#ffd34d'); grad.addColorStop(1, '#ff5f6e');
    c.fillStyle = grad; rr(c, x, y, w * g.power, h, 9); c.fill();
    text(c, `${Math.round(g.power * 100)}%`, x + w / 2, y + h / 2 + 1, 19, '#10202e', 'center', 900);
  } else if (g.phase === 'fight' && g.fight) {
    const f = g.fight, s = g.fish.species;
    panel(c, x - 16, y - 86, w + 32, 140, 0.85);
    text(c, `${rarityOf(s.rarity).label} ${s.name} · ${g.fish.kg} kg · ${f.dist.toFixed(0)} m out`,
         x + w / 2, y - 64, 21, rarityOf(s.rarity).color, 'center', 900);
    // fish stamina
    c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, x, y - 48, w, 13, 6); c.fill();
    c.fillStyle = '#c792ff'; rr(c, x, y - 48, w * Math.max(0, g.fish.stamina / g.fish.maxStamina), 13, 6); c.fill();
    text(c, 'fish stamina', x + w + 4, y - 41, 13, '#c792ff', 'right', 700);
    // tension bar with green zone
    c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, x, y - 24, w, h, 9); c.fill();
    c.fillStyle = 'rgba(87,200,255,.5)'; c.fillRect(x, y - 24, w * 0.10, h);
    c.fillStyle = 'rgba(127,227,168,.9)'; c.fillRect(x + w * 0.34, y - 24, w * 0.44, h);
    c.fillStyle = 'rgba(255,95,110,.9)'; c.fillRect(x + w * 0.94, y - 24, w * 0.06, h);
    const tx = x + w * Math.min(1, f.tension / 108);
    c.fillStyle = '#fff'; rr(c, tx - 5, y - 30, 10, h + 12, 5); c.fill();
    c.strokeStyle = '#10202e'; c.lineWidth = 2; c.stroke();
    text(c, f.surge > 0 ? '🌊 SURGE — EASE OFF!' : f.reeling ? 'REELING… keep it green' : 'hold SPACE / mouse to reel',
         x + w / 2, y + 24, 19, f.surge > 0 ? '#ff9e5e' : '#fff', 'center', 900);
  } else if (g.phase === 'idle' && !g.overlay) {
    panel(c, x - 16, y - 40, w + 32, 92, 0.78);
    text(c, 'HOLD SPACE / mouse — charge the cast, release to throw', x + w / 2, y - 14, 21, '#fff', 'center', 900);
    text(c, 'A/D spot · B shop · L log · H help · M mute · far casts reach rarer fish',
         x + w / 2, y + 16, 16, '#cfe8f7', 'center', 600);
  } else if (g.phase === 'wait') {
    panel(c, x - 16, y - 40, w + 32, 92, 0.78);
    text(c, '👀 Watch the bobber… nibbles dip, the real bite DIVES', x + w / 2, y - 14, 20, '#fff', 'center', 900);
    text(c, 'Strike with SPACE only on the dive — early strikes spook it', x + w / 2, y + 16, 16, '#ffe9a0', 'center', 600);
  }
}

function drawCaughtCard(c, g) {
  if (g.phase !== 'caught' || !g.caughtCard) return;
  const card = g.caughtCard, s = card.species, r = rarityOf(s.rarity);
  const pop = Math.min(1, card.t * 4), scale = 0.7 + pop * 0.3;
  c.save(); c.translate(640, 300); c.scale(scale, scale);
  panel(c, -300, -168, 600, 336, 0.92);
  c.strokeStyle = r.color; c.lineWidth = 4; rr(c, -300, -168, 600, 336, 16); c.stroke();
  text(c, card.isNew ? '✨ NEW SPECIES! ✨' : '🎉 LANDED!', 0, -132, 34, '#ffd34d', 'center', 900);
  drawFish(c, s, 0, -52, 300, 1, g.t * 10);
  text(c, s.name, 0, 28, 36, r.color, 'center', 900);
  text(c, `${'★'.repeat(r.stars)} ${r.label} · ${card.kg} kg${card.isRecord ? ' · 🏆 RECORD!' : ''}`,
       0, 66, 21, '#fff', 'center', 800);
  text(c, `+${card.coins} 🪙${card.comboBonus ? ` (combo bonus +${card.comboBonus})` : ''}${card.perfect ? ' · PERFECT HOOK' : ''}`,
       0, 102, 22, '#ffd34d', 'center', 900);
  text(c, `Log ${logSpeciesCount(g)}/24 · ${g.catches} caught · press SPACE to cast again`, 0, 138, 17, '#cfe8f7', 'center', 600);
  c.restore();
}

function drawLogOverlay(c, g) {
  c.fillStyle = 'rgba(4,16,30,.72)'; c.fillRect(0, 0, W, H);
  panel(c, 90, 56, 1100, 608, 0.96);
  text(c, '📖 TROPHY LOG — 24 species of the Golden Hour coast', 640, 96, 30, '#ffd34d', 'center', 900);
  text(c, `${logSpeciesCount(g)}/24 found · total landed value ${logValue(g)}🪙 · ${g.catches} fish caught · best combo ×${g.bestCombo}`,
       640, 130, 18, '#cfe8f7', 'center', 700);
  SPECIES.forEach((s, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 122 + col * 178, y = 158 + row * 112, entry = g.log[s.id];
    c.fillStyle = entry ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.04)';
    rr(c, x, y, 166, 100, 12); c.fill();
    c.strokeStyle = entry ? rarityOf(s.rarity).color : 'rgba(255,255,255,.14)';
    c.lineWidth = entry ? 2.4 : 1.2; c.stroke();
    if (entry) {
      drawFish(c, s, x + 83, y + 36, 104, 1, g.t * 5 + i);
      text(c, s.name, x + 83, y + 70, 14.5, rarityOf(s.rarity).color, 'center', 800);
      text(c, `×${entry.count} · best ${entry.bestKg} kg · ${entry.value}🪙`, x + 83, y + 89, 12.5, '#cfe8f7', 'center', 600);
    } else {
      drawFish(c, { ...s, body: '#1c3049', belly: '#16283e', fin: '#122236', pattern: 'plain' },
               x + 83, y + 36, 104, 1, 0, 0.9);
      text(c, '???', x + 83, y + 70, 16, '#7a93a8', 'center', 900);
      text(c, `${SPOTS[s.spot].name} · ${TIMES[s.time].label.split(' ')[0]}`, x + 83, y + 89, 12.5, '#7a93a8', 'center', 600);
    }
  });
  text(c, 'L / Esc to close · undiscovered fish hint their spot and best hour', 640, 640, 16, '#ffe9a0', 'center', 600);
}

function drawShopOverlay(c, g) {
  c.fillStyle = 'rgba(4,16,30,.72)'; c.fillRect(0, 0, W, H);
  panel(c, 150, 52, 980, 616, 0.96);
  text(c, '🛒 TACKLE SHOP — gear that changes the fight', 640, 94, 30, '#ffd34d', 'center', 900);
  text(c, `You have ${g.coins} 🪙 · fish pay coins by species, size and combo`, 640, 128, 18, '#cfe8f7', 'center', 700);
  Object.entries(GEAR).forEach(([kind, gear], row) => {
    const y = 168 + row * 104, lvl = g.gear[kind];
    panel(c, 190, y, 900, 92, 0.55);
    text(c, `${gear.icon} ${gear.label}: ${gear.tiers[lvl]}`, 214, y + 28, 22, '#fff');
    text(c, gear.effect, 214, y + 58, 15.5, '#cfe8f7', 'left', 600);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i <= lvl ? '#ffd34d' : 'rgba(255,255,255,.18)';
      c.beginPath(); c.arc(560 + i * 30, y + 30, 10, 0, 7); c.fill();
    }
    if (lvl < 4) {
      const price = gear.prices[lvl + 1], afford = g.coins >= price;
      c.fillStyle = afford ? '#2ea87a' : 'rgba(255,255,255,.16)';
      rr(c, 880, y + 16, 186, 60, 12); c.fill();
      text(c, `⬆ ${gear.tiers[lvl + 1]}`, 973, y + 36, 16, '#fff', 'center', 900);
      text(c, `${price} 🪙  [${row + 1}]`, 973, y + 60, 16, afford ? '#ffe9a0' : '#ff9e9e', 'center', 800);
      clickRegions.push({ x: 880, y: y + 16, w: 186, h: 60, action: 'gear', arg: kind });
    } else text(c, 'MAX TIER 🏆', 973, y + 46, 19, '#ffd34d', 'center', 900);
  });
  text(c, 'Baits — 5 per pack, rarer fish bite:', 214, 492, 19, '#ffe9a0');
  BAITS.forEach((b, i) => {
    const x = 190 + i * 228, y = 512, selected = g.bait === i;
    c.fillStyle = selected ? 'rgba(255,211,77,.28)' : 'rgba(255,255,255,.08)';
    rr(c, x, y, 216, 104, 12); c.fill();
    c.strokeStyle = selected ? '#ffd34d' : 'rgba(255,255,255,.2)'; c.lineWidth = selected ? 3 : 1.4; c.stroke();
    text(c, `${b.icon} ${b.name}`, x + 108, y + 26, 18, '#fff', 'center', 900);
    text(c, b.blurb, x + 108, y + 52, 13.5, '#cfe8f7', 'center', 600);
    text(c, b.price === 0 ? 'free · ∞' : `${b.price}🪙 ×5 · stock ${g.baitStock[i]}  [${i + 4}]`,
         x + 108, y + 80, 15, '#ffd34d', 'center', 800);
    clickRegions.push({ x, y, w: 216, h: 104, action: 'bait', arg: i });
  });
  text(c, 'B / Esc to close · keys 1-3 gear, 4-7 bait', 640, 646, 16, '#ffe9a0', 'center', 600);
}

function drawHelpOverlay(c, g) {
  c.fillStyle = 'rgba(4,16,30,.72)'; c.fillRect(0, 0, W, H);
  panel(c, 290, 90, 700, 540, 0.96);
  text(c, '🎣 HOW TO FISH THE GOLDEN HOUR', 640, 140, 29, '#ffd34d', 'center', 900);
  const lines = [
    '1. HOLD SPACE / mouse — the cast meter sweeps.',
    '   Release in the green sweet zone for a far cast:',
    '   far water holds rarer, bigger fish.',
    '2. READ THE BOBBER — nibbles dip it, the real',
    '   bite dives with a ! . Strike SPACE on the dive;',
    '   under 0.28 s is a PERFECT HOOK and builds combo.',
    '3. THE FIGHT — hold to reel, release to ease.',
    '   Keep tension in the GREEN: fish tire fastest there.',
    '   Red snaps the line, slack shakes the hook, and',
    '   when it SURGES and leaps, ease off or pay.',
    '4. Coins buy rods, reels, line and bait in the shop.',
    '   Spots and hours matter: check the log hints.',
    '',
    'A/D change spot · B shop · L log · M mute · R new day',
  ];
  lines.forEach((ln, i) => text(c, ln, 350, 196 + i * 30, 19, i === lines.length - 1 ? '#ffe9a0' : '#fff7e8', 'left', 650));
  text(c, 'H / Esc to close', 640, 604, 16, '#cfe8f7', 'center', 600);
}

export function render(c, g) {
  clickRegions.length = 0;
  drawSky(c, g);
  drawWater(c, g);
  for (const a of g.ambient) drawFish(c, a.species, a.x, a.y, 74, a.dir, a.phase, 0.8);
  const tip = drawDockAngler(c, g);
  drawLineAndFish(c, g, tip);
  // particles + floaters
  for (const p of g.particles) {
    c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of g.floaters) {
    c.globalAlpha = Math.min(1, f.life); text(c, f.text, f.x, f.y, f.size, f.color, 'center', 900);
  }
  c.globalAlpha = 1;
  drawHud(c, g);
  drawMeter(c, g);
  if (g.messageT > 0 && g.message && !g.overlay) {
    c.save(); c.font = `800 21px ${FONT}`;
    const w = c.measureText(g.message).width + 44;
    panel(c, 640 - w / 2, 356, w, 46, 0.85);
    text(c, g.message, 640, 380, 21, '#ffe9a0', 'center', 800); c.restore();
  }
  drawCaughtCard(c, g);
  if (g.overlay === 'log') drawLogOverlay(c, g);
  else if (g.overlay === 'shop') drawShopOverlay(c, g);
  else if (g.overlay === 'help') drawHelpOverlay(c, g);
}
