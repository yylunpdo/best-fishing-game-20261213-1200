// Golden Hour Reel engine: cast power, reading the bite, the tension fight, log, shop, quests.
// DOM-free so the whole day can be simulated headlessly in tests.
import { SPECIES, SPOTS, TIMES, BAITS, GEAR, QUESTS, WEATHERS, rarityOf } from './data.js';

export const WATER_Y = 438; // surface line in the 1280x720 scene

export function newGame(rng) {
  return {
    rng, t: 0, phase: 'idle', // idle|power|castFly|wait|bite|fight|caught|lost
    spot: 0, time: 2, weather: rng.int(0, WEATHERS.length - 1),
    coins: 40, score: 0, earned: 0, casts: 0, catches: 0, perfects: 0,
    combo: 0, bestCombo: 0, day: 1,
    gear: { rod: 0, reel: 0, line: 0 }, bait: 0, baitStock: [Infinity, 3, 1, 0],
    log: {}, lastCatches: [], questsDone: {}, questIdx: 0,
    power: 0, powerDir: 1, castDist: 0, bobber: null, waitT: 0, biteIn: 0, nibbles: 0,
    biteT: 0, fish: null, fight: null, caughtCard: null, message: '', messageT: 0,
    overlay: null, // 'log' | 'shop' | 'help' | null
    particles: [], ripples: [], floaters: [], ambient: [],
    events: [], // sound cues for main.js: strings
  };
}

export function spotUnlocked(g, i) { return g.catches >= SPOTS[i].unlock; }
export function hookWindow(g) { return 0.85 + g.gear.rod * 0.16; }          // seconds to strike
export function reelSpeed(g) { return 1 + g.gear.reel * 0.34; }
export function snapGrace(g) { return 0.55 + g.gear.line * 0.45; }          // seconds in the red
export function logSpeciesCount(g) { return Object.keys(g.log).length; }
export function logValue(g) { return Object.values(g.log).reduce((s, e) => s + e.value, 0); }

function say(g, text, dur = 2.6) { g.message = text; g.messageT = dur; }
function emit(g, ev) { g.events.push(ev); }
export function splash(g, x, y, n = 26, color = '#dff6ff') {
  for (let i = 0; i < n; i++) g.particles.push({
    x, y, vx: g.rng.range(-150, 150), vy: g.rng.range(-320, -60),
    life: g.rng.range(0.4, 1.0), max: 1, r: g.rng.range(1.5, 4.2), color });
}
export function floater(g, x, y, text, color = '#ffd34d', size = 30) {
  g.floaters.push({ x, y, text, color, size, life: 1.8 });
}

// Which fish takes the bait: spot + hour + depth (cast distance) + bait all matter.
export function pickSpecies(g) {
  const pool = SPECIES.map((s) => {
    let w = { common: 100, uncommon: 46, rare: 20, epic: 7.5, legendary: 2.2 }[s.rarity];
    if (s.spot === g.spot) w *= 6; else if (s.rarity === 'legendary') w *= 0.12; else w *= 0.55;
    if (s.time === g.time) w *= 2.6;
    const depth = g.castDist; // 0..1, far casts reach the big shy ones
    if (s.rarity === 'epic' || s.rarity === 'legendary') w *= 0.25 + depth * depth * 2.6;
    if (s.rarity === 'common') w *= 1.25 - depth * 0.55;
    w *= 1 + BAITS[g.bait].rare * (rarityOf(s.rarity).stars - 1) * 0.55;
    return { s, w };
  });
  let total = pool.reduce((a, p) => a + p.w, 0), roll = g.rng.next() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.s; }
  return pool[0].s;
}

export function rollFish(g, species = pickSpecies(g)) {
  const kg = +(species.kg[0] + Math.pow(g.rng.next(), 1.6) * (species.kg[1] - species.kg[0])).toFixed(1);
  const sizeBonus = 0.7 + 0.6 * ((kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]));
  return { species, kg, coins: Math.max(1, Math.round(species.coins * sizeBonus)),
           stamina: 34 + species.fight * 13, maxStamina: 34 + species.fight * 13 };
}

