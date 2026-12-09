'use strict';

/* ===================== HUD, MINIMAP, PANEL & INPUT ===================== */
const mctx = $('mini').getContext('2d'), hctx = $('heart').getContext('2d'), tc = {}, cdEl = {};
function txt(id, v) { if (tc[id] !== v) { tc[id] = v; $(id).textContent = v; } }
function cd(id, f) { (cdEl[id] || (cdEl[id] = $(id).querySelector('u'))).style.height = clamp(f, 0, 1) * 100 + '%'; }

const HEART = ["..XX...XX..", ".XXXX.XXXX.", "XXXXXXXXXXX", "XXXXXXXXXXX", "XXXXXXXXXXX", ".XXXXXXXXX.", "..XXXXXXX..", "...XXXXX...", "....XXX....", ".....X....."];
function drawHeart(fr) {
  hctx.clearRect(0, 0, 11, 10);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) {
    if (HEART[y][x] !== 'X') continue;
    const fill = (10 - y) / 10 <= fr + .001;
    hctx.fillStyle = fill ? (x > 1 && x < 4 && y > 0 && y < 3 ? '#ff9a9a' : (y > 6 || x > 8 ? '#b3121d' : '#e8222e')) : '#3a1418';
    hctx.fillRect(x, y, 1, 1);
  }
}

function updHUD() {
  const hv = Math.ceil(P.hp) + '/' + P.max;
  if (tc.hp !== hv) { tc.hp = hv; $('hpT').textContent = Math.ceil(P.hp); drawHeart(P.hp / P.max); }
  txt('arN', P.arrows); txt('emN', P.em); txt('lvT', 'LEVEL ' + P.lvl);
  $('xpF').style.width = clamp(P.xp / xpNeed(), 0, 1) * 100 + '%';
  cd('sAtk', P.atkCd / .4); cd('sBow', P.arrows > 0 ? P.bowCd / .42 : 1); cd('sRoll', P.rollCd / 1.1); cd('sPot', P.potCd / 16); cd('sArt', P.artCd / 9);
  if (boss) $('bossF').style.width = clamp(boss.hp / boss.max, 0, 1) * 100 + '%';
}

function updQuest() {
  $('qsub').textContent = foundN < 6 ? `Temukan 6 altar portofolio (${foundN}/6)` : (boss ? 'Kalahkan Sang Penjaga!' : 'Semua halaman terkumpul!');
  $('qlist').innerHTML = SECTIONS.map((s, i) => `<li class="${found[i] ? 'ok' : ''}"><i style="background:${rgb(s.col)}"></i>${found[i] ? '✔' : '○'} ${s.title}</li>`).join('');
}

function drawMini() {
  const c = mctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 150, 150);
  c.save(); c.beginPath(); c.arc(75, 75, 73, 0, 7); c.clip(); c.fillStyle = '#0b1a33'; c.fillRect(0, 0, 150, 150);
  c.translate(75, 75); c.rotate(Math.PI / 4); c.scale(2.7, 2.7); c.imageSmoothingEnabled = false; c.drawImage(mapC, -P.x, -P.z);
  const dot = (x, z, cl, r) => {
    let dx = x - P.x, dz = z - P.z; const d = Math.hypot(dx, dz);
    if (d > 25) { dx *= 25 / d; dz *= 25 / d; }
    c.beginPath(); c.arc(dx, dz, r, 0, 7); c.fillStyle = cl; c.fill(); c.lineWidth = .4; c.strokeStyle = '#000'; c.stroke();
  };
  for (const ch of chests) if (!ch.open && Math.hypot(ch.x - P.x, ch.z - P.z) < 25) dot(ch.x, ch.z, '#c8913a', 1);
  for (const m of mobs) if (m.aggro && m !== boss && Math.hypot(m.x - P.x, m.z - P.z) < 25) dot(m.x, m.z, '#f33', .8);
  for (const s of sites) dot(s.x + .5, s.z + .5, found[s.i] ? '#9a9' : rgb(s.col), found[s.i] ? 1.3 : 2);
  if (boss) dot(boss.x, boss.z, '#f00', 2.4);
  c.restore(); c.save(); c.translate(75, 75); c.rotate(Math.PI * 1.25 - P.yaw);
  c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2); c.lineTo(-5, 5); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke(); c.restore();
}

