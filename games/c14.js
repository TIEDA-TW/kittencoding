// 地球連連看：交換三消，比橘隊更快把整座城市點亮
import * as K from '../js/kit.js';
const { cl, lerp, out, back, sin, fill, line, rr, el, S, at, alpha, lg, rg, text, spr, star, poly, INK, GOLD, BLUE } = K;
const N = 6, C = 95, X0 = 115, Y0 = 400, CAT = 6, STAR = 5;
const TILE = [['#C98532', '#8F5A1C'], ['#FF8A3D', '#C85A14'], ['#27B8AE', '#147F79'], ['#2F8CFF', '#1B5FC4'], ['#52C45C', '#2F8A39'], ['#8A63D8', '#5C3CA8'], ['#FFF6D6', '#D9A400']];
const NAME = ['小麥', '太陽', '風車', '水滴', '葉子', '星星'];
const cx = (i) => X0 + (i % N) * C + C / 2, cy = (i) => Y0 + Math.floor(i / N) * C + C / 2;
const near = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
const cellAt = (p) => { const x = Math.floor((p.x - X0) / C), y = Math.floor((p.y - Y0) / C); return x >= 0 && x < N && y >= 0 && y < N ? y * N + x : -1; };

// 找出所有連成 3 個以上的列與行
function runs(k) {
  const R = [];
  for (const [step, line_] of [[1, (a, b) => a * N + b], [N, (a, b) => b * N + a]]) for (let a = 0; a < N; a++) for (let b = 0, n; b < N; b += n) {
    for (n = 1; b + n < N && k[line_(a, b + n)] === k[line_(a, b)]; n++);
    if (n >= 3 && k[line_(a, b)] < CAT) R.push(Array.from({ length: n }, (_, j) => line_(a, b) + j * step));
  }
  return R;
}
// 所有走得通的交換 [a, b, 消除數]
function moves(k) {
  const M = [];
  for (let a = 0; a < N * N; a++) for (const b of [a % N < N - 1 ? a + 1 : -1, a + N < N * N ? a + N : -1]) {
    if (b < 0) continue; const q = [...k]; [q[a], q[b]] = [q[b], q[a]];
    const n = new Set(runs(q).flat()).size + (k[a] === CAT || k[b] === CAT ? N : 0); if (n) M.push([a, b, n]);
  }
  return M;
}

function icon(k, t) {
  if (k === 0) { line(S('M0 34 Q-2 6 0 -26'), '#FFF0C2', 6); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = -18 + i * 17; at(s * 12, y, 1, s * 0.65, () => { fill(el(0, 0, 8, 15), '#FFE27A'); line(el(0, 0, 8, 15), '#7A4A10', 3); }); } fill(el(0, -32, 8, 14), '#FFE27A'); line(el(0, -32, 8, 14), '#7A4A10', 3); }
  else if (k === 1) { for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 0.4; line(S(`M${Math.cos(a) * 25} ${Math.sin(a) * 25} L${Math.cos(a) * 36} ${Math.sin(a) * 36}`), '#FFF3A8', 8); } fill(el(0, 0, 21), '#FFE14D'); line(el(0, 0, 21), '#A84A0A', 4); fill(el(-7, -8, 6, 4, -0.6), '#fff'); }
  else if (k === 2) { const p = poly([[-4, -6], [4, -6], [9, 36], [-9, 36]]); fill(p, '#E8FBFF'); line(p, '#0E5F5A', 3); at(0, -8, 1, t * 1.6, () => { for (let i = 0; i < 3; i++) at(0, 0, 1, i * 2.094, () => { const b = S('M-5 0 Q-12 -28 -2 -34 Q8 -28 5 0Z'); fill(b, '#fff'); line(b, '#0E5F5A', 3); }); }); fill(el(0, -8, 7), GOLD); line(el(0, -8, 7), '#0E5F5A', 3); }
  else if (k === 3) { const p = S('M0 -34 C10 -16 27 0 27 13 C27 29 15 37 0 37 C-15 37 -27 29 -27 13 C-27 0 -10 -16 0 -34Z'); fill(p, '#BDE6FF'); line(p, '#12408A', 4); fill(el(-11, 11, 6, 11, 0.4), '#fff'); }
  else if (k === 4) { const p = S('M-28 26 C-36 -14 -4 -36 32 -30 C36 8 12 36 -28 26Z'); fill(p, '#C8F58A'); line(p, '#1F5F28', 4); line(S('M-30 32 Q-4 6 20 -18 M-8 10 L-10 -6 M4 -3 L18 0'), '#1F5F28', 4); }
  else if (k === STAR) star(0, 0, 36, '#FFD23F', 0.12 * sin(t, 0.6), '#fff');
  else { K.logoCat(-2, 36, 0.35, BLUE); star(24, -18, 14, GOLD, 0.2 * sin(t, 1), '#fff'); }
}
function tile(k, x, y, s, t) {
  at(x, y, s, 0, () => { const [a, b] = TILE[k]; fill(rr(-44, -40, 88, 86, 22), b); fill(rr(-44, -45, 88, 84, 22), a); alpha(0.22, () => fill(rr(-36, -40, 72, 27, 13), '#fff')); if (k === CAT) line(rr(-44, -45, 88, 84, 22), GOLD, 6); icon(k, t); });
}

