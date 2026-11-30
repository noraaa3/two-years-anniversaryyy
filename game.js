(() => {
'use strict';
const W = 960, H = 540, GROUND = 470;
const CFG = window.CONFIG, ANIMS = window.ANIMS, SND = window.SND;
const FONT = '"Press Start 2P", monospace';
const COL = { ink: '#111111', paper: '#ffffff', pink: '#f4a3a3', coral: '#fc8a80', red: '#e8505b', star: '#ffd23f', starEdge: '#f0a020', butter: '#ffe7a0', blue: '#2f5f9e', deep: '#16305c' };
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const stageEl = document.getElementById('stage');
const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- scaling
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const k = Math.min(vw / W, vh / H);
  stageEl.style.transform = `translate(${Math.round((vw - W * k) / 2)}px,${Math.round((vh - H * k) / 2)}px) scale(${k})`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const res = Math.max(1, Math.round(k * dpr * 100) / 100);
  cv.width = Math.round(W * res); cv.height = Math.round(H * res);
}
window.addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- assets
const IMG = {}, SHEET = {};
const imgList = { ring: 'img/ring.jpg', frame: 'img/frame.png', heart: 'img/heart.webp', fartDog: 'img/fartdog.webp', puff: 'img/puff.webp', bun: 'img/bun.webp', belt: 'img/belt.webp', lily: 'img/lily.png', love: 'img/te_amo_dog.webp', versus: 'img/versus.jpg' };
let loadedCount = 0, totalAssets = 0, assetsDone = false;
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => { loadedCount++; res(i); }; i.onerror = () => { loadedCount++; res(i); }; i.src = src; }); }
function tintSheet(img, color) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
  return c;
}
async function loadAll() {
  SND.load();
  const names = Object.keys(ANIMS);
  totalAssets = names.length + Object.keys(imgList).length;
  const ps = [];
  for (const k in imgList) ps.push(loadImg(imgList[k]).then(i => IMG[k] = i));
  for (const n of names) ps.push(loadImg(ANIMS[n].file).then(i => {
    SHEET[n] = { p1: i };
    if (n !== 'us' && n !== 'hearts' && n !== 'aura') SHEET[n].p2 = tintSheet(i, COL.butter);
    else SHEET[n].p2 = i;
  }));
  await Promise.all(ps);
  IMG.fartDog2 = tintSheet(IMG.fartDog, COL.butter);
  try { await Promise.all([document.fonts.load('16px "Press Start 2P"'), document.fonts.load('20px "Playwrite AU SA Guides"')]); } catch (e) {}
  assetsDone = true;
}

// ---------------------------------------------------------------- drawing helpers
function txt(s, x, y, size, col = '#fff', align = 'left', shadow = '#000', off) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'top';
  const d = off == null ? Math.max(2, Math.round(size / 8)) : off;
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(s, x + d, y + d); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function tw(s, size) { ctx.font = `${size}px ${FONT}`; return ctx.measureText(s).width; }
function frameBox(x, y, w, h, t = 28, fill = '#fff') {
  ctx.fillStyle = '#000'; ctx.fillRect(x + 6, y + 6, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  const im = IMG.frame, B = 54;
  const nx = Math.max(1, Math.round((w - 2 * t) / t)), ny = Math.max(1, Math.round((h - 2 * t) / t));
  const tw_ = (w - 2 * t) / nx, th_ = (h - 2 * t) / ny;
  for (let i = 0; i < nx; i++) {
    ctx.drawImage(im, 108, 0, 54, B, x + t + i * tw_, y, tw_ + 0.5, t);
    ctx.drawImage(im, 108, 538 - B, 54, B, x + t + i * tw_, y + h - t, tw_ + 0.5, t);
  }
  for (let j = 0; j < ny; j++) {
    ctx.drawImage(im, 0, 108, B, 54, x, y + t + j * th_, t, th_ + 0.5);
    ctx.drawImage(im, 735 - B, 108, B, 54, x + w - t, y + t + j * th_, t, th_ + 0.5);
  }
  ctx.drawImage(im, 0, 0, B, B, x, y, t, t);
  ctx.drawImage(im, 735 - B, 0, B, B, x + w - t, y, t, t);
  ctx.drawImage(im, 0, 538 - B, B, B, x, y + h - t, t, t);
  ctx.drawImage(im, 735 - B, 538 - B, B, B, x + w - t, y + h - t, t, t);
}
function star(x, y, r, rot, fill = COL.star, edge = COL.starEdge) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    const b = a + Math.PI / 4;
    ctx.lineTo(Math.cos(b) * r * 0.36, Math.sin(b) * r * 0.36);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = Math.max(1.5, r / 5); ctx.strokeStyle = edge; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
const HEART_PX = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function pxHeart(x, y, s, fill, line = '#111') {
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART_PX[r][c] === '#') {
    ctx.fillStyle = line; ctx.fillRect(x + c * s - s * 0.5, y + r * s - s * 0.5, s * 2, s * 2);
  }
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART_PX[r][c] === '#') {
    ctx.fillStyle = fill; ctx.fillRect(x + c * s, y + r * s, s, s);
  }
}
function arrow(x, y, s, col = '#fff') {
  ctx.fillStyle = '#000'; ctx.fillRect(x + 2, y + 2, s * 3, s * 5);
  ctx.fillStyle = col;
  for (let i = 0; i < 4; i++) ctx.fillRect(x, y + i * s, s * (i + 1), s);
  for (let i = 0; i < 3; i++) ctx.fillRect(x, y + (4 + i) * s, s * (3 - i), s);
}
function drawAnim(name, tint, i, x, y, sc, flip, alpha = 1, sy = 1) {
  const A = ANIMS[name], s = SHEET[name]; if (!s) return;
  const img = s[tint] || s.p1;
  const col = i % A.cols, row = Math.floor(i / A.cols);
  const w = A.fw * sc, h = A.fh * sc * sy;
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, col * A.fw, row * A.fh, A.fw, A.fh, -w / 2, -h, w, h);
  ctx.restore();
}
function loopIdx(name, t) { const A = ANIMS[name]; return Math.floor(t * 16.667 / A.ms) % A.n; }
function bg(dim) {
  ctx.drawImage(IMG.ring, 0, 12, 736, 402, 0, 0, W, H);
  if (dim) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, W, H); }
}
const flashes = [];
function crowdFlash() {
  if (Math.random() < 0.35) flashes.push({ x: 40 + Math.random() * 880, y: 112 + Math.random() * 150, t: 0 });
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]; f.t++;
    if (f.t > 9) { flashes.splice(i, 1); continue; }
    star(f.x, f.y, 4 + (f.t < 5 ? f.t : 9 - f.t), 0, '#fff', '#cfe3ff');
  }
}
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = v => Math.max(0, Math.min(1, v));
const easeOut = t => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = t => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeBack = t => { t = clamp01(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

// ---------------------------------------------------------------- state
let mode = 'boot', T = 0;
let paused = false;
const rec = (() => { try { return JSON.parse(localStorage.getItem('rec2y') || '[0,0]'); } catch (e) { return [0, 0]; } })();
function saveRec() { try { localStorage.setItem('rec2y', JSON.stringify(rec)); } catch (e) {} }
const hot = [];
function hit(x, y, w, h, fn) { hot.push({ x, y, w, h, fn }); }
const goto = (m) => { mode = m; T = 0; };

// ---------------------------------------------------------------- input (single player)
const held = [{}];
const buf = [{}];
const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'block', ArrowDown: 'block',
  KeyF: 'punch', KeyJ: 'punch', KeyZ: 'punch', Space: 'punch',
  KeyG: 'spin', KeyK: 'spin', KeyX: 'spin',
  KeyH: 'special', KeyL: 'special', KeyC: 'special',
  KeyR: 'fart', KeyI: 'fart', KeyV: 'fart'
};
const ATKS = ['punch', 'spin', 'special', 'fart'];
function setAct(a, down) { held[0][a] = down; if (down && ATKS.includes(a)) buf[0][a] = 7; }
let menuSel = 0;
const MENU = ['1 PLAYER', 'HOW TO PLAY'];
const LS = { sel: 0 };
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'PageDown', 'PageUp'].includes(e.code)) e.preventDefault();
  SND.init();
  if (e.repeat && mode !== 'bouquet') return;
  if (e.code === 'KeyM') { SND.toggle(); return; }
  if (mode === 'fight') {
    if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); return; }
    if (paused) { if (e.code === 'KeyQ') { paused = false; quitToTitle(); } return; }
    const a = KEYMAP[e.code]; if (a) setAct(a, true);
    return;
  }
  menuKey(e.code);
});
window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) setAct(a, false); });
window.addEventListener('blur', () => { held[0] = {}; if (mode === 'fight' && !paused) togglePause(); });

