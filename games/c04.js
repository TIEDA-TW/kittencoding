// 沙子滑梯：手指畫一條滑板，把一直落下的沙子引進發亮的 A 漏斗（格子沙模擬）
import * as K from '../js/kit.js';
const { W, H, cl, lerp, out, back, sin, hit, fill, line, rr, el, text, spr, star, alpha, poly, rg, TAU } = K;
const C = 5, NX = 160, NY = 200, INKMAX = 1150, MY = 790; // 格子大小、墨水長度、漏斗口高度
const STONE = 3, SLIDE = 4; // 0 空、1 黃沙、2 粉沙、3 石頭、4 滑板與漏斗壁
const SAND = [null, ['#FFD45C', '#F4B631', '#FFE48E', '#E9A52A'], ['#FF6FA8', '#E84F8C', '#FF97C0', '#D9427D']];
// 每一關：沙口 src [x, 顏色]、漏斗 fun [x, 顏色]、石頭 [x,y,寬,高]、要幾粒、示範畫法 sol
const LV = [
  { src: [[180, 1]], fun: [[570, 1]], stone: [], need: 520, sol: [[120, 330, 530, 650]] },
  { src: [[640, 1]], fun: [[200, 1]], stone: [[330, 560, 150, 55]], need: 560, sol: [[700, 300, 240, 650]] },
  { src: [[140, 1]], fun: [[640, 1]], stone: [[80, 440, 120, 35], [385, 440, 45, 345]], need: 560, sol: [[60, 300, 410, 405], [410, 405, 600, 640]] },
  { src: [[285, 1], [515, 2]], fun: [[130, 1], [670, 2]], stone: [[370, 540, 60, 220]], need: 330, sol: [[335, 320, 150, 620], [465, 320, 650, 620]] },
];
let off = null, octx = null, im = null;

