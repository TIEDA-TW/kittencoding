// 歪歪海底：把平板歪一邊，章魚順著坡度滑（有慣性），吃水果、避開空瓶
import * as K from '../js/kit.js';
import { octo } from '../js/octo.js';
const { cl, lerp, out, back, sin, fill, line, rr, el, poly, text, star, alpha, at, TAU, INK, lg } = K;
const BY = 812, HALF = 345, U = 275, OS = 0.5, OH = 116, MAX = 0.3; // 平板中心高度、半長、章魚活動範圍、大小

export default {
  id: 'c11', title: '歪歪海底', how: '按左邊或右邊讓平板歪一邊，章魚滑過去吃水果，別碰空瓶！', learn: '「如果平板往左歪，就往左移」：感測器讀到的傾斜，決定角色怎麼動。',
  use: [], time: 45, goals: [12, 24, 36],
  scene: (g, t) => sea(t),
  init(g) { Object.assign(g, { u: 0, v: 0, tilt: 0, want: 0, items: [], next: 0.1, waveAt: 10, wave: null, fish: null, fishAt: 7, twice: 0, pearl: 0, side: 1, eat: 0, ouch: 0, lag: 0 }); g.items.push(item(g, 0, 575, 300)); },
  down(g, p) { steer(g, p); }, move(g, p) { if (g.ptr.down) steer(g, p); },
  update(g, dt) {
    g.eat = Math.max(0, g.eat - dt * 2); g.ouch = Math.max(0, g.ouch - dt); g.twice = Math.max(0, g.twice - dt);
    const ax = g.axis(), want = ax ? ax * MAX : g.ptr.down ? g.want : 0;
    g.tilt += cl(want - g.tilt, -1.4 * dt, 1.4 * dt);
    waves(g, dt);
    g.v += 1900 * Math.sin(angle(g)) * dt; g.v *= Math.exp(-1.7 * dt); g.u += g.v * dt;
    if (Math.abs(g.u) > U) { g.u = Math.sign(g.u) * U; if (Math.abs(g.v) > 90) { g.sfx('thud'); g.shake(5); } g.v *= -0.35; }
    const [ox, oy] = where(g);
    g.next -= dt; if (g.next <= 0) spawn(g);
    for (const f of g.items) {
      f.t += dt; f.y += f.v * dt; const x = f.x + 22 * Math.sin(f.t * 2 + f.ph);
      if (Math.hypot(x - ox, (f.y - oy) * 0.9) < 84) { f.gone = 1;
        if (f.k === 5) { g.add(-2, ox, oy - 120); g.ouch = 1; g.shake(12); g.pop('是空瓶！', ox, oy - 180, '#FF9C8F', 44); }
        else { g.add(g.twice > 0 ? 2 : 1, ox, oy - 120); g.sfx('pop'); g.eat = 1; } }
      else if (f.y > BY - 10 + Math.sin(angle(g)) * (x - 400)) { f.gone = 1; g.burst(x, f.y, 'rgba(220,250,255,.9)', 5); }
    }
    g.items = g.items.filter((f) => !f.gone);
    // 貓形魚群帶著星星游過：碰到就 5 秒加倍
    if (!g.fish) { g.fishAt -= dt; if (g.fishAt <= 0) { const d = g.rnd() < 0.5 ? 1 : -1; g.fish = { x: d > 0 ? -90 : 890, d, got: 0 }; g.sfx('slide'); } }
    else { const f = g.fish; f.x += f.d * 135 * dt; if (!f.got && Math.hypot(f.x - ox, fy(g, f) - oy) < 92) { f.got = 1; g.twice = 5; g.sfx('power'); g.burst(f.x, fy(g, f), '#FFE37A', 18); g.pop('水果加倍 5 秒！', 400, 330, '#FFE37A', 52); } if (f.x < -200 || f.x > 1000) { g.fish = null; g.fishAt = g.range(8, 11); } }
    // A 拱洞裡的珍珠：滑到那一端就拿到
    g.pearl += dt; if (g.pearl > 5 && g.side * g.u > U - 40) { const [x] = where(g); g.add(3, x, oy - 140); g.sfx('power'); g.pop('珍珠！', x - g.side * 70, oy - 210, '#fff', 46); g.pearl = 0; g.side = -g.side; }
  },
  draw(g) {
    const a = angle(g), roll = g.wave?.on ? g.wave.d * 0.035 * Math.sin((g.wave.t / 2.6) * Math.PI) : 0;
    K.c.save(); K.c.translate(400, 500); K.c.rotate(roll); K.c.scale(1.08, 1.08); K.c.translate(-400, -500); sea(g.t); K.c.restore();
    arch(g);
    if (g.fish) school(g, g.fish);
    tablet(g, a);
    const [ox, oy] = where(g), near = g.items.filter((f) => f.k < 5).sort((p, q) => q.y - p.y)[0];
    const look = near ? [cl((near.x - ox) / 250, -1, 1), cl((near.y - oy) / 250, -1, 1)] : [0.2, -0.3];
    if (g.twice > 0) fill(el(ox, oy, 150), K.rg(ox, oy, 150, 'rgba(255,230,110,.75)', 'rgba(255,230,110,0)'));
    at(ox, oy, OS * (1 + 0.1 * Math.sin(g.eat * Math.PI)), a + (g.ouch > 0 ? 0.2 * sin(g.t, 7) : 0), () => octo(g.t, { look, talk: g.eat, blink: g.ouch > 0 ? 1 : 0, lean: cl(g.v / 450, -1, 1) }));
    for (const f of g.items) { const x = f.x + 22 * Math.sin(f.t * 2 + f.ph); food(f.k, x, f.y, 1, 0.18 * Math.sin(f.t * 2.4 + f.ph)); }
    if (g.twice > 0) { fill(rr(285, 104, 230, 56, 28), '#FFD23F'); text(`加倍中 ${Math.ceil(g.twice)}`, 400, 133, 34, { col: INK }); }
    const w = g.wave; if (w) {
      const s = w.d > 0 ? '→' : '←';
      if (!w.on) { alpha(0.65 + 0.35 * sin(g.t, 3), () => { fill(rr(195, 178, 410, 74, 37), '#fff'); text(`大浪要來了 ${s}`, 400, 217, 44, { col: '#0F6FA8' }); }); }
      else for (let i = 0; i < 4; i++) alpha(0.55 * Math.sin((w.t / 2.6) * Math.PI), () => { const x = ((w.t * 420 + i * 230) % 1000) - 100, X = w.d > 0 ? x : 800 - x, y = 260 + i * 120; line(K.S(`M${X - 80 * w.d} ${y} q${40 * w.d} -34 ${80 * w.d} 0 t${80 * w.d} 0`), '#E8FDFF', 12); });
    }
    if (g.t < 4) { for (const d of [-1, 1]) { const x = 400 + d * 290; fill(el(x, 930, 50), 'rgba(255,255,255,.92)'); text(d < 0 ? '←' : '→', x, 932, 46, { col: '#0F6FA8' }); } text('按住左右兩邊', 400, 935, 40, { col: '#fff', out: INK, ow: 10 }); }
  },
  doodle(g, t, p) {
    // 標誌旁的章魚與水果，A 底下長出海草
    for (const [x, h, k] of [[108, 190, 0], [150, 130, 1], [690, 210, 2], [735, 140, 3]]) weed(x, 600, h, t + k, k % 2 ? '#3FB98C' : '#2E9C77');
    at(150, 462 + 8 * sin(t, 0.5), 0.36, -0.14 + 0.05 * sin(t, 0.4), () => octo(t, { look: [0.6, -0.4], up: 0.2 }));
    food(0, 120, 230 + 9 * sin(t, 0.6), 1.1, -0.2); food(1, 705, 200 + 9 * sin(t, 0.6, 0.3), 1.1, 0.2); food(3, 700, 470 + 9 * sin(t, 0.6, 0.6), 1.1, 0.1);
    catFish(640, 110 + 6 * sin(t, 0.8), -1, 1.1, t); catFish(725, 135, -1, 0.8, t + 0.3);
  },
  bot(g, api) {
    g.lag -= 1 / 60; if (g.lag > 0) return; g.lag = 0.12;
    const [ox, oy] = where(g); let tx = 400, best = 1e9;
    for (const f of g.items) { if (f.k === 5) continue; const time = (oy - f.y) / f.v; if (time < -0.15) continue; const cost = Math.abs(f.x - ox) / 260 > time + 0.25 ? 1e6 : time; if (cost < best) { best = cost; tx = f.x; } }
    if (g.fish && !g.fish.got && Math.abs(g.fish.x - ox) < 260) tx = g.fish.x + g.fish.d * 40;
    else if (g.pearl > 5 && (best > 1.6 || g.side * (tx - 400) > 150)) tx = 400 + g.side * 300;
    for (const f of g.items) if (f.k === 5 && f.y > oy - 190 && f.y < oy + 40 && Math.abs(f.x - ox) < 130) tx = ox + (ox > f.x ? 200 : -200);
    const tilt = cl(((tx - ox) * 3.4 - g.v) / 320, -1, 1) - (g.wave?.on ? g.wave.d * 0.55 : 0);
    api.press(400 + cl(tilt, -1, 1) * 260, 600);
  },
};

