'use strict';

/* ===================== STATE, LOGIKA GAME & RENDER LOOP ===================== */
let state = 'menu', inGame = false, diff = 1, time = 0, clock = 0, camDist = 24, shake = 0, frameN = 0, lastPrompt = '', noArrT = -9;
const K = {}, act = { atk: false, bow: false, roll: false, pot: false, art: false, use: false }, joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, mouse = { x: 0, y: 0 };
let mouseW = [0, 0, 0], touchMode = false;
const found = [0, 0, 0, 0, 0, 0];
let foundN = 0, bossSpawned = false, boss = null, kills = 0;
const P = { r: .3 };
let mobs = [], arrows = [], picks = [], parts = [], fxs = [], chests = [];

const MOBT = {
  z: { hp: 34, r: .33, h: 1.9, sp: 2.7, dmg: 9, sight: 9, xp: 12 },
  s: { hp: 24, r: .3, h: 1.9, sp: 2.9, dmg: 8, sight: 12, xp: 15 },
  c: { hp: 22, r: .33, h: 1.6, sp: 3.5, dmg: 30, sight: 9, xp: 18 },
  b: { hp: 520, r: .7, h: 3.8, sp: 2.5, dmg: 26, sight: 60, xp: 300 }
};

function spawnMob(t, cx, cz, r0, r1, mul) {
  const D = MOBT[t];
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, h = hAt(x, z);
    if (h >= 90 || !okPos(x, z, D.r, h)) continue;
    const hm = mul * (diff === 2 ? 1.4 : 1);
    const m = { type: t, x, y: h, z, yaw: Math.random() * 6.28, hp: D.hp * hm, max: D.hp * hm, r: D.r, h: D.h, speed: D.sp, dmg: D.dmg * mul, sight: D.sight, xpv: D.xp, home: { x: cx, z: cz }, aggro: false, atkT: 0, cd: Math.random(), kx: 0, kz: 0, flash: 0, walk: Math.random() * 6, fuse: 0, wt: Math.random() * 3, tx: null, tz: 0, side: Math.random() < .5 ? 1 : -1, moving: false, dead: false, ph: 0 };
    mobs.push(m); return m;
  }
  return null;
}

function resetGame() {
  Object.assign(P, { x: CX + 3.5, z: CZ + 4.5, y: H0, yaw: -2.3, hp: 100, max: 100, lvl: 1, xp: 0, em: 0, arrows: 30, bonus: 0, atkT: 0, atkCd: 0, combo: 0, lastAtk: -9, hit: true, rollT: 0, rollCd: 0, rdx: 0, rdz: 1, bowCd: 0, bowShow: 0, potCd: 0, artCd: 0, inv: 0, walk: 0, moving: false, dead: false });
  mobs = []; arrows = []; picks = []; parts = []; fxs = []; found.fill(0); foundN = 0; bossSpawned = false; boss = null; kills = 0; time = 0; shake = 0;
  chests = chestPos.map(c => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, open: 0, t: 0 }));
  $('bossBar').style.display = 'none';
  if (diff > 0) {
    const comp = ['zzz', 'zzzs', 'zzzss', 'zzsscc', 'zzzsscc', 'zzzzssscc'];
    for (const s of sites) for (const ch of comp[s.i]) spawnMob(ch, s.x + .5, s.z + .5, 2.5, 6, 1 + s.i * .15);
    for (let n = 0, t = 0; n < 7 && t < 500; t++) {
      const x = 6 + Math.random() * (WX - 12), z = 6 + Math.random() * (WZ - 12), i = (x | 0) + (z | 0) * WX, d = Math.hypot(x - CX, z - CZ);
      if (zone[i] !== 0 || hmap[i] >= 90 || d < 15 || d > 40) continue;
      spawnMob('z', x, z, 0, 2.5, 1.1); spawnMob('z', x, z, 0, 2.5, 1.1); if (n % 2) spawnMob('s', x, z, 0, 2.5, 1.1); n++;
    }
  }
  updQuest(); updHUD();
}

function part(x, y, z, vx, vy, vz, life, s, c, g) { if (parts.length < 500) parts.push({ x, y, z, vx, vy, vz, life, max: life, s, c, g }); }
function updParts(dt) { for (const p of parts) { p.life -= dt; if (p.g > 0) p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } parts = parts.filter(p => p.life > 0); }
function ambient(dt) {
  if (Math.random() < dt * 30) part(CX + .5 + (Math.random() - .5) * .5, H0 + .3, CZ + .5 + (Math.random() - .5) * .5, (Math.random() - .5) * .4, 1.6 + Math.random() * 1.5, (Math.random() - .5) * .4, .5 + Math.random() * .4, .2, Math.random() < .5 ? [1, .75, .2] : [1, .4, .1], -1);
  if (Math.random() < dt * 28) { const L = lights[Math.random() * lights.length | 0]; part(L.x + (Math.random() - .5) * .5, L.y - .2, L.z + (Math.random() - .5) * .5, 0, .8 + Math.random(), 0, .6, .1, L.c, -1); }
}

