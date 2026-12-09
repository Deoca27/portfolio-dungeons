'use strict';

/* ===================== DUNIA VOXEL & MESHING ===================== */
const WX = 96, WZ = 96, WY = 20, CX = 48, CZ = 48, H0 = 4;
const vox = new Uint8Array(WX * WY * WZ), hf = new Float32Array(WX * WZ), th = new Uint8Array(WX * WZ), zone = new Uint8Array(WX * WZ), hmap = new Uint8Array(WX * WZ);
const G = 1, DIRT = 2, STONE = 3, COB = 4, PLANK = 5, LOG = 6, LEAF = 7, BRICK = 8, MOSSY = 9, SAND = 10, WATER = 11, PATH = 12, GOLD = 13, BOOK = 14, OBS = 15, GLOW = 16, MAGMA = 17, PORTAL = 18, QUARTZ = 19, DPLANK = 20;
const BLK = [0, [0, 2, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4], [5, 5, 5], [7, 7, 6], [8, 8, 8], [9, 9, 9], [10, 10, 10], [11, 11, 11], [12, 12, 12], [13, 2, 2], [14, 14, 14], [5, 5, 15], [16, 16, 16], [17, 17, 17, 1], [18, 18, 18, 1], [19, 19, 19, 1], [20, 20, 20], [21, 21, 21]];

const vi = (x, y, z) => x + z * WX + y * WX * WZ;
function getB(x, y, z) { if (y < 0) return STONE; if (x < 0 || z < 0 || x >= WX || z >= WZ || y >= WY) return 0; return vox[vi(x, y, z)]; }
function setB(x, y, z, b) { if (x < 0 || z < 0 || x >= WX || z >= WZ || y < 0 || y >= WY) return; vox[vi(x, y, z)] = b; }
function sol(x, y, z) { const b = getB(x, y, z); return b !== 0 && b !== WATER; }

const sites = [], lights = [], props = [], blocked = [], chestPos = [];
const loc = (s, f, r) => [Math.round(s.x + s.dx * f - s.dz * r), Math.round(s.z + s.dz * f + s.dx * r)];
const AMB = [.72, .76, .92];

function lightAt(x, y, z) {
  let r = 0, g = 0, b = 0;
  for (const L of lights) {
    const dx = x - L.x, dy = y - L.y, dz = z - L.z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < L.r * L.r) {
      let a = 1 - Math.sqrt(d2) / L.r;
      a *= a;
      r += L.c[0] * a; g += L.c[1] * a; b += L.c[2] * a;
    }
  }
  return [r, g, b];
}

