// 陪你走一段：標誌貓帶隊走在桌上地圖，撿到書本、字母、積木就多一個孩子，帶到學校得分
import * as K from '../js/kit.js';
const { cl, lerp, out, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, shade, at, TAU, INK } = K;
const BOX = { x0: 84, x1: 716, y0: 236, y1: 932 }; // 領隊能走的範圍（腳底）
const KIDS = ['girl_run', 'hoodie_run', 'headset_run', 'pinkgirl_front', 'redboy_cheer'];
const SPOTS = [[590, 330], [205, 800], [200, 330], [595, 800], [400, 300]]; // 學校門口
const GAP = 64, SPEED = 232;

export default {
  id: 'a01', title: '陪你走一段', how: '拖曳帶路，撿書本、字母、積木邀孩子加入，再一起走到學校！', learn: '隊伍裡每個人照著前面的路線走：把位置記下來、一個接一個重播。',
  bg: 'bg_toyroom', use: KIDS, time: 30, goals: [5, 10, 15], unit: ' 人到校',
  init(g) {
    Object.assign(g, { px: 400, py: 640, a: -Math.PI / 2, aim: -Math.PI / 2, go: false, path: [{ x: 400, y: 640, s: 0 }], s: 0, team: [], items: [], enter: [], spot: 0, safe: 0, ball: null, nextBall: 11, happy: 0, kidN: 0, lag: 0, face: 1 });
    g.items.push({ x: 400, y: 500, k: 0, t: 0 });
    while (g.items.length < 4) spawn(g);
  },
  down(g, p) { steer(g, p); }, move(g, p) { if (g.ptr.down) steer(g, p); },
  update(g, dt) {
    g.safe = Math.max(0, g.safe - dt); g.happy = Math.max(0, g.happy - dt);
    const ax = g.axis(), ay = g.axisY(); if (ax || ay) { g.aim = Math.atan2(ay, ax); g.go = true; }
    if (g.ptr.down) steer(g, g.ptr);
    for (const it of g.items) it.t += dt;
    for (const e of g.enter) e.t += dt; g.enter = g.enter.filter((e) => e.t < 0.7);
    if (g.go) walk(g, dt);
    // 撿東西：多一個孩子
    for (const it of g.items) if (it.t > (it.kid != null ? 1 : 0.15) && Math.hypot(g.px - it.x, g.py - 30 - it.y) < 62) {
      it.got = 1; g.team.push(it.kid ?? g.kidN++ % KIDS.length); g.note(64 + Math.min(12, g.team.length) * 2); g.sfx('pop'); g.burst(it.x, it.y, '#FFD45C', 10); g.pop(['看書', '學字母', '疊積木'][it.k] ?? '回來了', it.x, it.y - 40, '#fff', 40);
    }
    g.items = g.items.filter((it) => !it.got); while (g.items.filter((it) => it.kid == null).length < 4) spawn(g);
    // 到學校
    const [sx, sy] = SPOTS[g.spot];
    if (g.team.length && Math.hypot(g.px - sx, g.py - sy) < 80) arrive(g, sx, sy);
    yarn(g, dt);
  },
  draw(g) {
    K.cover('bg_toyroom', 0.5, 0.9); map();
    const [sx, sy] = SPOTS[g.spot]; school(g, sx, sy);
    for (const it of g.items) thing(g, it);
    // 依前後順序畫隊伍
    const list = g.team.map((k, i) => { const q = along(g, GAP * (i + 1)); return { y: q.y, f: () => kid(g, k, q.x, q.y, q.dx, i) }; });
    list.push({ y: g.py + 1, f: () => leader(g) }); list.sort((a, b) => a.y - b.y).forEach((d) => d.f());
    for (const e of g.enter) { const q = cl(e.t / 0.7); at(lerp(e.x, sx, out(q)), lerp(e.y, sy - 20, out(q)) - 90 * Math.sin(q * Math.PI), 1 - 0.7 * q, 0, () => spr(KIDS[e.k], 0, 0, 92)); }
    if (g.ball) ball(g, g.ball);
    fill(rr(250, 918, 300, 54, 27), 'rgba(16,30,70,.85)'); text(g.team.length ? `隊伍 ${g.team.length} 人，往學校走` : '先去撿東西邀孩子', 400, 946, 30, { col: '#fff', max: 276 });
    if (!g.go) { text('按住地圖，往那裡走', 400, 740 + 6 * sin(g.t, 1), 44, { col: '#fff', out: INK, ow: 11 }); }
  },
  doodle(g, t, p) {
    const fx = p.x + 117 * p.s, fy = p.y - 189 * p.s;
    line(K.S(`M${fx} ${fy + 8} L${fx} ${fy - 74}`), INK, 8); const w = 6 * sin(t, 1.2); const flag = K.S(`M${fx + 4} ${fy - 74} Q${fx + 42} ${fy - 80 + w} ${fx + 82} ${fy - 62} Q${fx + 42} ${fy - 48 + w} ${fx + 4} ${fy - 42}Z`); fill(flag, '#FF6B5E'); line(flag, '#fff', 4);
    for (let i = 0; i < 4; i++) { const x = 92 + i * 96 + 5 * sin(t, 0.4, i * 0.2), y = 590 - 9 * Math.abs(sin(t, 1.3, i * 0.17)); shade(x, 590, 60); spr(KIDS[i], x, y, 108); }
    book(92, 270, 1.1, -0.25 + 0.08 * sin(t, 0.5)); letter(710, 250, 1.1, 0.2); block(712, 500 + 6 * sin(t, 0.6), 1.1, -0.15);
  },
  bot(g, api) {
    g.lag -= 1 / 60; if (g.lag > 0) return; g.lag = 0.1;
    let [tx, ty] = SPOTS[g.spot];
    const near = g.items.map((it) => [Math.hypot(it.x - g.px, it.y + 30 - g.py), it]).sort((a, b) => a[0] - b[0])[0];
    const home = Math.hypot(tx - g.px, ty - g.py);
    if (g.team.length === 0 || (g.team.length < 5 && g.left > 4 && near && near[0] < home + 90)) { tx = near[1].x; ty = near[1].y + 30; }
    api.press(tx, ty); api.release();
  },
};