const show = (id, on) => { const e = $(id); e.style.display = on ? (e.classList.contains('ov') ? 'flex' : 'block') : 'none'; };
const isOpen = id => $(id).style.display === 'flex';
let panelAll = false, panelBack = null;

function renderPanel(i) {
  $('tabs').innerHTML = SECTIONS.map((s, k) => {
    const ok = panelAll || found[k];
    return `<button class="${k === i ? 'on' : ''}" ${ok ? '' : 'disabled'} data-k="${k}">${ok ? s.icon : '🔒'} ${s.title}</button>`;
  }).join('');
  if (i < 0 || !(panelAll || found[i])) {
    $('pTitle').textContent = '📖 Jurnal Petualang';
    $('pcont').innerHTML = '<div class="empty">Belum ada halaman yang ditemukan.<br>Jelajahi pulau dan cari <b>altar bercahaya</b> untuk membuka isi portofolio!</div>';
  } else {
    const s = SECTIONS[i];
    $('pTitle').textContent = s.icon + ' ' + s.title;
    $('pcont').innerHTML = `<p class="place">— ${s.place} —</p>` + sectionHTML(s.id);
    $('pcont').scrollTop = 0;
  }
}

function openPanel(i, all, back) { panelAll = all; panelBack = back; act.atk = act.bow = false; show('panelOv', 1); renderPanel(i); }
function closePanel() { show('panelOv', 0); const b = panelBack; panelBack = null; if (b) b(); }

function openSection(i) {
  if (!found[i]) { found[i] = 1; foundN++; gainXP(35); sfx('lvl'); toast(`📜 Halaman ditemukan: <b>${SECTIONS[i].title}</b> (${foundN}/6)`); updQuest(); }
  state = 'panel';
  openPanel(i, false, () => {
    state = 'play';
    if (foundN === 6 && !bossSpawned) { bossSpawned = true; if (diff === 0) setTimeout(win, 700); else spawnBoss(); }
  });
}

function openJournal() { if (state !== 'play') return; state = 'panel'; openPanel(found.indexOf(1), false, () => { state = 'play'; }); }
function spawnBoss() { boss = spawnMob('b', CX + .5, CZ + .5, 2.5, 5, 1); if (!boss) { setTimeout(win, 700); return; } boss.aggro = true; $('bossBar').style.display = 'block'; toast('☠ Sang Penjaga Portofolio bangkit di Perkemahan! Kalahkan dia!'); sfx('boom'); shake = .5; updQuest(); }
function win() {
  if (!inGame) return;
  if (state !== 'play') { setTimeout(win, 600); return; }
  state = 'win'; const s = Math.floor(time);
  $('winStat').innerHTML = `⏱ ${s / 60 | 0}:${('0' + s % 60).slice(-2)} &nbsp; ⚔ ${kills} musuh &nbsp; ◆ ${P.em} emerald &nbsp; ⭐ Level ${P.lvl}`;
  show('winOv', 1); sfx('lvl');
}
function toMenu() { inGame = false; state = 'menu'; for (const id of ['hud', 'pauseOv', 'winOv', 'deadOv']) show(id, 0); show('menuOv', 1); parts = []; P.dead = false; }

// Inisialisasi Data Profil & Tombol Eksternal di Main Menu
$('whoN').textContent = PORTFOLIO.name;
$('whoR').textContent = PORTFOLIO.role;
if (typeof EXTERNAL_LINKS !== 'undefined') {
  if (EXTERNAL_LINKS.youtube) { $('bYt').textContent = EXTERNAL_LINKS.youtube.label; $('bYt').href = EXTERNAL_LINKS.youtube.url; }
  if (EXTERNAL_LINKS.website) { $('bWeb').textContent = EXTERNAL_LINKS.website.label; $('bWeb').href = EXTERNAL_LINKS.website.url; }
}

