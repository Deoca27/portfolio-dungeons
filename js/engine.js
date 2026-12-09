'use strict';

/* ===================== WEBGL & TEKSTUR PROSEDURAL ===================== */
const cv = $('gl'), gl = cv.getContext('webgl', { antialias: false, alpha: false });
if (!gl) {
  document.body.innerHTML = '<p style="padding:40px">Browser kamu tidak mendukung WebGL.</p>';
  throw new Error('WebGL tidak tersedia');
}

const VS = `attribute vec3 aP;attribute vec2 aU;attribute vec4 aC;uniform mat4 uVP;uniform vec2 uFocus;uniform vec2 uFog;varying vec2 vU;varying vec4 vC;varying float vF;
void main(){gl_Position=uVP*vec4(aP,1.);vU=aU;vC=aC;float d=distance(aP.xz,uFocus);vF=clamp((d-uFog.x)/(uFog.y-uFog.x),0.,1.);}`;
const FS = `precision mediump float;uniform sampler2D uT;uniform vec3 uFC;varying vec2 vU;varying vec4 vC;varying float vF;
void main(){vec4 t=texture2D(uT,vU)*vC;if(t.a<.02)discard;gl_FragColor=vec4(mix(t.rgb,uFC,vF*vF),t.a);}`;

function mkSh(t, s) {
  const o = gl.createShader(t);
  gl.shaderSource(o, s);
  gl.compileShader(o);
  if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
  return o;
}

const prog = gl.createProgram();
gl.attachShader(prog, mkSh(gl.VERTEX_SHADER, VS));
gl.attachShader(prog, mkSh(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog);
gl.useProgram(prog);

const aP = gl.getAttribLocation(prog, 'aP'), aU = gl.getAttribLocation(prog, 'aU'), aC = gl.getAttribLocation(prog, 'aC');
const uVP = gl.getUniformLocation(prog, 'uVP'), uFocus = gl.getUniformLocation(prog, 'uFocus'), uFog = gl.getUniformLocation(prog, 'uFog'), uFC = gl.getUniformLocation(prog, 'uFC');
gl.enableVertexAttribArray(aP);
gl.enableVertexAttribArray(aU);
gl.enableVertexAttribArray(aC);

function bindBuf(b) {
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 36, 0);
  gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 36, 12);
  gl.vertexAttribPointer(aC, 4, gl.FLOAT, false, 36, 20);
}

gl.enable(gl.DEPTH_TEST);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

function Buf(n) {
  this.a = new Float32Array(n);
  this.n = 0;
}
Buf.prototype.v = function (x, y, z, u, v, r, g, b, al) {
  let a = this.a;
  const n = this.n;
  if (n + 9 > a.length) {
    const na = new Float32Array(a.length * 2);
    na.set(a);
    this.a = a = na;
  }
  a[n] = x; a[n + 1] = y; a[n + 2] = z;
  a[n + 3] = u; a[n + 4] = v;
  a[n + 5] = r; a[n + 6] = g; a[n + 7] = b; a[n + 8] = al;
  this.n = n + 9;
};

// Tekstur Atlas Prosedural (8x8 tile, 16px)
const AT = 8, TS = 16, atlas = document.createElement('canvas');
atlas.width = atlas.height = AT * TS;
const actx = atlas.getContext('2d'), tR = mulberry(7);
const nz = a => 1 - a + tR() * a * 2, shd = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