function menuKey(code) {
  const ok = ['Enter', 'Space', 'KeyJ', 'KeyF', 'KeyZ'].includes(code);
  if (mode === 'press') { if (assetsDone) startTitle(); return; }
  if (mode === 'title') {
    if (code === 'ArrowUp' || code === 'KeyW') { menuSel = (menuSel + MENU.length - 1) % MENU.length; SND.move(); }
    else if (code === 'ArrowDown' || code === 'KeyS') { menuSel = (menuSel + 1) % MENU.length; SND.move(); }
    else if (ok) chooseMenu(menuSel);
  } else if (mode === 'howto') { SND.back(); goto('title'); }
  else if (mode === 'lose') {
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) { LS.sel ^= 1; SND.move(); }
    else if (ok) loseChoose(LS.sel);
  } else if (mode === 'bouquet') {
    const sc = $('scroll'), map = { ArrowDown: 70, ArrowUp: -70, PageDown: 300, PageUp: -300, Space: 300 };
    if (map[code] != null) sc.scrollBy({ top: map[code], behavior: 'smooth' });
    else if (code === 'Home') sc.scrollTo({ top: 0, behavior: 'smooth' });
    else if (code === 'End') sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
  }
}
function chooseMenu(i) { SND.select(); if (i === 0) startMatch(); else goto('howto'); }
function loseChoose(i) { SND.select(); if (i === 0) startMatch(); else startTitle(); }
function quitToTitle() { SND.back(); startTitle(); }
function startTitle() { hideCard(); goto('title'); SND.music('menu'); }

function toLogical(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
cv.addEventListener('pointerdown', e => {
  SND.init();
  const [x, y] = toLogical(e);
  for (let i = hot.length - 1; i >= 0; i--) { const h = hot[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.fn(); return; } }
  if (mode === 'press' || mode === 'howto') menuKey('Enter');
});
cv.addEventListener('pointermove', e => {
  if (mode !== 'title') return;
  const [x, y] = toLogical(e);
  for (const h of hot) if (h.hover != null && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h && menuSel !== h.hover) { menuSel = h.hover; SND.move(); }
});
const touchEl = $('touch');
let isTouch = false;
function enableTouch() { if (isTouch) return; isTouch = true; touchEl.hidden = false; }
window.addEventListener('touchstart', enableTouch, { passive: true });
touchEl.querySelectorAll('.b[data-k]').forEach(b => {
  const k = b.dataset.k;
  const dn = e => { e.preventDefault(); b.classList.add('on'); setAct(k, true); };
  const up = e => { e.preventDefault(); b.classList.remove('on'); setAct(k, false); };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
});
$('tpause').addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'fight') togglePause(); });
function updateTouchVisibility() { touchEl.style.display = (isTouch && mode === 'fight') ? '' : 'none'; }

// ---------------------------------------------------------------- fighters
const ATK = {
  punch: { total: 22, a0: 6, a1: 10, dmg: 6, hs: 16, kb: 3.5, r0: 14, r1: 104, h0: 20, h1: 130, meter: 7, big: false },
  spin: { total: 38, a0: 9, a1: 25, dmg: 10, hs: 22, kb: 8, r0: -8, r1: 112, h0: 10, h1: 135, meter: 9, big: true, lunge: 3.8 },
  special: { total: 36, spawn: 15, dmg: 15, hs: 28, kb: 11, meter: 0, big: true },
  fart: { total: 64, spawn: 18, dmg: 13, hs: 32, kb: 6, meter: 0, big: true, cost: 35 }
};
const BODY = 36;
const mkF = (side) => ({ side, x: 0, h: 0, vx: 0, vy: 0, facing: 1, hp: 100, shown: 100, meter: 0, state: 'idle', t: 0, hit: false, hs: 0, angry: false, pend: false, combo: 0, flash: 0, tint: side ? 'p2' : 'p1', ai: { t: 0, plan: 'wait', cd: 30 } });
let F = [mkF(0), mkF(1)];
let G = null;
const names = () => [CFG.p1Name, CFG.p2Name];
let parts = [], projs = [];
let shake = 0, hitstop = 0, slow = 1;

function setState(f, s) { f.state = s; f.t = 0; f.hit = false; }
function resetFighters() {
  F[0] = Object.assign(mkF(0), { x: 300, facing: 1 });
  F[1] = Object.assign(mkF(1), { x: 660, facing: -1 });
  parts = []; projs = []; shake = 0; hitstop = 0; slow = 1;
  held[0] = {}; buf[0] = {};
}
function startMatch() {
  hideCard(); SND.finaleStop();
  G = { round: 1, wins: [0, 0], phase: 'intro', pt: 0, timer: 60, tf: 0, winner: -1 };
  resetFighters();
  goto('fight'); SND.music('menu'); SND.crowd(1.6);
}
function startRound() { resetFighters(); G.phase = 'banner'; G.pt = 0; G.timer = 60; G.tf = 0; G.winner = -1; }
function spawnParts(type, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) parts.push({ type, x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-1, 1) * (o.sp || 3), vy: rnd(-1.2, 0.4) * (o.sp || 3) - (o.up || 0), life: o.life || 26, t: 0, r: o.r || rnd(6, 11), rot: rnd(0, 6), g: o.g || 0, fill: o.fill });
}
function say(s, x, y, col = '#fff') { parts.push({ type: 'text', s, x, y, vx: 0, vy: -0.8, life: 46, t: 0, col }); }

function damage(att, def, a) {
  let d = a.dmg * (att.angry ? 1.35 : 1);
  const cx = def.x - att.facing * 10, cy = GROUND - def.h - 80;
  if (def.state === 'block' && def.h === 0) {
    d *= 0.12; def.hp = Math.max(1, def.hp - d);
    def.vx = att.facing * a.kb * 0.55; def.flash = 6; hitstop = 4;
    att.meter = Math.min(100, att.meter + 2); def.meter = Math.min(100, def.meter + 3);
    SND.block(); spawnParts('star', cx, cy, 3, { fill: '#fff', sp: 3, life: 16, r: 7 }); say('BLOCK', def.x, cy - 40, '#cfe3ff');
    return;
  }
  att.combo = def.state === 'hurt' ? att.combo + 1 : 1;
  d *= Math.max(0.55, 1 - 0.14 * (att.combo - 1));
  def.hp -= d;
  setState(def, 'hurt'); def.hs = a.hs; def.vx = att.facing * a.kb; def.flash = 5;
  if (def.h > 0) def.vy = Math.max(def.vy, 4);
  att.meter = Math.min(100, att.meter + a.meter); def.meter = Math.min(100, def.meter + Math.max(6, a.meter * 1.3));
  hitstop = a.big ? 8 : 5; shake = a.big ? 9 : 5;
  SND.hit(a.big);
  spawnParts('star', cx, cy, a.big ? 7 : 4, { sp: a.big ? 5 : 4, life: 24 });
  spawnParts('puff', cx, cy, 2, { sp: 1.5, life: 18, r: 14 });
  if (att.combo >= 2) say(att.combo + ' HITS', att.x, cy - 70, COL.star);
  if (def.hp <= 0) { def.hp = 0; koSequence(att, def); return; }
  if (!def.angry && !def.pend && def.hp <= 25) def.pend = true;
}
function koSequence(att, def) {
  setState(def, 'ko'); def.vx = att.facing * 8; def.vy = 10; def.h = Math.max(def.h, 1);
  G.phase = 'ko'; G.pt = 0; G.winner = att.side; slow = 0.3; hitstop = 14; shake = 16;
  SND.ko(); projs = [];
}