const click = (id, fn) => $(id).addEventListener('click', () => { initAudio(); sfx('ui'); fn(); if (document.activeElement) document.activeElement.blur(); });
click('bPlay', () => { resetGame(); inGame = true; state = 'play'; show('menuOv', 0); show('hud', 1); camT = [P.x, P.y, P.z]; toast('Temukan 6 altar bercahaya untuk membuka portofolio!'); });
click('bView', () => { show('menuOv', 0); openPanel(0, true, () => show('menuOv', 1)); });
click('bHelp', () => show('helpOv', 1));
click('bHelpX', () => show('helpOv', 0));
document.querySelectorAll('.diff button').forEach(b => b.addEventListener('click', () => { diff = +b.dataset.d; document.querySelectorAll('.diff button').forEach(o => o.classList.toggle('on', o === b)); }));
click('pClose', closePanel);
click('bJ', openJournal);
click('bP', () => { if (state === 'play') { state = 'pause'; show('pauseOv', 1); } });
click('bResume', () => { show('pauseOv', 0); state = 'play'; });
click('bPJ', () => { show('pauseOv', 0); openPanel(found.indexOf(1), false, () => show('pauseOv', 1)); });
click('bPH', () => show('helpOv', 1));
click('bPMenu', toMenu);
click('bWinMenu', toMenu);
click('bRespawn', respawn);
click('bWinView', () => { show('winOv', 0); openPanel(0, true, () => show('winOv', 1)); });
click('bWinCont', () => { show('winOv', 0); state = 'play'; });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { sfx('ui'); renderPanel(+b.dataset.k); } });

// Keyboard, Mouse & Touch Controls
addEventListener('keydown', e => {
  if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  K[e.code] = 1;
  if (e.code === 'Escape') {
    if (isOpen('helpOv')) show('helpOv', 0);
    else if (isOpen('panelOv')) closePanel();
    else if (state === 'play') { state = 'pause'; show('pauseOv', 1); }
    else if (state === 'pause') { show('pauseOv', 0); state = 'play'; }
    return;
  }
  if (state !== 'play') return;
  if (e.code === 'Space') act.roll = true;
  if (e.code === 'KeyQ') act.pot = true;
  if (e.code === 'KeyE' || e.code === 'KeyF') act.use = true;
  if (e.code === 'KeyR') act.art = true;
  if (e.code === 'KeyJ' || e.code === 'Tab') openJournal();
});
addEventListener('keyup', e => { K[e.code] = 0; });
addEventListener('blur', () => { for (const k in K) K[k] = 0; act.atk = act.bow = false; });
cv.addEventListener('mousedown', e => { if (touchMode || state !== 'play') return; if (e.button === 0) act.atk = true; if (e.button === 2) act.bow = true; });
addEventListener('mouseup', e => { if (e.button === 0) act.atk = false; if (e.button === 2) act.bow = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (state === 'play') camDist = clamp(camDist + Math.sign(e.deltaY) * 2, 15, 34); }, { passive: true });

addEventListener('touchstart', () => { if (!touchMode) { touchMode = true; $('touch').style.display = 'block'; document.body.classList.add('touch'); initAudio(); } }, { passive: true });
const J = $('joyZ');
J.addEventListener('touchstart', e => { const t = e.changedTouches[0]; joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; e.preventDefault(); }, { passive: false });
J.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.x = clamp((t.clientX - joy.ox) / 45, -1, 1); joy.y = clamp(-(t.clientY - joy.oy) / 45, -1, 1); $('joyK').style.transform = `translate(${joy.x * 30}px,${-joy.y * 30}px)`; } e.preventDefault(); }, { passive: false });
const jend = e => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joyK').style.transform = ''; } };
J.addEventListener('touchend', jend); J.addEventListener('touchcancel', jend);
document.querySelectorAll('#tbtn button').forEach(b => {
  const a = b.dataset.a;
  b.addEventListener('touchstart', e => { e.preventDefault(); if (state === 'play') act[a] = true; }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); if (a === 'atk' || a === 'bow') act[a] = false; }, { passive: false });
});

// Start Loop
let last = performance.now() / 1000;
function frame(t) {
  t /= 1000; const dt = clamp(t - last, 0, .05); last = t; clock += dt;
  if (state === 'play') update(dt);
  if (state === 'play' || state === 'menu') { ambient(dt); updParts(dt); }
  render(dt);
  requestAnimationFrame(frame);
}
updQuest();
requestAnimationFrame(frame);
