// 登月小隊：倒數點火，按住噴射，輕輕降落在亮著的 A 平台上
import * as K from '../js/kit.js';
const { W, H, cl, lerp, out, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, at, TAU, INK } = K;
const G = 150, UP = 380, SIDE = 430, SAFE = 170, DECK = 100; // 重力、噴力、橫推、安全速度、平台半寬
const STEP = 0.42; // 倒數每一拍

export default {
  id: 'c05', title: '登月小隊', how: '按住噴射，按左邊右邊換方向，輕輕降落在亮燈的平台！', learn: '燃料和倒數都是「變數」：程式裡的數字，會跟著發生的事改變。',
  bg: 'bg_moon', use: ['astrocat_front', 'astrocat_float', 'astrocat_cheer', 'astrocat_flag'], time: 50, goals: [20, 65, 110], unit: ' 分',
  init(g) {
    const home = { x: 200, y: 790, move: 0 };
    Object.assign(g, { x: 200, y: 790, vx: 0, vy: 0, fuel: 100, on: home, from: home, to: null, stars5: [], phase: 'count', clock: 0, beat: -1, lands: 0, cheer: 0, born: 0, burn: 0, side: 0, warn: 0, smoke: [] });
    nextPad(g);
  },
  down(g) { if (g.phase === 'count') { g.sfx('pop'); g.burst(g.x, g.y - 8, '#FFB347', 6); } },
  update(g, dt) {
    g.clock += dt; g.cheer = Math.max(0, g.cheer - dt); g.born += dt; g.warn = Math.max(0, g.warn - dt);
    for (const s of g.smoke) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; } g.smoke = g.smoke.filter((s) => s.t < 0.5);
    const t = g.to; if (t.move) { t.x += t.move * dt; const lo = t.right ? 470 : 170; if (t.x > lo + 160 || t.x < lo) { t.move *= -1; t.x = cl(t.x, lo, lo + 160); } }
    if (g.phase === 'count') {
      const b = Math.floor(g.clock / STEP); if (b !== g.beat && b < 5) { g.beat = b; g.sfx('tick'); g.note(60 + b * 2); }
      if (g.clock >= STEP * 5) { g.phase = 'fly'; g.clock = 0; g.sfx('power'); g.shake(12); g.burst(g.x, g.y, '#FFFFFF', 18); }
      return;
    }
    const k = g.keys, kl = k.ArrowLeft || k.KeyA, kr = k.ArrowRight || k.KeyD, ku = k.ArrowUp || k.Space || k.KeyW;
    let side = (kr ? 1 : 0) - (kl ? 1 : 0); const press = g.ptr.down || kl || kr || ku;
    if (g.ptr.down && !kl && !kr) side = g.ptr.x < 310 ? -1 : g.ptr.x > 490 ? 1 : 0;
    const jet = press && g.fuel > 0; if (jet && !g.burn) g.sfx('slide'); g.burn = jet ? g.burn + dt : 0; g.side = jet ? side : 0;
    if (g.on) {
      if (g.on.move) g.x += g.on.move * dt;
      if (g.fuel < 40) g.fuel = Math.min(40, g.fuel + 18 * dt); // 站著會慢慢充電，不會卡死
      if (!jet || g.fuel < 6) return;
      g.on = null; g.vy = -60;
    }
    if (jet) { g.fuel = Math.max(0, g.fuel - 9 * dt); g.vy -= UP * dt; g.vx += side * SIDE * dt; if (g.rnd() < 0.5) g.smoke.push({ x: g.x + g.range(-26, 26), y: g.y - 4, vx: g.range(-30, 30) - side * 60, vy: g.range(120, 220), t: 0 }); }
    g.vy = cl(g.vy + G * dt, -260, 330); g.vx = cl(g.vx * Math.exp(-(jet && side ? 0.6 : 1.5) * dt), -250, 250);
    const py = g.y; g.x += g.vx * dt; g.y += g.vy * dt;
    if (g.x < 60 || g.x > 740) { g.x = cl(g.x, 60, 740); g.vx *= -0.5; }
    if (g.y < 310) { g.y = 310; g.vy = Math.max(0, g.vy); }
    for (const s of g.stars5) if (!s.got && K.dist(s.x, s.y, g.x, g.y - 62) < 72) { s.got = true; g.add(3, s.x, s.y); g.fuel = Math.min(100, g.fuel + 6); }
    for (const p of [g.to, g.from]) {
      if (g.vy <= 0 || py > p.y + 1 || g.y < p.y || Math.abs(g.x - p.x) > DECK + 8) continue;
      g.y = p.y;
      if (g.vy > SAFE) { g.vy = -g.vy * 0.5; g.fuel = Math.max(0, g.fuel - 6); g.warn = 1; g.sfx('thud'); g.shake(14); g.pop('太快了！彈起來', cl(g.x, 180, 620), p.y - 190, '#FF8A7A', 48); break; }
      const soft = g.vy < 90; g.vy = 0; g.vx = 0; g.on = p; g.sfx('thud');
      if (p === g.to) land(g, soft);
      break;
    }
    if (g.y >= 965) { // 掉到月球上：扣時間，回到上一個平台
      g.sfx('bad'); g.shake(16); g.burst(g.x, 950, '#D5DAE6', 16); g.left = Math.max(0.05, g.left - 3); g.pop('少 3 秒，再來！', 400, 620, '#FF8A7A');
      g.x = g.from.x; g.y = g.from.y; g.vx = g.vy = 0; g.on = g.from; g.fuel = Math.max(g.fuel, 60);
    }
  },
  draw(g) {
    K.cover('bg_moon', 0.5, 0.5); fill(rr(0, 0, W, H), 'rgba(6,14,52,.36)');
    for (let i = 0; i < 22; i++) alpha(0.35 + 0.5 * Math.abs(sin(g.t, 0.3, K.hash(i))), () => fill(el(K.hash(i + 9) * 800, 90 + K.hash(i + 50) * 260, 2 + 2 * K.hash(i)), '#fff'));
    const flying = g.phase === 'fly', t = g.to, above = flying && !g.on && Math.abs(g.x - t.x) < 180 && g.y < t.y;
    pad(g, g.from, false, '#9AA6BF');
    const rise = out(g.born / 0.5); at(0, (1 - rise) * 220, 1, 0, () => pad(g, t, true, above && g.vy > SAFE ? '#FF5C4D' : '#59F08A'));
    // 引導員：標誌貓揮手
    const side = t.x < 400 ? -1 : 1, cx = t.x + side * 128, near = cl(1 - K.dist(g.x, g.y, t.x, t.y) / 500), wave = 0.1 * sin(g.t, 1.4 + near * 2);
    at(cx, t.y + 46 + (1 - rise) * 220, 1, side * 0.02 + wave, () => K.logoCat(0, 0, 0.52, K.BLUE, { rim: '#fff', rw: 9, flip: side < 0 }));
    for (const s of g.stars5) if (!s.got) { alpha(0.3, () => fill(el(s.x, s.y, 34 + 3 * sin(g.t, 2)), '#FFE58A')); star(s.x, s.y + 6 * sin(g.t, 0.8, s.x / 100), 30, K.GOLD, 0.2 * sin(g.t, 0.7), '#fff'); }
    for (const s of g.smoke) alpha(0.6 * (1 - s.t / 0.5), () => fill(el(s.x, s.y, 8 + s.t * 30), '#E8ECF8'));
    hero(g);
    if (above && g.vy > SAFE) { text('慢一點！', cl(g.x, 110, 690), g.y - 185, 42, { col: '#FF8A7A', out: '#24123A' }); }
    // 燃料變數
    fill(rr(24, 100, 320, 92, 24), 'rgba(10,18,52,.82)'); line(rr(24, 100, 320, 92, 24), 'rgba(140,200,255,.5)', 3);
    text('燃料 =', 44, 130, 34, { col: '#BFE0FF', align: 'left' }); const low = g.fuel < 30;
    text(String(Math.ceil(g.fuel)), 176, 130, 44 + (g.burn > 0 ? 3 * sin(g.t, 6) : 0), { col: low ? '#FF8A7A' : '#FFD45C', align: 'left' });
    fill(rr(44, 160, 280, 18, 9), 'rgba(255,255,255,.18)'); if (g.fuel > 0) fill(rr(44, 160, Math.max(18, 2.8 * g.fuel), 18, 9), low ? '#FF6B5E' : '#FFB347');
    fill(rr(576, 100, 200, 58, 24), 'rgba(10,18,52,.82)'); text(`降落 ${g.lands} 次`, 676, 131, 34, { col: '#fff' });
    if (flying) { // 三個按壓區提示
      [['← 往左', 130, -1], ['▲ 直上', 400, 0], ['往右 →', 670, 1]].forEach(([s, x, d]) => { const on = g.burn > 0 && g.side === d; fill(rr(x - 105, 926, 210, 48, 24), on ? 'rgba(255,190,70,.95)' : 'rgba(14,24,60,.55)'); text(s, x, 951, 30, { col: on ? INK : '#fff' }); });
      if (g.lands === 0 && g.on) { const b = 1 + 0.06 * sin(g.t, 2); at(400, 290, b, 0, () => K.pill('按住畫面，點火起飛！', 0, 0, 42, { bg: '#FFE27A' })); }
    } else {
      const n = 5 - Math.min(4, Math.max(0, g.beat)), q = (g.clock % STEP) / STEP;
      at(400, 300, 1 + 0.5 * (1 - out(q * 2)), 0, () => { fill(el(0, 0, 110), 'rgba(10,18,52,.7)'); line(el(0, 0, 110 + 26 * q), 'rgba(255,212,92,.8)', 8); text(String(n), 0, 8, 150, { col: '#FFD45C', out: '#2A1B4A' }); });
      text(`倒數 = ${n}`, 400, 442, 46, { col: '#fff', out: '#14204A' });
    }
  },
  doodle(g, t, p) {
    const q = back(cl((t - 0.2) / 0.5)), fl = 1 + 0.12 * sin(t, 7);
    // 星星變火箭：拖著火焰
    [[0, 58, '#FF7A3D'], [-20, 36, '#FFB347'], [20, 36, '#FFB347']].forEach(([dx, len, col]) => fill(poly([[422 + dx - 13, 196], [422 + dx + 13, 196], [422 + dx * 1.3, 196 + len * fl * q]]), col));
    spr('astrocat_flag', 300, 250, 150 * q, { rot: 0.04 * sin(t, 0.6) });
    // 標誌貓戴上太空頭盔
    at(568, 288, q, 0, () => { fill(el(0, 0, 76, 72), 'rgba(150,225,255,.22)'); line(el(0, 0, 76, 72), '#fff', 9); line(el(0, 0, 76, 72), '#56D6A0', 4); line(K.S('M-52 -26 Q-40 -52 -10 -60'), 'rgba(255,255,255,.9)', 9); fill(rr(-58, 62, 116, 20, 10), '#E9EEF8'); line(rr(-58, 62, 116, 20, 10), '#7C8AAE', 3); });
    ['5', '4', '3', '2', '1'].forEach((n, i) => { const k = back(cl((t - 0.4 - i * 0.14) / 0.3)); if (k > 0) at(200 + i * 100, 62, k, 0, () => { fill(el(0, 0, 32), '#14204A'); line(el(0, 0, 32), '#FFD45C', 5); text(n, 0, 3, 38, { col: '#fff' }); }); });
  },
  bot(g, api) {
    if (g.phase !== 'fly') return;
    const t = g.to, dx = t.x + (t.move ? t.move * 0.3 : 0) - g.x, lined = Math.abs(dx) < 70 && g.y <= t.y + 1;
    const wantY = t.y - 140, vyw = lined ? cl((t.y - g.y) * 1.1, 55, 140) : cl((wantY - g.y) * 2, -210, 120), vxw = cl(dx * 2, -230, 230);
    const d = vxw - g.vx > 45 ? 1 : vxw - g.vx < -45 ? -1 : 0;
    const leaving = Math.abs(g.x - g.from.x) < 125 && g.y > g.from.y - 70 && g.y <= g.from.y; // 先飛離原本的平台
    if (g.vy > vyw || g.on || leaving || (d && g.vy > vyw - 70 && g.y > 330)) api.press(400 + d * 300, 700); else api.release();
  },
};
function nextPad(g) {
  const f = g.from; let x = f.x < 400 ? g.range(470, 630) : g.range(170, 330); const y = g.range(500, 780);
  g.to = { x, y, right: x > 400, move: g.lands >= 3 ? (g.rnd() < 0.5 ? -1 : 1) * Math.min(110, 30 + g.lands * 10) : 0 }; g.born = 0;
  const top = cl(Math.min(f.y, y) - 190, 260, 620);
  g.stars5 = [0.36, 0.66].map((k, i) => ({ x: lerp(f.x, x, k), y: top + i * 24, got: false }));
}
function land(g, soft) {
  g.lands++; g.cheer = 0.9; g.to.move = 0; const n = soft ? 15 : 10; g.add(n, cl(g.x, 140, 660), g.y - 160); g.sfx('good');
  g.pop(soft ? '超輕巧降落！' : '降落成功！', cl(g.x, 200, 600), g.y - 235, soft ? '#8CFFB0' : '#fff', 52); g.burst(g.x, g.y, '#59F08A', 16);
  g.fuel = Math.min(100, g.fuel + 34); g.from = g.to; nextPad(g);
}
function pad(g, p, lit, col) { // A 形飄浮平台
  const { x, y } = p, bob = sin(g.t, 0.5, x / 300);
  alpha(0.5 + 0.2 * bob, () => fill(el(x, y + 140, 46, 16), '#8FE3FF'));
  K.logoA(x, y + 128, 0.6, lit ? K.BLUE : '#5A6F9C', { rim: '#fff', rw: 9 });
  if (lit) alpha(0.3, () => fill(poly([[x - 70, y], [x + 70, y], [x + 118, y - 120], [x - 118, y - 120]]), K.lg(y - 120, y, 'rgba(120,255,180,0)', col)));
  fill(rr(x - DECK, y + 4, DECK * 2, 24, 12), '#56648C'); fill(rr(x - DECK, y - 2, DECK * 2, 20, 10), '#E6EAF5'); line(rr(x - DECK, y - 2, DECK * 2, 30, 12), INK, 3);
  for (let i = 0; i < 5; i++) { const lx = x - 76 + i * 38, on = lit && Math.floor(g.t * 6 + i) % 3; fill(el(lx, y + 9, 8, 6), lit ? (on ? col : '#fff') : '#8C98B8'); }
}
function hero(g) {
  const h = 128, rot = cl(g.vx / 800, -0.3, 0.3), air = !g.on && g.phase === 'fly';
  if (!air) K.shade(g.x, g.y + 2, 90);
  at(g.x, g.y - 60, 1, rot, () => {
    if (g.burn > 0) for (const d of [-34, 34]) { const len = 44 + 18 * sin(g.t, 11, d / 100); fill(poly([[d - 13, 40], [d + 13, 40], [d - g.side * 16, 40 + len]]), '#FF7A3D'); fill(poly([[d - 7, 40], [d + 7, 40], [d - g.side * 9, 40 + len * 0.6]]), '#FFE27A'); }
    for (const d of [-34, 34]) { fill(rr(d - 16, -18, 32, 56, 14), '#C3CBDE'); fill(rr(d - 16, -18, 14, 56, 7), '#E9EEF8'); line(rr(d - 16, -18, 32, 56, 14), INK, 3); fill(rr(d - 11, 34, 22, 12, 4), '#56648C'); }
    spr(g.cheer > 0 ? 'astrocat_cheer' : air ? 'astrocat_float' : 'astrocat_front', 0, 60, h, { sy: g.warn > 0.8 ? 0.85 : 1, sx: g.warn > 0.8 ? 1.12 : 1 });
  });
}