function genWorld() {
  const R = mulberry(2024);
  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const n = vnoise(x * .07, z * .07) * .7 + vnoise(x * .19 + 40, z * .19 + 40) * .3, d = Math.hypot(x - CX, z - CZ) / 46, f = smooth(.8, 1, d);
    hf[x + z * WX] = (2.6 + n * 4) * (1 - f) + .4 * f;
  }
  const flat = (cx, cz, H, r0, r1) => {
    for (let z = cz - r1; z <= cz + r1; z++) for (let x = cx - r1; x <= cx + r1; x++) {
      if (x < 0 || z < 0 || x >= WX || z >= WZ) continue;
      const d = Math.hypot(x - cx, z - cz);
      if (d > r1) continue;
      const i = x + z * WX, w = 1 - smooth(r0, r1, d);
      hf[i] += (H - hf[i]) * w;
      if (d <= r0) zone[i] = 1;
    }
  };
  flat(CX, CZ, H0, 7, 11);
  const HS = [4, 5, 3, 6, 4, 5];
  SECTIONS.forEach((S, i) => {
    const a = Math.PI / 6 + ((i + 5) % 6) * Math.PI / 3, sx = Math.round(CX + Math.cos(a) * 31), sz = Math.round(CZ + Math.sin(a) * 31), L = Math.hypot(sx - CX, sz - CZ);
    sites.push({ i, x: sx, z: sz, h: HS[i], dx: (CX - sx) / L, dz: (CZ - sz) / L, L, col: S.col });
    flat(sx, sz, HS[i], 8, 12);
  });
  for (const s of sites) for (let k = 0; k <= s.L * 2; k++) {
    const dd = k / 2, px = CX - s.dx * dd, pz = CZ - s.dz * dd, H = lerp(H0, s.h, clamp((dd - 7) / (s.L - 15), 0, 1)), bx = Math.round(px), bz = Math.round(pz);
    for (let z = bz - 4; z <= bz + 4; z++) for (let x = bx - 4; x <= bx + 4; x++) {
      const d = Math.hypot(x - px, z - pz), i = x + z * WX;
      if (d < 2.3) { hf[i] = H; zone[i] = Math.max(zone[i], d < 1.45 ? 3 : 2); }
      else if (d < 4.3 && !zone[i]) hf[i] += (H - hf[i]) * .5 * (1 - (d - 2.3) / 2);
    }
  }
  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const i = x + z * WX, h = Math.round(hf[i]);
    if (h <= 1) { setB(x, 0, z, SAND); setB(x, 1, z, WATER); th[i] = 1; zone[i] = 9; continue; }
    th[i] = h;
    for (let y = 0; y < h; y++) setB(x, y, z, y < h - 1 ? (y < h - 3 ? STONE : DIRT) : (h === 2 ? SAND : zone[i] === 3 ? PATH : G));
  }
  const col = (x, z, y0, n, b, cap) => { for (let k = 0; k < n; k++) setB(x, y0 + k, z, b); if (cap) setB(x, y0 + n, z, cap); };
  for (let z = CZ - 7; z <= CZ + 7; z++) for (let x = CX - 7; x <= CX + 7; x++) { const d = Math.hypot(x - CX, z - CZ); if (d <= 6.3) setB(x, H0 - 1, z, d > 5.4 ? COB : PATH); }
  props.push({ t: 'fire', x: CX + .5, y: H0, z: CZ + .5 }); blocked.push(CX + CZ * WX); lights.push({ x: CX + .5, y: H0 + 1.2, z: CZ + .5, r: 13, c: [1, .62, .28] });
  const blk5 = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); blocked.push(cx + cz * WX, cx + 1 + cz * WX, cx - 1 + cz * WX, cx + (cz + 1) * WX, cx + (cz - 1) * WX); };
  for (const a of [Math.PI, Math.PI * 4 / 3]) { const x = CX + .5 + Math.cos(a) * 6.4, z = CZ + .5 + Math.sin(a) * 6.4; props.push({ t: 'tent', x, y: H0, z, rot: Math.atan2(-Math.cos(a), -Math.sin(a)) }); blk5(x, z); }
  { const a = Math.PI * 2 / 3, x = Math.floor(CX + .5 + Math.cos(a) * 5.6), z = Math.floor(CZ + .5 + Math.sin(a) * 5.6); props.push({ t: 'crates', x: x + .5, y: H0, z: z + .5, rot: .4 }); blocked.push(x + z * WX); }

  for (const s of sites) {
    const sx = s.x, sz = s.z, H = s.h, i = s.i, a0 = Math.atan2(s.dz, s.dx);
    const fl = [PLANK, BRICK, DPLANK, QUARTZ, OBS, BRICK][i];
    for (let z = sz - 7; z <= sz + 7; z++) for (let x = sx - 7; x <= sx + 7; x++) {
      const d = Math.hypot(x - sx, z - sz); if (d > 6.5) continue; let b = fl;
      if (i === 0 && d > 5.4) b = LOG; if (i === 1 && R() < .3) b = MOSSY; if (i === 2 && d > 5.4) b = COB; if (i === 3 && d > 3.6 && d < 4.6) b = GOLD; if (i === 4 && ((x + z) & 1)) b = DPLANK; if (i === 5 && R() < .25) b = MOSSY;
      setB(x, H - 1, z, b); zone[x + z * WX] = 1;
    }
    const pb = [LOG, BRICK, LOG, QUARTZ, OBS, BRICK][i];
    for (let k = 0; k < 4; k++) { const a = a0 + Math.PI / 4 + k * Math.PI / 2, x = Math.round(sx + Math.cos(a) * 4.7), z = Math.round(sz + Math.sin(a) * 4.7); col(x, z, H, 3, pb, GLOW); lights.push({ x: x + .5, y: H + 3.6, z: z + .5, r: 9, c: [1, .72, .38] }); }
    setB(sx, H, sz, QUARTZ); setB(sx, H + 1, sz, GOLD); lights.push({ x: sx + .5, y: H + 3, z: sz + .5, r: 8, c: s.col.map(v => v * .8) });
    let n = 0; const seen = {};
    const arc = (a1, a2, fn) => { for (let a = a1; a <= a2; a += .06) { const x = Math.round(sx + Math.cos(a0 + a) * 6), z = Math.round(sz + Math.sin(a0 + a) * 6), k = x + z * WX; if (seen[k]) continue; seen[k] = 1; fn(x, z, n++); } };
    if (i === 1) arc(1.7, 4.6, (x, z) => col(x, z, H, 1 + (R() * 3 | 0), R() < .4 ? MOSSY : BRICK));
    if (i === 2) { arc(2, 4.3, (x, z, k) => { if (k % 4) col(x, z, H, 2, DPLANK); }); for (const r of [-1, 0, 1]) { const p = loc(s, -4, r); col(p[0], p[1], H, r ? 1 : 2, PLANK); } }
    if (i === 3) arc(1.8, 4.5, (x, z, k) => { if (k % 3 === 1) col(x, z, H, 4, QUARTZ, GOLD); else col(x, z, H, 1, QUARTZ); });
    if (i === 4) arc(1.7, 4.6, (x, z) => col(x, z, H, 3, BOOK, DPLANK));
    if (i === 5) {
      for (let r = -2; r <= 2; r++) { const p = loc(s, -4, r); if (Math.abs(r) === 2) col(p[0], p[1], H, 5, OBS); else { setB(p[0], H, p[1], OBS); for (let y = 1; y <= 3; y++) setB(p[0], H + y, p[1], PORTAL); setB(p[0], H + 4, p[1], OBS); } }
      const p = loc(s, -3, 0); lights.push({ x: p[0] + .5, y: H + 2.5, z: p[1] + .5, r: 9, c: [.6, .25, 1] });
    }
    if (i === 0) { const p = loc(s, -3.6, 0); props.push({ t: 'tent', x: p[0] + .5, y: H, z: p[1] + .5, rot: Math.atan2(s.dx, s.dz) }); blk5(p[0] + .5, p[1] + .5); }
    if (i === 0 || i === 2) { const p = loc(s, -1, -3.8); props.push({ t: 'crates', x: p[0] + .5, y: H, z: p[1] + .5, rot: i + .3 }); blocked.push(p[0] + p[1] * WX); }
    for (const r of [-3, 3]) { const p = loc(s, 5.6, r); props.push({ t: 'banner', x: p[0] + .5, y: H, z: p[1] + .5, rot: Math.atan2(s.dx, s.dz), col: s.col }); blocked.push(p[0] + p[1] * WX); }
    const c = loc(s, .5, 3.7); chestPos.push({ x: c[0] + .5, z: c[1] + .5, y: H, yaw: Math.atan2(sx - c[0], sz - c[1]) }); blocked.push(c[0] + c[1] * WX);
    let side = 1;
    for (let dd = 10; dd < s.L - 9; dd += 6) {
      side = -side;
      const x = Math.floor(CX + .5 - s.dx * dd - s.dz * side * 2.9), z = Math.floor(CZ + .5 - s.dz * dd + s.dx * side * 2.9), k = x + z * WX;
      if (zone[k] === 9) continue;
      props.push({ t: 'lamp', x: x + .5, y: th[k], z: z + .5, rot: dd });
      lights.push({ x: x + .5, y: th[k] + 2.1, z: z + .5, r: 7.5, c: [.95, .68, .36] });
      zone[k] = 4; blocked.push(k);
    }
  }

  for (let k = 0; k < 110; k++) {
    const x = 3 + (R() * (WX - 6) | 0), z = 3 + (R() * (WZ - 6) | 0), i = x + z * WX;
    if (zone[i] || th[i] < 3) continue;
    const t = 4 + (R() * 3 | 0), H = th[i];
    for (let y = 0; y < t; y++) setB(x, H + y, z, LOG);
    for (let dy = -2; dy <= 1; dy++) {
      const rr = dy < 0 ? 2 : 1;
      for (let dz = -rr; dz <= rr; dz++) for (let dx = -rr; dx <= rr; dx++) {
        if (Math.abs(dx) === rr && Math.abs(dz) === rr && (dy === 1 || R() < .6)) continue;
        if (!getB(x + dx, H + t + dy, z + dz)) setB(x + dx, H + t + dy, z + dz, LEAF);
      }
    }
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = i + dx + dz * WX; zone[j] = zone[j] || 4; }
  }

  for (let k = 0; k < 70; k++) {
    const x = 3 + (R() * (WX - 6) | 0), z = 3 + (R() * (WZ - 6) | 0), i = x + z * WX;
    if (zone[i] || th[i] < 2) continue;
    const b = R() < .5 ? COB : STONE; setB(x, th[i], z, b); if (R() < .4) setB(x, th[i] + 1, z, b); zone[i] = 4;
    if (R() < .5 && !zone[i + 1]) { setB(x + 1, th[i + 1], z, b); zone[i + 1] = 4; }
  }

  for (let k = 0; k < 420; k++) {
    const x = 3 + R() * (WX - 6), z = 3 + R() * (WZ - 6), i = (x | 0) + (z | 0) * WX;
    if (zone[i] || th[i] < 3) continue;
    props.push({ t: 'tuft', x, y: th[i], z, k: R() });
  }

  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const i = x + z * WX; if (zone[i] === 9) { hmap[i] = 99; continue; }
    let y = 0; while (y < WY && sol(x, y, z)) y++; hmap[i] = y;
  }
  for (const i of blocked) hmap[i] = 99;
}

