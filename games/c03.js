// 接起冒險路：立體書上的路塊點一下轉 90 度，把貓這邊的路穿過 A 拱門接到寶箱
import * as K from '../js/kit.js';
const { W, cl, lerp, out, back, sin, hit, fill, line, rr, el, S, text, spr, star, alpha, shade, hash, TAU } = K;
// ── 純邏輯（不碰畫布）：方向位元 上1 右2 下4 左8
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const turn = (m) => ((m << 1) | (m >> 3)) & 15;
const LV = [ // n＝邊長，len＝路徑格數範圍，wrong＝一開始轉錯幾塊
  { n: 4, len: [3, 5], wrong: 2 }, { n: 4, len: [4, 7], wrong: 4 }, { n: 4, len: [5, 9], wrong: 99 },
  { n: 5, len: [7, 11], wrong: 7 }, { n: 5, len: [9, 14], wrong: 99 }];
const dirTo = (a, b, n) => [0, 1, 2, 3].find((d) => (a % n) + DX[d] === b % n && Math.floor(a / n) + DY[d] === Math.floor(b / n));
export function connect(tiles, n, start, goal) { // 從起點往外流：回傳亮起的格子與到寶箱的路
  const from = new Map([[start, -1]]), q = [start];
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (let d = 0; d < 4; d++) { if (!(tiles[i].m & (1 << d))) continue; const x = (i % n) + DX[d], y = Math.floor(i / n) + DY[d]; if (x < 0 || y < 0 || x >= n || y >= n) continue; const j = y * n + x; if (from.has(j) || !(tiles[j].m & (1 << ((d + 2) % 4)))) continue; from.set(j, i); q.push(j); } }
  let path = null; if (from.has(goal)) { path = []; for (let i = goal; i >= 0; i = from.get(i)) path.unshift(i); }
  return { lit: q, path };
}
export function make(rnd, L) {
  const { n, len, wrong } = L, int = (k) => Math.floor(rnd() * k), shuf = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (;;) {
    const r = int(n), goal = r * n + n - 1, arch = goal - 1, pre = arch - 1, start = int(n) * n;
    if (start === pre) continue;
    let tries = 0; const path = [start], seen = new Set([start, arch, goal]);
    const walk = (i) => { if (i === pre) return path.length >= len[0]; if (path.length >= len[1] || ++tries > 600) return false;
      for (const d of shuf([0, 1, 2, 3])) { const x = (i % n) + DX[d], y = Math.floor(i / n) + DY[d], j = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || seen.has(j)) continue; seen.add(j); path.push(j); if (walk(j)) return true; path.pop(); seen.delete(j); } return false; };
    if (!walk(start)) continue;
    path.push(arch, goal);
    const tiles = Array.from({ length: n * n }, () => { let m = rnd() < 0.45 ? 5 : 3; for (let k = int(4); k > 0; k--) m = turn(m); return { m, sol: m, fixed: false, anim: 0 }; });
    path.forEach((i, k) => { let m = 0; if (k > 0) m |= 1 << dirTo(i, path[k - 1], n); if (k < path.length - 1) m |= 1 << dirTo(i, path[k + 1], n); tiles[i] = { m, sol: m, fixed: k === 0 || i === arch || i === goal, anim: 0 }; });
    const free = shuf(path.filter((i) => !tiles[i].fixed));
    free.slice(0, wrong).forEach((i) => { const t = tiles[i]; do { for (let k = 1 + int(3); k > 0; k--) t.m = turn(t.m); } while (t.m === t.sol); });
    if (wrong > n * n) tiles.forEach((t) => { if (!t.fixed && !path.includes(tiles.indexOf(t))) for (let k = int(4); k > 0; k--) t.m = turn(t.m); });
    if (connect(tiles, n, start, goal).path) continue; // 一開始不可以是通的
    return { n, tiles, start, arch, goal, sol: path };
  }
}
// ── 版面
const cellOf = (n) => (n === 4 ? 170 : 144);
const O = (n) => { const c = cellOf(n); return [(W - n * c) / 2, 172 + (720 - n * c) / 2, c]; };
const mid = (g, i) => { const [ox, oy, c] = O(g.n); return [ox + (i % g.n) * c + c / 2, oy + Math.floor(i / g.n) * c + c / 2]; };