export function startPower(g) {
  if (g.phase !== 'idle' || g.overlay) return false;
  g.phase = 'power'; g.power = 0; g.powerDir = 1; return true;
}
export function releaseCast(g) {
  if (g.phase !== 'power') return false;
  g.casts++; g.castDist = 0.18 + g.power * 0.82;
  const sweet = g.power > 0.72 && g.power < 0.92;
  if (sweet) { floater(g, 640, 300, 'SWEET CAST!', '#7fe3a8', 34); g.score += 15; }
  if (g.baitStock[g.bait] !== Infinity) {
    g.baitStock[g.bait]--;
    if (g.baitStock[g.bait] <= 0) { say(g, `${BAITS[g.bait].name} used up — back to Earthworm (B shop)`); g.bait = 0; }
  }
  g.phase = 'castFly'; g.waitT = 0;
  g.bobber = { x: 300, y: 300, tx: 470 + g.castDist * 560, ty: WATER_Y + 4, fly: 0 };
  emit(g, 'cast'); return true;
}

function beginWait(g) {
  g.phase = 'wait'; g.waitT = 0; g.nibbles = 0;
  const speed = BAITS[g.bait].bite * WEATHERS[g.weather].bite;
  g.biteIn = g.rng.range(2.2, 5.2) / speed;
  g.fish = rollFish(g); // the unseen fish already circling the bobber
  splash(g, g.bobber.x, WATER_Y, 14); emit(g, 'plip');
}

export function strike(g) {
  if (g.phase === 'wait') { // struck at a nibble: spooked it
    say(g, 'Too soon! That was only a nibble — wait for the dive 🎯'); g.combo = 0;
    g.phase = 'idle'; g.bobber = null; g.fish = null; emit(g, 'snap'); return 'early';
  }
  if (g.phase !== 'bite') return null;
  const dt = g.biteT, perfect = dt < 0.28;
  if (perfect) { g.perfects++; g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo);
    floater(g, g.bobber.x, WATER_Y - 130, `PERFECT HOOK! combo ×${g.combo}`, '#ffd34d', 36); }
  else { g.combo = 0; floater(g, g.bobber.x, WATER_Y - 130, 'HOOKED!', '#b8ffe9', 34); }
  g.phase = 'fight';
  g.fight = { dist: 26 + g.castDist * 30 + g.fish.species.fight * 2.2, tension: 46,
              redT: 0, slackT: 0, surge: 0, surgeIn: g.rng.range(1.6, 3.2), leap: 0, reelClick: 0,
              perfect, x: g.bobber.x, dir: 1 };
  splash(g, g.bobber.x, WATER_Y, 34); emit(g, 'hook'); return perfect ? 'perfect' : 'hooked';
}

export function setReeling(g, on) { if (g.fight) g.fight.reeling = on; }

function landFish(g) {
  const f = g.fish, s = f.species, perfect = g.fight.perfect;
  const comboBonus = Math.round(f.coins * Math.min(0.5, g.combo * 0.08));
  const total = f.coins + comboBonus;
  g.coins += total; g.earned += total; g.catches++;
  g.score += total * rarityOf(s.rarity).stars + (perfect ? 40 : 0);
  const entry = g.log[s.id] || { count: 0, bestKg: 0, value: 0 };
  const isNew = entry.count === 0, isRecord = f.kg > entry.bestKg;
  entry.count++; entry.bestKg = Math.max(entry.bestKg, f.kg); entry.value += total;
  g.log[s.id] = entry;
  g.lastCatches.unshift({ species: s, kg: f.kg, coins: total });
  g.lastCatches = g.lastCatches.slice(0, 5);
  g.caughtCard = { species: s, kg: f.kg, coins: total, comboBonus, isNew, isRecord, perfect, t: 0 };
  g.phase = 'caught'; g.bobber = null;
  splash(g, 430, WATER_Y, 60); floater(g, 640, 210, `+${total} 🪙`, '#ffd34d', 42);
  emit(g, rarityOf(s.rarity).stars >= 4 ? 'fanfareBig' : 'fanfare'); emit(g, 'coin');
  checkQuests(g);
  // the day moves on: hour advances, weather rerolls, new spots open
  g.time = (g.time + 1) % 4;
  if (g.time === 0) { g.day++; g.weather = g.rng.int(0, WEATHERS.length - 1); }
  SPOTS.forEach((sp, i) => { if (g.catches === sp.unlock && i > 0) say(g, `🔓 New spot unlocked: ${sp.name}! Press A/D`, 4); });
}