export default {
  id: 'c14', title: '地球連連看', how: '交換相鄰的方塊，三個一樣就消除，比橘隊先點亮城市！', learn: '「有沒有三個一樣？有就消除，再檢查一次」：這就是條件判斷加上迴圈。',
  bg: 'bg_green_city', use: ['bluecat_front', 'bluecat_cheer', 'bluecat_worry', 'bluecat_point', 'orangecat_front', 'orangecat_cheer', 'orangecat_point', 'orangecat_worry'], time: 0, goals: [40, 75, 100], unit: '%',
  init(g) {
    Object.assign(g, { b: board(g), dy: Array(36).fill(0), phase: 'idle', clock: 0, sel: -1, press: null, sw: null, gone: new Set(), born: [], beam: [], en: 0, rival: 0, farm: 0, harvest: 0, idle: 3, cur: 14, keyed: false, over: 0, cheer: 0, lit: 0, think: 0.8, combo: 0 });
  },
  down(g, p) {
    const i = cellAt(p); g.keyed = false; if (i < 0 || g.phase !== 'idle' || g.over) return;
    if (g.sel >= 0 && near(g.sel, i)) { swap(g, g.sel, i); return; }
    g.press = { i, x: p.x, y: p.y, was: g.sel }; g.sel = i; g.sfx('click');
  },
  move(g, p) {
    const q = g.press; if (!q || !g.ptr.down || g.phase !== 'idle') return; const dx = p.x - q.x, dy = p.y - q.y; if (Math.hypot(dx, dy) < 40) return;
    const i = q.i, j = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (i % N < N - 1 ? i + 1 : -1) : i % N ? i - 1 : -1) : dy > 0 ? (i + N < 36 ? i + N : -1) : i - N;
    g.press = null; if (j >= 0) swap(g, i, j);
  },
  up(g) { const q = g.press; g.press = null; if (!q || g.phase !== 'idle') return; if (g.b[q.i] === CAT) { g.sel = -1; fire(g, q.i); } else if (q.was === q.i) g.sel = -1; },
  key(g, k) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[k];
    if (d) { g.keyed = true; const x = cl((g.cur % N) + d[0], 0, N - 1), y = cl(Math.floor(g.cur / N) + d[1], 0, N - 1), j = y * N + x; if (g.sel === g.cur && j !== g.cur && g.phase === 'idle' && !g.over) swap(g, g.cur, j); g.cur = j; g.sfx('click'); }
    else if (k === 'Space' || k === 'Enter') { g.keyed = true; if (g.phase !== 'idle' || g.over) return; if (g.b[g.cur] === CAT) { g.sel = -1; fire(g, g.cur); } else g.sel = g.sel === g.cur ? -1 : g.cur; g.sfx('click'); }
  },
  update(g, dt) {
    g.clock += dt; g.cheer = Math.max(0, g.cheer - dt); g.beam = g.beam.filter((q) => (q.t += dt) < 0.45);
    if (g.over) { g.over += dt; if (Math.floor(g.over * 5) !== Math.floor((g.over - dt) * 5) && g.score >= 100) g.burst(g.range(140, 660), g.range(190, 300), g.pick([GOLD, '#7BE0FF', '#FF9CC4']), 12); if (g.over > 1.8) g.end({ msg: g.score >= 100 ? '藍隊先點亮整座城市！' : '橘隊先亮燈了，你點亮' }); }
    else { g.rival = Math.min(100, g.rival + dt * (100 / 66) * (0.7 + g.t * 0.01)); if (g.rival >= 100) { g.over = dt; g.sfx('power'); } }
    if (g.phase === 'idle') g.idle += dt;
    else if (g.phase === 'swap' && g.clock >= 0.16) settle(g);
    else if (g.phase === 'back' && g.clock >= 0.75) { g.phase = 'idle'; g.sw = null; }
    else if (g.phase === 'pop' && g.clock >= 0.24) drop(g);
    else if (g.phase === 'fall') {
      let moving = false; for (let i = 0; i < 36; i++) if (g.dy[i] < 0) { g.dy[i] = Math.min(0, g.dy[i] + dt * (500 + g.clock * 2600)); moving = true; }
      if (!moving) { const R = runs(g.b); if (R.length) pop(g, R); else { g.phase = 'idle'; g.idle = 0; g.combo = 0; if (!moves(g.b).length && !g.b.includes(CAT)) { g.b = board(g); g.dy = g.b.map(() => -C * N); g.phase = 'fall'; g.clock = 0; g.pop('重新洗牌！', 400, 690, '#fff', 58); g.sfx('slide'); } } }
    }
  },
  draw(g) {
    K.cover('bg_green_city', 0.5, 0.25); fill(rr(0, 0, 800, 1000), 'rgba(12,30,70,.22)');
    const e = g.score / 100;
    bar(g, 98, '藍隊（你）', g.score, '#2F8CFF', 'bluecat_front'); bar(g, 146, '橘隊', Math.floor(g.rival), '#FF8A1F', 'orangecat_front');
    // 城市：分數每多兩成，多亮一棟
    fill(rr(14, 194, 772, 142, 24), lg(194, 336, `rgb(${lerp(24, 112, e) | 0},${lerp(34, 190, e) | 0},${lerp(84, 245, e) | 0})`, `rgb(${lerp(60, 205, e) | 0},${lerp(60, 238, e) | 0},${lerp(120, 255, e) | 0})`));
    for (let i = 0; i < 5; i++) building(g, i, 214 + i * 93, 330, g.score >= (i + 1) * 20 || (g.score >= 100));
    fill(rr(14, 322, 772, 14, 7), '#4CAF55');
    const blue = g.score >= 100 || g.cheer > 0 ? 'bluecat_cheer' : g.over ? 'bluecat_worry' : 'bluecat_front', org = g.over && g.score < 100 ? 'orangecat_cheer' : g.over ? 'orangecat_worry' : g.rival > 70 ? 'orangecat_point' : 'orangecat_front';
    spr(blue, 76, 332 - (g.cheer > 0 || g.score >= 100 ? 14 * Math.abs(sin(g.t, 2)) : 0), 134); spr(org, 724, 332 - (g.over && g.score < 100 ? 14 * Math.abs(sin(g.t, 2)) : 2 * sin(g.t, 0.8)), 134, { flip: g.rival > 70 && !g.over });
    // 零飢餓農田：8 格小麥
    fill(rr(14, 342, 772, 50, 18), 'rgba(16,24,58,.78)'); text('麥田', 62, 368, 30, { col: '#FFE27A' });
    const planted = g.harvest > 0 && g.t - g.harvest < 0.9 ? 8 : g.farm;
    for (let i = 0; i < 8; i++) { const x = 108 + i * 83; fill(rr(x, 347, 76, 40, 9), '#7A4A24'); line(rr(x, 347, 76, 40, 9), '#B9773A', 3); if (i < planted) for (const dx of [20, 38, 56]) { line(S(`M${x + dx} 383 v-18`), '#8FD05A', 4); fill(el(x + dx, 361 + (dx === 38 ? -3 : 1), 6, 10), '#FFD84D'); } else fill(el(x + 38, 377, 14, 4), 'rgba(255,255,255,.18)'); }
    // 棋盤
    fill(rr(X0 - 14, Y0 - 6, N * C + 28, N * C + 12, 26), 'rgba(16,24,58,.8)');
    for (let i = 0; i < 36; i++) fill(rr(cx(i) - 46, cy(i) - 46, 92, 92, 20), (i + Math.floor(i / N)) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.14)');
    const hint = g.phase === 'idle' && g.idle > 3.5 && !g.over ? moves(g.b)[0] : null;
    K.c.save(); K.c.clip(rr(X0 - 14, Y0 - 6, N * C + 28, N * C + 12, 26));
    for (let i = 0; i < 36; i++) {
      let x = cx(i), y = cy(i) + g.dy[i], s = 1;
      if (g.sw && (i === g.sw[0] || i === g.sw[1])) { const o = i === g.sw[0] ? g.sw[1] : g.sw[0], k = g.phase === 'swap' ? 1 - cl(g.clock / 0.16) : g.phase === 'back' ? Math.sin(cl(g.clock / 0.32) * Math.PI) * 0.6 : 0; x = lerp(cx(i), cx(o), k); y = lerp(cy(i), cy(o), k); }
      if (g.phase === 'pop' && g.gone.has(i)) s = 1 + 0.25 * Math.sin(cl(g.clock / 0.1) * Math.PI) - cl((g.clock - 0.08) / 0.16);
      if (g.phase === 'pop' && g.born.includes(i)) s = back(cl(g.clock / 0.22));
      if (hint && (i === hint[0] || i === hint[1])) { s *= 1 + 0.08 * sin(g.t, 2); fill(rr(cx(i) - 49, cy(i) - 49, 98, 98, 24), `rgba(255,240,150,${0.55 + 0.35 * sin(g.t, 2)})`); }
      if (g.b[i] >= 0 && s > 0.05) tile(g.b[i], x, y, i === g.sel ? s * 1.08 : s, g.t + i * 0.13);
    }
    K.c.restore();
    if (hint) { const [a, b] = hint, k = (g.t * 0.9) % 1; hand(lerp(cx(a), cx(b), out(cl(k * 1.4))) + 14, lerp(cy(a), cy(b), out(cl(k * 1.4))) + 20); }
    if (g.sel >= 0 && g.phase === 'idle') line(rr(cx(g.sel) - 49, cy(g.sel) - 49, 98, 98, 24), '#fff', 7);
    if (g.keyed) line(rr(cx(g.cur) - 52, cy(g.cur) - 52, 104, 104, 26), GOLD, 7);
    // 標誌貓衝過整列
    for (const q of g.beam) { const k = q.t / 0.45, y = Y0 + q.row * C + C / 2, x = lerp(30, 800, out(k)); alpha(1 - k, () => { fill(rr(X0 - 10, y - 40, N * C + 20, 80, 40), 'rgba(255,240,150,.8)'); K.logoCat(x, y + 52, 0.5, BLUE, { rim: '#fff', rot: 0.25 }); }); }
  },
  doodle(g, t, p) {
    [[0, 82, 150, -0.2], [1, 700, 166, 0.15], [3, 66, 262, 0.12], [4, 736, 272, -0.14], [2, 62, 378, -0.08], [5, 738, 388, 0.2]].forEach(([k, x, y, r], i) => { const q = back(cl((t - 0.2 - i * 0.12) / 0.3)); if (q > 0) at(x, y + 7 * sin(t, 0.5, i * 0.2), q * 0.95, r, () => tile(k, 0, 0, 1, t)); });
    spr('bluecat_point', 112, p.y + 36, 200); spr('orangecat_point', 696, p.y + 36, 200, { flip: true });
    const q = back(cl((t - 0.9) / 0.3)); if (q > 0) at(400, p.y - 4, q, -0.04, () => K.pill('藍隊 對 橘隊', 0, 0, 38, { bg: GOLD }));
  },
  // 像小高手：想一下，挑消得比較多的那一步
  bot(g, api) {
    if (g.phase !== 'idle' || g.over || (g.think -= 1 / 60) > 0) return; g.think = 1;
    const cat = g.b.indexOf(CAT); if (cat >= 0) return api.tap(cx(cat), cy(cat));
    const m = moves(g.b).sort((a, b) => b[2] - a[2] || b[0] - a[0])[0]; if (!m) return;
    api.press(cx(m[0]), cy(m[0])); api.drag(cx(m[1]), cy(m[1])); api.release();
  },
};
function hand(x, y) { at(x, y, 1, -0.45, () => { const p = S('M-9 0 Q-9 -10 0 -10 Q9 -10 9 0 L9 24 Q28 20 30 34 L26 58 Q22 70 6 70 L-6 70 Q-18 66 -28 44 Q-30 32 -18 34 L-9 42Z'); line(p, INK, 8); fill(p, '#fff'); }); }
function bar(g, y, name, v, col, face) {
  fill(rr(14, y, 772, 42, 21), 'rgba(16,24,58,.82)'); text(name, 98, y + 22, 30, { col: '#fff', max: 156 });
  fill(rr(184, y + 9, 508, 24, 12), 'rgba(255,255,255,.18)'); if (v > 0) { const w = Math.max(24, 508 * v / 100); fill(rr(184, y + 9, w, 24, 12), col); fill(rr(192, y + 12, w - 16, 6, 3), 'rgba(255,255,255,.45)'); }
  for (let i = 1; i < 5; i++) fill(rr(184 + i * 101.6 - 1, y + 9, 3, 24), 'rgba(16,24,58,.45)');
  text(v + '%', 740, y + 22, 32, { col: '#fff' });
}
function building(g, i, x, y, on) {
  const h = [78, 104, 92, 116, 84][i], w = 68, col = ['#F4F1E8', '#DDF0FF', '#FFF0D6', '#E6F7E0', '#FBE4F0'][i];
  if (on) fill(el(x, y - h / 2, 66, h * 0.8), rg(x, y - h / 2, 80, 'rgba(255,236,130,.75)', 'rgba(255,236,130,0)'));
  const b = rr(x - w / 2, y - h, w, h, 10); fill(b, on ? col : '#4A5480'); line(b, INK, 4); fill(rr(x + w / 2 - 14, y - h + 4, 10, h - 8, 4), 'rgba(20,20,60,.16)');
  for (let r = 0; r < Math.floor((h - 20) / 24); r++) for (const dx of [-24, 6]) { const q = rr(x + dx, y - h + 14 + r * 24, 18, 15, 4); fill(q, on ? '#FFD23F' : '#2B3258'); line(q, INK, 2.5); }
  if (i % 2) { line(S(`M${x} ${y - h} v-20`), INK, 6); at(x, y - h - 22, 1, on ? g.t * 5 : 0.3, () => { for (let k = 0; k < 3; k++) at(0, 0, 1, k * 2.094, () => { const p = S('M-3 0 Q-8 -18 0 -24 Q8 -18 3 0Z'); fill(p, on ? '#fff' : '#9AA3C4'); line(p, INK, 2.5); }); }); }
  else { const p = poly([[x - w / 2 - 4, y - h], [x + w / 2 + 4, y - h], [x + w / 2 - 8, y - h - 14], [x - w / 2 + 8, y - h - 14]]); fill(p, on ? '#2F6FD6' : '#343C66'); line(p, INK, 3.5); for (const dx of [-12, 8]) line(S(`M${x + dx} ${y - h - 2} l4 -10`), 'rgba(255,255,255,.5)', 2.5); }
}
function board(g) {
  for (let n = 0; ; n++) {
    const k = [];
    for (let i = 0; i < 36; i++) { let v; do v = g.int(0, 5); while ((i % N >= 2 && k[i - 1] === v && k[i - 2] === v) || (i >= 2 * N && k[i - N] === v && k[i - 2 * N] === v)); k.push(v); }
    const m = moves(k).length; if (m >= 3 || n > 80) return k;
  }
}
function swap(g, a, b) { g.sel = -1; g.press = null; [g.b[a], g.b[b]] = [g.b[b], g.b[a]]; g.sw = [a, b]; g.phase = 'swap'; g.clock = 0; g.idle = 0; g.sfx('slide'); }
function settle(g) {
  const [a, b] = g.sw, R = runs(g.b), cats = [a, b].filter((i) => g.b[i] === CAT);
  if (!R.length && !cats.length) { [g.b[a], g.b[b]] = [g.b[b], g.b[a]]; g.phase = 'back'; g.clock = 0; g.sfx('bad'); return; }
  pop(g, R, cats); g.sw = null;
}
function fire(g, i) { g.combo = 0; g.idle = 0; pop(g, [], [i]); }
// 消除：R＝連線，cats＝要發動的標誌貓
function pop(g, R, cats = []) {
  const gone = new Set(R.flat()), born = [], q = [...cats];
  for (const r of R) if (r.length >= 4) { const i = r.find((c) => g.sw?.includes(c)) ?? r[1]; if (!born.includes(i)) born.push(i); }
  for (const i of born) gone.delete(i);
  for (const i of q) gone.add(i);
  for (let n = 0; n < q.length; n++) { const row = Math.floor(q[n] / N); g.beam.push({ row, t: 0 }); g.sfx('power'); g.shake(10); for (let x = 0; x < N; x++) { const j = row * N + x; gone.add(j); if (g.b[j] === CAT && !q.includes(j)) q.push(j); } }
  for (let n = born.length - 1; n >= 0; n--) if (gone.has(born[n])) born.splice(n, 1); // 剛好被整列清掉就不生
  let en = 0, wheat = 0, stars = 0; for (const i of gone) { const k = g.b[i]; en += k === STAR ? 2.2 : 1.1; if (k === 0) wheat++; if (k === STAR) stars++; if (k < CAT) g.burst(cx(i), cy(i), TILE[k][0], 5); }
  for (const i of born) { g.b[i] = CAT; g.pop('標誌貓！', cl(cx(i), 180, 620), cy(i) - 60, GOLD, 50); g.sfx('good'); }
  g.combo++; if (g.combo > 1) g.pop(`連鎖 ×${g.combo}`, 400, 640, '#7BE0FF', 54);
  g.farm += wheat; if (g.farm >= 8) { g.farm = Math.min(7, g.farm - 8); g.harvest = g.t; en += 5; g.pop('小麥種滿 8 格！＋5', 400, 440, '#FFE27A', 44); g.sfx('win'); g.cheer = 1.2; }
  if (stars) g.pop('星星能量加倍', 400, 500, '#FFF3A8', 36);
  if (!(g.over && g.rival >= 100)) g.en += en; // 橘隊亮燈後，還在掉落的連鎖不再加分
  const add = Math.min(100, Math.floor(g.en)) - g.score;
  if (add > 0) g.add(add, 400, 240);
  const lit = Math.floor(g.score / 20); if (lit > g.lit) { g.lit = lit; g.cheer = 1.2; g.sfx('good'); }
  if (g.score >= 100 && !g.over) { g.over = 0.001; g.pop('城市全亮了！', 400, 270, GOLD, 70); g.sfx('win'); }
  g.note(67 + Math.min(12, g.combo * 3), 0.2, 0.08); g.gone = gone; g.born = born; g.sw = null; g.phase = 'pop'; g.clock = 0;
}
function drop(g) {
  for (let x = 0; x < N; x++) {
    const keep = []; for (let y = N - 1; y >= 0; y--) { const i = y * N + x; if (!g.gone.has(i)) keep.push([g.b[i], y]); }
    let fresh = N - keep.length;
    for (let y = N - 1, n = 0; y >= 0; y--, n++) { const i = y * N + x; if (n < keep.length) { g.b[i] = keep[n][0]; g.dy[i] = -(y - keep[n][1]) * C; } else { g.b[i] = g.int(0, 5); g.dy[i] = -fresh * C; } }
  }
  g.gone = new Set(); g.born = []; g.phase = 'fall'; g.clock = 0; g.sfx('tick');
}
