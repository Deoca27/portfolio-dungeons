'use strict';

/* ===================== MODEL 3D KOTAK & RENDER ENTITY ===================== */
let M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], LIT = [1, 1, 1], FL = 0, UVS = 1, TB = null;
const MS = [];
const mIdent = () => { M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; MS.length = 0; };
const mPush = () => { MS.push(M.slice()); };
const mPop = () => { M = MS.pop(); };

function mTrans(x, y, z) { M[9] += M[0] * x + M[1] * y + M[2] * z; M[10] += M[3] * x + M[4] * y + M[5] * z; M[11] += M[6] * x + M[7] * y + M[8] * z; }
function mScale(s) { for (let i = 0; i < 9; i++) M[i] *= s; }
function mRotY(a) { const c = Math.cos(a), s = Math.sin(a); for (let r = 0; r < 9; r += 3) { const p = M[r], q = M[r + 2]; M[r] = p * c - q * s; M[r + 2] = p * s + q * c; } }
function mRotX(a) { const c = Math.cos(a), s = Math.sin(a); for (let r = 0; r < 9; r += 3) { const p = M[r + 1], q = M[r + 2]; M[r + 1] = p * c + q * s; M[r + 2] = -p * s + q * c; } }
function mRotZ(a) { const c = Math.cos(a), s = Math.sin(a); for (let r = 0; r < 9; r += 3) { const p = M[r], q = M[r + 1]; M[r] = p * c + q * s; M[r + 1] = -p * s + q * c; } }

const BF = [[1, 3, 7, 5, 0, 1, 1, 2], [0, 4, 6, 2, 0, -1, 2, 1], [2, 6, 7, 3, 1, 1, 2, 0], [0, 1, 5, 4, 1, -1, 0, 2], [4, 5, 7, 6, 2, 1, 0, 1], [0, 2, 3, 1, 2, -1, 1, 0]], bc = new Float32Array(24);

function box(cx, cy, cz, sx, sy, sz, c, em) {
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, S = [sx, sy, sz];
  for (let i = 0; i < 8; i++) {
    const x = cx + (i & 1 ? hx : -hx), y = cy + (i & 2 ? hy : -hy), z = cz + (i & 4 ? hz : -hz);
    bc[i * 3] = M[0] * x + M[1] * y + M[2] * z + M[9];
    bc[i * 3 + 1] = M[3] * x + M[4] * y + M[5] * z + M[10];
    bc[i * 3 + 2] = M[6] * x + M[7] * y + M[8] * z + M[11];
  }
  for (let f = 0; f < 6; f++) {
    const F = BF[f], ax = F[4];
    let r, g, b;
    if (em) { r = c[0] * em; g = c[1] * em; b = c[2] * em; }
    else {
      let nx = M[ax], ny = M[3 + ax], nzz = M[6 + ax];
      const l = F[5] / Math.hypot(nx, ny, nzz);
      nx *= l; ny *= l; nzz *= l;
      const s = Math.max(.3, .64 + .36 * ny + .14 * nx + .04 * nzz);
      r = c[0] * s * LIT[0] + FL; g = c[1] * s * LIT[1] + FL; b = c[2] * s * LIT[2] + FL;
    }
    const u0 = tu(NT, 0), u1 = tu(NT, Math.min(1, S[F[6]] * UVS)), v0 = tv(NT, 0), v1 = tv(NT, Math.min(1, S[F[7]] * UVS));
    const p = F[0] * 3, q = F[1] * 3, w = F[2] * 3, d = F[3] * 3;
    TB.v(bc[p], bc[p + 1], bc[p + 2], u0, v0, r, g, b, 1); TB.v(bc[q], bc[q + 1], bc[q + 2], u1, v0, r, g, b, 1); TB.v(bc[w], bc[w + 1], bc[w + 2], u1, v1, r, g, b, 1);
    TB.v(bc[p], bc[p + 1], bc[p + 2], u0, v0, r, g, b, 1); TB.v(bc[w], bc[w + 1], bc[w + 2], u1, v1, r, g, b, 1); TB.v(bc[d], bc[d + 1], bc[d + 2], u0, v1, r, g, b, 1);
  }
}

let VP = null, camE = [0, 0, 0], camR = [1, 0, 0], camU = [0, 1, 0], camF = [0, 0, -1];
const FOV = .66;