export default {
  id: 'c03', title: '接起冒險路', how: '點路塊轉方向，把路穿過 A 拱門，接到寶箱！', learn: '「碰到寶箱，金幣就加十」：先把路排對，事件才會發生。',
  bg: 'bg_popup', use: ['hoodie_run', 'hoodie_cheer', 'hoodie_front', 'hoodie_point'], time: 75, goals: [2, 3, 5], unit: ' 個寶箱',
  init(g) { Object.assign(g, { lv: 0, coins: 0, cur: -1 }); load(g); },
  down(g, p) { const [ox, oy, c] = O(g.n); if (!hit(p, ox, oy, g.n * c, g.n * c)) return; g.cur = -1; rotate(g, Math.floor((p.y - oy) / c) * g.n + Math.floor((p.x - ox) / c)); },
  key(g, k) {
    const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(k);
    if (d >= 0) { if (g.cur < 0) g.cur = g.start; else g.cur = cl(Math.floor(g.cur / g.n) + DY[d], 0, g.n - 1) * g.n + cl((g.cur % g.n) + DX[d], 0, g.n - 1); g.sfx('tick'); }
    else if ((k === 'Space' || k === 'Enter') && g.cur >= 0) rotate(g, g.cur);
  },
  update(g, dt) {
    g.tiles.forEach((t) => { t.anim = Math.max(0, t.anim - dt * 7); });
    if (g.phase === 'play') return;
    g.left += dt; g.clock += dt; // 走路過關時不扣時間
    if (g.phase === 'run') {
      const k = g.clock / g.dur;
      if (Math.floor(g.clock * 6) !== Math.floor((g.clock - dt) * 6) && k < 1) g.sfx('tick');
      if (k >= 1) { g.phase = 'open'; g.clock = 0; const [x, y] = mid(g, g.goal); g.coins += 10; g.add(1); g.burst(x, y - 30, '#FFD34D', 22); g.pop('金幣 +10', cl(x, 150, 650), y - 100, '#FFE066'); }
    } else if (g.clock > 1) { if (g.lv >= LV.length - 1) g.end({ msg: '五個寶箱全部拿到！' }); else { g.lv++; load(g); } }
  },
  draw(g) {
    const t = g.t, n = g.n, [ox, oy, c] = O(n), lit = new Set(g.lit);
    K.cover('bg_popup', 0.5, 0.5); fill(rr(0, 0, W, 1000), 'rgba(255,248,225,.18)');
    pill(34, 100, 210, `第 ${g.lv + 1} / ${LV.length} 關`, '#fff', K.INK);
    pill(556, 100, 210, '', '#FFF4C8', K.INK); coin(590, 130, 22); text(`${g.coins}`, 678, 132, 38, { col: '#8A5A00' });
    const B = n * c;
    fill(rr(ox - 20, oy - 8, B + 40, B + 44, 30), 'rgba(40,30,20,.28)'); fill(rr(ox - 18, oy - 18, B + 36, B + 40, 30), '#8C5A35'); fill(rr(ox - 18, oy - 18, B + 36, B + 30, 30), '#C98E55'); fill(rr(ox - 8, oy - 8, B + 16, B + 16, 22), '#6E4527');
    for (let i = 0; i < n * n; i++) {
      const [x, y] = mid(g, i), T = g.tiles[i], q = back(cl((t - g.born - (i % n + Math.floor(i / n)) * 0.05) / 0.35));
      if (q > 0) tile(x, y, c * q, T.m, lit.has(i), T.anim, T.fixed, t, i);
    }
    if (g.cur >= 0) { const [x, y] = mid(g, g.cur); line(rr(x - c / 2 + 4, y - c / 2 + 4, c - 8, c - 8, 18), '#fff', 9); line(rr(x - c / 2 + 4, y - c / 2 + 4, c - 8, c - 8, 18), K.BLUE, 4); }
    const run = g.phase !== 'play', [sx, sy] = mid(g, g.start), [ax, ay] = mid(g, g.arch), [gx, gy] = mid(g, g.goal);
    shade(sx, sy + c * 0.4, c * 0.6); K.logoCat(sx - c * 0.02, sy + c * 0.42, c / 270, K.BLUE, { rim: '#fff', rw: 16 });
    chest(gx, gy + c * 0.1, c / 170, g.phase === 'open' ? out(g.clock / 0.3) : 0);
    // 冒險者：起點旁待命，接通後沿路跑
    let hero = null;
    if (g.phase === 'run') { const u = cl(g.clock / g.dur) * (g.path.length - 1), k = Math.min(g.path.length - 2, Math.floor(u)), f = u - k, a = mid(g, g.path[k]), b = mid(g, g.path[k + 1]); hero = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) + c * 0.24, b[0] < a[0]];
      shade(hero[0], hero[1], c * 0.45); spr('hoodie_run', hero[0], hero[1] - Math.abs(sin(t, 4)) * 10, c * 0.82, { flip: hero[2], rot: 0.05 * sin(t, 4) }); }
    arch(ax, ay + c * 0.47, c, lit.has(g.arch), t);
    if (g.phase === 'open') spr('hoodie_cheer', gx - c * 0.62, gy + c * 0.34 - 26 * Math.abs(sin(g.clock, 2)), c * 0.9);
    const bob = 6 * sin(t, 0.8); star(gx, gy - c * 0.36 + bob - (g.phase === 'open' ? 46 * out(g.clock) : 0), c * 0.16 * (1 + 0.08 * sin(t, 1.5)), '#FFC83D', g.phase === 'open' ? g.clock * 5 : 0.15 * sin(t, 0.5), '#fff');
    // 下方提示
    const msg = run ? '路接通了，出發！' : g.lv === 0 ? '點路塊轉一轉，接到寶箱' : lit.has(g.arch) ? '快到了！' : '亮起來的路，就是接好的';
    K.pill(msg, 430, 946, 36, { bg: run ? '#FFF1B8' : '#fff' }); shade(92, 982, 100); spr(run ? 'hoodie_cheer' : 'hoodie_point', 92, 982, 120);
  },
  // 開場塗鴉：標誌站在冒險路上，旁邊的路塊在轉，寶箱等著被打開
  doodle(g, t, p) {
    const road = S(`M60 578 C180 540 250 610 380 576 S600 545 712 566`); line(road, '#8C5A35', 46); line(road, '#F0D79E', 32); line(road, '#FFD34D', 6);
    [[92, 252, 3, 0], [712, 300, 5, 1]].forEach(([x, y, m, j]) => { const a = back(cl((t - 0.3 - j * 0.2) / 0.4)), k = Math.floor(t / 1.2 + j * 0.5), f = cl((t / 1.2 + j * 0.5 - k) / 0.25); if (a > 0) { let q = m; for (let i = 0; i < (k + 1) % 4; i++) q = turn(q); tile(x, y + 8 * sin(t, 0.4, j * 0.3), 118 * a, q, true, 1 - f, false, t, j + 2); } });
    const hx = 112 + 14 * sin(t, 0.35); shade(hx, 582, 100); spr('hoodie_run', hx, 582 - 10 * Math.abs(sin(t, 1.6)), 200);
    chest(690, 540, 0.82, 0.35 + 0.25 * sin(t, 0.6)); star(690, 448 + 8 * sin(t, 0.7), 28, '#FFC83D', 0.2 * sin(t, 0.4), '#fff');
  },
  // 自動試玩：照正確答案一塊一塊轉
  bot(g, api) {
    if (g.phase !== 'play' || g.t - g.born < 0.8 || g.t - (g.botAt ?? 0) < 0.4) return;
    const i = g.sol.find((j) => !g.tiles[j].fixed && g.tiles[j].m !== g.tiles[j].sol);
    if (i != null) { g.botAt = g.t; const [x, y] = mid(g, i); api.tap(x, y); }
  },
  // 證明：很多組亂數下，每關答案都走得到寶箱、而且經過拱門，起始盤面不通
  check(seeds = 200) {
    let s = 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let k = 0; k < seeds; k++) for (const [j, L] of LV.entries()) {
      s = 1 + k * 977 + j * 131; const b = make(rnd, L);
      if (connect(b.tiles, b.n, b.start, b.goal).path) throw new Error(`seed ${k} 第 ${j + 1} 關一開始就通`);
      const p = connect(b.tiles.map((t) => ({ m: t.sol })), b.n, b.start, b.goal).path;
      if (!p || !p.includes(b.arch)) throw new Error(`seed ${k} 第 ${j + 1} 關無解`);
      for (const t of b.tiles) if (!t.fixed) { let m = t.m, ok = false; for (let r = 0; r < 4; r++) { ok ||= m === t.sol; m = turn(m); } if (!ok) throw new Error('轉不回答案'); }
    }
    return true;
  },
};