function steer(g, p) { const dx = p.x - g.px, dy = p.y - (g.py - 40); if (Math.hypot(dx, dy) < 26) return; g.aim = Math.atan2(dy, dx); if (!g.go) { g.go = true; g.a = g.aim; g.sfx('pop'); } }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function walk(g, dt) {
  g.a += cl(wrap(g.aim - g.a), -6.5 * dt, 6.5 * dt);
  let x = g.px + Math.cos(g.a) * SPEED * dt, y = g.py + Math.sin(g.a) * SPEED * dt;
  // 撞到桌邊：沿著邊滑開
  if (x < BOX.x0 || x > BOX.x1) { x = cl(x, BOX.x0, BOX.x1); slide(g, Math.PI / 2 * (Math.sin(g.a) >= 0 ? 1 : -1)); }
  if (y < BOX.y0 || y > BOX.y1) { y = cl(y, BOX.y0, BOX.y1); slide(g, Math.cos(g.a) >= 0 ? 0 : Math.PI); }
  const d = Math.hypot(x - g.px, y - g.py); g.px = x; g.py = y; if (Math.abs(Math.cos(g.a)) > 0.3) g.face = Math.sign(Math.cos(g.a));
  if (d > 0.01) { g.s += d; g.path.push({ x, y, s: g.s }); }
  const keep = g.s - GAP * (g.team.length + 2); while (g.path.length > 2 && g.path[1].s < keep) g.path.shift();
  // 撞到自己的隊伍：只散開後面幾個
  if (g.safe <= 0) for (let i = 3; i < g.team.length; i++) { const q = along(g, GAP * (i + 1)); if (Math.hypot(q.x - x, q.y - y) < 30) { scatter(g, i, '哎呀，撞到隊伍了'); break; } }
}
const slide = (g, dir) => { g.a += cl(wrap(dir - g.a), -0.25, 0.25); };
function along(g, back_) { // 沿著走過的路往回 back_ 像素的位置
  const want = g.s - back_, P = g.path; let i = P.length - 1; while (i > 0 && P[i - 1].s > want) i--;
  const b = P[i], a = P[Math.max(0, i - 1)], k = b.s > a.s ? cl((want - a.s) / (b.s - a.s)) : 0;
  if (want < P[0].s) return { x: P[0].x, y: P[0].y, dx: 0 };
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), dx: b.x - a.x };
}
function scatter(g, from, msg) {
  const lost = g.team.slice(from, from + 3), n = g.team.length - from;
  if (n <= 0) return;
  lost.forEach((k, i) => { const q = along(g, GAP * (from + i + 1)); g.items.push({ x: cl(q.x + g.range(-110, 110), 90, 710), y: cl(q.y + g.range(-110, 110), 210, 890), k: 3, kid: k, t: 0, fx: q.x, fy: q.y }); });
  g.team.splice(from, 3); g.safe = 1.6; g.sfx('thud'); g.shake(10); g.pop(msg, 400, 200, '#FFB3A8', 42);
}
function arrive(g, sx, sy) {
  const n = g.team.length, before = Math.floor(g.score / 5);
  g.team.forEach((k, i) => { const q = along(g, GAP * (i + 1)); g.enter.push({ k, x: q.x, y: q.y, t: -i * 0.05 }); });
  g.team = []; g.add(n, sx, sy - 150); g.sfx('power'); g.burst(sx, sy - 60, '#FF8FB1', 16); g.happy = 1.2;
  if (Math.floor(g.score / 5) > before) g.pop('得到一顆星！', 400, 480, '#FFE37A', 56);
  g.spot = (g.spot + 1) % SPOTS.length;
  const [nx, ny] = SPOTS[g.spot]; g.items = g.items.filter((it) => it.kid != null || Math.hypot(it.x - nx, it.y - ny + 60) > 150); // 新學校的位置不壓到東西
}
function spawn(g) {
  const [sx, sy] = SPOTS[g.spot]; let x = 0, y = 0;
  for (let i = 0; i < 30; i++) { x = g.range(110, 690); y = g.range(250, 880); if (Math.hypot(x - g.px, y - g.py) > 150 && Math.hypot(x - sx, y - sy + 40) > 150 && g.items.every((it) => Math.hypot(x - it.x, y - it.y) > 120)) break; }
  g.items.push({ x, y, k: g.int(0, 2), t: 0 });
}
function yarn(g, dt) {
  if (!g.ball) { g.nextBall -= dt; if (g.nextBall <= 0) { const d = g.rnd() < 0.5 ? 1 : -1; g.ball = { x: d > 0 ? -60 : 860, y: g.range(330, 820), d, wait: 1, t: 0 }; g.sfx('tick'); } return; }
  const b = g.ball; if (b.wait > 0) { b.wait -= dt; return; }
  b.t += dt; b.x += b.d * 230 * dt;
  if (g.safe <= 0) for (let i = 0; i < g.team.length; i++) { const q = along(g, GAP * (i + 1)); if (Math.hypot(q.x - b.x, q.y - 30 - b.y) < 52) { scatter(g, i, '毛線球滾過來了'); break; } }
  if (b.x < -80 || b.x > 880) { g.ball = null; g.nextBall = g.range(6, 9); }
}