function fighterStep(f, o, inp) {
  f.t++;
  if (f.flash > 0) f.flash--;
  const air = f.h > 0, B = buf[f.side] || {};
  const speed = 3.3 * (f.angry ? 1.15 : 1);
  if ((f.state === 'idle' || f.state === 'walk' || f.state === 'block' || f.state === 'jump') && !air) f.facing = o.x >= f.x ? 1 : -1;
  const startAtk = (n) => { setState(f, n); f.vx = 0; if (n === 'punch' || n === 'spin') SND.whoosh(); };
  switch (f.state) {
    case 'idle': case 'walk': case 'block': case 'jump':
      if (!air) {
        if (inp.block) { if (f.state !== 'block') setState(f, 'block'); f.vx = 0; }
        else {
          if (f.state === 'block') setState(f, 'idle');
          if (B.punch > 0 || inp.punch) { B.punch = 0; startAtk('punch'); }
          else if (B.spin > 0 || inp.spin) { B.spin = 0; startAtk('spin'); }
          else if ((B.special > 0 || inp.special) && f.meter >= 50) { B.special = 0; f.meter -= 50; startAtk('special'); SND.special(); }
          else if ((B.fart > 0 || inp.fart) && f.meter >= ATK.fart.cost) { B.fart = 0; f.meter -= ATK.fart.cost; startAtk('fart'); }
          else if (inp.up) { f.vy = 13.2; f.h = 0.01; setState(f, 'jump'); f.vx = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * speed; SND.jump(); }
          else {
            const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
            f.vx = d * speed; const ns = d ? 'walk' : 'idle';
            if (f.state !== ns) { f.state = ns; f.t = 0; }
          }
        }
      } else if (B.punch > 0) { B.punch = 0; startAtk('punch'); }
      break;
    case 'punch': case 'spin': {
      const a = ATK[f.state];
      if (f.state === 'spin' && f.t >= a.a0 && f.t <= a.a1) f.vx = f.facing * a.lunge; else if (f.state === 'punch') f.vx = f.t < a.a1 ? f.facing * 1.1 : 0; else f.vx *= 0.8;
      if (f.t >= a.total) setState(f, 'idle');
      break;
    }
    case 'special': {
      const a = ATK.special; f.vx = 0;
      if (f.t === a.spawn) { projs.push({ kind: 'heart', x: f.x + f.facing * 70, h: 62, dir: f.facing, owner: f.side, t: 0 }); SND.special(); }
      if (f.t >= a.total) setState(f, 'idle');
      break;
    }
    case 'fart': {
      const a = ATK.fart; f.vx = 0;
      if (f.t === 1) say('FART POWER', f.x, GROUND - 190, COL.butter);
      if (f.t === a.spawn) {
        projs.push({ kind: 'fart', x: f.x + f.facing * 84, h: 52, dir: f.facing, owner: f.side, t: 0 });
        SND.fart(); shake = 5; spawnParts('puff', f.x + f.facing * 80, GROUND - 56, 4, { sp: 3, life: 22, r: 12 });
      }
      if (f.t >= a.total) setState(f, 'idle');
      break;
    }
    case 'hurt':
      f.hs--; f.vx *= 0.86;
      if (f.hs <= 0 && f.h === 0) { f.combo = 0; if (f.pend) { f.pend = false; setState(f, 'rage'); SND.angry(); } else setState(f, 'idle'); }
      break;
    case 'rage':
      f.vx = 0; if (f.t === 1) say('ANGRY', f.x, GROUND - 230, COL.red);
      if (f.t >= 46) { f.angry = true; setState(f, 'idle'); }
      break;
    case 'ko': f.vx *= 0.985; break;
    case 'win': f.vx = 0; break;
  }
  f.x += f.vx;
  if (f.h > 0 || f.vy > 0) {
    f.h += f.vy; f.vy -= 0.68;
    if (f.h <= 0) {
      f.h = 0; f.vy = 0;
      if (f.state === 'jump') { setState(f, 'idle'); SND.land(); spawnParts('puff', f.x, GROUND, 3, { sp: 2, life: 14, r: 9 }); }
      else if (f.state === 'ko' && f.t > 3) { f.vx *= 0.5; shake = 10; SND.thud(); spawnParts('puff', f.x, GROUND, 6, { sp: 4, life: 20, r: 12 }); }
    }
  }
  f.x = Math.max(70, Math.min(890, f.x));
}
function tryMelee(f, o) {
  if (f.state !== 'punch' && f.state !== 'spin') return;
  const a = ATK[f.state];
  if (f.hit || f.t < a.a0 || f.t > a.a1) return;
  const x0 = f.facing > 0 ? f.x + a.r0 : f.x - a.r1, x1 = f.facing > 0 ? f.x + a.r1 : f.x - a.r0;
  const hy0 = f.h + a.h0, hy1 = f.h + a.h1;
  if (o.state === 'ko' || o.state === 'rage') return;
  if (x1 > o.x - BODY && x0 < o.x + BODY && hy1 > o.h && hy0 < o.h + 130) { f.hit = true; damage(f, o, a); }
}
function projStep() {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i]; p.t++;
    const o = F[1 - p.owner];
    const live = o.state !== 'ko' && o.state !== 'rage';
    if (p.kind === 'fart') {
      p.x += p.dir * 3.6;
      const rad = (52 + Math.min(p.t, 60) * 1.1) / 2;
      if (p.t % 5 === 0) spawnParts('puff', p.x - p.dir * 24, GROUND - p.h + rnd(-12, 12), 1, { sp: 0.6, life: 16, r: 6 });
      if (live && Math.abs(p.x - o.x) < BODY + rad * 0.75 && p.h > o.h - 30 && p.h < o.h + 170) {
        SND.heartPop(); spawnParts('puff', p.x, GROUND - p.h, 7, { sp: 4, life: 24, r: 11 }); say('STINKY', o.x, GROUND - o.h - 180, COL.butter);
        damage(F[p.owner], o, ATK.fart); projs.splice(i, 1); continue;
      }
      if (p.t > 85 || p.x < -60 || p.x > W + 60) projs.splice(i, 1);
      continue;
    }
    p.x += p.dir * 7.5;
    if (p.t % 3 === 0) spawnParts('heart', p.x - p.dir * 20, GROUND - p.h, 1, { sp: 0.6, life: 18, r: 3 });
    if (live && Math.abs(p.x - o.x) < BODY + 22 && p.h > o.h - 10 && p.h < o.h + 135) {
      SND.heartPop(); spawnParts('heart', p.x, GROUND - p.h, 9, { sp: 5, life: 30, r: 5 });
      damage(F[p.owner], o, ATK.special); projs.splice(i, 1); continue;
    }
    if (p.x < -40 || p.x > W + 40) projs.splice(i, 1);
  }
}

