// 天災轉盤：程式隨機抽天災，隕石要閃、酸雨要躲傘雲、地震要跳
import * as K from '../js/kit.js';
const { W, H, cl, lerp, out, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, at, TAU, INK } = K;
const GY = 850, GR = 2200, JV = 780, AX = 130, WX = 400, WY = 232, WR = 118;
const EV = [['隕石', '#FF7A45', '看影子，左右閃開！'], ['酸雨', '#5BBF4A', '躲到傘雲下面！'], ['地震', '#C08B4C', '裂縫來了就跳！']];

export default {
  id: 'c13', title: '天災轉盤', how: '左右拖曳移動、點一下跳，躲過轉盤抽出來的天災！', learn: '用「亂數」抽事件：每一次跑程式，結果都可能不一樣。',
  bg: 'bg_volcano', use: ['tabby_front', 'tabby_run', 'tabby_cheer', 'tabby_worry'], time: 50, goals: [30, 70, 110], unit: ' 分',
  init(g) { Object.assign(g, { x: 400, tx: 400, h: 0, vy: 0, lx: 0, ly: 0, moved: 0, downAt: 0, hearts: 3, safe: 0, hurt: 0, cheer: 0, shelter: true, broke: -9, phase: 'spin', clock: 0, n: 0, ev: 0, rot: 0, rot0: 0, rot1: 0, haz: [], splash: [], stars13: [], starIn: 0.2, next: 0, wet: 0, cloud: { x: 400, v: 1 }, face: 1, walk: 0, alive: 0 }); spin(g, 0); },
  down(g, p) { g.lx = p.x; g.ly = p.y; g.moved = 0; g.downAt = g.t; g.tx = g.x; },
  move(g, p) { if (!p.down) return; g.moved += Math.abs(p.x - g.lx) + Math.abs(p.y - g.ly); if (g.moved > 14) g.tx = cl(g.tx + (p.x - g.lx) * 1.45, 55, 745); g.lx = p.x; g.ly = p.y; },
  up(g) { if (g.moved <= 14 && g.t - g.downAt < 0.4) jump(g); },
  key(g, k) { if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter') jump(g); },
  update(g, dt) {
    g.clock += dt; g.safe = Math.max(0, g.safe - dt); g.hurt = Math.max(0, g.hurt - dt); g.cheer = Math.max(0, g.cheer - dt);
    g.alive += dt; if (g.alive >= 1) { g.alive -= 1; g.score++; }
    const ax = g.axis(); if (ax) g.tx = cl(g.x + ax * 40, 55, 745);
    const d = g.tx - g.x, step = Math.min(Math.abs(d), 400 * dt); g.walk = Math.abs(d) > 3; if (g.walk) { g.x += Math.sign(d) * step; g.face = Math.sign(d); }
    if (g.h > 0 || g.vy > 0) { g.vy -= GR * dt; g.h += g.vy * dt; if (g.h <= 0) { g.h = 0; g.vy = 0; g.sfx('click'); } }
    g.cloud.x += g.cloud.v * Math.min(190, 105 + g.n * 16) * dt; if (g.cloud.x > 650 || g.cloud.x < 250) { g.cloud.v *= -1; g.cloud.x = cl(g.cloud.x, 250, 650); }
    // 轉盤與事件
    if (g.phase === 'spin') {
      const dur = g.n === 1 ? 1.1 : 1.3; g.rot = lerp(g.rot0, g.rot1, out(g.clock / (dur - 0.15)));
      const a = Math.floor(g.rot / (TAU / 6)); if (a !== g.lastTick) { g.lastTick = a; g.sfx('click'); }
      if (g.clock >= dur) { g.phase = 'event'; g.clock = 0; g.next = g.ev === 1 ? 0.9 : 0.25; g.wet = 0; g.side = g.rnd() < 0.5 ? -1 : 1; g.sfx('power'); g.pop(EV[g.ev][2], 400, 535, '#FFF2B0', 52); if (g.ev === 1) g.cloud = { x: cl(g.x, 250, 650), v: g.x > 400 ? -1 : 1 }; }
    } else {
      const long = Math.max(4.8, 6.6 - g.n * 0.3), on = g.clock < long; g.next -= dt;
      if (on && g.next <= 0) {
        if (g.ev === 0) { g.next = g.n === 1 ? 1.7 : Math.max(0.55, 1.05 - g.n * 0.08); const aim = g.haz.length % 2 === 0 || g.rnd() < 0.5; g.haz.push({ k: 0, x: cl(aim ? g.x + g.range(-30, 30) : g.range(70, 730), 60, 740), t: 0, d: g.n === 1 ? 1.75 : Math.max(0.9, 1.3 - g.n * 0.07) }); }
        else if (g.ev === 2) { g.next = Math.max(1.15, 1.6 - g.n * 0.08); const side = g.side; g.haz.push({ k: 2, x: side < 0 ? -110 : 910, v: -side * Math.min(470, 310 + g.n * 28), t: 0 }); g.sfx('thud'); }
        else { g.next = 0.05; for (let i = 0; i < 2; i++) g.haz.push({ k: 1, x: g.range(20, 780), y: 420 + i * 30, t: 0 }); }
      }
      if (g.ev === 2 && on) g.shake(3);
      if (!on && !g.haz.length) { g.add(5, g.x, GY - g.h - 210); g.pop('撐過了！', 400, 535, '#8CFFB0', 56); g.cheer = 0.9; spin(g, g.n); }
    }
    let wet = false;
    for (const q of g.haz) {
      q.t += dt;
      if (q.k === 0) { if (q.t >= q.d) { q.dead = true; g.shake(12); g.sfx('thud'); g.burst(q.x, GY - 6, '#FF9A4D', 14); g.splash.push({ x: q.x, t: 0 }); if (Math.abs(q.x - g.x) < 68 && g.h < 120) hurt(g); } }
      else if (q.k === 2) { q.x += q.v * dt; if (q.x < -130 || q.x > 930) q.dead = true; else if (Math.abs(q.x - g.x) < 30 && g.h < 26) hurt(g); }
      else {
        q.y += 620 * dt; const cover = Math.abs(q.x - g.cloud.x) < 115;
        if (cover && q.y > 640) q.dead = true; else if (q.y > GY) q.dead = true; else if (!cover && Math.abs(q.x - g.x) < 36 && q.y > GY - g.h - 130) { q.dead = true; wet = true; }
      }
    }
    if (g.ev === 1 && g.phase === 'event' && Math.abs(g.x - g.cloud.x) > 105 && g.clock > 1.2 && g.clock < 7) wet = true;
    g.wet = cl(g.wet + (wet ? dt : -dt * 0.8), 0, 1); if (g.wet >= 0.85) { g.wet = 0; hurt(g); }
    g.haz = g.haz.filter((q) => !q.dead); for (const s of g.splash) s.t += dt; g.splash = g.splash.filter((s) => s.t < 0.6);
    // 星星
    g.starIn -= dt;
    if (g.starIn <= 0 && g.stars13.length < 3) { g.starIn = 1.15; let x, n = 0; do { x = g.range(80, 720); } while (++n < 10 && Math.abs(x - g.x) < 170); g.stars13.push({ x, y: 500, to: g.rnd() < 0.3 ? GY - 205 : GY - 55, t: 0 }); }
    for (const s of g.stars13) { s.t += dt; s.y = Math.min(s.to, s.y + 420 * dt); if (Math.abs(s.x - g.x) < 58 && Math.abs(s.y - (GY - g.h - 70)) < 90) { s.dead = true; g.add(3, s.x, s.y); } else if (s.t > 6) s.dead = true; }
    g.stars13 = g.stars13.filter((s) => !s.dead);
  },
  draw(g) {
    K.cover('bg_volcano', 0.5, 0.55); fill(rr(0, 0, W, H), 'rgba(40,10,60,.22)');
    if (g.phase === 'event' && g.ev === 1) fill(rr(0, 0, W, H), 'rgba(30,70,40,.28)');
    fill(rr(-10, GY, 820, 170, 0), 'rgba(60,20,30,.38)'); line(K.S(`M0 ${GY + 2}H800`), '#FFD9A0', 5);
    shelter(g); wheel(g);
    // 主持人：標誌貓舉手撥轉盤
    at(590, 372, 1, g.phase === 'spin' ? 0.1 * sin(g.t, 3) : 0.02 * sin(g.t, 0.6), () => K.logoCat(0, 0, 0.8, K.BLUE, { rim: '#fff', rw: 9 }));
    for (const q of g.haz) if (q.k === 0) { const k = q.t / q.d; alpha(0.3 + 0.4 * k, () => fill(el(q.x, GY + 8, 30 + 45 * k, 10 + 14 * k), '#23081F')); line(el(q.x, GY + 8, 74, 23), Math.floor(q.t * 10) % 2 ? '#FFE27A' : '#FF5C4D', 5); }
    for (const q of g.haz) if (q.k === 2) crack(g, q);
    for (const s of g.splash) alpha(1 - s.t / 0.6, () => { fill(el(s.x, GY + 8, 56 + 40 * s.t, 17), '#3A1420'); for (let i = 0; i < 5; i++) fill(el(s.x - 50 + i * 25, GY - 30 * s.t * (1 + K.hash(i)) * 3, 9), '#FF9A4D'); });
    for (const s of g.stars13) if (s.t < 4.8 || Math.floor(s.t * 8) % 2) { alpha(0.4, () => fill(el(s.x, s.y, 36), '#FFF2A0')); star(s.x, s.y + 4 * sin(g.t, 1.4, s.x / 90), 29, K.GOLD, 0.3 * sin(g.t, 1), '#fff'); }
    cat(g);
    for (const q of g.haz) {
      if (q.k === 0) { const k = (q.t / q.d) ** 1.6, x = q.x + (1 - k) * 190, y = lerp(330, GY - 20, k); alpha(cl(q.t * 4), () => { fill(poly([[x - 26, y - 20], [x + 20, y - 30], [x + 100, y - 150]]), 'rgba(255,170,60,.8)'); fill(el(x, y, 38), '#FF7A3D'); fill(el(x - 3, y + 2, 29), '#6B3B3B'); for (const [a, b, r] of [[-10, -6, 9], [9, 8, 7], [8, -12, 5]]) fill(el(x + a, y + b, r), '#4A2530'); line(el(x - 3, y + 2, 29), INK, 4); }); }
      else if (q.k === 1) { line(K.S(`M${q.x} ${q.y} l-5 34`), '#C9FF6A', 8); }
    }
    if (g.phase === 'event' && g.ev === 1 || g.phase === 'spin' && g.ev === 1 && g.clock > 1) cloud(g);
    status(g);
  },
  doodle(g, t, p) {
    const q = back(cl((t - 0.2) / 0.5));
    at(150, 190, q, t * 0.9, () => { for (let i = 0; i < 3; i++) { const s = new Path2D(); s.moveTo(0, 0); s.arc(0, 0, 78, (i * TAU) / 3, ((i + 1) * TAU) / 3); s.closePath(); fill(s, EV[i][1]); line(s, '#fff', 6); } fill(el(0, 0, 16), '#fff'); });
    star(150, 100, 30 * q, K.GOLD, 0, '#fff');
    spr('tabby_cheer', 318, 250, 160 * q, { rot: 0.05 * sin(t, 0.7) });
    const k = cl((t - 0.5) / 0.6), x = lerp(780, 660, k), y = lerp(40, 150, k);
    at(x, y, q, 0, () => { fill(poly([[-20, -18], [18, -28], [90, -110]]), 'rgba(255,170,60,.85)'); fill(el(0, 0, 36), '#FF7A3D'); fill(el(-2, 2, 27), '#6B3B3B'); line(el(-2, 2, 27), '#fff', 5); });
  },
  bot(g, api) {
    let want = null;
    if (g.ev === 1) want = g.cloud.x + g.cloud.v * 35;
    else {
      const near = g.stars13.filter((s) => s.to > GY - 100).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0];
      want = near && !g.haz.some((q) => q.k === 2) ? near.x : g.x;
      const bad = g.haz.filter((q) => q.k === 0), danger = (x) => bad.some((q) => Math.abs(q.x - x) < 90);
      if (!danger(g.x) && bad.some((q) => q.x > Math.min(g.x, want) - 90 && q.x < Math.max(g.x, want) + 90)) want = g.x;
      if (danger(g.x) || danger(want)) { const c = [-340, -280, -230, -190, -150, -120, -90, -60, 60, 90, 120, 150, 190, 230, 280, 340].map((d) => g.x + d).filter((x) => x > 60 && x < 740 && !danger(x) && !bad.some((q) => q.d - q.t < 0.35 && q.x > Math.min(g.x, x) && q.x < Math.max(g.x, x))); want = c.sort((a, b) => Math.abs(a - g.x) - Math.abs(b - g.x))[0] ?? g.x; }
    }
    g.keys.ArrowLeft = want < g.x - 14; g.keys.ArrowRight = want > g.x + 14;
    if (g.h === 0 && g.haz.some((q) => q.k === 2 && Math.abs(q.x - g.x) < Math.abs(q.v) * 0.2 + 34 && (g.x - q.x) * q.v > 0)) api.key('Space');
    else if (g.h === 0 && g.stars13.some((s) => s.to < GY - 100 && s.y >= s.to && Math.abs(s.x - g.x) < 40) && !g.haz.length) api.key('Space');
  },
};
function spin(g, n) { // 抽下一個天災（第一次固定隕石，之後不連續抽到同一個）
  const ev = n === 0 ? 0 : (g.ev + 1 + g.int(0, 1)) % 3;
  g.n = n + 1; g.ev = ev; g.phase = 'spin'; g.clock = 0; g.rot0 = g.rot; const base = Math.floor(g.rot / TAU) * TAU - (ev * TAU) / 3; g.rot1 = base + TAU * 3;
}
function jump(g) { if (g.h === 0 && g.vy === 0) { g.vy = JV; g.sfx('jump'); } }
function hurt(g) {
  if (g.safe > 0) return; g.safe = g.n === 1 ? 5.5 : 1.3; // 第一輪讓人先看懂 g.shake(18); g.sfx('bad');
  if (g.shelter && Math.abs(g.x - AX) < 85) { g.shelter = false; g.broke = g.t; g.sfx('hit'); g.burst(AX, GY - 110, '#8FC9FF', 24); g.pop('掩體幫你擋下了！', 240, GY - 250, '#BFE4FF', 46); return; }
  g.hurt = 0.8; g.hearts--; g.pop('哎呀！少一顆心', cl(g.x, 180, 620), GY - 220, '#FF8A7A', 50);
  if (g.hearts <= 0) g.end({ msg: g.score >= 70 ? '撐得很久，好身手！' : '愛心用完了，再挑戰一次！' });
}
function shelter(g) {
  if (g.shelter) { K.logoA(AX, GY + 4, 0.9, K.BLUE, { rim: '#fff', rw: 9 }); K.pill('掩體 ×1', AX, GY + 46, 30, { bg: '#DCF0FF' }); }
  else { const k = cl((g.t - g.broke) * 2); alpha(0.55, () => K.logoA(AX, GY + 4 + 40 * k, 0.9 - 0.45 * k, '#7C7F93', {})); }
}
function wheel(g) {
  fill(el(WX, WY + 10, WR + 14), 'rgba(20,6,30,.45)'); fill(el(WX, WY, WR + 14), '#8A4B2A'); line(el(WX, WY, WR + 14), INK, 5);
  for (let i = 0; i < 3; i++) { const a = -TAU / 4 + (i * TAU) / 3 + g.rot, s = new Path2D(); s.moveTo(WX, WY); s.arc(WX, WY, WR, a - TAU / 6, a + TAU / 6); s.closePath(); fill(s, EV[i][1]); line(s, '#fff', 5); }
  for (let i = 0; i < 3; i++) { const a = -TAU / 4 + (i * TAU) / 3 + g.rot, x = WX + Math.cos(a) * 68, y = WY + Math.sin(a) * 68; icon(i, x, y - 17); text(EV[i][0], x, y + 24, 34, { col: '#fff', out: INK, ow: 8 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fill(el(WX + Math.cos(a) * (WR + 7), WY + Math.sin(a) * (WR + 7), 4.5), g.phase === 'spin' && (i + Math.floor(g.t * 12)) % 2 ? '#fff' : '#FFD45C'); }
  fill(el(WX, WY, 17), '#FFE27A'); line(el(WX, WY, 17), INK, 4);
  fill(poly([[WX - 20, WY - WR - 22], [WX + 20, WY - WR - 22], [WX, WY - WR + 16]]), '#fff'); star(WX, WY - WR - 28, g.phase === 'spin' ? 30 : 30 + 4 * sin(g.t, 2), K.GOLD, g.phase === 'spin' ? g.t * 8 : 0, '#fff');
  const show = g.phase === 'event'; K.pill(show ? `抽到 = "${EV[g.ev][0]}"` : '抽到 = 亂數…', WX, 394, 36, { bg: show ? '#FFF2B0' : '#fff' });
}
function icon(i, x, y) {
  if (i === 0) { fill(poly([[x - 4, y - 10], [x + 22, y - 18], [x + 9, y + 3]]), '#FFD45C'); fill(el(x - 3, y + 1, 13), '#6B3B3B'); line(el(x - 3, y + 1, 13), '#fff', 3); }
  else if (i === 1) for (const [a, b] of [[-13, -4], [1, 4], [14, -6]]) { fill(el(x + a, y + b + 4, 6), '#E4FF8A'); fill(poly([[x + a - 6, y + b + 3], [x + a + 6, y + b + 3], [x + a, y + b - 11]]), '#E4FF8A'); }
  else line(K.S(`M${x - 22} ${y + 6} l10 -12 l8 14 l9 -18 l8 14 l9 -8`), '#fff', 5);
}
function crack(g, q) {
  const s = Math.sign(q.v);
  if (q.x < 0 || q.x > 800) { const x = q.x < 0 ? 46 : 754; fill(el(x, GY - 40, 28), '#FF5C4D'); text('!', x, GY - 38, 42, { col: '#fff' }); return; }
  fill(poly([[q.x - 34, GY + 6], [q.x - 14, GY - 30], [q.x - 2, GY - 6], [q.x + 14, GY - 38], [q.x + 34, GY + 6]]), '#7A3E22'); line(poly([[q.x - 34, GY + 6], [q.x - 14, GY - 30], [q.x - 2, GY - 6], [q.x + 14, GY - 38], [q.x + 34, GY + 6]]), '#FFE0B0', 4);
  line(K.S(`M${q.x} ${GY + 6} l${-s * 22} 26 l${-s * 28} -8 l${-s * 26} 24`), '#3A1420', 8);
  for (let i = 1; i < 4; i++) fill(el(q.x - s * i * 34, GY - 6 - 10 * Math.abs(sin(g.t, 4, i / 3)), 12 - i * 2), 'rgba(255,220,170,.7)');
}
function cloud(g) { // 會移動的傘雲
  const x = g.cloud.x, y = 615 + 6 * sin(g.t, 0.8);
  alpha(0.2, () => fill(poly([[x - 105, y + 30], [x + 105, y + 30], [x + 115, GY], [x - 115, GY]]), '#fff'));
  line(K.S(`M${x} ${y + 20}v74q0 18 -18 16`), '#8A5A2A', 9);
  for (const [a, b, r] of [[-72, 4, 42], [-24, -24, 56], [40, -14, 50], [82, 10, 34]]) { fill(el(x + a, y + b, r), '#fff'); }
  fill(rr(x - 116, y, 232, 40, 20), '#fff'); for (let i = 0; i < 5; i++) fill(el(x - 90 + i * 45, y + 38, 24, 12), '#D6E8FF'); line(K.S(`M${x - 92} ${y + 26}q92 16 184 0`), '#B9D4F5', 6);
  for (const d of [-26, 14]) fill(el(x + d, y - 6, 6), INK); line(K.S(`M${x - 16} ${y + 8}q10 10 20 0`), INK, 4);
}
function cat(g) {
  const y = GY - g.h;
  K.shade(g.x, GY + 6, 110 - g.h * 0.3, 0.4);
  const n = g.hurt > 0 ? 'tabby_worry' : g.cheer > 0 ? 'tabby_cheer' : g.walk || g.h > 0 ? 'tabby_run' : 'tabby_front', bob = g.walk && !g.h ? 7 * Math.abs(sin(g.t, 3.5)) : 0, s = g.h > 0 ? cl(g.vy / 6000, -0.05, 0.1) : 0.015 * sin(g.t, 1.2);
  K.c.save(); K.c.shadowColor = '#FFFFFF'; K.c.shadowBlur = 18;
  spr(n, g.x, y + 4 - bob, 158, { flip: n === 'tabby_run' && g.face < 0, sx: 1 - s, sy: 1 + s, rot: g.hurt > 0 ? 0.15 * sin(g.t, 6) : 0, a: g.safe > 0 && Math.floor(g.t * 12) % 2 ? 0.5 : 1 });
  K.c.restore();
  if (g.wet > 0.05) { fill(rr(g.x - 50, y - 196, 100, 16, 8), 'rgba(20,24,60,.8)'); fill(rr(g.x - 46, y - 193, 92 * cl(g.wet / 0.85), 10, 5), '#B8FF5C'); }
}
function status(g) {
  fill(rr(24, 100, 196, 64, 30), 'rgba(16,24,58,.78)');
  for (let i = 0; i < 3; i++) { const x = 66 + i * 56, y = 132, full = i < g.hearts, p = K.S(`M${x} ${y + 18}C${x - 34} ${y - 4} ${x - 18} ${y - 28} ${x} ${y - 10}C${x + 18} ${y - 28} ${x + 34} ${y - 4} ${x} ${y + 18}Z`); fill(p, full ? '#FF5C7A' : 'rgba(255,255,255,.2)'); line(p, '#fff', 3); }
  if (g.t < 4) K.pill('左右拖曳移動・點一下跳', 400, 950, 36, { bg: '#FFE27A' });
}