function loseFish(g, why) {
  g.phase = 'lost'; g.combo = 0; g.bobber = null;
  say(g, why, 3.2); emit(g, 'snap');
}

function checkQuests(g) {
  const q = QUESTS[g.questIdx]; if (!q || g.questsDone[q.id]) return;
  const prog = { catches: g.catches, perfects: g.perfects,
    rareplus: Object.keys(g.log).some((id) => rarityOf(SPECIES.find((s) => s.id === id).rarity).stars >= 3) ? 1 : 0,
    species: logSpeciesCount(g), earned: g.earned,
    legendary: Object.keys(g.log).some((id) => SPECIES.find((s) => s.id === id).rarity === 'legendary') ? 1 : 0 }[q.kind];
  if (prog >= q.goal) {
    g.questsDone[q.id] = true; g.coins += q.reward; g.questIdx++;
    floater(g, 640, 150, `QUEST DONE +${q.reward} 🪙`, '#7fe3a8', 34); emit(g, 'coin');
  }
}
export function questProgress(g) {
  const q = QUESTS[g.questIdx]; if (!q) return null;
  const prog = { catches: g.catches, perfects: g.perfects, species: logSpeciesCount(g), earned: g.earned,
    rareplus: 0, legendary: 0 }[q.kind] ?? 0;
  return { quest: q, prog: Math.min(prog, q.goal) };
}

export function buyGear(g, kind) {
  const lvl = g.gear[kind]; if (lvl >= 4) return 'max';
  const price = GEAR[kind].prices[lvl + 1];
  if (g.coins < price) { emit(g, 'denied'); return 'poor'; }
  g.coins -= price; g.gear[kind]++; emit(g, 'buy');
  say(g, `${GEAR[kind].icon} ${GEAR[kind].tiers[g.gear[kind]]} equipped!`); return 'ok';
}
export function buyBait(g, i) {
  const b = BAITS[i]; if (b.price === 0) { g.bait = 0; return 'ok'; }
  if (g.coins < b.price) { emit(g, 'denied'); return 'poor'; }
  g.coins -= b.price; g.baitStock[i] += 5; g.bait = i; emit(g, 'buy');
  say(g, `${b.icon} ${b.name} ×5 — now baited`); return 'ok';
}
export function cycleSpot(g, dir) {
  if (g.phase !== 'idle') return;
  let n = g.spot;
  for (let k = 0; k < 3; k++) { n = (n + dir + 3) % 3; if (spotUnlocked(g, n)) break; }
  if (n !== g.spot) { g.spot = n; say(g, `${SPOTS[n].name} — ${SPOTS[n].blurb}`); }
  else say(g, `🔒 ${SPOTS[(g.spot + dir + 3) % 3].name} opens at ${SPOTS[(g.spot + dir + 3) % 3].unlock} catches`);
}

