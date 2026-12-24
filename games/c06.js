// 甩掉追蹤機：拖著機甲跑，讓追著你的無人機互相撞在一起
import * as K from '../js/kit.js';
const { W, H, cl, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, at, TAU, INK } = K;
const X0 = 62, X1 = 738, Y0 = 262, Y1 = 920, PR = 28, DR = 29, CORNERS = [[120, 330], [680, 330], [120, 860], [680, 860]];

export default {
  id: 'c06', title: '甩掉追蹤機', how: '拖著機甲閃躲，讓追蹤機自己撞在一起！撿星星放脈衝。', learn: '追蹤機一直重複「朝你的位置移動」；血量變了，血量條的長度就跟著算一次。',
  bg: 'bg_neon', use: ['mech_front', 'mech_ready', 'mech_left', 'mech_point'], time: 50, goals: [50, 130, 220], unit: ' 分',
  init(g) {
    Object.assign(g, { x: 400, y: 590, tx: 400, ty: 590, lx: 0, ly: 0, hp: 100, show: 100, foes: [], stars6: null, starIn: 3, spawnIn: 2.6, safe: 0, cast: 0, rings: [], booms: [], crash: 0, combo: 0, comboT: 0, heal: { i: 1, cd: 0 }, dir: 0, moving: 0 });
    for (const x of [X0, X1]) g.foes.push(drone(g, x, 590, 0.2));
  },
  down(g, p) { g.lx = p.x; g.ly = p.y; g.tx = g.x; g.ty = g.y; },
  move(g, p) { if (!p.down) return; g.tx = cl(g.tx + (p.x - g.lx) * 1.35, X0, X1); g.ty = cl(g.ty + (p.y - g.ly) * 1.35, Y0, Y1); g.lx = p.x; g.ly = p.y; },
  update(g, dt) {
    const ax = g.axis(), ay = g.axisY();
    if (ax || ay) { const n = Math.hypot(ax, ay); g.tx = cl(g.x + (ax / n) * 40, X0, X1); g.ty = cl(g.y + (ay / n) * 40, Y0, Y1); }
    const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy), step = Math.min(d, 390 * dt);
    g.moving = d > 3 ? 1 : 0; if (d > 0.01) { g.x += (dx / d) * step; g.y += (dy / d) * step; if (Math.abs(dx) > 8) g.dir = Math.sign(dx); }
    g.safe = Math.max(0, g.safe - dt); g.cast = Math.max(0, g.cast - dt); g.comboT -= dt; if (g.comboT <= 0) g.combo = 0;
    g.show += (g.hp - g.show) * Math.min(1, dt * 6); g.heal.cd = Math.max(0, g.heal.cd - dt);
    // 生追蹤機
    g.spawnIn -= dt; const most = Math.min(9, 3 + Math.floor(g.t / 7));
    if (g.spawnIn <= 0 && g.foes.length < most) { g.spawnIn = Math.max(0.55, 1.35 - g.t * 0.017); let x, y, n = 0; do { const e = g.int(0, 3); x = e < 2 ? g.range(X0, X1) : e === 2 ? X0 : X1; y = e >= 2 ? g.range(Y0, Y1) : e === 0 ? Y0 : Y1; } while (++n < 12 && K.dist(x, y, g.x, g.y) < 330); g.foes.push(drone(g, x, y, 0.8)); }
    const top = Math.min(265, 140 + g.t * 2.6);
    for (const f of g.foes) {
      f.age += dt; if (f.wait > 0) { f.wait -= dt; continue; }
      const ux = g.x - f.x, uy = g.y - f.y, u = Math.hypot(ux, uy) || 1;
      f.vx += ((ux / u) * top * f.k - f.vx) * f.turn * dt; f.vy += ((uy / u) * top * f.k - f.vy) * f.turn * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    }
    // 追蹤機互撞
    const live = g.foes.filter((f) => f.wait <= 0);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j]; if (a.dead || b.dead || K.dist(a.x, a.y, b.x, b.y) > DR * 2) continue;
      a.dead = b.dead = true; g.crash += 2; g.combo++; g.comboT = 2.2; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, n = 10 + 4 * Math.min(4, g.combo - 1);
      boom(g, x, y, 1.3); g.add(n, x, y - 40); g.sfx('hit'); g.shake(9); if (g.combo > 1) g.pop(`連撞 ×${g.combo}`, x, y - 105, '#7FF3FF', 46);
    }
    // 撞到機甲
    for (const f of live) if (!f.dead && K.dist(f.x, f.y, g.x, g.y) < PR + DR) {
      f.dead = true; boom(g, f.x, f.y, 0.9);
      if (g.safe <= 0) { g.hp = Math.max(0, g.hp - 15); g.safe = 0.9; g.sfx('bad'); g.shake(18); g.pop('血量 -15', g.x, g.y - 150, '#FF8A7A', 50); }
    }
    // 星星與脈衝
    if (!g.stars6) { g.starIn -= dt; if (g.starIn <= 0) { let x, y, n = 0; do { x = g.range(150, 650); y = g.range(360, 830); } while (++n < 12 && K.dist(x, y, g.x, g.y) < 220); g.stars6 = { x, y, age: 0 }; g.sfx('pop'); } }
    else { g.stars6.age += dt; const s = g.stars6; if (K.dist(s.x, s.y, g.x, g.y) < 62) { g.stars6 = null; g.starIn = 6; g.cast = 0.6; g.rings.push({ x: g.x, y: g.y, t: 0 }); g.add(5, s.x, s.y); g.sfx('power'); g.shake(10); } }
    for (const r of g.rings) { r.t += dt; const R = 290 * K.out(r.t / 0.4); for (const f of g.foes) if (!f.dead && K.dist(f.x, f.y, r.x, r.y) < R + DR) { f.dead = true; g.crash++; boom(g, f.x, f.y, 1); g.add(4, f.x, f.y - 30); } }
    g.rings = g.rings.filter((r) => r.t < 0.5); g.foes = g.foes.filter((f) => !f.dead);
    // 貓的補血站
    const [hx, hy] = CORNERS[g.heal.i];
    if (g.heal.cd <= 0 && g.hp < 100 && K.dist(hx, hy, g.x, g.y) < 66) { g.hp = Math.min(100, g.hp + 30); g.pop('血量 +30', hx, hy - 140, '#8CFFB0', 50); g.sfx('good'); g.burst(hx, hy - 40, '#59F08A', 16); g.heal = { i: (g.heal.i + 1 + g.int(0, 2)) % 4, cd: 7 }; }
    for (const b of g.booms) b.t += dt; g.booms = g.booms.filter((b) => b.t < 0.5);
    if (g.hp <= 0) g.end({ msg: g.score >= 130 ? '血量歸零，打得漂亮！' : '血量歸零了，再來一局！' });
  },
  draw(g) {
    K.cover('bg_neon', 0.5, 0.6); arena(g);
    // 地板上發亮的標誌
    alpha(0.3 + 0.08 * sin(g.t, 0.4), () => K.logo(205, 700, 1.2, g.t, { a: '#3FD8FF', cat: '#3FD8FF', star: '#FFD45C' }));
    station(g);
    if (g.stars6) { const s = g.stars6; alpha(0.35, () => fill(el(s.x, s.y, 46 + 5 * sin(g.t, 2)), '#FFE27A')); line(el(s.x, s.y, 56 + 30 * (1 - (s.age % 0.8) / 0.8)), 'rgba(255,226,122,.5)', 4); star(s.x, s.y, 36 * back(cl(s.age / 0.3)), K.GOLD, g.t * 2, '#fff'); }
    for (const r of g.rings) { const R = 290 * K.out(r.t / 0.4); alpha(1 - r.t / 0.5, () => { fill(el(r.x, r.y, R), 'rgba(127,243,255,.22)'); line(el(r.x, r.y, R), '#BFFBFF', 14); }); }
    const list = [...g.foes, { me: 1, y: g.y }].sort((a, b) => a.y - b.y);
    for (const f of list) f.me ? mech(g) : f.wait > 0 ? portal(g, f) : bot6(g, f);
    for (const b of g.booms) { const q = b.t / 0.5; alpha(1 - q, () => { fill(el(b.x, b.y, (20 + 55 * q) * b.s), '#FFD45C'); fill(el(b.x, b.y, (12 + 36 * q) * b.s), '#fff'); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + b.x, r = (30 + 110 * q) * b.s; at(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 1, a + q * 9, () => fill(rr(-8, -5, 16, 10, 3), i % 2 ? '#FF6B5E' : '#8FA0C8')); } }); }
    bars(g);
    if (g.t < 3.2 && g.crash === 0) at(400, 836, 1 + 0.05 * sin(g.t, 2), 0, () => K.pill('拖著走，讓它們撞在一起！', 0, 0, 40, { bg: '#FFE27A' }));
  },
  doodle(g, t, p) {
    const q = back(cl((t - 0.2) / 0.5)), m = cl((t - 0.4) / 0.7);
    spr('mech_point', 300, 252, 165 * q);
    const x = 540 + 60 * (1 - m), x2 = 660 - 60 * (1 - m);
    line(K.S('M190 90 Q360 60 500 140'), 'rgba(127,243,255,.6)', 6);
    bot6({ x: 640, y: 140, t }, { x: x - 30, y: 150, vx: 1, vy: 0, age: 1, hue: 0 }, true);
    bot6({ x: 400, y: 160, t }, { x: x2 + 20, y: 140, vx: -1, vy: 0, age: 1, hue: 1 }, true);
    if (m >= 1) at(605, 146, back(cl((t - 1.1) / 0.3)), t * 0.4, () => { const pts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, r = i % 2 ? 16 : 36; return [Math.cos(a) * r, Math.sin(a) * r]; }); fill(poly(pts), '#FFD45C'); line(poly(pts), '#fff', 5); });
  },
  bot(g, api) {
    let tx = 400 + Math.cos(g.t * 1.7) * 235, ty = 590 + Math.sin(g.t * 1.7) * 250;
    const [hx, hy] = CORNERS[g.heal.i];
    if (g.stars6 && g.foes.length > 2) { tx = g.stars6.x; ty = g.stars6.y; }
    if (g.hp <= 60 && g.heal.cd <= 0) { tx = hx; ty = hy; }
    let vx = tx - g.x, vy = ty - g.y; const n = Math.hypot(vx, vy) || 1; vx /= n; vy /= n;
    for (const f of g.foes) { const d = K.dist(f.x, f.y, g.x, g.y); if (d < 140) { const w = ((140 - d) / 50) * 1.6; vx += ((g.x - f.x) / d) * w - ((g.y - f.y) / d) * w * 0.7; vy += ((g.y - f.y) / d) * w + ((g.x - f.x) / d) * w * 0.7; } }
    g.keys.ArrowRight = vx > 0.35; g.keys.ArrowLeft = vx < -0.35; g.keys.ArrowDown = vy > 0.35; g.keys.ArrowUp = vy < -0.35;
  },
};
const drone = (g, x, y, wait) => ({ x, y, vx: 0, vy: 0, wait, age: 0, k: g.range(0.82, 1.12), turn: g.range(1.2, 2.4), hue: g.int(0, 1) });
const boom = (g, x, y, s) => { g.booms.push({ x, y, s, t: 0 }); g.burst(x, y, '#FF9A4D', 8); };
function arena() {
  const a = rr(26, 224, 748, 748, 40);
  fill(a, 'rgba(34,48,110,.62)');
  for (let x = 118; x < 760; x += 94) line(K.S(`M${x} 232 V964`), 'rgba(120,200,255,.14)', 3);
  for (let y = 318; y < 960; y += 94) line(K.S(`M34 ${y} H766`), 'rgba(120,200,255,.14)', 3);
  line(a, '#3FD8FF', 7); line(rr(36, 234, 728, 728, 32), 'rgba(255,95,190,.7)', 3);
}
function mech(g) {
  const blink = g.safe > 0 && Math.floor(g.t * 14) % 2;
  fill(el(g.x, g.y + 26, 46, 16), 'rgba(0,0,0,.45)'); line(el(g.x, g.y + 26, 56 + 3 * sin(g.t, 2), 21), '#7FF3FF', 6);
  fill(el(g.x, g.y - 46, 66, 86), K.rg(g.x, g.y - 46, 84, 'rgba(225,255,255,.85)', 'rgba(127,243,255,.4)', 'rgba(127,243,255,0)'));
  const n = g.cast > 0 ? 'mech_point' : g.moving ? 'mech_left' : 'mech_ready';
  K.c.save(); K.c.shadowColor = '#9FF8FF'; K.c.shadowBlur = 18;
  spr(n, g.x, g.y + 28 - (g.moving ? 4 * Math.abs(sin(g.t, 4)) : 0), 162, { flip: g.moving && g.dir > 0, a: blink ? 0.35 : 1, rot: g.moving ? 0.07 * g.dir : 0 });
  K.c.restore();
}
function portal(g, f) { const k = 1 - cl(f.wait / 0.8); line(el(f.x, f.y, 44 - 14 * k, 44 - 14 * k), '#FF6FC0', 5); line(el(f.x, f.y, 24 * k + 6), 'rgba(255,111,192,.6)', 4); text('!', f.x, f.y + 2, 44, { col: '#FFD45C', out: INK }); }
function bot6(g, f, big) { // 自己設計的飛碟型追蹤機
  const c1 = f.hue ? '#FF9F43' : '#FF5C6E', c2 = f.hue ? '#C96A12' : '#C4293F', bob = 5 * sin(g.t ?? 0, 2, f.x / 90);
  if (!big) fill(el(f.x, f.y + 30, 30, 10), 'rgba(0,0,0,.4)');
  at(f.x, f.y - 8 + bob, big ? 1.25 : 1, cl(f.vx / 900, -0.3, 0.3), () => {
    for (const d of [-34, 34]) { fill(el(d, 4, 13, 20), '#4A5578'); line(el(d, 4, 13, 20), INK, 3); fill(el(d, 24 + 3 * sin(g.t ?? 0, 9), 6, 9), '#7FF3FF'); }
    line(K.S('M0 -28 V-44'), '#C3CBDE', 5); fill(el(0, -47, 7), Math.floor((g.t ?? 0) * 6) % 2 ? '#FFE27A' : '#FF5C6E');
    fill(el(0, 0, 33, 30), c2); fill(el(0, -4, 30, 26), c1); alpha(0.45, () => fill(el(-10, -17, 13, 7, -0.5), '#fff')); line(el(0, 0, 33, 30), INK, 4);
    const a = Math.atan2(g.y - f.y, g.x - f.x);
    fill(el(0, 1, 17), '#fff'); line(el(0, 1, 17), INK, 3); fill(el(Math.cos(a) * 6, 1 + Math.sin(a) * 6, 8), INK); fill(el(Math.cos(a) * 6 - 3, -2 + Math.sin(a) * 6, 3), '#fff');
    line(K.S('M-19 -20 L-3 -13 M19 -20 L3 -13'), INK, 6);
  });
}
function station(g) {
  const [x, y] = CORNERS[g.heal.i], ready = g.heal.cd <= 0;
  alpha(ready ? 0.9 : 0.35, () => { fill(el(x, y + 14, 62, 26), 'rgba(89,240,138,.35)'); line(el(x, y + 14, 62 + (ready ? 4 * sin(g.t, 1.5) : 0), 26), '#59F08A', 5); });
  alpha(ready ? 1 : 0.45, () => { at(x, y + 18, 1, ready ? 0.07 * sin(g.t, 1.2) : 0, () => K.logoCat(0, 0, 0.5, K.BLUE, { rim: '#fff', rw: 10, flip: x < 400 })); });
  if (ready) { const bx = x + (x < 400 ? 40 : -40); at(bx, y - 52 - 5 * sin(g.t, 1), 1, 0, () => { fill(el(0, 0, 22), '#fff'); fill(rr(-14, -5, 28, 10, 3), '#2FBF66'); fill(rr(-5, -14, 10, 28, 3), '#2FBF66'); }); }
}
function bars(g) {
  fill(rr(24, 100, 540, 104, 24), 'rgba(8,14,44,.86)'); line(rr(24, 100, 540, 104, 24), 'rgba(127,243,255,.55)', 3);
  const low = g.hp <= 40, col = low ? '#FF6B5E' : '#59F08A';
  text('血量 =', 44, 131, 34, { col: '#BFE9FF', align: 'left' }); text(String(g.hp), 176, 131, 44, { col: low ? '#FF8A7A' : '#FFD45C', align: 'left' });
  text(`條長 = ${g.hp} ÷ 100`, 542, 131, 30, { col: '#8FB4E8', align: 'right' });
  fill(rr(44, 160, 500, 26, 13), 'rgba(255,255,255,.16)'); if (g.show > g.hp + 1) fill(rr(44, 160, 5 * g.show, 26, 13), '#FFF2B0'); if (g.hp > 0) fill(rr(44, 160, Math.max(26, 5 * g.hp), 26, 13), col);
  fill(rr(584, 100, 192, 104, 24), 'rgba(8,14,44,.86)'); text('擊落', 680, 128, 30, { col: '#BFE9FF' }); text(String(g.crash), 680, 172, 48, { col: '#fff' });
}
