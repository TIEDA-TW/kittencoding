// 圓塔疊疊樂：一圈石磚環左右滑進來，點一下放下；沒對準的部分會切掉，完美對準會變大（等角視圖）
import * as K from '../js/kit.js';
const { W, H, cl, lerp, out, back, sin, fill, line, rr, el, text, spr, star, alpha, poly, rg, TAU } = K;
const TH = 34, TOPY = 560, FAR = 250, PERF = 13; // 一層高、塔頂在畫面的位置、滑入距離、完美容許誤差
// 每 10 層換一種磚：[頂面, 側面, 暗面, 名字]
const MAT = [['#C9D3E4', '#97A3BA', '#6B7690', '石磚'], ['#F2A27E', '#CF6B4C', '#9C452F', '紅磚'], ['#9BEAD8', '#4FBBAA', '#2E877B', '青晶磚'], ['#FFE3A1', '#E3B45C', '#B08234', '沙岩'], ['#D3B8FF', '#9D7BE0', '#6E4FB0', '紫晶磚'], ['#FFD65A', '#EAA517', '#B57807', '金磚']];
const mat = (i) => MAT[Math.floor(Math.max(0, i - 1) / 10) % MAT.length];
const P = (x, z, y) => [400 + (x - z) * 0.866, y + (x + z) * 0.5];