function tile(i, fn) {
  const im = actx.createImageData(TS, TS);
  for (let y = 0; y < TS; y++) {
    for (let x = 0; x < TS; x++) {
      const c = fn(x, y), k = (x + y * TS) * 4;
      im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2];
      im.data[k + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  actx.putImageData(im, (i % AT) * TS, (i / AT | 0) * TS);
}

const GR = [98, 158, 60], DR = [134, 96, 67];
tile(0, () => shd(GR, tR() < .1 ? .8 : nz(.1)));
tile(1, (x, y) => y < 3 + (h2(x, 3) * 3 | 0) ? shd(GR, nz(.1) * (y > 2 ? .8 : 1)) : shd(DR, nz(.1)));
tile(2, () => shd(DR, tR() < .08 ? .75 : nz(.1)));
tile(3, (x, y) => shd([126, 126, 128], nz(.06) * (vnoise(x * .6, y * .6) > .62 ? .84 : 1)));
tile(4, (x, y) => { const o = (y >> 2 & 1) * 2, e = ((x + o) & 3) === 0 || (y & 3) === 0; return shd([128, 128, 130], e ? .58 : (.8 + h2((x + o) >> 2, y >> 2) * .3) * nz(.05)); });
const plank = c => (x, y) => shd(c, ((y & 3) === 3 || (x + (y >> 2) * 5) % 16 === 0 ? .72 : 1) * nz(.06));
tile(5, plank([172, 138, 86]));
tile(6, (x, y) => shd([106, 82, 50], (h2(x, 1) > .6 ? .78 : 1) * nz(.08)));
tile(7, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 7 ? shd([106, 82, 50], nz(.08)) : shd([184, 150, 94], ((d | 0) % 2 ? .84 : 1) * nz(.04)); });
tile(8, () => { const r = tR(); return shd([56, 124, 46], r < .18 ? .62 : r > .86 ? 1.22 : nz(.1)); });
const brick = mossy => (x, y) => { const o = (y >> 3) * 8, m = (y & 7) === 7 || ((x + o) & 15) === 15; if (mossy && !m && vnoise(x * .45 + 5, y * .45) > .58) return shd([86, 124, 62], nz(.12)); return shd([124, 124, 128], m ? .55 : ((y & 7) === 0 ? 1.12 : 1) * nz(.06)); };
tile(9, brick(0)); tile(10, brick(1));
tile(11, () => shd([222, 208, 160], nz(.05)));
tile(12, (x, y) => { const s = (x + y * 3) % 8 === 0 || tR() < .05 ? 1.3 : 1; return [44 * s, 104 * s, 200 * s, 205]; });
tile(13, () => { const r = tR(); return shd([158, 128, 84], r < .1 ? .74 : r > .92 ? 1.14 : nz(.07)); });
tile(14, (x, y) => shd([246, 206, 60], (x === 0 || y === 0 ? 1.2 : x === 15 || y === 15 ? .7 : 1) * ((x + y) % 8 === 0 ? 1.18 : 1) * nz(.04)));
tile(15, (x, y) => { if (y < 2 || y > 13 || y === 7 || y === 8) return shd([172, 138, 86], nz(.06)); const k = (x >> 1) + (y > 8 ? 3 : 0), c = [[170, 52, 50], [52, 92, 170], [62, 140, 72], [176, 144, 52], [122, 62, 150], [205, 200, 186]][(k * 7 + 3) % 6]; return shd(c, (x & 1 ? .78 : 1) * nz(.05)); });
tile(16, () => shd([34, 26, 52], nz(.25) * (tR() < .07 ? 1.9 : 1)));
tile(17, () => shd([255, 216, 124], tR() < .25 ? .78 : 1));
tile(18, (x, y) => vnoise(x * .5, y * .5 + 20) > .5 ? [255, 170, 50] : [150, 50, 20]);
tile(19, (x, y) => shd([156, 64, 232], .65 + vnoise(x * .35 + 3, y * .7) * .7));
tile(20, (x, y) => shd([236, 232, 224], ((y & 7) === 7 ? .86 : 1) * nz(.03)));
tile(21, plank([112, 82, 50]));
tile(22, () => [255, 255, 255]);
tile(23, () => { const v = 212 + tR() * 43; return [v, v, v]; });
tile(24, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5) / 8; return [255, 255, 255, clamp((1 - d) * 1.5, 0, 1) * 255]; });
tile(25, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5) / 8; return [255, 255, 255, d > 1 ? 0 : d > .82 ? 255 : 70]; });

const WT = 22, NT = 23, BT = 24, RT = 25;
const tu = (i, u) => ((i % AT) + .02 + u * .96) / AT, tv = (i, v) => ((i / AT | 0) + .02 + v * .96) / AT;

const tex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, tex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