export function update(g, dt) {
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  g.particles = g.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
  g.floaters = g.floaters.filter((f) => (f.life -= dt) > 0);
  for (const f of g.floaters) f.y -= 42 * dt;
  g.ripples = g.ripples.filter((r) => (r.life -= dt) > 0);
  for (const r of g.ripples) r.r += 46 * dt;
  // ambient fish drifting under the surface, always alive
  if (g.ambient.length < 9 && g.rng.chance(dt * 1.4)) {
    const s = g.rng.pick(SPECIES.filter((x) => x.spot === g.spot));
    g.ambient.push({ species: s, x: g.rng.chance(0.5) ? -60 : 1340, y: g.rng.range(WATER_Y + 46, 668),
                     dir: 0, speed: g.rng.range(26, 62), phase: g.rng.range(0, 6) });
    const a = g.ambient[g.ambient.length - 1]; a.dir = a.x < 0 ? 1 : -1;
  }
  g.ambient = g.ambient.filter((a) => a.x > -120 && a.x < 1400);
  for (const a of g.ambient) { a.x += a.dir * a.speed * dt; a.phase += dt * 6; }

  switch (g.phase) {
    case 'power':
      g.power += g.powerDir * dt * 1.15;
      if (g.power > 1) { g.power = 1; g.powerDir = -1; }
      if (g.power < 0) { g.power = 0; g.powerDir = 1; }
      break;
    case 'castFly': {
      const b = g.bobber; b.fly += dt * 1.7;
      const k = Math.min(1, b.fly);
      b.x = 300 + (b.tx - 300) * k;
      b.y = 300 + (b.ty - 300) * k - Math.sin(k * Math.PI) * 190;
      if (k >= 1) { b.x = b.tx; b.y = b.ty; beginWait(g); }
      break;
    }
    case 'wait': {
      g.waitT += dt;
      if (g.rng.chance(dt * 0.9)) g.ripples.push({ x: g.bobber.x, y: WATER_Y + 6, r: 6, life: 1.1 });
      // nibbles: the bobber dips but it is not the bite — reading it is the skill
      const nibbleAt = g.biteIn * (0.35 + g.nibbles * 0.22);
      if (g.nibbles < 2 && g.waitT > nibbleAt && g.waitT < g.biteIn - 0.4) {
        g.nibbles++; g.bobber.dip = 0.35; emit(g, 'nibble');
        g.ripples.push({ x: g.bobber.x, y: WATER_Y + 6, r: 4, life: 0.8 });
      }
      if (g.bobber.dip > 0) g.bobber.dip -= dt;
      if (g.waitT >= g.biteIn) {
        g.phase = 'bite'; g.biteT = 0; emit(g, 'bite');
        splash(g, g.bobber.x, WATER_Y, 20); g.bobber.dip = 0.6;
      }
      break;
    }
    case 'bite':
      g.biteT += dt;
      if (g.biteT > hookWindow(g)) loseFish(g, 'It stole the bait! Strike when the bobber dives ⚡');
      break;
    case 'fight': {
      const f = g.fight, fish = g.fish, fightPow = fish.species.fight;
      f.surgeIn -= dt;
      if (f.surgeIn <= 0 && f.surge <= 0) { f.surge = g.rng.range(0.7, 1.3); f.surgeIn = g.rng.range(2.0, 3.6);
        f.leap = 1; splash(g, f.x, WATER_Y, 30); emit(g, 'surge'); }
      if (f.surge > 0) f.surge -= dt;
      if (f.leap > 0) f.leap = Math.max(0, f.leap - dt * 1.15);
      const surging = f.surge > 0;
      if (f.reeling) {
        const gain = (surging ? 30 : 17) + fightPow * 1.7 - g.gear.rod * 2.2;
        f.tension += gain * dt;
        f.dist -= (surging ? 1.1 : 4.6) * reelSpeed(g) * dt;
        f.reelClick -= dt; if (f.reelClick <= 0) { f.reelClick = 0.09; emit(g, 'reel'); }
      } else {
        f.tension -= 34 * dt;
        f.dist += (surging ? 3.4 : 0.8) * dt; // it takes line back
      }
      f.tension = Math.max(0, Math.min(108, f.tension));
      const inGreen = f.tension >= 34 && f.tension <= 78;
      fish.stamina -= dt * (inGreen ? 7.5 : 2.2) * (0.8 + g.gear.reel * 0.16);
      if (fish.stamina <= 0) { f.dist -= 9 * dt; } // spent fish comes to hand
      f.x += Math.sin(g.t * 1.7) * 26 * dt + (surging ? 60 * dt : -14 * dt);
      f.x = Math.max(430, Math.min(1180, f.x));
      if (f.tension > 94) { f.redT += dt; if (f.redT > snapGrace(g)) return loseFish(g, '💥 Line snapped in the red! Ease off during surges'); }
      else f.redT = Math.max(0, f.redT - dt * 2);
      if (f.tension < 10) { f.slackT += dt; if (f.slackT > 1.15) return loseFish(g, 'Slack line — it shook the hook loose 🪝'); }
      else f.slackT = Math.max(0, f.slackT - dt * 2);
      if (f.dist <= 0) landFish(g);
      break;
    }
    case 'caught':
      g.caughtCard.t += dt;
      if (g.caughtCard.t > 3.4) { g.phase = 'idle'; g.caughtCard = null; g.fish = null; g.fight = null; }
      break;
    case 'lost':
      g.waitT += dt; if (g.waitT > 1.4) { g.phase = 'idle'; g.fish = null; g.fight = null; g.waitT = 0; }
      break;
  }
}

