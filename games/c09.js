// 力場守衛：怪影靠近中央的星星，距離小於 10 的圈裡，拖曳轉動圓弧力場擋住
import * as K from '../js/kit.js';
const { cl, lerp, out, back, sin, fill, line, rr, el, poly, text, spr, star, alpha, at, TAU, INK } = K;
const CX = 400, CY = 565, U = 20, R = 10 * U, SR = 186; // 中心、1 距離＝20 像素、判定圈、力場半徑

export default {
  id: 'c09', title: '力場守衛', how: '拖曳轉動力場，在距離小於 10 的圈裡把怪影擋下來！', learn: '「如果距離小於 10，就啟動力場」：用數字判斷什麼時候行動。',
  bg: 'bg_magic', use: ['einstein_front', 'einstein_talk'], time: 45, goals: [9, 18, 27], unit: ' 隻擋下',
  init(g) { Object.assign(g, { ang: -Math.PI / 2, aim: -Math.PI / 2, half: 0.55, foes: [], next: 0.5, n: 0, flash: 0, hurt: 0, talk: 0, grow: 0, lag: 0, blocked: 0 }); },
  down(g, p) { steer(g, p); }, move(g, p) { if (g.ptr.down) steer(g, p); },
  update(g, dt) {
    const ax = g.axis(); if (ax) g.aim += ax * 4.6 * dt;
    g.ang += cl(wrap(g.aim - g.ang), -6 * dt, 6 * dt);
    g.flash = Math.max(0, g.flash - dt * 3); g.hurt = Math.max(0, g.hurt - dt * 2); g.talk = Math.max(0, g.talk - dt); g.grow = Math.max(0, g.grow - dt);
    g.next -= dt; if (g.next <= 0) wave(g);
    for (const f of g.foes) {
      f.t += dt; if (f.wait > 0) { f.wait -= dt; continue; }
      f.d -= f.v * dt;
      if (f.d <= R && f.d > SR - 20 && Math.abs(wrap(f.a - g.ang)) < g.half + 0.08) block(g, f);
      else if (f.d <= 92) { f.dead = 1; g.hurt = 1; g.sfx('bad'); g.shake(14); g.left = Math.max(0.05, g.left - 2); g.score = Math.max(0, g.score - 1); g.pop('闖進來了！少 2 秒', CX, CY - 250, '#FF8A7A', 44); g.burst(...pos(f.a, f.d), '#8C6BD9', 14); }
    }
    g.foes = g.foes.filter((f) => !f.dead);
  },
  draw(g) {
    K.cover('bg_magic', 0.5, 0.55); fill(rr(0, 0, 800, 1000), 'rgba(14,10,44,.34)');
    // 距離圈
    fill(el(CX, CY, R), g.foes.some((f) => f.d < R && f.wait <= 0) ? 'rgba(255,120,150,.17)' : 'rgba(110,220,255,.14)');
    K.c.save(); K.c.setLineDash([16, 13]); K.c.lineDashOffset = -g.t * 22; line(el(CX, CY, R), '#8FE9FF', 4); K.c.restore();
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; line(K.S(`M${CX + Math.cos(a) * (R + 4)} ${CY + Math.sin(a) * (R + 4)} l${Math.cos(a) * 8} ${Math.sin(a) * 8}`), 'rgba(143,233,255,.5)', 3); }
    fill(rr(CX - 92, CY + R + 14, 184, 48, 24), 'rgba(12,30,70,.85)'); text('距離 10', CX, CY + R + 39, 32, { col: '#9FF0FF' });
    core(g);
    for (const f of g.foes) if (f.wait <= 0) foe(g, f); else warn(g, f);
    shield(g);
    // 力場放大進度
    const k = g.blocked % 8; fill(rr(218, 906, 364, 66, 33), 'rgba(12,20,60,.82)'); text('放大力場', 312, 940, 32, { col: '#fff' });
    for (let i = 0; i < 8; i++) star(404 + i * 22, 939, 11, i < k ? '#FFD23F' : 'rgba(255,255,255,.25)');
    if (g.t < 4) text('手指繞著中間轉', CX, 852, 40, { col: '#fff', out: INK, ow: 10 });
  },
  doodle(g, t, p) {
    const x = p.x + 162 * p.s, y = p.y - 108 * p.s, a = -1.9 + 0.35 * sin(t, 0.25);
    K.c.save(); K.c.setLineDash([16, 13]); line(el(x, y, 292, 230), 'rgba(143,233,255,.9)', 5); K.c.restore();
    for (const [dx, dy, w] of [[95, 190, 0], [710, 230, 0.4], [720, 520, 0.7]]) shadow(dx + 8 * sin(t, 0.4, w), dy + 8 * sin(t, 0.7, w), 0.9, t + w * 3, dx < 400 ? 1 : -1, 0);
    const arc = new Path2D(); arc.ellipse(x, y, 292, 230, 0, a - 0.55, a + 0.55); line(arc, 'rgba(90,220,255,.55)', 34); line(arc, '#E5FCFF', 10);
    spr('einstein_front', 92, 588, 190, { sy: 1 + 0.015 * sin(t, 0.8) });
  },
  bot(g, api) {
    g.lag -= 1 / 60; if (g.lag > 0) return; g.lag = 0.12;
    const f = g.foes.filter((q) => q.wait <= 0.2).sort((a, b) => (a.d - R) / a.v - (b.d - R) / b.v)[0]; if (!f) return;
    api.press(CX + Math.cos(f.a) * 170, CY + Math.sin(f.a) * 170); api.release();
  },
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pos = (a, d) => [CX + Math.cos(a) * d, CY + Math.sin(a) * d];
const far = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.min(348 / Math.max(1e-6, Math.abs(c)), (s < 0 ? 400 : 325) / Math.max(1e-6, Math.abs(s))); }; // 畫面邊緣
function steer(g, p) { const dx = p.x - CX, dy = p.y - CY; if (Math.hypot(dx, dy) > 24) g.aim = Math.atan2(dy, dx); }
function add(g, a, type, wait = 0) {
  const speed = (68 + Math.min(62, g.t * 1.7)) * [1, 1.5, 0.66][type];
  g.foes.push({ a: wrap(a), d: far(a), v: speed, type, wait, t: g.rnd() * 9 });
}
function wave(g) {
  // 第一隻出現在力場旁邊；之後都從力場以外的方向來
  const a = g.ang + (g.rnd() < 0.5 ? -1 : 1) * g.range(g.half + 0.45, g.t < 8 ? 1.7 : 2.7);
  const type = g.t < 11 ? 0 : g.pick([0, 0, 1, 2]);
  add(g, a, type); g.n++;
  if (g.t > 17 && g.rnd() < 0.42) { const b = a + (g.rnd() < 0.5 ? -1 : 1) * g.range(0.7, 1.8), f = g.foes.at(-1); add(g, b, 0, 0); const q = g.foes.at(-1); q.wait = Math.max(0.1, (far(a) - R) / f.v + 0.6 - (far(b) - R) / q.v); g.n++; g.next = Math.max(1.5, 2.3 - g.t * 0.015) + q.wait * 0.5; }
  else g.next = Math.max(0.78, 1.7 - g.t * 0.024);
}
function block(g, f) {
  f.dead = 1; g.flash = 1; g.talk = 0.6; const [x, y] = pos(f.a, f.d);
  g.add(1, x, y); g.blocked++; g.sfx('hit'); g.burst(x, y, '#8FE9FF', 14);
  if (g.blocked % 8 === 0 && g.half < 1.15) { g.half += 0.16; g.grow = 1.2; g.sfx('power'); g.pop('力場放大！', CX, CY - 280, '#FFE37A', 56); }
}
function core(g) {
  const sh = g.hurt > 0 ? 9 * sin(g.t, 14) * g.hurt : 0;
  fill(el(CX + sh, CY + 68, 96, 30), '#2B2358'); fill(el(CX + sh, CY + 58, 96, 30), '#5B4AA8'); line(el(CX + sh, CY + 58, 96, 30), '#B9A6FF', 4);
  K.logoA(CX + sh, CY + 54, 0.62, g.hurt > 0 ? '#C0518F' : K.BLUE, { rim: '#fff', rw: 10 });
  fill(el(CX, CY - 100, 56), K.rg(CX, CY - 100, 56, 'rgba(255,235,130,.85)', 'rgba(255,235,130,0)'));
  star(CX + sh, CY - 100 + 6 * sin(g.t, 0.8), 34 + 8 * g.flash, K.GOLD, 0.15 * sin(g.t, 0.4), '#fff');
  const up = g.talk > 0 ? 8 * Math.sin((g.talk / 0.6) * Math.PI) : 0;
  spr(g.talk > 0 ? 'einstein_talk' : 'einstein_front', CX + 66, CY + 104 - up, 128, { sy: 1 + 0.015 * sin(g.t, 0.7) });
}
function shield(g) {
  const h = g.half, arc = new Path2D(); arc.arc(CX, CY, SR, g.ang - h, g.ang + h);
  line(arc, `rgba(70,200,255,${0.4 + 0.3 * g.flash})`, 44 + 14 * g.flash + 30 * Math.sin(Math.min(1, g.grow) * Math.PI)); line(arc, '#3FD0FF', 22); line(arc, '#EFFEFF', 8);
  for (const s of [-1, 1]) star(...pos(g.ang + s * h, SR), 17, '#FFE37A', g.t * 2, '#fff');
  for (let i = 0; i < 4; i++) { const a = g.ang - h + ((g.t * 0.9 + i / 4) % 1) * 2 * h; fill(el(...pos(a, SR), 5), '#fff'); }
}
function shadow(x, y, s, t, face, type) { // 原創怪影：頭頂翹著毛束、拖著捲尾巴的獨眼煙團
  const col = ['#5A3C9E', '#B0408F', '#2E3F86'][type], rim = ['#CBB4FF', '#FFB5E4', '#9FC0FF'][type];
  at(x, y, s, 0.09 * sin(t, 1.3), () => {
    const w = 9 * sin(t, 2.2), k = -face;
    const tail = K.S(`M${k * 24} 22 C${k * 58} ${30 + w} ${k * 76} ${6 - w} ${k * 62} ${-8 - w}`); line(tail, rim, 22); line(tail, col, 13);
    const body = K.S('M-40 -6 C-46 -30 -28 -40 -22 -38 L-26 -62 L-4 -45 L12 -66 L18 -42 C38 -40 50 -18 44 6 C54 26 28 46 4 40 C-20 50 -50 26 -40 -6Z');
    line(body, rim, 9); fill(body, col);
    for (const [dx, dy, r] of [[-30, 28, 7], [34, 30, 5]]) fill(el(dx + w * 0.4, dy + 14, r), rim);
    if (type === 1) for (const d of [-1, 1]) line(K.S(`M${d * 50} -10 l${d * 22} -6 M${d * 48} 8 l${d * 20} 3`), rim, 5);
    const eye = el(face * 7, -10, 21, type === 2 ? 17 : 22); fill(eye, '#FFF3A8'); line(eye, INK, 4); fill(el(face * 12, -8, 9, 12), INK); fill(el(face * 15, -14, 4), '#fff');
    line(K.S(`M${face * 7 - 12} 22 q6 8 12 0 q6 8 12 0`), '#FFF3A8', 4);
  });
}
function foe(g, f) {
  const [x, y] = pos(f.a, f.d), near = f.d < R;
  for (let i = 1; i < 4; i++) fill(el(...pos(f.a, f.d + 24 + i * 17), 13 - i * 3), `rgba(190,160,255,${0.45 - i * 0.1})`);
  shadow(x, y, [1, 0.82, 1.22][f.type], f.t, x < CX ? 1 : -1, f.type);
  const d = Math.ceil(f.d / U), ly = y - 76 < 110 ? y + 78 : y - 70, lx = cl(x, 70, 730);
  fill(rr(lx - 38, ly - 23, 76, 46, 23), near ? '#FF5A7A' : 'rgba(12,20,60,.88)'); line(rr(lx - 38, ly - 23, 76, 46, 23), '#fff', 3); text(d, lx, ly + 2, 34, { col: '#fff' });
}
function warn(g, f) { const [x, y] = pos(f.a, f.d - 6); alpha(0.55 + 0.45 * sin(g.t, 3), () => { fill(el(x, y, 27), '#FF5A7A'); text('！', x, y + 2, 38, { col: '#fff' }); }); }