let AC = null;
function initAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } }
function tone(f0, f1, d, type, vol, delay) {
  if (!AC) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function sfx(n) {
  switch (n) {
    case 'swing': tone(520, 180, .12, 'triangle', .08); break;
    case 'hit': tone(200, 70, .1, 'square', .1); break;
    case 'bow': tone(900, 300, .12, 'sawtooth', .05); break;
    case 'pick': tone(900, 1500, .07, 'sine', .07); break;
    case 'hurt': tone(180, 60, .22, 'sawtooth', .12); break;
    case 'roll': tone(300, 120, .15, 'sine', .06); break;
    case 'die': tone(240, 50, .3, 'square', .07); break;
    case 'boom': tone(120, 30, .5, 'sawtooth', .2); tone(60, 25, .6, 'square', .15); break;
    case 'lvl': tone(523, 523, .1, 'square', .06); tone(659, 659, .1, 'square', .06, .1); tone(784, 784, .2, 'square', .06, .2); break;
    case 'heal': tone(400, 800, .25, 'sine', .08); break;
    case 'chest': tone(300, 600, .15, 'square', .06); tone(600, 900, .2, 'square', .06, .12); break;
    case 'ui': tone(700, 700, .04, 'square', .04); break;
  }
}

let toastT = 0;
function toast(s) { const e = $('toastEl'); e.innerHTML = s; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; }, 2800); }