function quad(b, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, t, c, al) {
  const u0 = tu(t, 0), u1 = tu(t, 1), v0 = tv(t, 0), v1 = tv(t, 1), r = c[0], g = c[1], bl = c[2];
  b.v(x0, y0, z0, u0, v1, r, g, bl, al); b.v(x1, y1, z1, u1, v1, r, g, bl, al); b.v(x2, y2, z2, u1, v0, r, g, bl, al);
  b.v(x0, y0, z0, u0, v1, r, g, bl, al); b.v(x2, y2, z2, u1, v0, r, g, bl, al); b.v(x3, y3, z3, u0, v0, r, g, bl, al);
}

function bill(b, x, y, z, w, h, t, c, al) {
  const rx = camR[0] * w / 2, ry = camR[1] * w / 2, rz = camR[2] * w / 2, ux = camU[0] * h / 2, uy = camU[1] * h / 2, uz = camU[2] * h / 2;
  quad(b, x - rx - ux, y - ry - uy, z - rz - uz, x + rx - ux, y + ry - uy, z + rz - uz, x + rx + ux, y + ry + uy, z + rz + uz, x - rx + ux, y - ry + uy, z - rz + uz, t, c, al);
}

function setLit(x, y, z) { const L = lightAt(x, y + 1, z); LIT[0] = AMB[0] + L[0]; LIT[1] = AMB[1] + L[1]; LIT[2] = AMB[2] + L[2]; }

const C = {
  skin: [.87, .67, .52], hair: [.3, .18, .1], tunic: [.15, .5, .58], pants: [.22, .24, .5],
  boot: [.25, .17, .12], steel: [.75, .78, .82], gold: [.95, .75, .2], wood: [.42, .3, .18],
  white: [.95, .95, .95], dark: [.1, .1, .12], cape: [.7, .14, .14], zskin: [.36, .56, .3], bone: [.83, .83, .78]
};

function buildProps(sb) {
  TB = sb; UVS = 1; FL = 0;
  for (const p of props) {
    setLit(p.x, p.y, p.z); mIdent(); mTrans(p.x, p.y, p.z); if (p.rot) mRotY(p.rot);
    if (p.t === 'lamp') { box(0, .9, 0, .16, 1.8, .16, C.wood); box(.2, 1.76, 0, .56, .1, .1, C.wood); box(.4, 1.5, 0, .3, .34, .3, [1, .8, .4], 1.3); box(.4, 1.7, 0, .36, .07, .36, C.dark); box(.4, 1.31, 0, .36, .05, .36, C.dark); }
    else if (p.t === 'tuft') {
      if (p.k < .72) { const g = [.3 + p.k * .1, .6, .22]; box(-.1, .15, 0, .07, .3, .07, g); box(.08, .2, .06, .07, .4, .07, [.34, .66, .25]); box(0, .12, -.1, .07, .24, .07, g); }
      else { const fc = [[.95, .25, .25], [1, .85, .25], [.95, .95, .95], [.45, .55, 1]][(p.k * 40 | 0) % 4]; box(0, .2, 0, .05, .4, .05, [.25, .55, .2]); box(0, .44, 0, .2, .12, .2, fc); box(0, .47, 0, .08, .1, .08, [1, .9, .4]); }
    }
    else if (p.t === 'tent') {
      for (const sd of [-1, 1]) { mPush(); mTrans(sd * .56, .76, 0); mRotZ(sd * .63); box(0, 0, 0, .07, 1.9, 2.3, [.72, .2, .17]); box(0, 0, 0, .09, 1.9, .3, [.92, .9, .84]); box(0, 0, .8, .09, 1.9, .25, [.92, .9, .84]); box(0, 0, -.8, .09, 1.9, .25, [.92, .9, .84]); mPop(); }
      box(0, 1.52, 0, .1, .1, 2.5, C.wood); box(0, .76, -1.1, .08, 1.52, .08, C.wood); box(0, .05, -.2, 1.2, .1, 1.5, [.55, .4, .3]);
    }
    else if (p.t === 'crates') { box(0, .4, 0, .8, .8, .8, [.62, .47, .27]); box(0, .4, 0, .84, .12, .84, [.4, .29, .16]); box(0, .4, 0, .12, .84, .84, [.4, .29, .16]); mRotY(.5); box(0, 1.05, 0, .5, .5, .5, [.56, .42, .24]); box(0, 1.05, 0, .54, .1, .54, [.38, .27, .15]); }
    else if (p.t === 'fire') {
      mPush(); mRotY(.6); box(0, .12, 0, 1.1, .22, .22, [.3, .2, .12]); mPop();
      mPush(); mRotY(-.9); box(0, .2, 0, 1.1, .22, .22, [.34, .23, .13]); mPop();
      for (let k = 0; k < 7; k++) { const a = k * .9; box(Math.sin(a) * .72, .1, Math.cos(a) * .72, .26, .2, .26, [.5, .5, .52]); }
      box(0, .3, 0, .4, .2, .4, [1, .5, .1], 1.4);
    }
    else if (p.t === 'banner') { box(0, 1.6, 0, .12, 3.2, .12, C.wood); box(0, 3, 0, 1, .1, .1, C.wood); box(0, 2.25, .03, .82, 1.4, .05, p.col.map(v => v * .85)); box(0, 2.62, .07, .82, .16, .03, [.95, .95, .9]); box(0, 2.1, .07, .3, .3, .03, [.95, .95, .9]); }
  }
  mIdent();
}