function steer(g, p) { g.want = cl((p.x - 400) / 220, -1, 1) * MAX; }
const angle = (g) => g.tilt + (g.wave?.on ? g.wave.d * 0.17 * Math.sin((g.wave.t / 2.6) * Math.PI) : 0);
const where = (g) => { const a = angle(g); return [400 + g.u * Math.cos(a) + OH * Math.sin(a), BY + g.u * Math.sin(a) - OH * Math.cos(a)]; };
const fy = (g, f) => 668 + 16 * Math.sin(f.x / 60);
function item(g, k, x, y) { return { k, x, y, v: 150 + Math.min(95, (g.t || 0) * 2.6), ph: g.rnd() * TAU, t: 0 }; }
function spawn(g) {
  const bottle = g.t > 5 && g.rnd() < 0.22, [ox] = where(g); let x = g.range(130, 670);
  if (!bottle && Math.abs(x - ox) < 150) x = ox + (ox > 400 ? -1 : 1) * g.range(160, 260); // 水果要自己游過去吃
  g.items.push(item(g, bottle ? 5 : g.int(0, 4), x, 110));
  g.next = Math.max(0.55, 1.15 - g.t * 0.015);
}
function waves(g, dt) {
  if (!g.wave) { g.waveAt -= dt; if (g.waveAt <= 0) { g.wave = { d: g.rnd() < 0.5 ? 1 : -1, t: 0, warn: 1.3, on: false }; g.sfx('tick'); } return; }
  const w = g.wave; if (!w.on) { w.warn -= dt; if (w.warn <= 0) { w.on = true; g.sfx('splash'); g.shake(8); } return; }
  w.t += dt; if (w.t >= 2.6) { g.wave = null; g.waveAt = g.range(7, 10); }
}