// ---------------------------------------------------------------- CPU
function aiInput(f, o) {
  const ai = f.ai, inp = {};
  const dx = o.x - f.x, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
  if (!['idle', 'walk', 'block', 'jump'].includes(f.state)) return inp;
  ai.t--; if (ai.cd > 0) ai.cd--;
  if (ai.t <= 0) {
    ai.t = Math.round(rnd(10, 22));
    const oAtk = o.state === 'punch' || o.state === 'spin';
    const r = Math.random();
    if (oAtk && dist < 160 && r < 0.4) { ai.plan = 'block'; ai.t = 24; }
    else if (ai.cd > 0) ai.plan = r < 0.5 ? 'wait' : (dist < 140 ? 'retreat' : 'approach');
    else if (dist > 200) ai.plan = f.meter >= 50 && r < 0.4 ? 'special' : (f.meter >= 35 && r < 0.55 ? 'fart' : (r < 0.62 ? 'jump' : 'approach'));
    else if (dist > 125) ai.plan = r < 0.3 ? 'punch' : r < 0.38 ? 'spin' : r < 0.7 ? 'approach' : 'wait';
    else ai.plan = r < 0.32 ? 'punch' : r < 0.42 ? 'spin' : r < 0.58 ? 'retreat' : r < 0.7 ? 'block' : 'wait';
  }
  switch (ai.plan) {
    case 'approach': if (dist > 110) { dir > 0 ? inp.right = 1 : inp.left = 1; } break;
    case 'retreat': dir > 0 ? inp.left = 1 : inp.right = 1; break;
    case 'block': inp.block = 1; break;
    case 'jump': inp.up = 1; ai.plan = 'wait'; break;
    case 'punch': if (dist < 120) { inp.punch = 1; ai.cd = Math.round(rnd(20, 44)); } ai.plan = 'wait'; break;
    case 'spin': if (dist < 130) { inp.spin = 1; ai.cd = Math.round(rnd(30, 56)); } ai.plan = 'wait'; break;
    case 'special': inp.special = 1; ai.cd = 60; ai.plan = 'wait'; break;
    case 'fart': inp.fart = 1; ai.cd = 70; ai.plan = 'wait'; break;
  }
  return inp;
}
function humanInput() { const h = held[0]; return { left: h.left, right: h.right, up: h.up, block: h.block, punch: false, spin: false, special: false, fart: false }; }

// ---------------------------------------------------------------- fight update
function fightTick() {
  G.pt++;
  const [a, b] = F;
  if (G.phase === 'intro') { if (G.pt > 170) { G.phase = 'banner'; G.pt = 0; } return; }
  if (G.phase === 'banner') {
    if (G.pt === 1) SND.crowd(1.2);
    if (G.pt === 90) SND.bell();
    if (G.pt > 130) { G.phase = 'fight'; G.pt = 0; }
    return;
  }
  if (G.phase === 'fight' || G.phase === 'ko') {
    if (hitstop > 0) hitstop--;
    else {
      const fighting = G.phase === 'fight';
      fighterStep(a, b, fighting ? humanInput() : {}); fighterStep(b, a, fighting ? aiInput(b, a) : {});
      if (fighting) { tryMelee(a, b); tryMelee(b, a); }
      projStep();
      const dx = b.x - a.x, ov = BODY * 2 - Math.abs(dx);
      if (ov > 0 && a.h < 60 && b.h < 60 && a.state !== 'ko' && b.state !== 'ko') {
        const s = dx >= 0 ? 1 : -1; a.x -= s * ov / 2; b.x += s * ov / 2;
        a.x = Math.max(70, Math.min(890, a.x)); b.x = Math.max(70, Math.min(890, b.x));
      }
      if (fighting) { G.tf++; if (G.tf >= 60) { G.tf = 0; G.timer--; if (G.timer <= 0) timeUp(); } }
      for (const k of ATKS) if (buf[0][k] > 0) buf[0][k]--;
    }
    if (G.phase === 'ko') {
      if (G.pt > 90) slow = Math.min(1, slow + 0.02);
      if (G.pt > 170) roundOver();
    }
    for (const f of F) f.shown = Math.max(f.hp, f.shown - 0.35);
  }
  if (G.phase === 'roundend') {
    for (const f of F) f.shown = Math.max(f.hp, f.shown - 0.35);
    fighterStep(F[0], F[1], {}); fighterStep(F[1], F[0], {});
    projStep();
    if (G.pt === 40 && G.champ) { SND.thud(); shake = 10; spawnParts('star', 480, 240, 10, { sp: 6, life: 30 }); }
    if (G.pt > (G.champ ? 290 : 190)) nextRound();
  }
}
function timeUp() { G.phase = 'roundend'; G.pt = 0; G.timeout = true; G.winner = F[0].hp >= F[1].hp ? 0 : 1; SND.bell(); setWinPose(); }
function roundOver() { G.phase = 'roundend'; G.pt = 0; G.timeout = false; slow = 1; setWinPose(); }
function setWinPose() {
  G.wins[G.winner]++;
  G.champ = G.wins[G.winner] >= 2 && G.winner === 0;
  const w = F[G.winner]; if (w.state !== 'ko') { setState(w, 'win'); w.vx = 0; }
  SND.crowd(1.6);
}
function nextRound() {
  if (G.wins[0] >= 2) { rec[0]++; saveRec(); startBouquet(); return; }
  if (G.wins[1] >= 2) { rec[1]++; saveRec(); LS.sel = 0; goto('lose'); return; }
  G.round++; startRound();
}