function hAt(x, z) { x = Math.floor(x); z = Math.floor(z); if (x < 0 || z < 0 || x >= WX || z >= WZ) return 99; return hmap[x + z * WX]; }
function okPos(x, z, r, cur) { const nh = hAt(x, z); if (Math.abs(nh - cur) > 1) return false; return !(hAt(x - r, z - r) - nh > 1 || hAt(x + r, z - r) - nh > 1 || hAt(x - r, z + r) - nh > 1 || hAt(x + r, z + r) - nh > 1); }
function tryMove(e, dx, dz) { let mv = false; if (dx && okPos(e.x + dx, e.z, e.r, hAt(e.x, e.z))) { e.x += dx; mv = true; } if (dz && okPos(e.x, e.z + dz, e.r, hAt(e.x, e.z))) { e.z += dz; mv = true; } return mv; }

const FACES = [[0, 1, 0, 1, 0, 0, 0, 0, 1, 1], [0, -1, 0, 1, 0, 0, 0, 0, 1, .5], [1, 0, 0, 0, 0, 1, 0, 1, 0, .84], [-1, 0, 0, 0, 0, 1, 0, 1, 0, .6], [0, 0, 1, 1, 0, 0, 0, 1, 0, .7], [0, 0, -1, 1, 0, 0, 0, 1, 0, .55]];
const CS = [[-1, -1], [1, -1], [1, 1], [-1, 1]], AOV = [.5, .68, .84, 1];