function weed(x, y, h, t, col) { const s = 16 * sin(t, 0.35); const p = K.S(`M${x} ${y} C${x - 34} ${y - h * 0.35} ${x + 30 + s} ${y - h * 0.65} ${x + s} ${y - h}`); line(p, col, 22); line(p, 'rgba(255,255,255,.22)', 6); for (let i = 1; i < 4; i++) fill(el(x + (i % 2 ? -18 : 18) + s * i / 4, y - (h * i) / 4, 18, 8, i % 2 ? 0.6 : -0.6), col); }
function sea(t) {
  fill(rr(-40, -40, 880, 1080), lg(0, 1000, '#7FE3F0', '#2AA7D6', '#146AA8', '#123F78'));
  for (let i = 0; i < 5; i++) { const x = 60 + i * 180 + 30 * sin(t, 0.12, i * 0.3); fill(poly([[x, -20], [x + 60, -20], [x - 50, 620], [x - 160, 620]]), 'rgba(255,255,255,.07)'); }
  // 遠景礁石
  fill(K.S('M-40 760 Q60 620 150 720 Q230 640 330 760 Q470 660 560 750 Q660 610 740 720 Q800 680 840 740 L840 900 L-40 900Z'), 'rgba(28,70,130,.55)');
  for (let i = 0; i < 16; i++) { const x = (K.hash(i) * 800 + 18 * Math.sin(t + i)) , y = 1000 - ((t * (26 + 30 * K.hash(i + 9)) + K.hash(i + 3) * 1000) % 1040); line(el(x, y, 5 + 9 * K.hash(i + 5)), 'rgba(235,255,255,.5)', 3); }
  fill(K.S('M-40 915 Q140 872 330 912 T840 900 L840 1040 L-40 1040Z'), '#E9CE8E'); fill(K.S('M-40 955 Q200 925 420 958 T840 945 L840 1040 L-40 1040Z'), '#D7B571');
  for (const [x, h, k] of [[34, 230, 0], [78, 150, 1], [736, 250, 2], [780, 160, 3]]) weed(x, 930, h, t + k, k % 2 ? '#3FB98C' : '#2E9C77');
  for (const [x, y, c] of [[150, 952, '#FF7B6B'], [640, 944, '#FFB13D'], [520, 975, '#F58BB5']]) star(x, y, 20, c, 0.3, '#fff');
}
function arch(g) {
  const x = 400 + g.side * 292, y = BY - 16 + Math.sin(angle(g)) * g.side * 292, ready = g.pearl > 5;
  if (ready) fill(el(x, y - 260, 80), K.rg(x, y - 260, 80, 'rgba(255,255,255,.8)', 'rgba(255,255,255,0)'));
  K.logoA(x, y + 4, 0.92, ready ? '#2F9BD6' : '#1B5C93', { rim: '#CFF6FF', rw: 10 });
  if (ready) { const py = y - 222 + 8 * sin(g.t, 0.8); const p = el(x, py, 28); fill(p, K.rg(x - 9, py - 9, 42, '#fff', '#F3D9F0', '#C9B4EE')); line(p, '#fff', 5); star(x + 24, py - 24, 13, '#FFF7B0', g.t * 2); fill(rr(x - 52, py - 80, 104, 42, 21), '#fff'); text('珍珠', x, py - 58, 30, { col: '#0F6FA8' }); }
}
function tablet(g, a) {
  fill(poly([[400, BY + 24], [330, 938], [470, 938]]), '#E9775F'); fill(poly([[400, BY + 24], [400, 938], [470, 938]]), '#C95A45'); line(poly([[400, BY + 24], [330, 938], [470, 938]]), INK, 5);
  at(400, BY, 1, a, () => {
    fill(rr(-HALF, -12, HALF * 2, 58, 24), '#1F2C4C'); const body = rr(-HALF, -20, HALF * 2, 52, 24); fill(body, '#F3F6FC'); line(body, INK, 5);
    fill(rr(-HALF + 46, -11, HALF * 2 - 92, 32, 12), lg(-11, 21, '#7BE4FF', '#2E86D1'));
    for (let i = -4; i <= 4; i++) fill(el(i * 62, 5, 5), 'rgba(255,255,255,.75)');
    fill(el(-HALF + 24, 6, 9), '#8D9AB0'); fill(el(HALF - 24, 6, 6), INK);
    const d = Math.abs(a) > 0.05 ? Math.sign(a) : 0; if (d) for (let i = 0; i < 3; i++) alpha(0.35 + 0.6 * ((g.t * 2.5 + (d > 0 ? -i : i) / 3 + 3) % 1), () => text(d > 0 ? '›' : '‹', d * (90 + i * 44), 4, 44, { col: '#fff' }));
  });
}
function catFish(x, y, d, s, t) {
  at(x, y, [s * d, s], 0.08 * sin(t, 1.5), () => {
    const tail = poly([[-24, 0], [-54, -20 + 6 * sin(t, 3)], [-48, 0], [-54, 20 + 6 * sin(t, 3)]]); fill(tail, '#FF9A3D'); line(tail, '#fff', 4);
    for (const k of [-1, 1]) { const ear = poly([[2 + k * 12, -18], [6 + k * 22, -42], [18 + k * 10, -20]]); fill(ear, '#FFB13D'); line(ear, '#fff', 4); }
    const body = el(0, 0, 36, 26); line(body, '#fff', 6); fill(body, '#FFB13D'); for (const k of [-14, 0]) line(K.S(`M${k} -22 q6 9 0 16`), '#E8771E', 5);
    fill(el(13, -5, 5, 7), INK); fill(el(29, -5, 4, 6), INK); fill(el(15, -8, 2), '#fff'); line(K.S('M17 8 q5 5 10 0 q3 4 8 0'), INK, 3);
    for (const k of [0, 9]) line(K.S(`M30 ${5 + k / 2} l18 ${k - 4}`), INK, 2);
  });
}
function school(g, f) {
  const y = fy(g, f);
  for (const [dx, dy, s] of [[-78, -36, 0.75], [-92, 34, 0.7], [0, 0, 1.15]]) catFish(f.x + dx * f.d, y + dy, f.d, s, g.t + dx);
  if (!f.got) { fill(el(f.x, y - 62, 44), K.rg(f.x, y - 62, 44, 'rgba(255,240,130,.9)', 'rgba(255,240,130,0)')); star(f.x, y - 62, 28 + 3 * sin(g.t, 2), K.GOLD, g.t, '#fff'); text('×2', f.x + 46, y - 62, 36, { col: '#FFE37A', out: INK }); }
}
function food(k, x, y, s, r) {
  at(x, y, s, r, () => {
    fill(el(0, 0, 42), 'rgba(255,255,255,.22)'); line(el(0, 0, 42), k === 5 ? 'rgba(255,120,110,.95)' : 'rgba(255,255,255,.75)', 4);
    if (k === 0) { const p = K.S('M0 -18 C34 -36 46 14 14 30 Q0 22 -14 30 C-46 14 -34 -36 0 -18Z'); fill(p, '#F2483F'); line(p, '#8E1F1A', 4); line(K.S('M0 -18 q2 -14 10 -18'), '#6B3A16', 6); fill(el(14, -28, 11, 6, -0.4), '#6CC24A'); fill(el(-14, -6, 6, 10, 0.5), 'rgba(255,255,255,.55)'); }
    else if (k === 1) { const p = el(0, 2, 29); fill(p, '#FF9A1F'); line(p, '#A85500', 4); fill(el(5, -27, 13, 7, -0.3), '#5FB93F'); fill(el(-10, -9, 8, 6, -0.6), 'rgba(255,255,255,.55)'); }
    else if (k === 2) { const p = K.S('M-28 -18 C-18 16 10 28 32 8 C34 34 -16 46 -34 -12Z'); fill(p, '#FFDD3C'); line(p, '#8F6A00', 4); line(K.S('M-31 -15 l-2 -12'), '#6B3A16', 8); }
    else if (k === 3) { for (const [dx, dy] of [[-18, -12], [0, -14], [18, -12], [-9, 4], [9, 4], [0, 20]]) { const p = el(dx, dy, 12); fill(p, '#9B59D0'); line(p, '#532A80', 3); fill(el(dx - 4, dy - 4, 3), 'rgba(255,255,255,.7)'); } line(K.S('M0 -24 q0 -12 12 -12'), '#5FB93F', 6); }
    else if (k === 4) { const p = K.S('M0 32 C-40 8 -34 -24 0 -16 C34 -24 40 8 0 32Z'); fill(p, '#FF5A8A'); line(p, '#97224A', 4); for (const d of [-14, 0, 14]) fill(el(d * 0.7, -20, 10, 5, d / 20), '#5FB93F'); for (const [dx, dy] of [[-11, -2], [9, -3], [-2, 9], [2, 20]]) fill(el(dx, dy, 2.5, 3.5), '#FFF0A0'); }
    else { const p = K.S('M-10 -36 L10 -36 L10 -22 Q24 -12 24 2 L24 28 Q24 36 16 36 L-16 36 Q-24 36 -24 28 L-24 2 Q-24 -12 -10 -22Z'); fill(p, 'rgba(190,235,215,.92)'); line(p, '#2F5E52', 5); fill(rr(-12, -46, 24, 12, 4), '#8D9AB0'); fill(rr(-24, 2, 48, 18), '#E8E2CF'); line(K.S('M-8 5 l16 12 M8 5 l-16 12'), '#D9503E', 5); fill(rr(-17, -8, 6, 40, 3), 'rgba(255,255,255,.6)'); }
  });
}