// ---------------------------------------------------------------- draw fight
function spriteFor(f) {
  const t = f.t;
  switch (f.state) {
    case 'idle': return ['idle', loopIdx('idle', t), 0];
    case 'walk': return ['walk', loopIdx('walk', t), -1];
    case 'jump': return ['idle', 0, 0];
    case 'block': return ['block', Math.min(ANIMS.block.n - 1, Math.floor(t / 4)), 0];
    case 'hurt': return ['hurt', loopIdx('hurt', t), 0];
    case 'punch': return ['punch', Math.min(ANIMS.punch.n - 1, Math.floor(t / ATK.punch.total * ANIMS.punch.n)), 1];
    case 'spin': return ['spin', Math.min(ANIMS.spin.n - 1, Math.floor(t / ATK.spin.total * ANIMS.spin.n)), 0];
    case 'special': return ['special', Math.min(ANIMS.special.n - 1, Math.floor(t / ATK.special.total * ANIMS.special.n)), 1];
    case 'rage': return ['rage', Math.min(ANIMS.rage.n - 1, Math.floor(t / 4)), 0];
    case 'win': return ['win', loopIdx('win', t), 0];
  }
  return ['idle', 0, 0];
}
const SC = 0.86;
function drawFighter(f) {
  const x = f.x, y = GROUND - f.h;
  const sh = Math.max(0.35, 1 - f.h / 260);
  ctx.fillStyle = 'rgba(8,24,60,0.38)'; ctx.beginPath(); ctx.ellipse(x, GROUND + 2, 52 * sh, 11 * sh, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = f.side ? '#6fa8ff' : '#ff6b72'; ctx.beginPath(); ctx.ellipse(x, GROUND + 2, 58 * sh, 13 * sh, 0, 0, 7); ctx.stroke();
  if (f.angry && f.state !== 'ko') drawAnim('aura', f.tint, loopIdx('aura', G ? G.pt + f.t : f.t), x, y + 8, SC, false, 0.95);
  if (f.state === 'ko') {
    const dir = f.facing > 0 ? -1 : 1;
    const ang = f.h > 0 ? dir * f.t * 0.22 : dir * 1.5;
    const cy = f.h > 0 ? y - 70 : GROUND - 36;
    ctx.save(); ctx.translate(x, cy); ctx.rotate(ang);
    drawAnim('idle', f.tint, 0, 0, ANIMS.idle.fh * SC / 2, SC, false); ctx.restore();
    if (f.h === 0) for (let i = 0; i < 3; i++) { const a = f.t * 0.08 + i * 2.1; star(x + Math.cos(a) * 54, GROUND - 120 + Math.sin(a) * 12, 8, a); }
    return;
  }
  if (f.state === 'fart') {
    const k = IMG.fartDog, w = 208, h = w * k.height / k.width;
    const pop = f.t < 10 ? 1 + Math.sin(f.t / 10 * Math.PI) * 0.1 : 1;
    const wob = f.t > ATK.fart.spawn && f.t < ATK.fart.spawn + 14 ? Math.sin(f.t * 2.2) * 3 : 0;
    ctx.save(); ctx.translate(x + wob, y + 2); if (f.facing < 0) ctx.scale(-1, 1); ctx.scale(pop, pop);
    ctx.drawImage(f.side ? IMG.fartDog2 : k, -w * 0.45, -h, w, h); ctx.restore();
    return;
  }
  const [name, idx, nat] = spriteFor(f);
  const flip = nat === -1 ? f.facing > 0 : f.facing < 0;
  const sy = f.state === 'jump' ? 1 + Math.min(0.12, Math.abs(f.vy) * 0.01) : 1;
  drawAnim(name, f.tint, idx, x, y + 2, SC, flip, 1, sy);
  if (f.flash > 0 && f.state === 'hurt') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawAnim(name, f.tint, idx, x, y + 2, SC, flip, 0.5); ctx.restore();
  }
}
function drawProj(p) {
  if (p.kind === 'fart') {
    const k = Math.min(p.t, 60), s = 52 + k * 1.1, h = s * IMG.puff.height / IMG.puff.width;
    const a = p.t > 60 ? Math.max(0, (85 - p.t) / 25) : 1;
    ctx.save(); ctx.translate(p.x, GROUND - p.h + Math.sin(p.t * 0.25) * 4); if (p.dir < 0) ctx.scale(-1, 1);
    ctx.rotate(Math.sin(p.t * 0.2) * 0.12); ctx.globalAlpha = a;
    ctx.drawImage(IMG.puff, -s / 2, -h / 2, s, h); ctx.restore();
    return;
  }
  const s = 54 + Math.sin(p.t * 0.4) * 5, h = s * IMG.heart.height / IMG.heart.width;
  ctx.save(); ctx.translate(p.x, GROUND - p.h); ctx.rotate(Math.sin(p.t * 0.3) * 0.15);
  ctx.drawImage(IMG.heart, -s / 2, -h / 2, s, h); ctx.restore();
}
function drawParts() {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t++; if (p.t > p.life) { parts.splice(i, 1); continue; }
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.95;
    const k = 1 - p.t / p.life;
    if (p.type === 'star') star(p.x, p.y, p.r * (0.4 + k), p.rot + p.t * 0.2, p.fill || COL.star, p.fill ? '#9ab' : COL.starEdge);
    else if (p.type === 'puff') {
      ctx.globalAlpha = k; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - k * 0.6), 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (p.type === 'heart') { p.vy -= 0.05; pxHeart(p.x, p.y, Math.max(1, p.r * k * 0.8), COL.coral); }
    else if (p.type === 'text') { ctx.globalAlpha = Math.min(1, k * 2); txt(p.s, p.x, p.y, 14, p.col, 'center'); ctx.globalAlpha = 1; }
  }
}
function hud() {
  const nm = names();
  const bw = 360, bh = 26, by = 18;
  for (const s of [0, 1]) {
    const f = F[s], x = s === 0 ? 40 : 560;
    ctx.fillStyle = '#000'; ctx.fillRect(x - 6, by - 6, bw + 12, bh + 12);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, by - 3, bw + 6, bh + 6);
    ctx.fillStyle = '#3a1520'; ctx.fillRect(x, by, bw, bh);
    const lw = bw * f.shown / 100, hw = bw * f.hp / 100;
    ctx.fillStyle = COL.red;
    if (s === 0) ctx.fillRect(x + bw - lw, by, lw, bh); else ctx.fillRect(x, by, lw, bh);
    const low = f.hp <= 25 && Math.floor(T / 8) % 2 === 0;
    ctx.fillStyle = low ? '#fff' : COL.star;
    if (s === 0) ctx.fillRect(x + bw - hw, by, hw, bh); else ctx.fillRect(x, by, hw, bh);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; if (s === 0) ctx.fillRect(x + bw - hw, by, hw, 5); else ctx.fillRect(x, by, hw, 5);
    const nx = s === 0 ? x : x + bw;
    ctx.fillStyle = s ? '#4f8de0' : '#e0454f'; ctx.fillRect(s === 0 ? nx : nx - 14, by + bh + 14, 14, 14);
    txt(nm[s], s === 0 ? nx + 24 : nx - 24, by + bh + 14, 14, '#fff', s === 0 ? 'left' : 'right');
    if (f.angry) txt('ANGRY', s === 0 ? nx + 24 + tw(nm[s], 14) + 14 : nx - 24 - tw(nm[s], 14) - 14, by + bh + 14, 14, COL.red, s === 0 ? 'left' : 'right', '#fff', 2);
    const my = by + bh + 44, mw = 200, mx = s === 0 ? x : x + bw - mw;
    ctx.fillStyle = '#000'; ctx.fillRect(mx - 3, my - 3, mw + 6, 16);
    ctx.fillStyle = '#41203a'; ctx.fillRect(mx, my, mw, 10);
    ctx.fillStyle = f.meter >= 50 ? (Math.floor(T / 6) % 2 ? '#fff' : COL.coral) : (f.meter >= 35 ? COL.butter : COL.pink); ctx.fillRect(mx, my, mw * f.meter / 100, 10);
    ctx.fillStyle = '#000'; ctx.fillRect(mx + mw * 0.35 - 1, my, 2, 10); ctx.fillRect(mx + mw / 2 - 1, my, 3, 10);
    for (let i = 0; i < 2; i++) {
      const px = s === 0 ? x + bw - 22 - i * 26 : x + 22 + i * 26 - 8;
      pxHeart(s === 0 ? px - 4 : px, by + bh + 12, 3, i < G.wins[s] ? COL.coral : '#444');
    }
  }
  ctx.fillStyle = '#000'; ctx.fillRect(420, 10, 120, 62);
  ctx.fillStyle = '#fff'; ctx.fillRect(423, 13, 114, 56); ctx.fillStyle = '#000'; ctx.fillRect(426, 16, 108, 50);
  txt(String(Math.max(0, G.timer)).padStart(2, '0'), 480, 26, 28, G.timer <= 10 ? COL.red : '#fff', 'center', null);
  txt('ROUND ' + G.round, 480, 76, 10, '#fff', 'center');
}
function banner(s, size, y, col = '#fff') {
  const k = Math.min(1, G.pt / 8);
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
  txt(s, 0, -size / 2, size, col, 'center', '#000', Math.round(size / 8) + 1);
  ctx.restore();
}
function drawFight() {
  const sx = shake > 0 ? rnd(-shake, shake) * 0.6 : 0, sy = shake > 0 ? rnd(-shake, shake) * 0.4 : 0;
  if (shake > 0) shake = Math.max(0, shake - 0.8);
  ctx.save(); ctx.translate(sx, sy);
  bg(0); crowdFlash();
  if (G.phase === 'intro') { drawIntro(); ctx.restore(); return; }
  const order = F[0].h > F[1].h || F[0].state === 'spin' ? [1, 0] : [0, 1];
  if (F[0].state === 'ko') order.reverse();
  for (const i of order) drawFighter(F[i]);
  for (const p of projs) drawProj(p);
  drawParts();
  ctx.restore();
  hud();
  if (G.phase === 'banner') { if (G.pt < 90) banner('ROUND ' + G.round, 64, 250); else banner('FIGHT', 96, 250, COL.star); }
  if (G.phase === 'ko') {
    const k = Math.min(1, G.pt / 6);
    ctx.save(); ctx.translate(W / 2, 220); ctx.scale(0.5 + k * 0.7, 0.5 + k * 0.7);
    txt('K.O.', 0, -56, 112, '#fff', 'center', COL.red, 12); ctx.restore();
  }
  if (G.phase === 'roundend') {
    if (G.champ) {
      txt(names()[0], W / 2, 84, 32, '#fff', 'center'); txt('NEW CHAMPION', W / 2, 130, 16, COL.star, 'center');
      if (G.pt >= 0) {
        const tt = G.pt, by = tt < 40 ? -140 + easeOut(tt / 40) * 400 : 260 - (tt < 54 ? Math.sin((tt - 40) / 14 * Math.PI) * 18 : 0);
        const bw = 330, bh = bw * IMG.belt.height / IMG.belt.width;
        ctx.drawImage(IMG.belt, W / 2 - bw / 2, by - bh / 2 - 20, bw, bh);
      }
    } else if (G.timeout && G.pt < 70) banner('TIME', 72, 230);
    else { txt(names()[G.winner], W / 2, 190, 32, '#fff', 'center'); txt('WINS THE ROUND', W / 2, 238, 16, COL.star, 'center'); }
  }
  if (G.phase === 'fight' && G.pt < 70) {
    txt(names()[0], F[0].x, GROUND - 235, 12, '#fff', 'center', '#e0454f', 3);
    txt(names()[1], F[1].x, GROUND - 235, 12, '#fff', 'center', '#4f8de0', 3);
  }
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, 0, W, H);
    txt('PAUSED', W / 2, 200, 48, '#fff', 'center');
    txt('ESC  RESUME', W / 2, 290, 16, '#fff', 'center'); txt('Q  QUIT', W / 2, 326, 16, '#fff', 'center');
    hit(W / 2 - 140, 280, 280, 36, togglePause); hit(W / 2 - 100, 320, 200, 36, () => { paused = false; quitToTitle(); });
  }
}
function drawIntro() {
  ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 0, W, H);
  const k = Math.min(1, G.pt / 20), e = 1 - Math.pow(1 - k, 3);
  ctx.fillStyle = '#c8232c'; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(470 * e, 150); ctx.lineTo(410 * e, 390); ctx.lineTo(0, 390); ctx.fill();
  ctx.fillStyle = '#2f5f9e'; ctx.beginPath(); ctx.moveTo(W, 150); ctx.lineTo(W - 470 * e, 150); ctx.lineTo(W - 410 * e, 390); ctx.lineTo(W, 390); ctx.fill();
  const bx = (1 - e) * -400;
  drawAnim('idle', 'p1', loopIdx('idle', G.pt), 210 + bx, 430, 1.5, false);
  drawAnim('idle', 'p2', loopIdx('idle', G.pt + 9), 750 - bx, 430, 1.5, true);
  const n = names();
  txt(n[0], 40 + bx, 400, 24, '#fff', 'left'); txt('RED CORNER', 40 + bx, 440, 10, '#fff', 'left');
  txt(n[1], 920 - bx, 400, 24, '#fff', 'right'); txt('BLUE CORNER', 920 - bx, 440, 10, '#fff', 'right');
  const pulse = 1 + Math.sin(G.pt * 0.3) * 0.04;
  ctx.save(); ctx.translate(W / 2, 270); ctx.scale(pulse, pulse); txt('VS', 0, -56, 112, COL.star, 'center', '#000', 10); ctx.restore();
  txt('ANNIVERSARY FIGHT NIGHT', W / 2, 60, 20, '#fff', 'center');
  txt('BEST OF 3 ROUNDS', W / 2, 96, 12, COL.pink, 'center');
}