function map() {
  fill(rr(30, 120, 740, 870, 30), 'rgba(90,50,20,.35)'); fill(rr(30, 108, 740, 870, 30), '#FFF2CF'); line(rr(44, 122, 712, 842, 22), '#D9B36C', 6);
  for (const d of ['M60 480 C220 380 330 620 520 500 S700 430 750 520', 'M260 130 C200 300 520 340 470 560 S250 800 330 960']) { line(K.S(d), '#F0D59A', 62); K.c.save(); K.c.setLineDash([20, 22]); line(K.S(d), '#fff', 7); K.c.restore(); }
  fill(K.S('M560 640 C640 590 735 630 730 690 S640 740 590 710 S520 670 560 640Z'), '#A9DDF2'); line(K.S('M600 670 q18 -12 36 0 t36 0'), '#fff', 5);
  for (const [x, y] of [[90, 200], [130, 232], [700, 530], [95, 610], [125, 640], [460, 870], [720, 200], [380, 170]]) { fill(el(x, y + 22, 22, 7), 'rgba(80,60,20,.18)'); line(K.S(`M${x} ${y + 2} v20`), '#B07A45', 8); fill(el(x, y - 8, 22, 24), '#9FD37A'); fill(el(x - 6, y - 16, 8, 9), '#C2E89E'); }
  for (let i = 0; i < 26; i++) fill(el(70 + K.hash(i) * 660, 150 + K.hash(i + 40) * 790, 4), '#E3C27F');
}
function school(g, x, y) {
  const near = g.team.length > 0, hop = g.happy > 0 ? Math.abs(sin(g.t, 3)) * 8 * g.happy : 0;
  if (near) { K.c.save(); K.c.setLineDash([14, 12]); K.c.lineDashOffset = -g.t * 30; fill(el(x, y, 82, 44), 'rgba(255,200,60,.3)'); line(el(x, y, 82, 44), '#F59E0B', 6); K.c.restore(); }
  at(x, y - hop, 1, 0, () => {
    fill(el(0, 4, 92, 16), 'rgba(80,60,20,.22)');
    const wall = rr(-70, -66, 140, 68, 8); fill(wall, '#FFE0B8'); line(wall, '#A86A2C', 5);
    for (const d of [-1, 1]) { fill(rr(d * 46 - 15, -52, 30, 28, 6), '#8FD3F5'); line(rr(d * 46 - 15, -52, 30, 28, 6), '#fff', 4); }
    fill(rr(-19, -44, 38, 46, 16), '#B5622E'); fill(el(9, -20, 4), '#FFE37A');
    K.logoA(0, -62, 0.6, '#E8564A', { rim: '#fff', rw: 10 });
    fill(rr(-42, 8, 84, 40, 14), '#fff'); line(rr(-42, 8, 84, 40, 14), '#A86A2C', 4); text('學校', 0, 30, 30, { col: '#8A4B12' });
    const n = Math.min(3, Math.floor(g.score / 5)); for (let i = 0; i < n; i++) star((i - (n - 1) / 2) * 40, -188 - (i === 1 && n === 3 ? 10 : 0), 18, K.GOLD, 0.1 * sin(g.t, 0.7, i * 0.3), '#fff');
  });
}
function book(x, y, s, r = 0) { at(x, y, s, r, () => { fill(rr(-30, -24, 60, 52, 8), '#1E5E99'); fill(rr(-30, -30, 60, 52, 8), '#2FA4E7'); line(rr(-30, -30, 60, 52, 8), INK, 4); fill(rr(-18, -30, 6, 52), '#BFE8FF'); fill(rr(-4, -18, 26, 16, 4), '#fff'); fill(rr(-24, 18, 50, 8), '#FFF8E0'); }); }
function letter(x, y, s, r = 0) { at(x, y, s, r, () => { fill(rr(-28, -22, 56, 56, 14), '#C2410C'); fill(rr(-28, -30, 56, 56, 14), '#FF9A3D'); line(rr(-28, -30, 56, 56, 14), INK, 4); text('A', 0, -1, 44, { col: '#fff', out: '#C2410C', ow: 9 }); }); }
function block(x, y, s, r = 0) { at(x, y, s, r, () => { for (const d of [-13, 13]) { fill(rr(d - 9, -32, 18, 14, 6), '#6CC24A'); line(rr(d - 9, -32, 18, 14, 6), INK, 3); } fill(rr(-30, -14, 60, 44, 8), '#2F7D32'); fill(rr(-30, -22, 60, 44, 8), '#6CC24A'); line(rr(-30, -22, 60, 44, 8), INK, 4); fill(rr(-22, -16, 44, 9, 4), 'rgba(255,255,255,.4)'); }); }
function thing(g, it) {
  if (it.kid != null) { const q = out(it.t / 0.5), x = lerp(it.fx, it.x, q), y = lerp(it.fy, it.y, q) + 30; shade(x, y, 60); spr(KIDS[it.kid], x, y - (q < 1 ? 70 * Math.sin(q * Math.PI) : 0), 90, { rot: 0.12 * sin(g.t, 2) }); if (q >= 1) text('？', x + 28, y - 100, 40, { col: '#fff', out: INK }); return; }
  const bob = 5 * sin(g.t, 1, it.x / 90), k = back(cl(it.t / 0.35));
  fill(el(it.x, it.y + 34, 32, 9), 'rgba(80,60,20,.22)'); fill(el(it.x, it.y, 46), 'rgba(255,255,255,.75)'); line(el(it.x, it.y, 46), '#FBB02D', 4);
  [book, letter, block][it.k](it.x, it.y + bob, k, 0.1 * sin(g.t, 0.6, it.y / 70));
}
function kid(g, k, x, y, dx, i) { const step = g.go ? Math.abs(sin(g.t, 2.6, i * 0.3)) : 0; shade(x, y, 56); spr(KIDS[k], x, y - 7 * step, 92, { flip: dx < -0.2, rot: 0.04 * sin(g.t, 2.6, i * 0.3), sy: 1 - 0.04 * (1 - step) }); }
function leader(g) {
  const step = g.go ? Math.abs(sin(g.t, 2.6)) : 0, flash = g.safe > 0 && sin(g.t, 8) > 0;
  fill(el(g.px, g.py, 48, 16), 'rgba(255,200,40,.55)'); shade(g.px, g.py, 70);
  K.logoCat(g.px, g.py - 9 * step, 0.62, flash ? '#6FB7EA' : K.BLUE, { rim: '#fff', rw: 12, flip: g.face > 0, rot: 0.07 * sin(g.t, 2.6) * (g.go ? 1 : 0.2) });
}
function ball(g, b) {
  if (b.wait > 0) { alpha(0.6 + 0.4 * sin(g.t, 4), () => { const x = b.d > 0 ? 72 : 728; fill(el(x, b.y, 30), '#E8564A'); text('！', x, b.y + 2, 42, { col: '#fff' }); }); return; }
  fill(el(b.x, b.y + 38, 34, 10), 'rgba(80,60,20,.25)');
  line(K.S(`M${b.x} ${b.y + 32} q${-b.d * 40} 12 ${-b.d * 90} -2`), '#E0569A', 6);
  at(b.x, b.y, 1, b.t * b.d * 6, () => { fill(el(0, 0, 38), '#F473B0'); line(el(0, 0, 38), '#A8336B', 4); for (const d of ['M-30 -18 Q0 0 30 -18', 'M-36 4 Q0 24 36 4', 'M-14 -34 Q6 0 -14 34', 'M14 -34 Q32 0 14 34']) line(K.S(d), '#C83C80', 4); fill(el(-12, -14, 8), 'rgba(255,255,255,.45)'); });
}