const pDmg = () => 11 + P.lvl * 2 + P.bonus, xpNeed = () => Math.round(40 * Math.pow(P.lvl, 1.35));
function aimYaw() {
  if (touchMode) {
    let best = null, bd = 9;
    for (const m of mobs) { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; best = m; } }
    return best ? Math.atan2(best.x - P.x, best.z - P.z) : P.yaw;
  }
  return Math.atan2(mouseW[0] - P.x, mouseW[2] - P.z);
}
function gainXP(n) {
  P.xp += n;
  while (P.xp >= xpNeed()) {
    P.xp -= xpNeed(); P.lvl++; P.max += 15; P.hp = P.max;
    toast('⭐ LEVEL UP! Sekarang Level ' + P.lvl); sfx('lvl');
    for (let i = 0; i < 20; i++) { const a = Math.random() * 6.283; part(P.x + Math.sin(a) * .6, P.y + .2, P.z + Math.cos(a) * .6, 0, 2 + Math.random() * 2, 0, .9, .14, [1, .9, .3], 0); }
  }
}
function hurt(d) {
  if (P.dead || P.rollT > 0 || P.inv > 0) return;
  d *= diff === 2 ? 1.6 : 1; P.hp -= d; P.inv = .4; shake = Math.max(shake, .3);
  $('hurtFx').style.opacity = 1; setTimeout(() => { $('hurtFx').style.opacity = 0; }, 160);
  sfx('hurt'); dnum(P.x, P.y + 2, P.z, Math.round(d), '#ff5a4a');
  if (P.hp <= 0) { P.hp = 0; P.dead = true; setTimeout(() => { if (P.dead && state === 'play') { state = 'dead'; show('deadOv', 1); } }, 900); }
}
function respawn() {
  P.dead = false; P.hp = P.max; P.x = CX + 3.5; P.z = CZ + 4.5; P.y = H0; P.inv = 2; arrows = [];
  for (const m of mobs) { m.aggro = false; m.atkT = 0; m.fuse = 0; m.hp = m === boss ? Math.min(m.max, m.hp + m.max * .2) : m.max; }
  show('deadOv', 0); state = 'play';
}
function melee() {
  const big = P.combo === 2, rng = big ? 3 : 2.5, sx = Math.sin(P.yaw), cz = Math.cos(P.yaw); let n = 0;
  for (const m of mobs) {
    if (m.dead) continue;
    const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz);
    if (d > rng + m.r || Math.abs(m.y - P.y) > 2.5) continue;
    if (d > .6 && (dx * sx + dz * cz) / d < .2) continue;
    const crit = Math.random() < .12;
    hitMob(m, pDmg() * (big ? 1.6 : 1) * (crit ? 1.8 : 1) * (.9 + Math.random() * .2), dx / (d || 1), dz / (d || 1), big ? 11 : 7, crit); n++;
  }
  if (n) { shake = Math.max(shake, big ? .25 : .12); sfx('hit'); }
}
function hitMob(m, d, kx, kz, kb, crit) {
  m.hp -= d; m.flash = .14; m.aggro = true; const k = m.type === 'b' ? .15 : 1; m.kx = kx * kb * k; m.kz = kz * kb * k;
  dnum(m.x, m.y + m.h, m.z, Math.round(d), crit ? '#ffd23e' : '#fff', crit);
  const pc = m.type === 's' ? [.9, .9, .85] : m.type === 'b' ? [.5, .5, .55] : [.3, .6, .25];
  for (let i = 0; i < 5; i++) part(m.x, m.y + 1, m.z, (Math.random() - .5) * 5 + kx * 3, 2 + Math.random() * 3, (Math.random() - .5) * 5 + kz * 3, .4, .13, pc, 1);
  if (m.hp <= 0) killMob(m);
}
function drop(t, x, y, z) { picks.push({ t, x, y, z, vx: (Math.random() - .5) * 4, vy: 4 + Math.random() * 2, vz: (Math.random() - .5) * 4, age: 0 }); }
function killMob(m) {
  if (m.dead) return; m.dead = true; kills++;
  for (let k = 0; k < 12; k++) part(m.x + (Math.random() - .5) * .6, m.y + Math.random() * m.h, m.z + (Math.random() - .5) * .6, (Math.random() - .5) * 2, 1 + Math.random() * 2, (Math.random() - .5) * 2, .7, .22, [.9, .9, .9], 0);
  const ne = m.type === 'b' ? 25 : 1 + (Math.random() * 3 | 0);
  for (let k = 0; k < ne; k++) drop('em', m.x, m.y + .8, m.z);
  if (Math.random() < .3) drop('ar', m.x, m.y + .8, m.z);
  if (Math.random() < .15) drop('hp', m.x, m.y + .8, m.z);
  gainXP(m.xpv); sfx('die');
  if (m === boss) { boss = null; $('bossBar').style.display = 'none'; updQuest(); setTimeout(win, 1600); }
}
function explode(m) {
  m.dead = true; sfx('boom'); shake = .6; fxs.push({ x: m.x, y: m.y + .1, z: m.z, r0: .5, r1: 4, life: .35, max: .35, c: [1, .7, .3] });
  for (let k = 0; k < 26; k++) part(m.x, m.y + .8, m.z, (Math.random() - .5) * 9, Math.random() * 7, (Math.random() - .5) * 9, .5 + Math.random() * .4, .3, Math.random() < .5 ? [1, .6, .15] : [.35, .35, .35], 1);
  const d = Math.hypot(P.x - m.x, P.z - m.z); if (d < 3.8) hurt(m.dmg * (1 - d / 5));
  for (const o of mobs) { if (o.dead || o === m) continue; const dx = o.x - m.x, dz = o.z - m.z, dd = Math.hypot(dx, dz); if (dd < 3.5) hitMob(o, 25, dx / (dd || 1), dz / (dd || 1), 10, false); }
}
function summon(m, str) { for (const ch of str) { const n = spawnMob(ch, m.x, m.z, 1.5, 4, 1.2); if (n) n.aggro = true; } toast('☠ Sang Penjaga memanggil bala bantuan!'); }
function nearest() {
  let best = null, bd = 1e9;
  for (const s of sites) { const d = Math.hypot(s.x + .5 - P.x, s.z + .5 - P.z); if (d < 2.8 && d < bd) { bd = d; best = { k: 's', s }; } }
  for (const c of chests) { if (c.open) continue; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 2.1 && d < bd) { bd = d; best = { k: 'c', c }; } }
  return best;
}
function interact() {
  const n = nearest(); if (!n) return;
  if (n.k === 's') openSection(n.s.i);
  else {
    const c = n.c; c.open = 1; sfx('chest');
    for (let k = 0; k < 10; k++) drop('em', c.x, c.y + .6, c.z);
    drop('ar', c.x, c.y + .6, c.z); drop('ar', c.x, c.y + .6, c.z); P.bonus += 3;
    toast('🗝 Peti dibuka! Senjata diperkuat: <b>Damage +3</b>');
  }
}