// ---------------------------------------------------------------- boot / title / howto / lose
function drawBoot() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const p = totalAssets ? loadedCount / totalAssets : 0;
  const bx = 200, bw = 560, by = 330;
  if (IMG.bun && IMG.bun.width) {
    const w = 110, h = w * IMG.bun.height / IMG.bun.width, x = bx + bw * p;
    ctx.drawImage(IMG.bun, x - w / 2, by - 16 - h + Math.abs(Math.sin(T * 0.25)) * -10, w, h);
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(bx - 8, by - 8, bw + 16, 40);
  ctx.fillStyle = '#000'; ctx.fillRect(bx - 4, by - 4, bw + 8, 32);
  const segs = 28, on = Math.floor(segs * p);
  for (let i = 0; i < segs; i++) { ctx.fillStyle = i < on ? COL.coral : '#222'; ctx.fillRect(bx + i * 20, by, 16, 24); }
  txt('LOADING', W / 2, 400, 16, '#fff', 'center');
}
function drawPress() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawAnim('us', 'p1', loopIdx('us', T), W / 2, 330, 1.0, false);
  txt('2 YEARS', W / 2, 90, 64, '#fff', 'center', COL.red, 6);
  if (Math.floor(T / 30) % 2 === 0) txt(isTouch ? 'TAP TO START' : 'PRESS ANY KEY', W / 2, 410, 20, '#fff', 'center');
  hit(0, 0, W, H, () => { SND.init(); if (assetsDone) startTitle(); });
}
function drawTitle() {
  bg(0.5); crowdFlash();
  txt('ANNIVERSARY FIGHT NIGHT', 56, 56, 16, COL.star, 'left');
  txt('2 YEARS', 52, 100, 72, '#fff', 'left', COL.red, 8);
  txt('US FIGHTING CHAMPIONSHIP', 56, 196, 16, '#fff', 'left');
  for (let i = 0; i < MENU.length; i++) {
    const y = 268 + i * 50, sel = menuSel === i;
    if (sel && T % 40 < 30) arrow(56, y + 2, 4, COL.star);
    txt(MENU[i], 96, y, 24, sel ? COL.star : '#fff', 'left');
    hit(90, y - 8, 330, 40, () => chooseMenu(i)); hot[hot.length - 1].hover = i;
  }
  txt(`${CFG.p1Name}  ${rec[0]} - ${rec[1]}  ${CFG.p2Name}`, 56, 466, 12, '#fff', 'left');
  txt('M  SOUND ' + (SND.muted ? 'OFF' : 'ON'), 56, 492, 10, '#cfe3ff', 'left');
  hit(50, 486, 200, 24, () => SND.toggle());
  const px = 600, py = 70, pw = 300, ph = 360;
  frameBox(px, py, pw, ph, 30);
  drawAnim('us', 'p1', loopIdx('us', T), px + pw / 2, py + 290, 0.9, false);
  txt('RED', px + 44, py + 52, 10, '#e0454f', 'left', null); txt('BLUE', px + pw - 44, py + 52, 10, '#4f8de0', 'right', null);
  txt('UNDEFEATED', px + pw / 2, py + ph - 62, 14, '#111', 'center', null);
  txt('FOR 2 YEARS', px + pw / 2, py + ph - 42, 10, '#111', 'center', null);
}
function drawHowto() {
  bg(0.6);
  frameBox(40, 30, 880, 480, 30);
  const k = '#111';
  txt('HOW TO PLAY', 90, 68, 24, k, 'left', null);
  txt('KEY', 330, 112, 10, '#e0454f', 'left', null); txt('OR', 500, 112, 10, '#4f8de0', 'left', null);
  const rows = [['MOVE', 'A  D', 'ARROW KEYS'], ['JUMP', 'W', 'UP ARROW'], ['GUARD', 'S', 'DOWN ARROW'], ['PAW HIT', 'F', 'J  Z  SPACE'], ['SPIN KICK', 'G', 'K  X'], ['LOVE SHOT', 'H', 'L  C'], ['FART POWER', 'R', 'I  V']];
  rows.forEach((r, i) => { const y = 138 + i * 32; txt(r[0], 90, y, 12, k, 'left', null); txt(r[1], 330, y, 12, k, 'left', null); txt(r[2], 500, y, 12, k, 'left', null); });
  const notes = ['LOVE SHOT COSTS 50 LOVE. FART POWER COSTS 35.', 'HITS FILL YOUR LOVE METER.', 'AT LOW HEALTH YOU GET ANGRY AND HIT HARDER.', 'BEST OF 3 ROUNDS. 60 SECONDS EACH.'];
  notes.forEach((n, i) => txt(n, 90, 376 + i * 24, 10, k, 'left', null));
  const v = IMG.versus, vw = 200, vh = vw * v.height / v.width;
  ctx.drawImage(v, 690, 96, vw, vh);
  if (Math.floor(T / 30) % 2 === 0) txt('PRESS ANY KEY', 480, 466, 12, '#111', 'center', null);
  hit(0, 0, W, H, () => { SND.back(); goto('title'); });
}
function drawLose() {
  bg(0.7); crowdFlash();
  frameBox(230, 80, 500, 360, 30);
  const lw = 130, lh = lw * IMG.love.height / IMG.love.width;
  ctx.drawImage(IMG.love, 480 - lw / 2, 118, lw, lh);
  txt(CFG.p2Name + ' WINS THIS ONE', 480, 118 + lh + 18, 16, '#111', 'center', null);
  txt('ONE MORE ROUND?', 480, 118 + lh + 48, 12, '#e8505b', 'center', null);
  ['REMATCH', 'MENU'].forEach((o, i) => {
    const x = 290 + i * 200, y = 384;
    if (LS.sel === i) arrow(x - 24, y + 1, 3, '#111');
    txt(o, x, y, 14, LS.sel === i ? COL.red : '#111', 'left', null);
    hit(x - 30, y - 10, 180, 34, () => loseChoose(i));
  });
}