function human(x, y, z, yaw, sc, o) {
  UVS = 1 / 16; mPush(); mTrans(x, y, z); mRotY(yaw); mScale(sc);
  if (o.roll) { mTrans(0, 12, 0); mRotX(o.roll); mTrans(0, -12, 0); }
  const w = o.lw || 4, amp = o.amp || 0, sw = Math.sin(o.walk) * amp;
  mTrans(0, Math.abs(Math.cos(o.walk)) * amp * .8, 0);
  for (const sd of [-1, 1]) { mPush(); mTrans(sd * 2, 12, 0); mRotX(sw * sd); box(0, -6, 0, w - .1, 12, w - .1, o.pants); box(0, -10.9, 0, w + .3, 2.3, w + .3, o.boot); mPop(); }
  mPush(); mTrans(0, 12, 0); if (o.twist) mRotY(o.twist);
  box(0, 6, 0, 8, 12, o.thin ? 2.4 : 4, o.shirt); if (o.belt) box(0, 1.2, 0, 8.3, 1.8, 4.3, o.belt);
  if (o.cape) { mPush(); mTrans(0, 11.5, -2.2); mRotX(.12 + amp * .5 + Math.sin(o.walk * 2) * .06); box(0, -6.5, -.3, 7.4, 13, .6, o.cape); mPop(); }
  if (o.core) box(0, 7, 2.1, 3, 3, .4, o.core, 1.5);
  mPush(); mTrans(0, 12, 0); box(0, 4, 0, 8, 8, 8, o.skin);
  if (o.hair) { box(0, 7.3, -.2, 8.5, 1.9, 8.6, o.hair); box(0, 4.3, -3.7, 8.5, 5.6, 1.2, o.hair); }
  if (o.helm) { box(0, 7, 0, 8.8, 2.6, 8.8, o.helm); box(0, 5, -3.4, 8.8, 4, 2.2, o.helm); }
  const ec = o.eye || C.white; box(-2, 4.4, 4.02, 2, 1.3, .2, ec, o.eyeEm); box(2, 4.4, 4.02, 2, 1.3, .2, ec, o.eyeEm);
  if (!o.eye) { box(-1.5, 4.4, 4.08, 1, 1.3, .2, C.dark); box(1.5, 4.4, 4.08, 1, 1.3, .2, C.dark); }
  box(0, 1.8, 4.02, 2.6, .9, .2, o.mouth || [.5, .3, .25]); mPop();
  for (const sd of [-1, 1]) { mPush(); mTrans(sd * (4 + w / 2), 11, 0); mRotX(sd < 0 ? o.armR : o.armL); box(0, -5, 0, w - .1, 12, w - .1, o.sleeve || o.shirt); box(0, -10, 0, w, 2.4, w, o.skin); const it = sd < 0 ? o.itemR : o.itemL; if (it) it(); mPop(); }
  mPop(); mPop(); UVS = 1;
}