function updPlayer(dt) {
  P.atkCd -= dt; P.rollCd -= dt; P.bowCd -= dt; P.bowShow -= dt; P.potCd -= dt; P.artCd -= dt; P.inv -= dt;
  if (P.dead) { act.roll = act.pot = act.art = act.use = false; return; }
  const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + joy.y, s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + joy.x;
  let mx = (s - f) * .7071, mz = (-f - s) * .7071; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  P.moving = ml > .15;
  if (P.rollT > 0) { P.rollT -= dt; tryMove(P, P.rdx * 12 * dt, P.rdz * 12 * dt); if (Math.random() < .5) part(P.x, P.y + .15, P.z, 0, .6, 0, .4, .22, [.8, .8, .75], 0); }
  else if (act.roll && P.rollCd <= 0) { const l = Math.hypot(mx, mz); if (P.moving) { P.rdx = mx / l; P.rdz = mz / l; } else { P.rdx = Math.sin(P.yaw); P.rdz = Math.cos(P.yaw); } P.yaw = Math.atan2(P.rdx, P.rdz); P.rollT = .3; P.rollCd = 1.1; P.atkT = 0; sfx('roll'); }
  else {
    const sp = 5.4 * (P.atkT > 0 ? .35 : 1);
    if (P.moving) { tryMove(P, mx * sp * dt, mz * sp * dt); P.walk += dt * 11; if (P.atkT <= 0 && P.bowShow <= 0) P.yaw = turn(P.yaw, Math.atan2(mx, mz), dt * 14); }
    if (act.atk && P.atkCd <= 0) { P.yaw = aimYaw(); P.combo = time - P.lastAtk < .85 ? (P.combo + 1) % 3 : 0; P.lastAtk = time; P.atkT = .34; P.atkCd = P.combo === 2 ? .55 : .38; P.hit = false; sfx('swing'); }
    else if (act.bow && P.bowCd <= 0 && P.atkT <= 0) {
      if (P.arrows > 0) { P.yaw = aimYaw(); const sx = Math.sin(P.yaw), cz = Math.cos(P.yaw); P.arrows--; P.bowCd = .42; P.bowShow = .45; arrows.push({ x: P.x + sx * .6, y: P.y + 1.15, z: P.z + cz * .6, vx: sx * 24, vz: cz * 24, life: 1.3, dmg: (9 + P.lvl * 1.5 + P.bonus * .7) * (.9 + Math.random() * .2), own: 0 }); sfx('bow'); }
      else if (time - noArrT > 2) { noArrT = time; toast('Panah habis! Kalahkan musuh atau buka peti.'); }
    }
    if (P.atkT > 0) { P.atkT -= dt; if (!P.hit && P.atkT < .2) { P.hit = true; melee(); } }
  }
  act.roll = false;
  P.y += (hAt(P.x, P.z) - P.y) * Math.min(1, dt * 14);
  if (act.pot) { act.pot = false; if (P.potCd <= 0 && P.hp < P.max) { P.hp = Math.min(P.max, P.hp + P.max * .6); P.potCd = 16; sfx('heal'); for (let i = 0; i < 14; i++) part(P.x + (Math.random() - .5), P.y + Math.random() * 1.5, P.z + (Math.random() - .5), 0, 1.5 + Math.random(), 0, .8, .16, [1, .3, .4], 0); } }
  if (act.art) {
    act.art = false;
    if (P.artCd <= 0) {
      P.artCd = 9; sfx('boom'); shake = .4; fxs.push({ x: P.x, y: P.y + .1, z: P.z, r0: .5, r1: 5.5, life: .4, max: .4, c: [.5, .9, 1] });
      for (const m of mobs) { if (m.dead) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d < 5.5) hitMob(m, pDmg() * 1.2, dx / (d || 1), dz / (d || 1), 16, false); }
    }
  }
  if (act.use) { act.use = false; interact(); }
}