// ---------------------------------------------------------------- bouquet ending
const PX = 4, LW = W / PX, LH = H / PX;
const INK = '#2b1740';
let snap = null, bq = null, lo = null, lc = null;
const dotPat = {};
function makePattern(key, size, bgc, dot, r, dots) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  x.fillStyle = bgc; x.fillRect(0, 0, size, size); x.fillStyle = dot;
  dots.forEach(([a, b]) => { x.beginPath(); x.arc(a * size, b * size, r, 0, 7); x.fill(); });
  dotPat[key] = ctx.createPattern(c, 'repeat');
}
function patterns() {
  if (dotPat.curtain) return;
  makePattern('curtain', 40, '#000', '#fff', 5, [[.25, .25], [.75, .75]]);
  makePattern('cream', 48, '#f1e9fc', '#ddcdf4', 6, [[.25, .25], [.75, .75]]);
  lo = document.createElement('canvas'); lo.width = LW; lo.height = LH; lc = lo.getContext('2d', { willReadFrequently: true });
}
// pixel lily sprites: sheet columns by size, rows by colour variant
const LILY_X = { 40: 0, 30: 40, 22: 70 }, LILY_H = { 40: 39, 30: 29, 22: 22 };
const BQ = [
  { x: 842, y: 150, s: 40, v: 1, d: 30 }, { x: 122, y: 152, s: 40, v: 3, d: 24 },
  { x: 150, y: 332, s: 30, v: 2, d: 44 }, { x: 64, y: 262, s: 30, v: 1, d: 58 }, { x: 902, y: 246, s: 30, v: 3, d: 62 },
  { x: 814, y: 340, s: 30, v: 2, d: 50 }, { x: 480, y: 46, s: 30, v: 1, d: 4, flip: 1 },
  { x: 238, y: 72, s: 22, v: 2, d: 10 }, { x: 352, y: 38, s: 22, v: 3, d: 16, flip: 1 }, { x: 610, y: 38, s: 22, v: 2, d: 22 },
  { x: 734, y: 70, s: 22, v: 1, d: 14, flip: 1 }, { x: 62, y: 406, s: 22, v: 3, d: 70 }, { x: 896, y: 400, s: 22, v: 1, d: 76, flip: 1 }
];
const SPRIGS = [];
const O = { x: 480, y: 512 };
const cell = v => Math.round(v / PX) * PX;
function bez(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
function stemPts(hx, hy) { const p1 = [O.x + (hx - O.x) * 0.15, hy + (O.y - hy) * 0.35]; return { p1, at: t => bez([O.x, O.y], p1, [hx, hy], t) }; }
function drawStem(sp, grow, wide) {
  if (grow <= 0) return;
  const N = 90, n = Math.floor(N * grow), w = wide ? 3 : 2;
  lc.fillStyle = '#244f3a'; for (let i = 0; i <= n; i++) { const q = sp.at(i / N); lc.fillRect(cell(q[0]) - PX, cell(q[1]) - PX, PX * (w + 1), PX * (w + 1)); }
  lc.fillStyle = '#4f9a6a'; for (let i = 0; i <= n; i++) { const q = sp.at(i / N); lc.fillRect(cell(q[0]), cell(q[1]), PX * w, PX * w); }
  lc.fillStyle = '#7cc592'; for (let i = 0; i <= n; i += 1) { const q = sp.at(i / N); lc.fillRect(cell(q[0]), cell(q[1]), PX, PX * w); }
}
function drawLeaf(x, y, ang, len) {
  lc.save(); lc.translate(x, y); lc.rotate(ang); lc.beginPath();
  lc.moveTo(0, 0); lc.quadraticCurveTo(len * 0.5, -len * 0.4, len, 0); lc.quadraticCurveTo(len * 0.5, len * 0.4, 0, 0);
  lc.fillStyle = '#4f9a6a'; lc.fill(); lc.lineWidth = 6; lc.strokeStyle = '#244f3a'; lc.lineJoin = 'round'; lc.stroke(); lc.restore();
}
function startBouquet() {
  patterns();
  snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0);
  bq = { petals: [], shown: false, done: BQ.map(() => false) };
  buildLetter(); hideCard();
  goto('bouquet');
  SND.finale(); SND.curtain();
}
function hideCard() { $('card').classList.remove('show'); }
function buildLetter() {
  const L = $('letter'); L.innerHTML = '';
  CFG.letter.forEach((p, i) => {
    const el = document.createElement('p'); el.textContent = p; el.style.setProperty('--d', (0.5 + i * 0.7).toFixed(2) + 's'); if (i === 0) el.className = 'hi'; L.appendChild(el);
  });
  const sg = document.createElement('p'); sg.className = 'sign'; sg.style.setProperty('--d', (0.5 + CFG.letter.length * 0.7).toFixed(2) + 's');
  let rects = '', ink = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART_PX[r][c] === '#') {
    ink += `<rect x="${c - 0.5}" y="${r - 0.5}" width="2" height="2" fill="#111"/>`; rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#b565d8"/>`;
  }
  sg.appendChild(document.createTextNode(CFG.signoff));
  const svgWrap = document.createElement('span');
  svgWrap.innerHTML = `<svg viewBox="-0.5 -0.5 8 7" width="36" height="31" shape-rendering="crispEdges">${ink}${rects}</svg>`;
  sg.appendChild(svgWrap.firstChild); L.appendChild(sg);
  const acts = document.createElement('div'); acts.className = 'acts'; acts.style.setProperty('--d', (1.2 + CFG.letter.length * 0.7).toFixed(2) + 's');
  acts.innerHTML = '<button id="again">PLAY AGAIN</button><button id="menuB">MENU</button>'; L.appendChild(acts);
  $('again').onclick = () => { SND.select(); startMatch(); };
  $('menuB').onclick = () => { SND.finaleStop(); SND.select(); startTitle(); };
  const sc = $('scroll'); sc.scrollTop = 0; $('hint').classList.remove('gone');
}
$('scroll').addEventListener('scroll', () => { if ($('scroll').scrollTop > 30) $('hint').classList.add('gone'); });