function sword() { box(0, -10, 1, 1, 1, 4, C.wood); box(0, -10, 3, 1.2, 4.4, 1.2, C.gold); box(0, -10, 9.5, .8, 2.2, 12, [.6, .92, .96]); box(0, -10, 16, .8, 1.2, 1.4, [.6, .92, .96]); }
function bow() { box(0, -10, 0, .8, .8, 13, C.wood); box(0, -9, 6.2, .8, 2, .8, C.wood); box(0, -9, -6.2, .8, 2, .8, C.wood); box(0, -8.2, 0, .25, .25, 12.6, C.white); }
function creeper(m) {
  UVS = 1 / 16; const f = m.fuse > 0 ? 1 + Math.sin(m.fuse * 25) * .04 + m.fuse * .15 : 1, g = [.3, .68, .28], sw = m.moving ? Math.sin(m.walk) * .5 : 0;
  mPush(); mTrans(m.x, m.y, m.z); mRotY(m.yaw); mScale(.058 * f);
  for (const [lx, lz, s] of [[-2, 3, 1], [2, 3, -1], [-2, -3, -1], [2, -3, 1]]) { mPush(); mTrans(lx, 6, lz); mRotX(sw * s); box(0, -3, 0, 3.8, 6, 3.8, [.25, .55, .24]); mPop(); }
  box(0, 12, 0, 8, 12, 4, g); box(0, 22, 0, 8, 8, 8, g);
  box(-2, 23.5, 4.02, 2, 2, .2, C.dark); box(2, 23.5, 4.02, 2, 2, .2, C.dark); box(0, 21, 4.02, 2, 3, .2, C.dark); box(-1.5, 19.8, 4.02, 1, 2, .2, C.dark); box(1.5, 19.8, 4.02, 1, 2, .2, C.dark);
  mPop(); UVS = 1;
}

// Inisialisasi Geometri Statis & Minimap
const mapC = document.createElement('canvas'); mapC.width = WX; mapC.height = WZ;
function buildMap() {
  const c = mapC.getContext('2d'), im = c.createImageData(WX, WZ);
  const MC = { 1: [72, 132, 56], 2: [134, 96, 67], 3: [120, 120, 122], 4: [120, 120, 122], 5: [165, 130, 82], 6: [90, 70, 44], 7: [38, 96, 40], 8: [112, 112, 118], 9: [100, 116, 100], 10: [214, 202, 154], 11: [42, 92, 176], 12: [176, 146, 98], 13: [240, 200, 60], 14: [140, 100, 70], 15: [46, 36, 66], 16: [255, 220, 130], 17: [255, 150, 50], 18: [150, 70, 220], 19: [226, 222, 212], 20: [106, 78, 48] };
  for (let z = 0; z < WZ; z++) for (let x = 0; x < WX; x++) {
    let y = WY - 1; while (y > 0 && !vox[vi(x, y, z)]) y--;
    const cl = MC[vox[vi(x, y, z)]] || [0, 0, 0], f = .8 + y * .03, k = (x + z * WX) * 4;
    im.data[k] = cl[0] * f; im.data[k + 1] = cl[1] * f; im.data[k + 2] = cl[2] * f; im.data[k + 3] = 255;
  }
  c.putImageData(im, 0, 0);
}

genWorld();
const sBuf = new Buf(2400000), wBuf = new Buf(300000);
meshWorld(sBuf, wBuf); buildProps(sBuf);
const sVBO = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sVBO); gl.bufferData(gl.ARRAY_BUFFER, sBuf.a.subarray(0, sBuf.n), gl.STATIC_DRAW); const sN = sBuf.n / 9;
const wVBO = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wVBO); gl.bufferData(gl.ARRAY_BUFFER, wBuf.a.subarray(0, wBuf.n), gl.STATIC_DRAW); const wN = wBuf.n / 9;
const dVBO = gl.createBuffer(), tVBO = gl.createBuffer(), dyn = new Buf(400000), trb = new Buf(150000);
buildMap();

for (const s of sites) {
  const e = document.createElement('div'); e.className = 'wl';
  e.innerHTML = `<b style="color:${rgb(s.col)}">${SECTIONS[s.i].title}</b><i>${SECTIONS[s.i].place}</i>`;
  $('labels').appendChild(e); s.el = e;
}
const dn = [];
for (let i = 0; i < 24; i++) {
  const e = document.createElement('div'); e.className = 'dn'; $('labels').appendChild(e);
  dn.push({ el: e, life: 0, x: 0, y: 0, z: 0 });
}
function dnum(x, y, z, t, cl, big) {
  const d = dn.find(o => o.life <= 0) || dn[0];
  d.x = x + (Math.random() - .5) * .5; d.y = y; d.z = z; d.life = .8;
  d.el.textContent = t; d.el.style.color = cl; d.el.style.fontSize = big ? '26px' : '18px'; d.el.style.display = 'block';
}
