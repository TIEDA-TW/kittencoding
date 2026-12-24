// 浮空衝刺：自動往前跑，點一下跳、空中再點一次二段跳，衝過 A 終點門
import * as K from '../js/kit.js';
const { W, H, cl, out, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, at, TAU, INK } = K;
const PX = 230, GR = 2200, V1 = 820, V2 = 740, V3 = 1150, PER = 6; // 玩家位置、重力、一段跳、二段跳、彈跳墊、每段平台數
const COLS = [['#2FD0D8', '#168C9C'], ['#FFC53D', '#C98A0B'], ['#FF6F7D', '#C43A52'], ['#A98BFF', '#6F4FC9']];

export default {
  id: 'c07', title: '浮空衝刺', how: '點一下跳，空中再點一次二段跳，衝過 A 終點門！', learn: '「碰到終點，就噴出特效」：這叫事件，事情發生時程式才動作。',
  bg: 'bg_arena', use: ['team_run', 'team_jump', 'team_cheer'], time: 50, goals: [24, 80, 180], unit: ' 分',
  init(g) {
    Object.assign(g, { x: 0, y: 700, vy: 0, ground: null, jumps: 0, coyote: 0, buf: 0, plats: [], stars7: [], balls: [], gates: 0, made: 0, fails: 0, failAt: -1, last: null, squash: 0, safe: 0, cheer: 0, flip: 0, conf: [], wait: 0 });
    add(g, { x: -260, y: 700, w: 960 }); g.last = g.ground = g.plats[0];
    [430, 500, 570].forEach((x, i) => g.stars7.push({ x, y: 540 - (i === 1 ? 30 : 0) }));
    while (g.plats.at(-1).x < 1700) grow(g);
  },
  down(g) { g.buf = 0.12; },
  key(g, k) { if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter') g.buf = 0.12; },
  update(g, dt) {
    for (const c of g.conf) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 700 * dt; } g.conf = g.conf.filter((c) => c.t < 1.4);
    g.squash = Math.max(0, g.squash - dt * 5); g.safe = Math.max(0, g.safe - dt); g.cheer = Math.max(0, g.cheer - dt); g.flip = Math.max(0, g.flip - dt * 2.6); g.buf -= dt; g.coyote -= dt;
    if (g.wait > 0) { g.wait -= dt; return; }
    const v = speed(g), px = g.x, py = g.y; g.x += v * dt;
    for (const p of g.plats) { p.was = p.cy; p.cy = p.y + (p.amp ? p.amp * sin(g.t, 0.35, p.ph) : 0); }
    if (g.ground) {
      if (g.x > g.ground.x + g.ground.w + 14) { g.ground = null; g.coyote = 0.1; g.jumps = 1; }
      else { g.y = g.ground.cy; g.vy = 0; }
    }
    if (g.buf > 0) {
      if (g.ground || g.coyote > 0) jump(g, V1, 1);
      else if (g.jumps < 2) jump(g, V2, 2);
    }
    if (!g.ground) {
      g.vy += GR * dt; g.y += g.vy * dt;
      if (g.vy >= 0) for (const p of g.plats) {
        if (g.x < p.x - 18 || g.x > p.x + p.w + 14 || py > (p.was ?? p.cy) + 3 || g.y < p.cy) continue;
        g.y = p.cy; g.squash = 1; g.sfx('click');
        if (p.spring && Math.abs(g.x - (p.x + p.spring)) < 56) { g.vy = -V3; g.jumps = 1; p.boing = g.t; g.sfx('power'); g.burst(PX, p.cy, '#FF6FC0', 14); g.pop('彈！', PX + 60, p.cy - 90, '#FF9BD6', 56); }
        else { g.ground = p; g.vy = 0; g.jumps = 0; g.last = p; }
        break;
      }
    }
    // 星星
    for (const s of g.stars7) if (!s.got && K.dist(s.x, s.y, g.x, g.y - 70) < 66) { s.got = true; g.add(2, PX + s.x - g.x, s.y); }
    // 砲彈
    for (const b of g.balls) {
      if (!b.on && b.x - g.x < 640) { b.on = true; g.sfx('thud'); }
      if (!b.on || b.dead) continue;
      b.x -= b.v * dt;
      if (g.safe <= 0 && Math.abs(b.x - g.x) < 50 && b.y > g.y - 128 && b.y < g.y + 8) { b.dead = true; g.safe = 0.8; g.add(-4, PX, g.y - 170); g.shake(18); g.sfx('hit'); g.burst(PX, b.y, '#8FA0C8', 14); }
    }
    // 終點門
    for (const p of g.plats) if (p.gate && !p.done && px < p.x + p.gate && g.x >= p.x + p.gate) {
      p.done = true; g.gates++; g.cheer = 0.9; g.add(10, PX, g.y - 210); g.pop(`衝線！第 ${g.gates} 段`, 400, 330, '#FFE27A', 62); g.sfx('win'); g.shake(8);
      for (let i = 0; i < 70; i++) g.conf.push({ x: PX + g.range(-40, 40), y: p.cy - g.range(20, 160), vx: g.range(-330, 330), vy: g.range(-620, -80), c: g.int(0, 3), t: g.range(0, 0.3) });
    }
    if (g.y > 1150) fall(g);
    while (g.plats.at(-1).x < g.x + 1500) grow(g);
    g.plats = g.plats.filter((p) => p.x + p.w > g.x - 500 || p === g.last); g.stars7 = g.stars7.filter((s) => s.x > g.x - 400); g.balls = g.balls.filter((b) => b.x > g.x - 400);
  },
  draw(g) {
    K.cover('bg_arena', 0.5, 0.3); fill(rr(0, 0, W, H), K.lg(0, H, 'rgba(20,14,66,.35)', 'rgba(24,16,70,.56)', 'rgba(20,12,60,.72)', 'rgba(12,6,40,.95)'));
    for (let i = 0; i < 7; i++) { const x = ((K.hash(i) * 1100 - g.x * (0.15 + 0.1 * K.hash(i + 3))) % 1100 + 1100) % 1100 - 150, y = 870 + 110 * K.hash(i + 8); alpha(0.2, () => { const c = new Path2D(); for (const [dx, dy, r] of [[-70, 8, 36], [-20, -14, 52], [42, -4, 44], [88, 12, 30]]) c.addPath(el(x + dx, y + dy, r)); c.addPath(rr(x - 100, y + 6, 214, 36, 18)); K.c.fillStyle = '#C9BEFF'; K.c.fill(c); }); }
    const sx = (x) => x - g.x + PX;
    for (const p of g.plats) if (p.gate && sx(p.x + p.gate) > -260 && sx(p.x) < 1100) gate(g, p, sx(p.x + p.gate));
    for (const p of g.plats) if (sx(p.x) < 850 && sx(p.x + p.w) > -50) plat(g, p, sx(p.x));
    for (const s of g.stars7) if (!s.got && sx(s.x) < 840) { alpha(0.3, () => fill(el(sx(s.x), s.y, 30), '#FFF2A0')); star(sx(s.x), s.y + 5 * sin(g.t, 1, s.x / 200), 27, K.GOLD, 0.25 * sin(g.t, 0.8, s.x / 300), '#fff'); }
    for (const b of g.balls) if (b.on && !b.dead) { const x = sx(b.x); if (x > 800) { fill(el(756, b.y, 30), '#FF5C4D'); text('!', 756, b.y + 3, 44, { col: '#fff' }); } else ball(g, x, b.y); }
    hero(g);
    for (const c of g.conf) alpha(1.4 - c.t, () => at(c.x, c.y, 1, c.t * 12 + c.c, () => c.c === 3 ? star(0, 0, 15, '#FFE27A') : fill(rr(-9, -5, 18, 10, 3), ['#2FD0D8', '#FF6F7D', '#FFC53D'][c.c])));
    // 本段進度
    const next = g.plats.find((p) => p.gate && !p.done); fill(rr(24, 100, 300, 58, 26), 'rgba(16,24,58,.78)'); text(`第 ${g.gates + 1} 段`, 92, 131, 32, { col: '#fff' });
    fill(rr(156, 122, 148, 16, 8), 'rgba(255,255,255,.2)'); if (next) { const k = cl(1 - (next.x + next.gate - g.x) / 3400); fill(rr(156, 122, Math.max(16, 148 * k), 16, 8), '#FFD45C'); }
    if (g.t < 3.5 && g.gates === 0) at(400, 850, 1 + 0.05 * sin(g.t, 2), 0, () => K.pill('點一下跳！再點一下二段跳', 0, 0, 40, { bg: '#FFE27A' }));
  },
  doodle(g, t, p) {
    const q = back(cl((t - 0.2) / 0.5));
    const block = (x, y, w, i) => { fill(rr(x, y + 12, w, 34, 14), COLS[i][1]); fill(rr(x, y, w, 30, 14), COLS[i][0]); line(rr(x, y, w, 46, 14), INK, 4); };
    at(0, (1 - q) * 80, 1, 0, () => { block(40, 470, 130, 0); block(640, 340, 130, 1); block(286, 243, 100, 2); });
    spr('team_jump', 326, 248, 170 * q, { rot: 0.05 * sin(t, 0.6) });
    for (let i = 0; i < 3; i++) star(70 + i * 50, 250 - 60 * Math.sin((i + 0.5) / 3 * Math.PI), 22 * q, K.GOLD, t, '#fff');
    ball({ t }, 705, 280);
    flag(PAW_X(p), p.y - 200 * p.s, q, t);
  },
  bot(g, api) {
    if (g.wait > 0) return;
    const v = speed(g);
    const ball = g.balls.find((b) => b.on && !b.dead && b.x - g.x > 0 && b.x - g.x < (v + b.v) * 0.3 + 40 && b.y > g.y - 140 && b.y < g.y + 20);
    if (g.ground) { if (ball || g.x > g.ground.x + g.ground.w - 14) api.tap(400, 600); return; }
    if (g.jumps >= 2 || g.vy < 60) return;
    const n = g.plats.find((p) => p.x + p.w > g.x + 10 && p !== g.last) ?? g.plats.at(-1), dy = n.cy - g.y;
    const T = (-g.vy + Math.sqrt(Math.max(0, g.vy * g.vy + 2 * GR * dy))) / GR;
    if (dy < -10 || g.x + v * T < n.x + 10 || (g.x < g.last.x + g.last.w && g.y > g.last.cy - 20 && g.x > g.last.x + g.last.w - 5)) api.tap(400, 600);
  },
};
const PAW_X = (p) => p.x + (279 - 71) * p.s; // 開場塗鴉裡貓手的位置
const speed = (g) => Math.min(430, 285 + g.t * 2.8);
function jump(g, v, n) { g.ground = null; g.coyote = 0; g.buf = 0; g.jumps = n; g.vy = -v; g.squash = 0; g.sfx('jump'); if (n === 2) { g.flip = 1; g.burst(PX, g.y, '#BFF4FF', 8); } }
function add(g, p) { p.cy = p.y; p.c = g.made % 4; g.made++; g.plats.push(p); return p; }
function grow(g) { // 往右接下一塊平台
  const a = g.plats.at(-1), n = g.made - 1, seg = Math.floor(n / PER), isGate = n % PER === PER - 1;
  const gap = g.range(105, 150) + Math.min(70, seg * 28) + (n === 0 ? -20 : 0), y = cl(a.y + g.range(-95, 95), 610, 790), w = isGate ? 620 : g.range(270, 440);
  const p = add(g, { x: a.x + a.w + gap, y, w, ph: g.rnd() });
  if (isGate) p.gate = 400;
  else if (seg > 0 && g.rnd() < 0.3) p.amp = 28;
  // 跨溝的星星沿著跳躍弧線排
  const v = Math.min(430, 285 + g.t * 2.8);
  for (const t of [0.18, 0.36, 0.54]) g.stars7.push({ x: a.x + a.w - 10 + v * t, y: a.y - 70 - V1 * t + 0.5 * GR * t * t });
  if (!isGate && n % PER === 2) { p.spring = w * 0.45; for (let i = 0; i < 4; i++) g.stars7.push({ x: p.x + p.spring + 70 + i * 75, y: y - 300 - 45 * Math.sin((i / 3) * Math.PI) }); }
  else if (!isGate && n > 2 && g.rnd() < 0.45) for (let i = 0; i < 3; i++) g.stars7.push({ x: p.x + w * 0.35 + i * 62, y: y - 250 });
  if (!isGate && !p.spring && n >= 3 && g.rnd() < 0.5 + seg * 0.15) { const bx = p.x + w - 40, vb = g.range(130, 200); g.balls.push({ x: bx + 260, y: y - 34, v: vb, on: false }); }
}
function fall(g) { // 掉下去：回到最近踩過的平台，扣 2 秒
  const l = g.last; g.fails = g.failAt === l.x ? g.fails + 1 : 1; g.failAt = l.x;
  let p = l; if (g.fails >= 3) { p = g.plats.find((q) => q.x > l.x) ?? l; g.pop('幫你跳過這一段！', 400, 420, '#8CFFB0', 52); }
  g.left = Math.max(0.05, g.left - 2); g.sfx('bad'); g.shake(14); g.pop('少 2 秒', PX + 40, 500, '#FF8A7A');
  g.x = p.x + Math.max(40, p.w - 330); g.y = p.cy; g.vy = 0; g.ground = p; g.last = p; g.jumps = 0; g.buf = 0; g.wait = 0.5; g.safe = 1.2;
  for (const b of g.balls) if (b.x > p.x - 100 && b.x < p.x + p.w + 500) b.dead = true;
}
function plat(g, p, x) {
  const [a, b] = COLS[p.c], y = p.cy, w = p.w;
  for (const k of [0.2, 0.8]) { fill(el(x + w * k, y + 76, 24, 12), '#4A5578'); alpha(0.7, () => fill(poly([[x + w * k - 14, y + 80], [x + w * k + 14, y + 80], [x + w * k, y + 112 + 10 * sin(g.t, 6, k)]]), '#8FE3FF')); }
  fill(rr(x, y + 14, w, 58, 24), b); fill(rr(x, y, w, 46, 22), a); alpha(0.35, () => fill(rr(x + 16, y + 6, w - 32, 11, 6), '#fff')); line(rr(x, y, w, 72, 24), INK, 5);
  for (let q = 44; q < w - 30; q += 70) fill(poly([[x + q - 10, y + 24], [x + q + 8, y + 33], [x + q - 10, y + 42]]), 'rgba(255,255,255,.75)');
  if (p.spring) { const k = p.boing != null ? Math.max(0, 1 - (g.t - p.boing) * 3) : 0, sx = x + p.spring, h = 24 + 26 * k; line(K.S(`M${sx - 24} ${y} l48 ${-h * 0.25} l-48 ${-h * 0.25} l48 ${-h * 0.25}`), '#C3CBDE', 6); fill(rr(sx - 46, y - h - 12, 92, 18, 9), '#FF5FB0'); line(rr(sx - 46, y - h - 12, 92, 18, 9), INK, 4); }
}
function flag(x, y, k, t) { at(x, y, k, 0.08 * sin(t, 1), () => { line(K.S('M0 36 V-96'), '#fff', 10); line(K.S('M0 36 V-96'), '#7C5A33', 5); fill(poly([[2, -96], [84, -82 + 6 * sin(t, 2)], [2, -46]]), '#FF5C6E'); line(poly([[2, -96], [84, -82 + 6 * sin(t, 2)], [2, -46]]), '#fff', 3); star(28, -75, 17, '#FFE27A'); }); }
function gate(g, p, x) {
  const y = p.cy;
  alpha(p.done ? 0.95 : 0.85, () => fill(el(x, y - 120, 190, 160), K.rg(x, y - 120, 190, 'rgba(255,240,160,.75)', 'rgba(255,240,160,0)')));
  K.logoA(x, y + 6, 1.35, K.BLUE, { rim: '#fff', rw: 8 });
  for (let i = 0; i < 12; i++) fill(rr(x - 30 + (i % 2) * 30, y + 2 + Math.floor(i / 4) * 0 + (i >> 1) * 7, 30, 7), (i + (i >> 1)) % 2 ? '#fff' : INK);
  const cx = x + 170; K.logoCat(cx, y + 6, 0.72, K.BLUE, { rim: '#fff', rw: 8 }); flag(cx - 71 * 0.72, y + 6 - 200 * 0.72, 0.9, g.t);
}
function ball(g, x, y) { // 有臉的砲彈
  for (let i = 1; i < 4; i++) alpha(0.5 - i * 0.12, () => fill(el(x + i * 26, y, 24 - i * 4), '#fff'));
  at(x, y, 1, 0, () => { fill(el(0, 0, 32), '#3A4266'); alpha(0.4, () => fill(el(-9, -13, 13, 8, -0.6), '#fff')); line(el(0, 0, 32), '#fff', 7); line(el(0, 0, 32), INK, 3); fill(rr(12, -30, 14, 60, 5), '#FF9F43'); fill(el(-13, -3, 7), '#fff'); fill(el(3, -3, 7), '#fff'); fill(el(-15, -3, 3.5), INK); fill(el(1, -3, 3.5), INK); line(K.S('M-22 -15 L-7 -10 M12 -15 L-3 -10'), '#fff', 4); });
}
function hero(g) {
  const air = !g.ground, y = g.y;
  const under = g.plats.find((p) => g.x >= p.x - 18 && g.x <= p.x + p.w + 14 && p.cy >= y - 2); if (under) K.shade(PX, under.cy + 3, 100 - Math.min(60, (under.cy - y) / 5), 0.35);
  const n = g.cheer > 0 ? 'team_cheer' : air ? 'team_jump' : 'team_run', bob = air ? 0 : 7 * Math.abs(sin(g.t, 3.4)), s = g.squash * 0.18, stretch = air ? cl(-g.vy / 5000, -0.05, 0.12) : 0;
  K.c.save(); K.c.shadowColor = '#FFFFFF'; K.c.shadowBlur = 20;
  at(PX, y - 74 - bob, 1, g.flip > 0 ? (1 - g.flip) * TAU : air ? 0 : 0.06 * sin(g.t, 3.4), () => spr(n, 0, 74, 150, { sx: 1 + s - stretch, sy: 1 - s + stretch, a: g.safe > 0 && Math.floor(g.t * 12) % 2 ? 0.45 : 1 }));
  K.c.restore();
}