function drawCurtains() {
  let k;
  if (T < 34) k = easeOut(T / 34); else if (T < 130) k = 1; else k = 1 - easeInOut((T - 130) / 60);
  if (k <= 0.001) return;
  const w = W / 2 * k;
  ctx.fillStyle = dotPat.curtain;
  ctx.fillRect(0, 0, w, H); ctx.fillRect(W - w, 0, w, H);
  ctx.fillStyle = '#fff'; ctx.fillRect(w - 6, 0, 6, H); ctx.fillRect(W - w, 0, 6, H);
  ctx.fillStyle = '#9b5de5'; ctx.fillRect(w - 12, 0, 6, H); ctx.fillRect(W - w + 6, 0, 6, H);
  if (T > 30 && T < 150) {
    const a = T < 40 ? (T - 30) / 10 : T > 130 ? 1 - (T - 130) / 20 : 1;
    ctx.globalAlpha = clamp01(a);
    const full = 'FOR ' + CFG.p1Name, s = full.slice(0, Math.floor((T - 30) / 3));
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 330, 196, 660, 140);
    ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 326, 200, 652, 132); ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 322, 204, 644, 124);
    txt(s, W / 2, 224, 44, '#fff', 'center', '#8e4ad0', 5);
    if (T > 75) txt('HAPPY 2 YEAR ANNIVERSARY', W / 2, 288, 14, '#d9b8ff', 'center');
    ctx.globalAlpha = 1;
    if (T < 80 && T % 3 === 0 && s.length < full.length) SND.type();
  }
}
function drawBouquet() {
  const tb = T - 150;
  ctx.fillStyle = dotPat.cream; ctx.fillRect(0, 0, W, H);
  if (T < 34 && snap) ctx.drawImage(snap, 0, 0, W, H);
  if (T >= 34 || !snap) {
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, LW, LH);
    lc.imageSmoothingEnabled = false;
    lc.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
    // petals
    if (tb > 70 && T % 14 === 0 && bq.petals.length < 24) bq.petals.push({ x: rnd(0, W), y: -10, vy: rnd(0.5, 1.1), ph: rnd(0, 6), c: ['#c58af0', '#e9d5ff', '#9b5de5', '#f4a3d8'][Math.floor(rnd(0, 4))] });
    for (let i = bq.petals.length - 1; i >= 0; i--) {
      const p = bq.petals[i]; p.y += p.vy; p.x += Math.sin(p.y * 0.02 + p.ph) * 0.6;
      if (p.y > H + 10) { bq.petals.splice(i, 1); continue; }
      lc.fillStyle = INK; lc.fillRect(cell(p.x) - PX, cell(p.y) - PX, PX * 4, PX * 3); lc.fillStyle = p.c; lc.fillRect(cell(p.x), cell(p.y), PX * 2, PX);
    }
    // sprigs
    SPRIGS.forEach((s, i) => {
      const g = clamp01((tb - s.d) / 50); if (g <= 0) return;
      const hx = s.x + Math.round(Math.sin(T * 0.02 + i)) * PX, sp = stemPts(hx, s.y);
      drawStem(sp, g, false);
      if (g >= 1) [[0, 0], [-12, -10], [12, -12], [-18, 2], [18, 0], [-6, -22], [8, -24]].forEach(([a, b], j) => {
        if (tb - s.d - 50 - j * 3 < 0) return;
        lc.fillStyle = INK; lc.fillRect(cell(hx + a) - PX, cell(s.y + b) - PX, PX * 4, PX * 4); lc.fillStyle = '#f3e8ff'; lc.fillRect(cell(hx + a), cell(s.y + b), PX * 2, PX * 2);
      });
    });
    // stems + leaves
    const heads = BQ.map(f => {
      const sw = Math.round(Math.sin(T * 0.025 + f.d)) * PX, hx = f.x + sw, hy = f.y + Math.round(Math.cos(T * 0.03 + f.d)) * PX;
      return { f, hx, hy, g: clamp01((tb - f.d) / 50), p: clamp01((tb - f.d - 50) / 46), sp: stemPts(hx, hy) };
    });
    heads.forEach(h => {
      if (h.g <= 0) return; drawStem(h.sp, h.g, true);
      [0.72, 0.85].forEach((tt, j) => {
        if (h.g < tt) return; const q = h.sp.at(tt), q2 = h.sp.at(tt + 0.02);
        drawLeaf(cell(q[0]), cell(q[1]), Math.atan2(q2[1] - q[1], q2[0] - q[0]) + (j % 2 ? 0.9 : -0.9), 34 * clamp01((h.g - tt) * 6 + 0.2));
      });
    });
    // flower heads, biggest first
    heads.slice().sort((a, b) => b.f.s - a.f.s).forEach(h => {
      if (h.g < 1) return;
      const f = h.f, i = BQ.indexOf(f), fh = LILY_H[f.s], p = h.p;
      if (p <= 0) { lc.fillStyle = INK; lc.fillRect(cell(h.hx) - PX * 3, cell(h.hy) - PX * 3, PX * 6, PX * 6); lc.fillStyle = '#7b3fa0'; lc.fillRect(cell(h.hx) - PX * 2, cell(h.hy) - PX * 2, PX * 4, PX * 4); lc.fillStyle = '#c58af0'; lc.fillRect(cell(h.hx) - PX * 2, cell(h.hy) - PX * 2, PX * 2, PX * 2); return; }
      const q = Math.min(1.12, Math.round(easeBack(p) * 6) / 6);
      const dw = Math.max(2, Math.round(f.s * q / 2) * 2), dh = Math.max(2, Math.round(fh * q / 2) * 2);
      lc.save(); lc.translate(cell(h.hx), cell(h.hy)); if (f.flip) lc.scale(-1, 1);
      lc.drawImage(IMG.lily, LILY_X[f.s], f.v * 40, f.s, fh, -dw / 2 * PX, -dh / 2 * PX, dw * PX, dh * PX);
      lc.restore();
      if (p >= 1 && !bq.done[i]) { bq.done[i] = true; spawnParts('star', h.hx, h.hy, 5, { sp: 4, life: 28, fill: '#fff' }); SND.plink(i); }
    });
    // wrapping paper + bow
    const cone = [[300, 452], [660, 452], [540, 540], [420, 540]];
    lc.beginPath(); cone.forEach((q, i) => i ? lc.lineTo(q[0], q[1]) : lc.moveTo(q[0], q[1])); lc.closePath();
    lc.fillStyle = '#fff'; lc.fill();
    lc.save(); lc.clip(); lc.fillStyle = '#8e4ad0';
    for (let yy = 456, r = 0; yy < 544; yy += 16, r++) for (let xx = 296 + (r % 2) * 16; xx < 664; xx += 32) lc.fillRect(cell(xx), cell(yy), PX, PX);
    lc.restore();
    lc.lineWidth = 6; lc.strokeStyle = INK; lc.lineJoin = 'round'; lc.stroke();
    const bs = easeBack((tb - 10) / 40);
    if (bs > 0) {
      lc.save(); lc.translate(480, 478); lc.scale(bs, bs); lc.lineWidth = 6; lc.strokeStyle = INK; lc.lineJoin = 'round';
      [-1, 1].forEach(d => { lc.beginPath(); lc.moveTo(0, 0); lc.bezierCurveTo(d * 50, -34, d * 66, 10, d * 8, 12); lc.fillStyle = '#9b5de5'; lc.fill(); lc.stroke(); });
      lc.beginPath(); lc.moveTo(-6, 8); lc.lineTo(-24, 46); lc.lineTo(-10, 42); lc.lineTo(-2, 52); lc.lineTo(6, 8); lc.fillStyle = '#c58af0'; lc.fill(); lc.stroke();
      lc.beginPath(); lc.moveTo(2, 8); lc.lineTo(24, 46); lc.lineTo(10, 42); lc.lineTo(4, 52); lc.lineTo(-4, 8); lc.fillStyle = '#9b5de5'; lc.fill(); lc.stroke();
      lc.beginPath(); lc.arc(0, 4, 11, 0, 7); lc.fillStyle = '#c58af0'; lc.fill(); lc.stroke(); lc.restore();
    }
    // hard pixel edges
    lc.setTransform(1, 0, 0, 1, 0, 0);
    const id = lc.getImageData(0, 0, LW, LH), d = id.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 128 ? 0 : 255;
    lc.putImageData(id, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(lo, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
    drawParts();
    if (tb >= 80 && !bq.shown) { bq.shown = true; $('card').classList.add('show'); SND.finalePlay(); }
  }
  drawCurtains();
}

// ---------------------------------------------------------------- pause + main loop
function togglePause() { paused = !paused; SND.move(); }
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(100, now - last); last = now;
  const step = 1000 / 60;
  acc += dt * (mode === 'fight' && !paused ? slow : 1);
  let n = 0;
  while (acc >= step && n < 5) { acc -= step; n++; T++; if (mode === 'fight' && !paused) fightTick(); }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  hot.length = 0;
  if (mode === 'boot') { if (assetsDone) goto('press'); else drawBoot(); }
  switch (mode) {
    case 'press': drawPress(); break;
    case 'title': drawTitle(); break;
    case 'howto': drawHowto(); break;
    case 'fight': drawFight(); break;
    case 'lose': drawLose(); break;
    case 'bouquet': drawBouquet(); break;
  }
  updateTouchVisibility();
}
loadAll();
requestAnimationFrame(frame);
window.__dbg = { get mode() { return mode; }, F: () => F, G: () => G, startMatch, startBouquet, held, buf, goto, get T() { return T; } };
})();