function load(g) { Object.assign(g, make(g.rnd, LV[g.lv]), { phase: 'play', clock: 0, born: g.t, botAt: g.t }); g.lit = connect(g.tiles, g.n, g.start, g.goal).lit; }
function rotate(g, i) {
  if (g.phase !== 'play') return; const T = g.tiles[i], [x, y] = mid(g, i);
  if (T.fixed) { T.anim = 0.25; g.sfx('click'); g.pop(i === g.goal ? '寶箱在這裡' : i === g.arch ? '要穿過拱門' : '從這裡出發', cl(x, 130, 670), y - 40, '#fff'); return; }
  T.m = turn(T.m); T.anim = 1; g.sfx('click');
  const before = g.lit.length, r = connect(g.tiles, g.n, g.start, g.goal); g.lit = r.lit;
  if (r.path) { g.path = r.path; g.phase = 'run'; g.clock = 0; g.dur = cl(r.path.length * 0.17, 0.9, 2.2); g.sfx('good'); g.cur = -1; }
  else if (r.lit.length > before) { g.note(60 + Math.min(24, r.lit.length * 2)); g.burst(x, y, '#FFE066', 8); }
}
function pill(x, y, w, s, bg, col) { fill(rr(x, y + 5, w, 60, 30), 'rgba(40,30,20,.25)'); fill(rr(x, y, w, 60, 30), bg); if (s) text(s, x + w / 2, y + 32, 36, { col }); }
function coin(x, y, r) { fill(el(x, y + 3, r), '#B77B00'); fill(el(x, y, r), '#FFC83D'); line(el(x, y, r * 0.66), '#E49A00', 4); star(x, y, r * 0.5, '#FFF6C8'); }
function tile(x, y, c, m, lit, anim, fixed, t, i) {
  const w = c - 8, h = w / 2, R = c * 0.11;
  K.c.save(); K.c.translate(x, y - 7 * sin(anim * 0.5, 1)); if (anim > 0) K.c.rotate(-anim * Math.PI / 2);
  fill(rr(-h, -h + 7, w, w - 4, R), fixed ? '#8C6A2E' : '#4F8B3A'); fill(rr(-h, -h, w, w - 6, R), fixed ? '#F2D27A' : lit ? '#B4E36B' : '#8FCB5A');
  alpha(0.35, () => fill(rr(-h + 7, -h + 6, w - 14, w * 0.22, R * 0.7), '#fff'));
  for (let k = 0; k < 4; k++) { const u = hash(i * 7 + k) - 0.5, v = hash(i * 13 + k + 3) - 0.5; fill(el(u * w * 0.8, v * w * 0.75, c * 0.022), k % 3 ? 'rgba(40,100,30,.3)' : '#FFF3A8'); }
  const path = new Path2D(); for (let d = 0; d < 4; d++) if (m & (1 << d)) { path.moveTo(0, -3); path.lineTo(DX[d] * c * 0.5, DY[d] * c * 0.5 - (DX[d] ? 3 : 0)); }
  K.c.save(); K.c.clip(rr(-c / 2, -c / 2, c, c, R));
  const stroke = (col, wd, cap = 'butt') => { K.c.strokeStyle = col; K.c.lineWidth = wd; K.c.lineCap = cap; K.c.lineJoin = 'round'; K.c.stroke(path); };
  stroke(lit ? '#B86E00' : '#7D5B38', c * 0.34, 'round'); stroke(lit ? '#FFD34D' : '#E3C793', c * 0.26, 'round');
  if (lit) { K.c.setLineDash([2, c * 0.16]); K.c.lineDashOffset = -t * 45; stroke('#fff', c * 0.07, 'round'); K.c.setLineDash([]); }
  K.c.restore(); K.c.restore();
}
function arch(x, y, c, lit, t) {
  const s = c / 300;
  if (lit) fill(el(x, y - 100 * s, c * 0.5), K.rg(x, y - 100 * s, c * 0.5, `rgba(255,235,130,${0.7 + 0.2 * sin(t, 1.5)})`, 'rgba(255,235,130,0)'));
  alpha(0.94, () => K.logoA(x, y, s, lit ? '#E8890C' : K.BLUE, { rim: '#fff', rw: 16 }));
}
function chest(x, y, s, open) {
  K.at(x, y, s, 0, () => {
    shade(0, 46, 130);
    if (open > 0) { fill(el(0, -18, 90 * open, 60 * open), K.rg(0, -18, 80, 'rgba(255,240,150,.95)', 'rgba(255,220,80,0)')); }
    const body = rr(-52, -10, 104, 56, 10); fill(body, '#A35A2A'); fill(rr(-52, 22, 104, 24, 10), '#874519'); line(body, '#4A2410', 6);
    for (const i of [-34, 26]) fill(rr(i, -8, 9, 52, 3), '#FFC83D');
    if (open > 0.1) for (let k = 0; k < 5; k++) coin(-32 + k * 16, -12 - (k % 2) * 8 - 6 * open, 12);
    K.at(0, -10 - 24 * open, [1, 1 - 0.35 * open], 0, () => { const lid = S('M-55 0 L-55 -14 Q-52 -42 0 -42 Q52 -42 55 -14 L55 0 Z'); fill(lid, '#BD6D34'); line(lid, '#4A2410', 6); for (const i of [-34, 26]) fill(rr(i, -36, 9, 34, 3), '#FFC83D'); });
    const lock = rr(-13, -14, 26, 28, 7); fill(lock, '#FFD34D'); line(lock, '#8A5A00', 4); fill(el(0, -2, 4.5), '#5A3600');
  });
}