export default {
  id: 'c21', title: '圓塔疊疊樂', how: '石磚環滑到塔的正上方時點一下，疊得越準塔越高！', learn: '「重複往上疊，每次高度加 1」：迴圈負責重複，變數記住高度。',
  bg: 'bg_stars', use: ['vrcat_build', 'vrcat_cheer', 'vrcat_front'], time: 60, goals: [10, 20, 32], unit: ' 層',
  init(g) { Object.assign(g, { layers: [{ x: 0, z: 0, r: 115 }], cuts: [], cam: 0, side: 1, combo: 0, cat: 9, good: 9, m: null, phase: 'slide', clock: 0 }); spawn(g); },
  down(g) { drop(g); },
  key(g, k) { if (k === 'Space' || k === 'Enter' || k === 'ArrowDown' || k === 'Digit1') drop(g); },
  update(g, dt) {
    g.clock += dt; g.cat += dt; g.good += dt;
    g.cam += (g.layers.length - 1 - g.cam) * Math.min(1, dt * 8);
    for (const c of g.cuts) { c.t += dt; c.vy += 1500 * dt; c.dy += c.vy * dt; c.dx += c.vx * dt; }
    g.cuts = g.cuts.filter((c) => c.t < 1.1);
    const m = g.m;
    if (g.phase === 'slide') { m.pos += m.v * dt; if (Math.abs(m.pos) > FAR) { m.v *= -1; m.pos = cl(m.pos, -FAR, FAR); } }
    else if (g.clock > 0.13) land(g);
  },
  draw(g) {
    const n = g.layers.length - 1;
    K.cover('bg_stars', 0.5, 1 - cl(g.cam / 60), 1.15);
    fill(rr(0, 0, W, H), `rgba(12,16,50,${0.18 + 0.2 * cl(g.cam / 40)})`);
    const Y = (i) => TOPY + (g.cam - i) * TH;
    // 底座：A
    const base = Y(0) + TH;
    if (base < H + 40) { fill(el(400, base + 318, 300, 46), 'rgba(10,12,40,.45)'); K.logoA(400, base + 325, 1.72, K.BLUE, { rim: '#fff', rw: 8 }); }
    for (let i = 0; i < g.layers.length; i++) { const y = Y(i); if (y > -80 && y < H + 120) { const L = g.layers[i]; ring(L.x, L.z, L.r, y, mat(i), i); } }
    // 每 10 層的星星
    for (let i = 10; i <= n; i += 10) { const y = Y(i); if (y > 230 && y < 740) { const x = i % 20 ? 660 : 140; star(x, y, 26, K.GOLD, g.t + i, '#fff'); text(`${i} 層`, x, y + 50, 30, { col: '#fff', out: K.INK }); } }
    const top = g.layers[n];
    if (g.phase === 'slide' || g.phase === 'drop') {
      const m = g.m, x = m.axis ? top.x : top.x + m.pos, z = m.axis ? top.z + m.pos : top.z, lift = g.phase === 'drop' ? 30 * (1 - cl(g.clock / 0.13)) : 30, y = Y(n + 1);
      const [tx, ty] = P(top.x, top.z, Y(n)); K.c.setLineDash([10, 12]); line(el(tx, ty - 2, top.r * 1.225, top.r * 0.707), Math.abs(m.pos) < PERF ? '#FFE066' : 'rgba(255,255,255,.6)', 5); K.c.setLineDash([]);
      ring(x, z, m.r, y - lift, mat(n + 1), n + 1);
    }
    if (g.good < 0.6) { const [x, y] = P(top.x, top.z, Y(n)), q = g.good / 0.6; alpha(1 - q, () => { line(el(x, y, top.r * 1.225 * (1 + q * 0.7), top.r * 0.707 * (1 + q * 0.7)), '#FFF3A8', 10); }); }
    for (const c of g.cuts) alpha(1 - c.t / 1.1, () => K.at(c.dx, c.dy, 1, 0, () => crescent(c, Y(c.i))));
    // 貓坐上塔頂放星星
    if (g.cat < 1.8 && n >= 10) { const [x, y] = P(top.x, top.z, Y(n)), k = back(cl(g.cat / 0.35)); K.logoCat(x, y + 8, 0.72 * k, K.BLUE, { rim: '#fff', rw: 10 }); star(x - 56, y - 140 - 30 * out(g.cat), 30 * k, K.GOLD, g.t * 3, '#fff'); }
    // 科迪眼鏡貓
    spr(g.good < 0.8 ? 'vrcat_cheer' : g.phase === 'drop' ? 'vrcat_front' : 'vrcat_build', 92, 985 - 14 * Math.max(0, Math.sin(cl(g.good / 0.4) * Math.PI)), 190);
    K.pill(`高度＝${n}`, 400, 134, 48, { w: 270 });
    text(mat(n + 1)[3], 400, 204, 30, { col: '#fff', out: K.INK });
    if (g.combo > 1) text(`完美連續 ${g.combo}`, 650, 140, 34, { col: '#FFE066', out: K.INK });
    if (n === 0) text('對齊虛線圈，點一下！', 400, 260, 38, { col: '#fff', out: K.INK });
  },
  doodle(g, t, p) {
    const sway = Math.sin(t * 1.6) * 120;
    for (let i = 0; i < 4; i++) ring(0, 0, 76 - i * 3, p.y + 24 - i * 30, MAT[i < 2 ? 0 : i === 2 ? 1 : 2], i);
    ring(sway / 1.2, 0, 64, 150 + sway * 0.1, MAT[5], 1);
    spr('vrcat_build', 108, p.y + 36, 200, { rot: 0.04 * sin(t, 0.6) }); star(690, 200, 30, K.GOLD, t, '#fff');
  },
  bot(g, api) { const aim = (K.hash(g.layers.length + 3) - 0.5) * 44; if (g.phase === 'slide' && g.clock > 0.45 && Math.abs(g.m.pos - aim) < 8) api.tap(400, 500); }, // 像人一樣，每層都有一點誤差
};
function spawn(g) {
  const n = g.layers.length - 1; g.side = -g.side; g.phase = 'slide'; g.clock = 0;
  g.m = { axis: n % 2, pos: -FAR * g.side, v: Math.min(430, 230 + n * 7) * g.side, r: g.layers[n].r };
}
function drop(g) { if (g.phase !== 'slide' || g.clock < 0.42) return; g.phase = 'drop'; g.clock = 0; g.sfx('click'); }
function land(g) {
  const n = g.layers.length - 1, top = g.layers[n], m = g.m, d = m.pos, a = Math.abs(d), y = TOPY + (g.cam - n - 1) * TH;
  const ux = m.axis ? 0 : Math.sign(d), uz = m.axis ? Math.sign(d) : 0, sx = (ux - uz) * 110;
  if (a >= top.r * 1.5) { // 整圈落空
    g.cuts.push({ x: top.x + ux * a, z: top.z + uz * a, r: m.r, whole: true, i: n + 1, ux, uz, d: a, t: 0, dx: 0, dy: 0, vx: sx, vy: -120, mat: mat(n + 1) });
    g.combo = 0; g.left = Math.max(0.05, g.left - 2); g.sfx('bad'); g.shake(14); g.pop('掉下去了！少 2 秒', 400, 330, '#FF8A7A', 52); spawn(g); return;
  }
  let L;
  if (a <= PERF) { g.combo++; L = { x: top.x, z: top.z, r: Math.min(130, top.r + 5) }; g.good = 0; g.note(60 + Math.min(g.combo, 12) * 2); g.pop('完美！', 400, 330, '#FFE066', 66); }
  else {
    g.combo = 0; L = { x: top.x + (ux * a) / 2, z: top.z + (uz * a) / 2, r: top.r - a * 0.34 };
    g.cuts.push({ x: top.x, z: top.z, r: top.r, i: n + 1, ux, uz, d: a, t: 0, dx: 0, dy: 0, vx: sx, vy: -90, mat: mat(n + 1) }); g.sfx('slide');
  }
  g.layers.push(L); g.add(1, ...P(L.x, L.z, y)); g.sfx('thud'); g.shake(a <= PERF ? 5 : 9);
  if (L.r < 40) { // 太細：拆掉幾層、重新加寬
    g.layers.length = Math.max(1, g.layers.length - 5); g.layers.at(-1).r = Math.max(g.layers.at(-1).r, 90); g.score = g.layers.length - 1; g.left = Math.max(0.05, g.left - 2); g.sfx('bad'); g.shake(18); g.pop('太細了！拆掉幾層重蓋', 400, 400, '#FF8A7A', 50);
  } else if ((g.layers.length - 1) % 10 === 0) { g.cat = 0; g.sfx('win'); g.pop(`蓋到 ${g.layers.length - 1} 層！`, 400, 440, '#fff', 60); }
  spawn(g);
}
// 一圈石磚：x,z 是地面座標、y 是頂面的畫面高度
function ring(x, z, r, y, [a, b, d], i) {
  const [cx, cy] = P(x, z, y), rx = r * 1.225, ry = r * 0.707;
  const side = new Path2D(); side.ellipse(cx, cy + TH, rx, ry, 0, 0, Math.PI); side.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); side.closePath();
  fill(side, b); const shade = new Path2D(); shade.ellipse(cx, cy + TH, rx, ry, 0, 0, Math.PI / 2); shade.ellipse(cx, cy, rx, ry, 0, Math.PI / 2, 0, true); fill(shade, d);
  for (let k = 0; k < 7; k++) { const q = ((k + (i % 2) * 0.5) / 7) * Math.PI + 0.12; if (q >= Math.PI) continue; const px = cx + rx * Math.cos(q), py = cy + ry * Math.sin(q); line(poly([[px, py + 3], [px, py + TH - 2]]), 'rgba(30,30,60,.45)', 4); }
  line(side, K.INK, 4);
  const top = el(cx, cy, rx, ry); fill(top, a);
  for (let k = 0; k < 12; k++) { const q = ((k + (i % 2) * 0.5) / 12) * TAU; line(poly([[cx + rx * 0.6 * Math.cos(q), cy + ry * 0.6 * Math.sin(q)], [cx + rx * Math.cos(q), cy + ry * Math.sin(q)]]), 'rgba(30,30,60,.3)', 3); }
  const hole = el(cx, cy, rx * 0.6, ry * 0.6); fill(hole, d); fill(el(cx, cy + ry * 0.1, rx * 0.52, ry * 0.46), b); line(hole, 'rgba(30,30,60,.55)', 4);
  line(el(cx, cy - 2, rx * 0.86, ry * 0.86), 'rgba(255,255,255,.4)', 3); line(top, K.INK, 4);
}
// 切掉的月牙（整圈落空就畫整個圓）
function crescent(c, y) {
  if (c.whole) { ring(c.x, c.z, c.r, y, c.mat, c.i); return; }
  const th = Math.acos(cl(c.d / (2 * c.r), 0, 1)), dir = Math.atan2(c.uz, c.ux), pts = [];
  const add = (ox, q) => pts.push(P(c.x + c.ux * ox + Math.cos(dir + q) * c.r, c.z + c.uz * ox + Math.sin(dir + q) * c.r, y));
  for (let k = 0; k <= 16; k++) add(c.d, lerp(-(Math.PI - th), Math.PI - th, k / 16));
  for (let k = 0; k <= 16; k++) add(0, lerp(th, -th, k / 16));
  const low = poly(pts.map(([px, py]) => [px, py + TH])), top = poly(pts);
  fill(low, c.mat[2]); line(low, K.INK, 4); pts.forEach(([px, py], k) => { const [qx, qy] = pts[(k + 1) % pts.length]; fill(poly([[px, py], [qx, qy], [qx, qy + TH], [px, py + TH]]), c.mat[2]); }); // 側面 fill(top, c.mat[0]); line(top, K.INK, 4);
}