function updMobs(dt) {
  for (const m of mobs.slice()) {
    if (m.dead) continue;
    m.flash -= dt; m.cd -= dt;
    if (m.kx || m.kz) { tryMove(m, m.kx * dt, m.kz * dt); const f = Math.pow(.003, dt); m.kx *= f; m.kz *= f; if (Math.abs(m.kx) + Math.abs(m.kz) < .4) m.kx = m.kz = 0; }
    const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz) || .001, ux = dx / d, uz = dz / d, B = m.type === 'b';
    if (!m.aggro) { if (!P.dead && d < m.sight && Math.abs(P.y - m.y) < 3.5) m.aggro = true; }
    else if (P.dead || (!B && (d > m.sight * 2.2 || Math.hypot(m.x - m.home.x, m.z - m.home.z) > 30))) { m.aggro = false; m.fuse = 0; m.atkT = 0; }
    let mx = 0, mz = 0, sp = m.speed;
    if (m.aggro) {
      m.yaw = turn(m.yaw, Math.atan2(dx, dz), dt * (B ? 3 : 8));
      if (m.type === 'z' || B) {
        if (m.atkT > 0) {
          m.atkT -= dt;
          if (m.atkT <= 0) {
            if (B) {
              shake = .5; sfx('boom'); fxs.push({ x: m.x, y: m.y + .1, z: m.z, r0: 1, r1: 4.2, life: .35, max: .35, c: [1, .4, .2] });
              for (let k = 0; k < 16; k++) { const a = Math.random() * 6.283; part(m.x + Math.sin(a) * 3, m.y + .2, m.z + Math.cos(a) * 3, Math.sin(a) * 2, 3 + Math.random() * 3, Math.cos(a) * 2, .6, .2, [.5, .45, .4], 1); }
              if (d < 4) hurt(m.dmg);
            } else if (d < 2.1) hurt(m.dmg);
          }
        }
        else if (d > (B ? 3 : 1.5)) { mx = ux; mz = uz; }
        else if (m.cd <= 0) { m.atkT = B ? .9 : .4; m.cd = B ? 2.6 : 1.3; }
        if (B) { const fr = m.hp / m.max; if (fr < .66 && m.ph === 0) { m.ph = 1; summon(m, 'zzz'); } else if (fr < .33 && m.ph === 1) { m.ph = 2; summon(m, 'zzss'); } }
      } else if (m.type === 's') {
        if (d < 5) { mx = -ux; mz = -uz; } else if (d > 10) { mx = ux; mz = uz; } else { mx = -uz * m.side * .5; mz = ux * m.side * .5; }
        if (m.atkT > 0) m.atkT -= dt;
        if (m.cd <= 0 && d < 14) { m.cd = 1.9 + Math.random(); m.atkT = .3; arrows.push({ x: m.x + ux * .5, y: m.y + 1.2, z: m.z + uz * .5, vx: ux * 13, vz: uz * 13, life: 1.6, dmg: m.dmg, own: 1 }); sfx('bow'); }
      } else {
        if (m.fuse > 0) { m.fuse += dt; if (d > 4.5) m.fuse = 0; else if (m.fuse > 1.3) { explode(m); continue; } }
        else if (d < 2.2) { m.fuse = .01; sfx('roll'); } else { mx = ux; mz = uz; }
      }
    } else {
      m.wt -= dt; if (m.wt <= 0) { m.wt = 2 + Math.random() * 3; if (Math.random() < .6) { const a = Math.random() * 6.283, r = Math.random() * 4; m.tx = m.home.x + Math.sin(a) * r; m.tz = m.home.z + Math.cos(a) * r; } else m.tx = null; }
      if (m.tx !== null) { const ex = m.tx - m.x, ez = m.tz - m.z, ed = Math.hypot(ex, ez); if (ed > .4) { mx = ex / ed; mz = ez / ed; sp *= .45; m.yaw = turn(m.yaw, Math.atan2(ex, ez), dt * 6); } else m.tx = null; }
    }
    if (mx || mz) { tryMove(m, mx * sp * dt, mz * sp * dt); m.walk += dt * sp * 2.4; m.moving = true; } else m.moving = false;
    m.y += (hAt(m.x, m.z) - m.y) * Math.min(1, dt * 12);
  }
  mobs = mobs.filter(m => !m.dead);
  for (let i = 0; i < mobs.length; i++) {
    const a = mobs[i];
    for (let j = i + 1; j < mobs.length; j++) { const b = mobs[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), mn = a.r + b.r + .15; if (d < mn && d > .001) { const p = (mn - d) / 2 / d; tryMove(a, -dx * p, -dz * p); tryMove(b, dx * p, dz * p); } }
    const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz), mn = a.r + P.r + .1; if (d < mn && d > .001 && P.rollT <= 0) { const p = (mn - d) / d; tryMove(a, dx * p, dz * p); }
  }
}

function updArrows(dt) {
  for (const a of arrows) {
    a.life -= dt; a.x += a.vx * dt; a.z += a.vz * dt;
    if (hAt(a.x, a.z) > a.y) { a.life = 0; part(a.x, a.y, a.z, 0, 1, 0, .3, .15, [.8, .75, .6], 0); }
    else if (a.own === 0) { for (const m of mobs) { if (m.dead) continue; if (Math.hypot(m.x - a.x, m.z - a.z) < m.r + .4 && a.y > m.y - .5 && a.y < m.y + m.h + .6) { hitMob(m, a.dmg, a.vx / 24, a.vz / 24, 4, false); sfx('hit'); a.life = 0; break; } } }
    else if (Math.hypot(P.x - a.x, P.z - a.z) < .5 && Math.abs(a.y - P.y - 1) < 1.4 && P.rollT <= 0 && !P.dead) { hurt(a.dmg); a.life = 0; }
  }
  arrows = arrows.filter(a => a.life > 0); mobs = mobs.filter(m => !m.dead);
}

function updPicks(dt) {
  for (const p of picks) {
    p.age += dt; const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    if (p.age > .5 && d < 3.5 && !P.dead) {
      const s = 10 * dt / Math.max(d, .2); p.x += dx * s; p.z += dz * s; p.y += (P.y + .8 - p.y) * Math.min(1, dt * 8);
      if (d < .6) { p.age = -1; sfx('pick'); if (p.t === 'em') P.em++; else if (p.t === 'ar') P.arrows += 5; else P.hp = Math.min(P.max, P.hp + 20); }
    } else {
      p.vy -= 18 * dt; const nx = p.x + p.vx * dt, nz2 = p.z + p.vz * dt;
      if (hAt(nx, nz2) < p.y + .3) { p.x = nx; p.z = nz2; }
      p.y += p.vy * dt; const g = hAt(p.x, p.z), gy = (g >= 90 ? P.y : g) + .25;
      if (p.y < gy) { p.y = gy; p.vy = 0; p.vx = p.vz = 0; }
    }
  }
  picks = picks.filter(p => p.age >= 0);
}

