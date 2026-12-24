// 小遊戲引擎：開場（標誌塗鴉）→ 遊玩 → 結算（星星飛到標誌的貓手上）。每款遊戲是 games/<id>.js 匯出的一個物件。
import * as K from './kit.js';
import { sfx, note, muted, setMuted } from './sound.js';
const { W, H, cl, lerp, out, back, sin, fill, rr, text, star, TAU } = K;
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const best = (id) => +(localStorage.getItem('meow.' + id) || 0);
const save = (id, n) => { try { if (n > best(id)) localStorage.setItem('meow.' + id, n); } catch { /* 無痕模式存不了就算了 */ } };

export async function mount(host, def, { base = './', next = null, onStart = () => {}, test = false } = {}) {
  const cv = h('canvas'), x = cv.getContext('2d'); cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', `小遊戲：${def.title}。${def.how}`);
  const ui = h('div', 'gui'), bar = h('div', 'gbar'), mute = h('button', 'gmute'); mute.type = 'button';
  const icon = () => { mute.innerHTML = muted() ? '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 5V4L8 9zM16 9l5 6M21 9l-5 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 5V4L8 9zM16 8.5q3 3.5 0 7M18.5 6q5 6 0 12"/></svg>'; mute.setAttribute('aria-label', muted() ? '開啟遊戲聲音' : '關閉遊戲聲音'); }; icon();
  mute.onclick = () => { setMuted(!muted()); icon(); }; bar.append(mute); host.append(cv, ui, bar); host.classList.add('game');
  const size = () => { const r = Math.min(2, window.devicePixelRatio || 1), w = Math.max(320, host.clientWidth); cv.width = Math.round(w * r); cv.height = Math.round((w * r * H) / W); }; size(); new ResizeObserver(size).observe(host);
  let state = 'load', t = 0, acc = 0, last = 0, seen = true, fx = [], shake = 0, won = 0, held = null, paused = false; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // g：交給遊戲用的物件
  const g = { W, H, t: 0, score: 0, left: 0, keys: {}, ptr: { x: W / 2, y: H / 2, down: false }, rnd: Math.random, sfx, note, base,
    range: (a, b) => a + (b - a) * g.rnd(), int: (a, b) => Math.floor(g.range(a, b + 1)), pick: (a) => a[Math.floor(g.rnd() * a.length)],
    shuffle: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    axis: () => (g.keys.ArrowRight || g.keys.KeyD ? 1 : 0) - (g.keys.ArrowLeft || g.keys.KeyA ? 1 : 0), axisY: () => (g.keys.ArrowDown || g.keys.KeyS ? 1 : 0) - (g.keys.ArrowUp || g.keys.KeyW ? 1 : 0),
    add: (n, px, py) => { g.score = Math.max(0, g.score + n); if (px != null) { g.pop(n > 0 ? '+' + n : String(n), px, py, n > 0 ? '#FFD45C' : '#FF8A7A'); if (n > 0) g.burst(px, py); } sfx(n > 0 ? 'star' : 'bad'); },
    pop: (s, px, py, col = '#fff', size = 62) => fx.push({ k: 'pop', s, x: px, y: py, col, size, t: 0, d: 0.9 }),
    burst: (px, py, col = '#FFC83D', n = 12) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), v = 130 + 260 * Math.random(); fx.push({ k: 'dot', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, col, r: 6 + 8 * Math.random(), t: 0, d: 0.65 }); } },
    shake: (n = 14) => { if (!calm) shake = Math.max(shake, n); },
    end: (o = {}) => { if (state === 'play') finish(o); } };
  const stars = () => (def.goals ?? [1, 2, 3]).filter((q) => g.score >= q).length;
  const lock = (on) => { cv.style.touchAction = on ? 'none' : 'pan-y'; };
  function intro() { state = 'intro'; t = 0; lock(false); ui.className = 'gui intro'; ui.innerHTML = ''; const b = h('button', 'gplay', '開始玩'); b.type = 'button'; b.onclick = start; ui.append(h('h3', '', def.title), h('p', '', def.how), b); }
  function start() { g.rnd = rng(test ? (window.__seed ?? 7) : (Date.now() & 0xffffff)); Object.assign(g, { t: 0, score: 0, left: def.time ?? 0, keys: {} }); g.ptr.down = false; fx = []; shake = 0; paused = false; state = 'play'; held = null; lock(true); ui.className = 'gui off'; ui.innerHTML = ''; def.init(g); sfx('start'); if (!test) cv.focus({ preventScroll: true }); onStart(); }
  function finish(o) { state = 'done'; t = 0; won = cl(o.stars ?? stars(), 0, 3); save(def.id, won); lock(false); g.ptr.down = false; g.keys = {}; sfx(won ? 'win' : 'lose');
    ui.className = 'gui done'; ui.innerHTML = ''; const a = h('div', 'gbtns'), again = h('button', 'gplay', '再玩一次'); again.type = 'button'; again.onclick = start; a.append(again); if (next) { const n = h('a', 'gnext', '下一款遊戲'); n.href = next; a.append(n); }
    const s = o.msg ?? (won === 3 ? '三顆星全拿！' : won ? `拿到 ${won} 顆星` : '差一點，再試一次'); const un = def.unit === null ? '' : `<span class="gsc">${g.score}${def.unit ?? ' 分'}</span>`;
    ui.append(h('h3', '', s + un), h('p', '', def.learn), a); host.dispatchEvent(new CustomEvent('gamedone', { detail: { id: def.id, stars: won }, bubbles: true })); }
  // 輸入
  const pos = (e) => { const r = cv.getBoundingClientRect(); g.ptr.x = ((e.clientX - r.left) / r.width) * W; g.ptr.y = ((e.clientY - r.top) / r.height) * H; };
  const inp = { down: () => { g.ptr.down = true; if (state === 'play') def.down?.(g, g.ptr); }, move: () => { if (state === 'play') def.move?.(g, g.ptr); }, up: () => { if (!g.ptr.down) return; g.ptr.down = false; if (state === 'play') def.up?.(g, g.ptr); } };
  cv.addEventListener('pointerdown', (e) => { if (state !== 'play') return; e.preventDefault(); if (paused) { paused = false; onStart(); return; } if (held != null && held !== e.pointerId) { if (def.multi) { pos(e); def.down?.(g, g.ptr); } return; } held = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* 測試用的假事件沒有指標 */ } cv.focus({ preventScroll: true }); pos(e); inp.down(); });
  cv.addEventListener('pointermove', (e) => { if (held != null && held !== e.pointerId) return; pos(e); inp.move(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => { if (held !== e.pointerId) return; held = null; pos(e); inp.up(); });
  const KEYS = /^(Arrow|Space|Enter|Key[WASD]|Digit)/;
  host.addEventListener('keydown', (e) => { if (paused || state !== 'play' || e.target !== cv || !KEYS.test(e.code) || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) { g.keys[e.code] = true; def.key?.(g, e.code); } });
  host.addEventListener('keyup', (e) => { g.keys[e.code] = false; }); cv.addEventListener('blur', () => { g.keys = {}; });
  // 每步 1/60 秒
  const DT = 1 / 60;
  function step() { t += DT; shake *= 0.86; for (const f of fx) { f.t += DT; if (f.k === 'dot') { f.x += f.vx * DT; f.y += f.vy * DT; f.vy += 900 * DT; } } fx = fx.filter((f) => f.t < f.d); if (state !== 'play') return; g.t += DT; def.update(g, DT); if (state === 'play' && def.time) { const was = Math.ceil(g.left); g.left = Math.max(0, g.left - DT); if (g.left < 5 && Math.ceil(g.left) !== was && g.left > 0) sfx('tick'); if (g.left <= 0) finish({}); } }
  function hud() { if (def.hud === false) return; const G = def.goals ?? [], n = stars(), next = G[Math.min(n, G.length - 1)]; fill(rr(20, 18, 300, 66, 33), 'rgba(16,24,58,.72)');
    for (let i = 0; i < 3; i++) star(54 + i * 44, 51, 19, i < n ? '#FFC83D' : 'rgba(255,255,255,.28)'); text(n >= 3 ? `${g.score}` : `${g.score}/${next}`, 304, 53, 34, { col: '#fff', align: 'right', max: 130 });
    if (def.time) { const k = g.left / def.time, w = 230; fill(rr(W - 100 - w, 18, w, 66, 33), 'rgba(16,24,58,.72)'); fill(rr(W - 90 - w, 40, (w - 80) * k, 22, 11), g.left < 6 ? '#FF6B5E' : '#5CD6FF'); text(Math.ceil(g.left), W - 128, 53, 34, { col: '#fff' }); } }
  function draw() { K.use(x); const k = cv.width / W; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.save(); if (shake > 0.5) x.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (state === 'intro' || state === 'load') { if (state === 'load') { fill(rr(0, 0, W, H), '#EAF3FB'); K.logo(202, 520, 1.2, t); } else { def.scene ? def.scene(g, t) : K.cover(def.bg); const p = { x: 128, y: 560, s: 1.65 }; def.doodleBack?.(g, t, p); K.logo(p.x, p.y, p.s, t, { rim: '#fff', ...(def.logoCol ?? {}) }); def.doodle?.(g, t, p); } }
    else { def.draw(g, x); if (state === 'play') { hud(); if (paused) { fill(rr(0, 0, W, H), 'rgba(12,20,52,.6)'); text('暫停中，點一下繼續', 400, 500, 52, { col: '#fff' }); } } else { fill(rr(0, 0, W, H), 'rgba(12,20,52,.62)'); const s = 1.55, lx = 148, ly = 540; K.logo(lx, ly, s, t, { rim: '#fff', star: won ? '#FBB02D' : '#CBD5E2' }); const paw = [lx + 208 * s, ly - 200 * s];
      for (let i = 0; i < 3; i++) { const q = out((t - 0.25 - i * 0.28) / 0.6), X = 250 + i * 150, Y = 120 + (i === 1 ? -26 : 0); star(X, Y, 50, 'rgba(255,255,255,.22)'); if (i < won && q > 0) { star(lerp(paw[0], X, q), lerp(paw[1], Y, q) - 120 * Math.sin(q * Math.PI), 24 + 32 * back(q), '#FFC83D', (1 - q) * 6, '#fff'); } } } }
    for (const f of fx) { const q = f.t / f.d; if (f.k === 'pop') text(f.s, f.x, f.y - 70 * out(q), f.size, { col: f.col, out: 'rgba(20,24,60,.85)' }); else K.alpha(1 - q, () => fill(K.el(f.x, f.y, f.r * (1 - q * 0.6)), f.col)); }
    x.restore(); }
  function frame(now) { requestAnimationFrame(frame); const d = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (!seen || document.hidden) return; if (paused) { draw(); return; } acc += d; while (acc >= DT) { step(); acc -= DT; } draw(); }
  if (!test) { new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }, { threshold: 0.15 }).observe(host); requestAnimationFrame(frame); }
  await Promise.all([K.load([...(def.bg ? [def.bg] : []), ...(def.use ?? [])], base), document.fonts?.load('40px Huninn', def.title).catch(() => {})]); intro(); draw(); // 還沒捲到畫面內也先畫一張，不留空白
  // 測試介面：window.__game（自動試玩用，見 tools_web/play.mjs）
  const api = { def, g, start, draw, pause: () => { if (state === 'play') { paused = true; g.keys = {}; } }, get state() { return state; }, get stars() { return won; }, step: (n = 1) => { for (let i = 0; i < n; i++) step(); },
    tap: (px, py) => { g.ptr.x = px; g.ptr.y = py; inp.down(); inp.up(); }, press: (px, py) => { g.ptr.x = px; g.ptr.y = py; inp.down(); }, drag: (px, py) => { g.ptr.x = px; g.ptr.y = py; inp.move(); }, release: () => inp.up(), key: (k) => { if (state === 'play') { g.keys[k] = true; def.key?.(g, k); g.keys[k] = false; } } };
  if (test) window.__game = api; return api;
}