export default {
  id: 'c04', title: '沙子滑梯', how: '用手指畫一條滑板，把落下的沙子引進發亮的漏斗！', learn: '沙子照著「往下掉、掉不下就往旁邊滑」的規則跑，簡單規則重複很多次，就是模擬。',
  bg: 'bg_toyroom', use: ['newton_front', 'newton_wonder'], time: 75, goals: [1, 2, 4], unit: ' 關',
  init(g) { Object.assign(g, { lv: 0, grid: new Uint8Array(NX * NY), tone: new Uint8Array(NX * NY), dir: new Int8Array(NX * NY), flip: 0, drew: 0, botI: 0, botT: 0 }); level(g, 0); },
  down(g, p) {
    if (hit(p, 320, 96, 160, 74)) { g.strokes = []; g.cur = null; paintLines(g); g.sfx('slide'); return; }
    if (g.won || p.y < 96) return;
    g.cur = { seg: [], at: [p.x, p.y], len: 0 }; g.strokes.push(g.cur); g.sfx('click'); g.burst(p.x, p.y, '#fff', 6);
  },
  move(g, p) {
    const s = g.cur; if (!p.down || !s || g.won) return;
    const [x, y] = s.at, x1 = cl(p.x, 20, 780), y1 = cl(p.y, 180, 970), d = Math.hypot(x1 - x, y1 - y); if (d < 20) return;
    s.seg.push([x, y, x1, y1]); s.at = [x1, y1]; s.len += d; g.drew = 1; if (s.seg.length % 3 === 0) g.sfx('tick');
    let ink = g.strokes.reduce((a, q) => a + q.len, 0), cut = false; // 墨水用完：最早畫的先消失
    while (ink > INKMAX && g.strokes.length) { const q = g.strokes[0], [a, b, c, d2] = q.seg.shift() ?? [0, 0, 0, 0], l = Math.hypot(c - a, d2 - b); q.len -= l; ink -= l; cut = true; if (!q.seg.length) { ink -= q.len; g.strokes.shift(); } }
    if (cut) paintLines(g); else raster(g, x, y, x1, y1);
  },
  up(g) { g.cur = null; },
  key(g, k) { if (k === 'Space' || k === 'Enter') { g.strokes = []; g.cur = null; paintLines(g); } },
  update(g, dt) {
    if (g.won) { g.won += dt; if (g.won > 1.8) { if (g.lv === LV.length - 1) g.end(); else level(g, g.lv + 1); } }
    else {
      g.clock += dt;
      if (g.clock > 0.25) for (const [sx, col] of LV[g.lv].src) for (let i = 0; i < 3; i++) { const q = 36 * NX + Math.round(sx / C) + g.int(-3, 3); if (!g.grid[q]) { g.grid[q] = col; g.tone[q] = g.int(0, 3); } }
    }
    step(g); step(g);
    if (!g.won && g.got.every((n) => n >= LV[g.lv].need)) { g.won = dt; g.cur = null; g.add(1, 400, 480); g.sfx('win'); g.pop('過關！', 400, 420, '#FFE066', 90); for (const [fx] of LV[g.lv].fun) g.burst(fx, MY, '#FFE066', 22); }
  },
  draw(g) {
    const L = LV[g.lv];
    K.cover('bg_toyroom', 0.5, 0.5);
    fill(rr(8, 92, 784, 900, 34), '#A8713F'); fill(rr(20, 104, 760, 876, 24), '#173B45');
    for (let i = 0; i < 40; i++) fill(el(40 + K.hash(i) * 720, 130 + K.hash(i + 99) * 830, 2 + 3 * K.hash(i + 7)), 'rgba(255,255,255,.14)');
    // 漏斗（A）與貓
    L.fun.forEach(([fx, col], i) => {
      const k = cl(g.got[i] / L.need), color = SAND[col][0], side = L.fun.length > 1 ? (i ? -1 : 1) : 1;
      fill(el(fx, MY + 30, 140, 120), rg(fx, MY + 30, 140, col === 2 ? 'rgba(255,111,168,.55)' : 'rgba(255,224,110,.55)', 'rgba(255,224,110,0)'));
      K.logoA(fx, 948, 0.72, '#3C6478', { rim: '#fff', rw: 10 });
      K.c.save(); K.c.clip(rr(fx - 100, 948 - 138 * k, 200, 140 * k)); K.logoA(fx, 948, 0.72, color); K.c.restore();
      for (const s of [-1, 1]) { line(poly([[fx + s * 108, MY - 92], [fx + s * 34, MY + 6]]), '#fff', 18); line(poly([[fx + s * 108, MY - 92], [fx + s * 34, MY + 6]]), color, 9); }
      text(`${Math.floor(k * 100)}%`, fx, 966, 32, { col: '#fff', out: '#10262E', ow: 9 });
      const cx = fx + side * 122, grab = g.won ? out(g.won / 0.7) : 0;
      K.logoCat(cx, 948 - 34 * Math.sin(cl(grab) * Math.PI), 0.52, K.BLUE, { rim: '#fff', rw: 12, flip: side < 0 });
      const hx = cx - side * 37, hy = 844;
      star(lerp(fx, hx, grab), lerp(MY - 120 + 6 * sin(g.t, 0.8), hy, grab), 20 + 8 * grab, K.GOLD, g.t, '#fff');
    });
    sandLayer(g);
    for (const [x, y, w, h] of L.stone) { fill(rr(x, y, w, h, 14), '#6D7786'); fill(rr(x + 4, y + 3, w - 8, h - 14, 11), '#98A4B5'); fill(rr(x + 10, y + 8, w * 0.45, 7, 3), 'rgba(255,255,255,.45)'); line(rr(x, y, w, h, 14), K.INK, 5); }
    for (const s of g.strokes) if (s.seg.length) { const p = new Path2D(); p.moveTo(s.seg[0][0], s.seg[0][1]); for (const q of s.seg) p.lineTo(q[2], q[3]); line(p, '#7A4B22', 17); line(p, '#E9A857', 11); line(p, '#FFD9A0', 3); }
    // 出沙口
    for (const [sx, col] of L.src) { const p = poly([[sx - 46, 112], [sx + 46, 112], [sx + 20, 180], [sx - 20, 180]]); fill(p, '#C7D2E3'); fill(rr(sx - 46, 112, 92, 22, 6), SAND[col][0]); line(p, K.INK, 5); line(rr(sx - 16, 128, 0.1, 40), '#fff', 7); }
    // 第一關的手指提示
    if (g.lv === 0 && !g.drew) { const [a, b, c, d] = L.sol[0], k = (g.t * 0.6) % 1; K.c.setLineDash([16, 22]); line(poly([[a, b], [c, d]]), 'rgba(255,255,255,.75)', 8); K.c.setLineDash([]); const x = lerp(a, c, k), y = lerp(b, d, k); fill(el(x, y, 24), 'rgba(255,255,255,.55)'); fill(el(x, y, 13), '#fff'); text('沿著虛線畫畫看', 330, 340, 36, { col: '#fff', out: '#10262E', ow: 10 }); }
    K.pill(`第 ${g.lv + 1} 關`, 90, 228, 32, { w: 130 });
    K.pill('清除線', 400, 130, 30, { w: 140, bg: '#FF8A5C', col: '#fff' });
    const ink = 1 - cl(g.strokes.reduce((a, q) => a + q.len, 0) / INKMAX); fill(rr(336, 176, 128, 14, 7), 'rgba(255,255,255,.2)'); fill(rr(336, 176, Math.max(8, 128 * ink), 14, 7), '#E9A857');
    spr(g.won ? 'newton_wonder' : 'newton_front', g.lv === 1 ? 722 : g.lv === 3 ? 400 : 82, 968, g.lv === 3 ? 140 : 150);
  },
  doodle(g, t, p) {
    const board = new Path2D(); board.moveTo(215, 290); board.lineTo(590, 500); line(board, '#7A4B22', 18);
    const q = new Path2D(); q.moveTo(215, 290); q.lineTo(590, 500); line(q, '#E9A857', 11);
    for (let i = 0; i < 120; i++) { const k = (t * 0.5 + i / 120) % 1, j = K.hash(i); let x, y; if (k < 0.3) { x = 235 + j * 22; y = lerp(100, 296, (k / 0.3) ** 2); } else { const u = (k - 0.3) / 0.7; x = lerp(245, 600, u) + j * 16; y = lerp(290, 495, u) - j * 18; } fill(el(x, y, 6 + 2 * j), SAND[1][i % 4]); }
    for (let i = 0; i < 90; i++) { const a = K.hash(i + 3) * 2 - 1; fill(el(650 + a * 90, p.y + 24 - (1 - Math.abs(a)) * 60 * K.hash(i + 40), 9), SAND[1][i % 4]); }
    const h = poly([[197, 40], [297, 40], [268, 112], [226, 112]]); fill(h, '#C7D2E3'); fill(rr(197, 40, 100, 24, 6), SAND[1][0]); line(h, K.INK, 5);
    spr('newton_wonder', 110, p.y + 36, 210, { rot: 0.04 * sin(t, 0.6) });
  },
  bot(g, api) { // 照示範畫法一段一段畫
    const sol = LV[g.lv].sol;
    if (g.won || g.clock < 0.5 || g.botI >= sol.length) return;
    const [a, b, c, d] = sol[g.botI];
    if (!g.botT) api.press(a, b); else api.drag(lerp(a, c, cl(g.botT / 24)), lerp(b, d, cl(g.botT / 24)));
    if (++g.botT > 25) { api.release(); g.botI++; g.botT = 0; }
  },
};
function level(g, n) {
  g.lv = n; g.grid.fill(0); g.tone.fill(0); g.strokes = []; g.cur = null; g.clock = 0; g.won = 0; g.got = LV[n].fun.map(() => 0); g.botI = 0; g.botT = 0;
  walls(g);
}
function cell(g, x, y, v, d) { if (x < 0 || y < 0 || x >= NX || y >= NY) return; const i = y * NX + x; if (g.grid[i] === STONE) return; g.grid[i] = v; g.dir[i] = d; }
function raster(g, x0, y0, x1, y1) { // 一段滑板寫進格子；dir 記下坡方向，沙子會順著滑
  const dx = x1 - x0, dy = y1 - y0, d = Math.abs(dy) < Math.abs(dx) * 0.07 ? 0 : Math.sign(dx * dy), n = Math.ceil(Math.hypot(dx, dy) / 2);
  for (let k = 0; k <= n; k++) { const px = x0 + (dx * k) / n, py = y0 + (dy * k) / n; for (let y = Math.floor((py - 7) / C); y <= (py + 7) / C; y++) for (let x = Math.floor((px - 7) / C); x <= (px + 7) / C; x++) if (Math.hypot(x * C + 2.5 - px, y * C + 2.5 - py) <= 6.5) cell(g, x, y, SLIDE, d); }
}
function walls(g) {
  for (const [x, y, w, h] of LV[g.lv].stone) for (let j = Math.round(y / C); j < Math.round((y + h) / C); j++) for (let i = Math.round(x / C); i < Math.round((x + w) / C); i++) g.grid[j * NX + i] = STONE;
  for (const [fx] of LV[g.lv].fun) for (const s of [-1, 1]) raster(g, fx + s * 108, MY - 92, fx + s * 34, MY + 6);
}
function paintLines(g) { for (let i = 0; i < g.grid.length; i++) if (g.grid[i] === SLIDE) g.grid[i] = 0; walls(g); for (const s of g.strokes) for (const q of s.seg) raster(g, ...q); }
function step(g) {
  const { grid: G, tone: T, dir: D } = g, L = LV[g.lv]; g.flip ^= 1;
  const mv = (a, b) => { G[b] = G[a]; T[b] = T[a]; G[a] = 0; };
  for (let y = NY - 1; y >= 0; y--) for (let k = 0; k < NX; k++) {
    const x = (y + g.flip) & 1 ? k : NX - 1 - k, i = y * NX + x, v = G[i]; if (v !== 1 && v !== 2) continue;
    if (y === NY - 1) { G[i] = 0; continue; }
    const b = i + NX; if (!G[b]) { mv(i, b); continue; }
    const s = g.rnd() < 0.5 ? -1 : 1;
    if (x + s >= 0 && x + s < NX && !G[b + s]) { mv(i, b + s); continue; }
    if (x - s >= 0 && x - s < NX && !G[b - s]) { mv(i, b - s); continue; }
    const q = G[b] === SLIDE ? b : G[b + NX] === SLIDE ? b + NX : G[b + 2 * NX] === SLIDE ? b + 2 * NX : 0; // 滑板上薄薄一層沙都會跟著滑
    if (q && D[q]) { const u = x + D[q]; if (u >= 0 && u < NX && !G[i + D[q]]) mv(i, i + D[q]); }
  }
  // 漏斗吸收
  L.fun.forEach(([fx, col], f) => { for (let y = MY / C; y < MY / C + 6; y++) for (let x = Math.round((fx - 34) / C); x < (fx + 34) / C; x++) { const i = y * NX + x, v = G[i]; if (v !== 1 && v !== 2) continue; G[i] = 0; if (v === col && !g.won && g.got[f] < L.need) { g.got[f]++; if (g.got[f] % 70 === 0) g.note(60 + Math.floor((g.got[f] / L.need) * 14)); } } });
}
function sandLayer(g) {
  if (!off) { off = document.createElement('canvas'); off.width = NX; off.height = NY; octx = off.getContext('2d'); im = octx.createImageData(NX, NY); }
  const rgb = SAND.map((a) => a?.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))), d = im.data;
  for (let i = 0; i < g.grid.length; i++) { const v = g.grid[i]; if (v === 1 || v === 2) { const c = rgb[v][g.tone[i]]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
  octx.putImageData(im, 0, 0); K.c.save(); K.c.imageSmoothingEnabled = false; K.c.drawImage(off, 0, 0, W, H); K.c.restore();
}