function update(dt) {
  time += dt; updPlayer(dt); updMobs(dt); updArrows(dt); updPicks(dt);
  for (const c of chests) if (c.open && c.t < 1) c.t = Math.min(1, c.t + dt * 3);
  for (const f of fxs) f.life -= dt; fxs = fxs.filter(f => f.life > 0);
  shake = Math.max(0, shake - dt * 1.2);
  const n = P.dead ? null : nearest(), tx = n ? (n.k === 's' ? `<kbd>E</kbd> Baca <b>${SECTIONS[n.s.i].title}</b>` : '<kbd>E</kbd> Buka Peti') : '';
  if (tx !== lastPrompt) { lastPrompt = tx; $('promptEl').innerHTML = tx; $('promptEl').style.display = tx ? 'block' : 'none'; }
  updHUD();
}

// Render Frame
function setCam(e, c) { const V = lookAt(e, c, [0, 1, 0]); camE = e; camR = [V[0], V[4], V[8]]; camU = [V[1], V[5], V[9]]; camF = [-V[2], -V[6], -V[10]]; VP = mul(persp(FOV, cv.width / cv.height, 1, 160), V); }
function proj(x, y, z) { const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0) return null; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * innerWidth, (1 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5 + .5)) * innerHeight]; }
function mouseWorld(py) {
  const nx = mouse.x / innerWidth * 2 - 1, ny = 1 - mouse.y / innerHeight * 2, tn = Math.tan(FOV / 2), asp = cv.width / cv.height;
  const dx = camF[0] + camR[0] * nx * tn * asp + camU[0] * ny * tn, dy = camF[1] + camR[1] * nx * tn * asp + camU[1] * ny * tn, dz = camF[2] + camR[2] * nx * tn * asp + camU[2] * ny * tn, t = (py - camE[1]) / dy;
  return [camE[0] + dx * t, py, camE[2] + dz * t];
}
function resize() { const d = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.floor(innerWidth * d), h = Math.floor(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
const shadow = (x, y, z, r) => quad(trb, x - r, y + .04, z - r, x + r, y + .04, z - r, x + r, y + .04, z + r, x - r, y + .04, z + r, BT, [0, 0, 0], .5);
const ring = (x, y, z, r, c, a) => quad(trb, x - r, y, z - r, x + r, y, z - r, x + r, y, z + r, x - r, y, z + r, RT, c, a);

function drawPlayer() {
  setLit(P.x, P.y, P.z); FL = P.inv > 0 && !P.dead && Math.sin(clock * 40) > 0 ? .25 : 0;
  const amp = P.moving && P.rollT <= 0 && !P.dead ? .7 : 0; let aR = -Math.sin(P.walk) * amp * .8, aL = Math.sin(P.walk) * amp * .8, tw = 0, itemL = null;
  if (P.atkT > 0) { const p = 1 - P.atkT / .34; aR = lerp(-2.8, -.4, p); tw = lerp(.6, -.6, p); }
  if (P.bowShow > 0) { aL = -1.5; itemL = bow; }
  human(P.x, P.y - (P.dead ? .55 : 0), P.z, P.yaw, .058, { skin: C.skin, hair: C.hair, shirt: C.tunic, pants: C.pants, boot: C.boot, belt: C.wood, cape: C.cape, walk: P.walk, amp, armL: aL, armR: aR, twist: tw, roll: P.dead ? -1.5 : P.rollT > 0 ? (1 - P.rollT / .3) * 6.283 : 0, itemR: sword, itemL });
  FL = 0; shadow(P.x, P.y, P.z, .55);
  if (P.atkT > 0) {
    const p = 1 - P.atkT / .34, big = P.combo === 2, a1 = P.yaw + lerp(1.3, -1.3, p), R1 = big ? 2.9 : 2.4, y = P.y + 1, cl = big ? [1, .85, .4] : [.8, .95, 1];
    for (let k = 0; k < 6; k++) {
      const aa = a1 + k * .16, ab = a1 + (k + 1) * .16, sa = Math.sin(aa), ca = Math.cos(aa), sb = Math.sin(ab), cb = Math.cos(ab);
      quad(trb, P.x + sa * .9, y, P.z + ca * .9, P.x + sa * R1, y, P.z + ca * R1, P.x + sb * R1, y, P.z + cb * R1, P.x + sb * .9, y, P.z + cb * .9, WT, cl, (1 - k / 6) * .55);
    }
  }
}

function drawMob(m) {
  setLit(m.x, m.y, m.z); FL = m.flash > 0 ? .6 : 0; const amp = m.moving ? .6 : 0;
  if (m.type === 'z') { const a = -1.45 - (m.atkT > 0 ? (m.atkT / .4) * 1.1 : 0) + Math.sin(clock * 3 + m.walk) * .06; human(m.x, m.y, m.z, m.yaw, .058, { skin: C.zskin, shirt: [.16, .45, .5], pants: [.22, .2, .45], boot: [.2, .18, .3], eye: C.dark, mouth: [.2, .3, .18], walk: m.walk, amp, armL: a, armR: a }); }
  else if (m.type === 's') { const sw = Math.sin(m.walk) * amp * .8; human(m.x, m.y, m.z, m.yaw, .058, { skin: C.bone, shirt: C.bone, pants: [.74, .74, .7], boot: C.bone, lw: 2, thin: 1, eye: C.dark, mouth: C.dark, walk: m.walk, amp, armL: m.aggro ? -1.5 : sw, armR: m.atkT > 0 ? -1.3 : -sw, itemL: m.aggro ? bow : null }); }
  else if (m.type === 'c') { if (m.fuse > 0 && Math.sin(m.fuse * 25) > 0) FL = .5; creeper(m); }
  else { const a = m.atkT > 0 ? lerp(-.2, -3, 1 - m.atkT / .9) : Math.sin(m.walk) * amp * .6; human(m.x, m.y, m.z, m.yaw, .115, { skin: [.42, .42, .47], shirt: [.36, .36, .42], pants: [.3, .3, .35], boot: [.2, .2, .24], lw: 5, helm: [.22, .22, .27], eye: [1, .2, .1], eyeEm: 1.6, core: [1, .25, .1], mouth: C.dark, walk: m.walk, amp: amp * .7, armL: a, armR: m.atkT > 0 ? a : -a }); }
  FL = 0; shadow(m.x, m.y, m.z, m.r * 1.9);
  const f = clamp(m.hp / m.max, 0, 1);
  if (m.type !== 'b' && f < 1) { const y = m.y + m.h + .35, off = -(1 - f) / 2; bill(trb, m.x, y, m.z, 1.08, .2, WT, [0, 0, 0], .7); bill(trb, m.x + camR[0] * off, y + camR[1] * off, m.z + camR[2] * off, f, .12, WT, [.9, .15, .12], 1); }
}

function drawChest(c) {
  setLit(c.x, c.y, c.z); mPush(); mTrans(c.x, c.y, c.z); mRotY(c.yaw);
  box(0, .25, 0, .85, .5, .6, [.5, .33, .16]); box(0, .25, 0, .89, .12, .64, [.25, .2, .15]);
  mPush(); mTrans(0, .5, -.3); mRotX(-c.t * 1.9); box(0, .11, .3, .85, .22, .6, [.56, .38, .18]); box(0, .05, .61, .14, .2, .06, C.gold); mPop();
  if (c.t > 0) box(0, .45, 0, .7, .08, .45, [1, .85, .3], 1.3); mPop();
}

function drawSites() {
  for (const s of sites) {
    const x = s.x + .5, z = s.z + .5, y = s.h + 3 + Math.sin(clock * 2 + s.i) * .15, f = found[s.i], c = f ? [1, .85, .3] : s.col;
    mPush(); mTrans(x, y, z); mRotY(clock * 1.4 + s.i); box(0, 0, 0, .6, .78, .16, c, 1.25); box(0, 0, .09, .44, .6, .03, [1, 1, 1], 1.2); box(0, 0, -.09, .44, .6, .03, [1, 1, 1], 1.2);
    box(0, .15, .11, .3, .06, .02, c, .9); box(0, 0, .11, .3, .06, .02, c, .9); box(0, -.15, .11, .2, .06, .02, c, .9); mPop();
    const rx = camR[0] * .75, rz = camR[2] * .75, y0 = s.h + 1.6, y1 = s.h + 10.5;
    quad(trb, x - rx, y0, z - rz, x + rx, y0, z + rz, x + rx, y1, z + rz, x - rx, y1, z - rz, BT, s.col, f ? .1 : .34);
  }
}

function drawPicks() {
  for (const p of picks) {
    setLit(p.x, p.y, p.z); mPush(); mTrans(p.x, p.y + .12 + Math.sin(clock * 4 + p.x) * .06, p.z); mRotY(clock * 3 + p.z);
    if (p.t === 'em') { mRotZ(.5); box(0, 0, 0, .2, .32, .1, [.2, .95, .45], 1.05); box(0, 0, 0, .12, .2, .13, [.6, 1, .75], 1.1); }
    else if (p.t === 'ar') { mRotZ(.8); box(0, 0, 0, .06, .6, .06, [.8, .7, .5]); box(0, .32, 0, .12, .1, .12, C.steel); box(.1, 0, 0, .06, .6, .06, [.8, .7, .5]); }
    else box(0, 0, 0, .3, .26, .14, [1, .2, .3], 1.1);
    mPop(); shadow(p.x, p.y - .2, p.z, .2);
  }
}

function drawArrows() {
  for (const a of arrows) {
    setLit(a.x, a.y, a.z); mPush(); mTrans(a.x, a.y, a.z); mRotY(Math.atan2(a.vx, a.vz));
    box(0, 0, 0, .05, .05, .8, [.8, .7, .5]); box(0, 0, .43, .1, .1, .12, C.steel); box(0, 0, -.36, .16, .02, .14, C.white); box(0, 0, -.36, .02, .16, .14, C.white); mPop();
  }
}

function drawFx() {
  for (const f of fxs) { const t = 1 - f.life / f.max; ring(f.x, f.y, f.z, lerp(f.r0, f.r1, t), f.c, 1 - t); }
  if (boss && boss.atkT > 0) ring(boss.x, boss.y + .08, boss.z, 4, [1, .15, .1], .35 + .6 * (1 - boss.atkT / .9));
}

function drawParts() { for (const p of parts) { const a = clamp(p.life / p.max * 1.5, 0, 1), s = p.s * (p.g < 0 ? a : 1); bill(trb, p.x, p.y, p.z, s, s, WT, p.c, a); } }

const FOGC = [.03, .04, .075];
let camT = [CX, H0, CZ];

function render(dt) {
  resize();
  let fx, fz, fg0, fg1;
  if (!inGame) {
    const a = clock * .06;
    setCam([CX + .5 + Math.cos(a) * 36, 31, CZ + .5 + Math.sin(a) * 36], [CX + .5, 4, CZ + .5]);
    fx = CX; fz = CZ; fg0 = 46; fg1 = 74;
  } else {
    const k = Math.min(1, dt * 9);
    camT[0] += (P.x - camT[0]) * k; camT[1] += (P.y - camT[1]) * k; camT[2] += (P.z - camT[2]) * k;
    const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake, c = [camT[0] + sx, camT[1] + 1 + sy, camT[2] + sx], d = camDist;
    setCam([c[0] + d * .5, c[1] + d * .74, c[2] + d * .5], c);
    fx = camT[0]; fz = camT[2]; fg0 = 17; fg1 = 36; mouseW = mouseWorld(P.y + 1);
  }
  dyn.n = 0; trb.n = 0; TB = dyn; FL = 0; UVS = 1; mIdent(); LIT[0] = LIT[1] = LIT[2] = 1;
  drawSites();
  if (inGame) {
    drawPlayer();
    for (const m of mobs) if (Math.abs(m.x - P.x) + Math.abs(m.z - P.z) < 60) drawMob(m);
    for (const c of chests) drawChest(c);
    drawPicks(); drawArrows(); drawFx();
  }
  drawParts();

  gl.viewport(0, 0, cv.width, cv.height);
  gl.clearColor(FOGC[0], FOGC[1], FOGC[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uVP, false, VP); gl.uniform2f(uFocus, fx, fz); gl.uniform2f(uFog, fg0, fg1); gl.uniform3f(uFC, FOGC[0], FOGC[1], FOGC[2]);
  bindBuf(sVBO); gl.drawArrays(gl.TRIANGLES, 0, sN);
  bindBuf(dVBO); gl.bufferData(gl.ARRAY_BUFFER, dyn.a.subarray(0, dyn.n), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, dyn.n / 9);
  gl.enable(gl.BLEND); gl.depthMask(false);
  bindBuf(wVBO); gl.drawArrays(gl.TRIANGLES, 0, wN);
  bindBuf(tVBO); gl.bufferData(gl.ARRAY_BUFFER, trb.a.subarray(0, trb.n), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, trb.n / 9);
  gl.depthMask(true); gl.disable(gl.BLEND);

  for (const s of sites) {
    const e = s.el; let v = null;
    if (inGame && Math.hypot(s.x - P.x, s.z - P.z) < 24) v = proj(s.x + .5, s.h + 4.7, s.z + .5);
    if (v) { e.style.display = 'block'; e.style.transform = `translate(${v[0]}px,${v[1]}px) translate(-50%,-50%)`; } else e.style.display = 'none';
  }
  for (const d of dn) {
    if (d.life <= 0) continue;
    if (state === 'play') { d.life -= dt; d.y += dt * 1.6; }
    const v = d.life > 0 && inGame ? proj(d.x, d.y, d.z) : null;
    if (v) { d.el.style.transform = `translate(${v[0]}px,${v[1]}px) translate(-50%,-50%)`; d.el.style.opacity = Math.min(1, d.life * 3); }
    else { d.el.style.display = 'none'; d.life = 0; }
  }
  if (inGame && (frameN++ & 1) === 0) drawMini();
}