// Screenshot staging / demo states: real engine states, pre-filled with a day's progress.
export function stageShot(g, shot) {
  g.coins = 486; g.score = 2840; g.earned = 912; g.catches = 17; g.casts = 21;
  g.combo = 5; g.bestCombo = 6; g.perfects = 6; g.day = 3;
  g.gear = { rod: 2, reel: 2, line: 1 }; g.bait = 2; g.baitStock = [Infinity, 4, 6, 2];
  const seedLog = [['sardine',3,0.4],['mackerel',2,1.4],['snapper',2,2.8],['parrot',1,1.9],['tuna',1,11.2],
    ['sunfish',1,14.5],['perch',2,1.1],['archer',1,0.7],['barramundi',1,8.4],['lantern',2,0.3],['squid',1,1.8]];
  for (const [id, count, best] of seedLog) {
    const s = SPECIES.find((x) => x.id === id);
    g.log[id] = { count, bestKg: best, value: Math.round(s.coins * count * 1.15) };
  }
  g.lastCatches = [
    { species: SPECIES.find((s) => s.id === 'sunfish'), kg: 14.5, coins: 168 },
    { species: SPECIES.find((s) => s.id === 'tuna'), kg: 11.2, coins: 82 },
    { species: SPECIES.find((s) => s.id === 'parrot'), kg: 1.9, coins: 51 },
    { species: SPECIES.find((s) => s.id === 'snapper'), kg: 2.8, coins: 24 },
  ];
  g.questIdx = 5; g.questsDone = { q1: true, q2: true, q3: true, q4: true, q5: true };
  for (let i = 0; i < 8; i++) {
    const s = g.rng.pick(SPECIES.filter((x) => x.spot === 0));
    g.ambient.push({ species: s, x: 480 + i * 95, y: WATER_Y + 60 + (i % 4) * 52,
                     dir: i % 2 ? -1 : 1, speed: 30, phase: i });
  }
  if (shot === 'cover' || shot === 'fight') {
    g.spot = 0; g.time = 2; g.weather = 3; g.phase = 'fight';
    const marlin = SPECIES.find((s) => s.id === 'marlin');
    g.fish = { species: marlin, kg: 31.4, coins: 384, stamina: 62, maxStamina: 134 };
    g.fight = { dist: 18.5, tension: 66, redT: 0, slackT: 0, surge: 0.8, surgeIn: 9,
                leap: 0.72, reelClick: 0, perfect: true, x: 735, dir: 1, reeling: true };
    g.bobber = { x: 735, y: WATER_Y + 4 };
    splash(g, 735, WATER_Y, 46); splash(g, 660, WATER_Y, 22);
    floater(g, 735, 226, 'AURORA MARLIN 31.4 kg!', '#ffd34d', 34);
    say(g, 'SURGE! Ease off — keep tension in the green', 99);
  } else if (shot === 'bite') {
    g.spot = 1; g.time = 0; g.weather = 2; g.phase = 'bite'; g.biteT = 0.05;
    g.bobber = { x: 775, y: WATER_Y + 10, dip: 0.6 };
    g.fish = rollFish(g, SPECIES.find((s) => s.id === 'arowana'));
    splash(g, 775, WATER_Y, 30);
    g.ripples.push({ x: 775, y: WATER_Y + 6, r: 26, life: 1 }, { x: 775, y: WATER_Y + 6, r: 52, life: 1 });
  } else if (shot === 'log') {
    g.spot = 2; g.time = 3; g.weather = 3; g.phase = 'idle'; g.overlay = 'log';
    for (const id of ['angler','jelly','hammer','oarfish','koi']) {
      const s = SPECIES.find((x) => x.id === id);
      g.log[id] = { count: 1, bestKg: +((s.kg[0] + s.kg[1]) / 2).toFixed(1), value: s.coins };
    }
    g.catches = 22;
  } else if (shot === 'shop') {
    g.spot = 0; g.time = 2; g.phase = 'idle'; g.overlay = 'shop'; g.coins = 742;
  }
  return g;
}