function meshWorld(sb, wb) {
  for (let y = 0; y < WY; y++) for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    const id = vox[vi(x, y, z)]; if (!id) continue;
    if (id === WATER) {
      if (getB(x, y + 1, z) === 0) {
        const L = lightAt(x + .5, y + 1, z + .5), r = AMB[0] + L[0], g = AMB[1] + L[1], b = AMB[2] + L[2], Y = y + .85;
        const q = (X, Z, u, v) => wb.v(X, Y, Z, tu(12, u), tv(12, v), r, g, b, 1);
        q(x, z, 0, 0); q(x + 1, z, 1, 0); q(x + 1, z + 1, 1, 1); q(x, z, 0, 0); q(x + 1, z + 1, 1, 1); q(x, z + 1, 0, 1);
      }
      continue;
    }
    const bd = BLK[id];
    for (let f = 0; f < 6; f++) {
      if (f === 1) continue;
      const F = FACES[f], nx = x + F[0], ny = y + F[1], nz2 = z + F[2];
      if (sol(nx, ny, nz2)) continue;
      const tl = bd[f === 0 ? 0 : 2], V = [], ao = [0, 0, 0, 0];
      for (let k = 0; k < 4; k++) {
        const su = CS[k][0], sv = CS[k][1], ux = F[3] * su, uy = F[4] * su, uz = F[5] * su, vx = F[6] * sv, vy = F[7] * sv, vz = F[8] * sv;
        const s1 = sol(nx + ux, ny + uy, nz2 + uz), s2 = sol(nx + vx, ny + vy, nz2 + vz), c = sol(nx + ux + vx, ny + uy + vy, nz2 + uz + vz), a = s1 && s2 ? 0 : 3 - s1 - s2 - c;
        ao[k] = a;
        const X = x + .5 + (F[0] + ux + vx) * .5, Y = y + .5 + (F[1] + uy + vy) * .5, Z = z + .5 + (F[2] + uz + vz) * .5;
        let r, g, b;
        if (bd[3]) r = g = b = 1.25;
        else {
          const L = lightAt(X + F[0] * .4, Y + F[1] * .4, Z + F[2] * .4), m = AOV[a], s = F[9];
          r = (AMB[0] * s + L[0]) * m; g = (AMB[1] * s + L[1]) * m; b = (AMB[2] * s + L[2]) * m;
        }
        V.push(X, Y, Z, tu(tl, su * .5 + .5), tv(tl, .5 - sv * .5), r, g, b);
      }
      const o = ao[0] + ao[2] < ao[1] + ao[3] ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
      for (const k of o) { const j = k * 8; sb.v(V[j], V[j + 1], V[j + 2], V[j + 3], V[j + 4], V[j + 5], V[j + 6], V[j + 7], 1); }
    }
  }
}
