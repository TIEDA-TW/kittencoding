// 首頁：標誌塗鴉（貓追星星、課程角色遊行）、年級篩選、星星收集
import * as K from './kit.js';
import { octo } from './octo.js';
import { sfx } from './sound.js';
const D = JSON.parse(document.getElementById('data').textContent), $ = (s) => document.querySelector(s), best = (id) => { try { return +(localStorage.getItem('meow.' + id) || 0); } catch { return 0; } };
// 今天的遊戲：同一天大家玩同一款
const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), today = D[day % D.length];
$('#today').href = today.id + '/'; $('#today').textContent = '玩今天的遊戲：' + today.game; $('#lucky').onclick = () => { const q = D.filter((d) => d.id !== today.id); location.href = q[Math.floor(Math.random() * q.length)].id + '/'; };
// 星星
const cards = [...document.querySelectorAll('.card')]; let sum = 0; for (const c of cards) { const n = best(c.dataset.id); sum += n; c.querySelectorAll('.st svg').forEach((s, i) => s.classList.toggle('on', i < n)); c.querySelector('.st').setAttribute('aria-label', `已拿到 ${n} 顆星`); } if (sum) $('#bank').textContent = `你收集了 ${sum} / ${D.length * 3} 顆星`;
// 年級
const bs = [...document.querySelectorAll('.ask button')], pick = (g) => { bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === g))); let n = 0; for (const c of cards) { const li = c.parentElement, on = g == null || (li.dataset.from != null && +g >= +li.dataset.from && +g <= +li.dataset.to); li.classList.toggle('none', !on); n += on; } $('#wt').textContent = g == null ? `全部 ${D.length} 支影片與遊戲` : `${g === '0' ? '大班' : g + ' 年級'}適合的課程：${n} 門`; };
bs.forEach((b) => (b.onclick = () => { const on = b.getAttribute('aria-pressed') === 'true'; pick(on ? null : b.dataset.g); if (!on) $('#courses').scrollIntoView(); }));
// 標誌舞台
const cv = $('#stage'), x = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let H = 430, seen = true, t = 0, last = 0; const size = () => { const r = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * r); cv.height = Math.round(cv.clientHeight * r); H = (900 * cv.height) / cv.width; }; size(); new ResizeObserver(size).observe(cv);
const GAP = 128, SPAN = GAP * D.length, S = { x: 0, y: 0, tx: null, ty: null }, hop = {}; let over = null;
const px = (i) => ((((i * GAP + t * 34) % SPAN) + SPAN) % SPAN) - 80;
function draw() { const k = cv.width / 900, s = H > 500 ? 1.5 : 1.12, lw = 325 * s, lx = (900 - lw) / 2, gy = H - 118, ly = gy - 20; K.use(x); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 900, H);
  const hx = lx + 178.5 * s, hy = ly - 235 * s; S.x += ((S.tx ?? hx) - S.x) * 0.07; S.y += ((S.ty ?? hy) - S.y) * 0.07; if (t < 0.1) { S.x = hx; S.y = hy; }
  K.logoA(lx + 117 * s, ly, s); const a = K.cl((S.x - hx) / 420, -1, 1); K.logoCat(lx + 279 * s, ly, s, K.BLUE, { rot: a * 0.09 }); K.star(S.x, S.y + 6 * K.sin(t, 0.5), 21 * s * (1 + 0.07 * K.sin(t, 1)), K.GOLD, 0.14 * K.sin(t, 0.35));
  K.fill(K.rr(0, H - 12, 900, 5, 3), '#DBE5EF');
  D.forEach((d, i) => { const X = px(i); if (X < -90 || X > 990) return; const q = t - (hop[d.id] ?? -9), up = q < 0.6 ? 46 * Math.sin((q / 0.6) * Math.PI) : 0, bob = Math.abs(K.sin(t, 1.3, i * 0.37)) * 7, y = H - 14; K.shade(X, y, 62 - up * 0.4, 0.14); if (d.who === 'octo') K.at(X, y - 50 - bob - up, 0.21, 0, () => octo(t + i, { blink: up ? 1 : 0 })); else K.spr(d.who, X, y - bob - up, { codey: 74, kibo: 78 }[d.who] ?? 100, { rot: 0.045 * K.sin(t, 0.65, i * 0.37) }); });
  if (over != null) { const X = K.cl(px(over), 150, 750); K.pill(D[over].game, X, H - 142, 24, { bg: '#1E2A44', col: '#fff' }); } }
const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * H]; }, who = (X, Y) => (Y > H - 125 ? D.findIndex((_, i) => Math.abs(px(i) - X) < 56) : -1);
cv.addEventListener('pointermove', (e) => { const [X, Y] = pos(e); S.tx = K.cl(X, 40, 860); S.ty = K.cl(Y, 34, H - 170); const i = who(X, Y); over = i < 0 ? null : i; cv.style.cursor = i < 0 ? 'default' : 'pointer'; if (calm) draw(); });
cv.addEventListener('pointerleave', () => { S.tx = S.ty = over = null; });
cv.addEventListener('click', (e) => { const [X, Y] = pos(e), i = who(X, Y); if (i >= 0) { hop[D[i].id] = t; over = i; sfx('jump'); setTimeout(() => (location.href = D[i].id + '/'), calm ? 0 : 480); } else if (K.dist(X, Y, S.x, S.y) < 60) location.href = today.id + '/'; });
await Promise.all([K.load([...new Set(D.map((d) => d.who).filter((w) => w !== 'octo'))], './'), document.fonts?.load('24px Huninn', '玩').catch(() => {})]);
new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(cv);
if (calm) { t = 6; draw(); } else requestAnimationFrame(function f(n) { requestAnimationFrame(f); const d = Math.min(0.05, (n - last) / 1000 || 0); last = n; if (seen && !document.hidden) { t += d; draw(); } });
