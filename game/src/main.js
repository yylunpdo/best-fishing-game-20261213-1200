// Golden Hour Reel entry: input (keyboard + mouse + touch), game loop, sound cues,
// screenshot staging (?shot=cover|bite|log|shop&seed=7 freezes a rich real state).
import { makeRng, seedFromQuery } from './rng.js';
import { newGame, update, startPower, releaseCast, strike, setReeling,
         buyGear, buyBait, cycleSpot, stageShot, spotUnlocked } from './engine.js';
import { render, clickRegions, W, H } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { SPOTS } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let g = newGame(makeRng(seedFromQuery(location.search)));
if (shot) stageShot(g, shot);
canvas.dataset.ready = '1';

let holding = false;
function press() {
  if (g.overlay) return;
  holding = true;
  if (g.phase === 'idle') startPower(g);
  else if (g.phase === 'wait' || g.phase === 'bite') strike(g);
  else if (g.phase === 'fight') setReeling(g, true);
  else if (g.phase === 'caught' && g.caughtCard.t > 0.6) {
    g.phase = 'idle'; g.caughtCard = null; g.fish = null; g.fight = null; startPower(g);
  }
}
function release() {
  holding = false;
  if (g.phase === 'power') releaseCast(g);
  setReeling(g, false);
}
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointerdown', (ev) => {
  ev.preventDefault();
  const p = canvasPos(ev);
  for (const region of clickRegions) {
    if (p.x >= region.x && p.x <= region.x + region.w && p.y >= region.y && p.y <= region.y + region.h) {
      if (region.action === 'shop') g.overlay = g.overlay === 'shop' ? null : 'shop';
      else if (region.action === 'log') g.overlay = g.overlay === 'log' ? null : 'log';
      else if (region.action === 'gear') buyGear(g, region.arg);
      else if (region.action === 'bait') buyBait(g, region.arg);
      else if (region.action === 'spot' && g.phase === 'idle') {
        if (spotUnlocked(g, region.arg)) { g.spot = region.arg; }
        else { g.message = `🔒 ${SPOTS[region.arg].name} opens at ${SPOTS[region.arg].unlock} catches`; g.messageT = 3; }
      }
      return;
    }
  }
  press();
});
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (ev) => {
  if (ev.repeat) { if (ev.code === 'Space') ev.preventDefault(); return; }
  switch (ev.code) {
    case 'Space': ev.preventDefault(); press(); break;
    case 'KeyA': case 'ArrowLeft': cycleSpot(g, -1); break;
    case 'KeyD': case 'ArrowRight': cycleSpot(g, 1); break;
    case 'KeyB': g.overlay = g.overlay === 'shop' ? null : 'shop'; break;
    case 'KeyL': g.overlay = g.overlay === 'log' ? null : 'log'; break;
    case 'KeyH': g.overlay = g.overlay === 'help' ? null : 'help'; break;
    case 'Escape': g.overlay = null; break;
    case 'KeyM': g.message = toggleMute() ? '🔇 muted' : '🔊 sound on'; g.messageT = 1.6; break;
    case 'KeyR': if (!shot) { g = newGame(makeRng((Math.random() * 1e9) | 0)); } break;
    case 'Digit1': if (g.overlay === 'shop') buyGear(g, 'rod'); break;
    case 'Digit2': if (g.overlay === 'shop') buyGear(g, 'reel'); break;
    case 'Digit3': if (g.overlay === 'shop') buyGear(g, 'line'); break;
    case 'Digit4': case 'Digit5': case 'Digit6': case 'Digit7':
      if (g.overlay === 'shop') buyBait(g, Number(ev.code.slice(-1)) - 4); break;
  }
});
window.addEventListener('keyup', (ev) => { if (ev.code === 'Space') release(); });

const SOUND = { cast: 'cast', plip: 'plip', nibble: 'nibble', bite: 'bite', hook: 'hook',
  reel: 'reel', surge: 'surge', snap: 'snap', coin: 'coin', buy: 'buy', denied: 'denied' };
let last = performance.now(), shotClock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (shot) {
    // staged frame: keep water/particles alive, hold the fight pose for the camera
    shotClock += dt; g.t += dt;
    g.particles = g.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
    if (g.fight) g.fight.leap = 0.72 + Math.sin(shotClock * 1.4) * 0.05;
    if (g.messageT > 90) g.messageT = 99;
  } else {
    if (holding && g.phase === 'fight') setReeling(g, true);
    update(g, dt);
  }
  for (const ev of g.events.splice(0)) {
    if (ev === 'fanfare') sfx.fanfare(false);
    else if (ev === 'fanfareBig') sfx.fanfare(true);
    else if (SOUND[ev]) sfx[SOUND[ev]]();
  }
  render(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
