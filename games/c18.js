// 熟了才收：3×4 田格各自長大，金黃發亮才收；連續收對可以請小幫手收一整排（只收熟的）
import * as K from '../js/kit.js';
const { cl, lerp, out, back, sin, hit, fill, line, rr, el, poly, text, spr, star, alpha, shade, at, TAU, INK } = K;
const CW = 214, CH = 138, X0 = 70, Y0 = 282, ROW = 146; // 田格
const CX = (i) => X0 + (i % 3) * (CW + 9) + CW / 2, CY = (i) => Y0 + Math.floor(i / 3) * ROW + CH / 2;
const HELP = { x: 40, y: 874, w: 390, h: 100 }, SC = { x: 650, y: 282 }, BK = { x: 628, y: 978 }, NEED = 5;

export default {
  id: 'c18', title: '熟了才收', how: '金黃發亮的作物才能收！趕走烏鴉，連收 5 個請小幫手幫忙。', learn: '「如果成熟了才收割」：小幫手照著條件判斷，沒熟的就跳過。',
  bg: 'bg_farm', use: ['girl_front', 'girl_cheer', 'girl_worry'], time: 45, goals: [25, 50, 75], unit: ' 個收成',
  init(g) {
    Object.assign(g, { cells: [], crow: null, nextCrow: 9, combo: 0, bot_: null, cool: 0, scare: 0, fly: [], cur: 4, showCur: false, mood: 0, sad: 0, wait: 0 });
    for (let i = 0; i < 12; i++) { const p = plant(g, i); p.age = p.grow * g.range(0.05, 0.6); g.cells.push(p); }
    for (const [i, lead] of [[4, 0.7], [1, 1.6], [8, 2.2]]) g.cells[i].age = g.cells[i].grow - lead; // 開場很快就有熟的
  },
  down(g, p) {
    if (g.crow && Math.hypot(p.x - g.crow.x, p.y - g.crow.y) < 78) return shoo(g);
    if (Math.hypot(p.x - SC.x, p.y - (SC.y - 90)) < 90) return scare(g);
    if (hit(p, HELP.x, HELP.y, HELP.w, HELP.h)) return helper(g);
    for (let i = 0; i < 12; i++) if (hit(p, CX(i) - CW / 2, CY(i) - CH / 2, CW, CH)) { g.showCur = false; return pick(g, i); }
  },
  key(g, k) {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[k];
    if (d) { g.cur = (g.cur + d + 12) % 12; g.showCur = true; }
    else if (k === 'Space') { if (g.crow && g.crow.cell === g.cur) shoo(g); else pick(g, g.cur); g.showCur = true; }
    else if (k === 'Enter') helper(g); else if (k === 'Digit1') scare(g);
  },
  update(g, dt) {
    g.mood = Math.max(0, g.mood - dt); g.sad = Math.max(0, g.sad - dt); g.cool = Math.max(0, g.cool - dt); g.scare = Math.max(0, g.scare - dt);
    for (let i = 0; i < 12; i++) { const p = g.cells[i]; p.age += dt * (1 + g.t / 90); p.wob = Math.max(0, p.wob - dt * 2.5); p.born += dt; if (p.age > p.grow + p.ripe + p.over) g.cells[i] = plant(g, i); }
    for (const f of g.fly) f.t += dt; g.fly = g.fly.filter((f) => f.t < 0.5);
    // 烏鴉：飛到熟的作物上，停一下就吃掉
    if (!g.crow) { g.nextCrow -= dt; if (g.nextCrow <= 0) { const R = g.cells.map((p, i) => [p, i]).filter(([p]) => stage(p) === 2); if (R.length) { const i = g.pick(R)[1], left = i % 3 === 0 || g.rnd() < 0.3; g.crow = { cell: i, t: 0, sx: left ? -70 : 870, sy: g.range(150, 330), x: 0, y: 0, gone: 0 }; g.crow.x = g.crow.sx; g.crow.y = g.crow.sy; g.sfx('slide'); } else g.nextCrow = 0.5; } }
    else {
      const c = g.crow; c.t += dt;
      if (c.gone) { c.gone += dt; c.x += c.vx * dt; c.y -= 420 * dt; if (c.gone > 1) { g.crow = null; g.nextCrow = g.range(3.5, 6); } }
      else { const q = out(c.t / 1.1); c.x = lerp(c.sx, CX(c.cell) + 40, q); c.y = lerp(c.sy, CY(c.cell) - 30, q) - 70 * Math.sin(q * Math.PI);
        if (c.t > 3.4) { g.cells[c.cell] = plant(g, c.cell); g.pop('被烏鴉吃掉了', CX(c.cell), CY(c.cell) - 40, '#FF8A7A', 40); g.sfx('bad'); g.combo = 0; flee(c); } }
    }
    // 小幫手：一格一格走過去，只收成熟的
    const b = g.bot_;
    if (b) { b.t += dt; const k = Math.floor((b.t - 0.25) / 0.36); if (k > b.done && k < 3) { b.done = k; const i = b.row * 3 + k; if (stage(g.cells[i]) === 2) harvest(g, i, true); else { g.pop('跳過', CX(i), CY(i) + 10, '#BFE8FF', 38); g.sfx('tick'); } } if (b.t > 1.7) g.bot_ = null; }
  },
  draw(g) {
    K.cover('bg_farm', 0.5, 0.6);
    fill(rr(40, 262, 720, 604, 34), 'rgba(92,48,20,.34)');
    // 稻草人（標誌貓）：點牠可以嚇跑烏鴉
    scarecrow(g, SC.x, SC.y);
    spr(g.sad > 0 ? 'girl_worry' : g.mood > 0 ? 'girl_cheer' : 'girl_front', 100, 262 - (g.mood > 0 ? 22 * Math.sin(cl(g.mood / 0.5) * Math.PI) : 0), 158);
    // 招牌
    fill(rr(178, 116, 310, 92, 26), 'rgba(90,50,20,.3)'); fill(rr(178, 108, 310, 92, 26), '#FFF6DE'); line(rr(178, 108, 310, 92, 26), '#B5732F', 7);
    text('金黃發亮才收！', 333, 155, 38, { col: '#8A4B12', max: 284 });
    for (let i = 0; i < 12; i++) cell(g, i);
    if (g.showCur) line(rr(CX(g.cur) - CW / 2 - 5, CY(g.cur) - CH / 2 - 5, CW + 10, CH + 10, 28), '#fff', 8);
    const b = g.bot_; if (b) { const q = cl((b.t - 0.1) / 1.25), x = lerp(-60, CX(b.row * 3 + 2) + 40, q) + (b.t > 1.35 ? (b.t - 1.35) * 500 : 0); robot(x, CY(b.row * 3) + 52, 0.95, g.t, true); }
    // 小幫手按鈕
    const full = g.combo >= NEED && !g.bot_;
    K.button(HELP.x, HELP.y, HELP.w, HELP.h - 12, full ? '#2FB4FF' : '#8D9AB0', full ? '#1482C4' : '#66728A', 0, 30);
    robot(HELP.x + 62, HELP.y + 80, 0.7, g.t, full);
    text(full ? '叫小幫手！' : '小幫手充電', HELP.x + 245, HELP.y + 30, full ? 46 + 3 * sin(g.t, 2) : 34, { col: '#fff', out: full ? '#0E6A9E' : '#4A5570' });
    for (let i = 0; i < NEED; i++) { const on = i < g.combo; fill(el(HELP.x + 165 + i * 40, HELP.y + 66, 13), on ? '#FFD23F' : 'rgba(255,255,255,.45)'); line(el(HELP.x + 165 + i * 40, HELP.y + 66, 13), 'rgba(30,40,70,.45)', 3); }
    // 收成籃（A）
    basket(g);
    if (g.crow) crow(g.crow, g.t);
    for (const f of g.fly) { const q = f.t / 0.5, x = lerp(f.x, BK.x, q), y = lerp(f.y, BK.y - 90, q) - 140 * Math.sin(q * Math.PI); at(x, y, 1 - q * 0.45, q * 3, () => fruit(f.kind, 0, 0, 1)); }
  },
  doodle(g, t, p) {
    // 標誌貓戴上斗笠當稻草人，A 前面長出作物
    const cx = p.x + 279 * p.s; hat(cx + 4, p.y - 190 * p.s, 1.45, 0.08 * sin(t, 0.4));
    [[190, 0], [300, 1], [420, 2], [545, 3]].forEach(([x, k], i) => { const s = back(cl((t - 0.3 - i * 0.15) / 0.5)); at(x, 560, s, 0.05 * sin(t, 0.8, i * 0.3), () => { fill(el(0, 8, 58, 16), '#8B5326'); fruit(k, 0, -30, 1.15); }); });
    crow({ x: 160 + 14 * sin(t, 0.3), y: 215 + 10 * sin(t, 0.9), t, gone: 0, sx: -1 }, t);
  },
  bot(g, api) {
    g.wait -= 1 / 60; if (g.wait > 0) return;
    if (g.crow && !g.crow.gone && g.crow.t > 0.7) { api.tap(g.crow.x, g.crow.y); g.wait = 0.35; return; }
    if (g.combo >= NEED && !g.bot_) { const n = [0, 1, 2, 3].map((r) => [0, 1, 2].filter((k) => stage(g.cells[r * 3 + k]) === 2).length); if (Math.max(...n) >= 1) { api.tap(HELP.x + 200, HELP.y + 50); g.wait = 0.4; return; } }
    const R = g.cells.map((p, i) => [p, i]).filter(([p]) => stage(p) === 2 && p.age - p.grow > 0.3).sort((a, b) => b[0].age - b[0].grow - (a[0].age - a[0].grow));
    if (R.length) { const i = R[0][1]; api.tap(CX(i), CY(i) + 30); g.wait = 0.34; }
  },
};

function plant(g, i) {
  const rare = g.rnd() < 0.09;
  return { kind: rare ? 3 : (i + g.int(0, 1)) % 3, age: 0, grow: g.range(3.2, 6.4), ripe: rare ? 2.2 : Math.max(2.2, 3.4 - (g.t || 0) * 0.025), over: 1.8, wob: 0, born: 0 };
}
const stage = (p) => (p.age < p.grow * 0.42 ? 0 : p.age < p.grow ? 1 : p.age < p.grow + p.ripe ? 2 : 3);
function harvest(g, i, byBot) {
  const p = g.cells[i], n = p.kind === 3 ? 3 : 1, x = CX(i), y = CY(i);
  g.add(n, x, y - 30); if (p.kind === 3) { g.sfx('power'); g.pop('稀有星星果！', x, y - 90, '#FFE37A', 40); }
  g.fly.push({ x, y, kind: p.kind, t: 0 }); g.cells[i] = plant(g, i); g.mood = 0.5;
  if (!byBot && g.combo < NEED) { g.combo++; if (g.combo === NEED) { g.sfx('power'); g.pop('小幫手充飽了！', HELP.x + 195, HELP.y - 10, '#BFE8FF', 40); } }
}
function pick(g, i) {
  const p = g.cells[i], s = stage(p), x = CX(i), y = CY(i);
  if (s === 2) return harvest(g, i, false);
  p.wob = 1; g.combo = 0;
  if (s === 3) { g.cells[i] = plant(g, i); g.sfx('thud'); g.pop('太熟了，重新種', x, y - 30, '#E9D3B0', 36); return; }
  g.add(-2, x, y - 30); g.pop('還沒熟！', x, y - 85, '#FF8A7A', 40); g.sad = 0.8; g.shake(8);
}
function helper(g) {
  if (g.combo < NEED || g.bot_) { g.sfx('click'); return; }
  const n = [0, 1, 2, 3].map((r) => [0, 1, 2].reduce((a, k) => { const p = g.cells[r * 3 + k]; return a + (stage(p) === 2 ? 3 : stage(p) === 1 ? (p.age > p.grow - 0.8 ? 2 : 0) : 0); }, 0));
  g.bot_ = { row: n.indexOf(Math.max(...n)), t: 0, done: -1 }; g.combo = 0; g.sfx('jump');
}
const flee = (c) => { c.gone = 0.001; c.vx = c.x > 400 ? 420 : -420; };
function shoo(g) { const c = g.crow; if (!c || c.gone) return; g.burst(c.x, c.y, '#394063', 14); g.sfx('hit'); g.pop('走開！', c.x, c.y - 30, '#fff', 44); flee(c); }
function scare(g) {
  if (g.cool > 0) { g.sfx('click'); return; }
  g.scare = 0.7; if (!g.crow || g.crow.gone) { g.sfx('pop'); return; }
  g.cool = 9; shoo(g); g.pop('稻草人嚇跑烏鴉', SC.x - 110, SC.y + 30, '#FFE37A', 36);
}

function cell(g, i) {
  const p = g.cells[i], s = stage(p), x = CX(i), y = CY(i), w = CW, h = CH;
  fill(rr(x - w / 2, y - h / 2 + 8, w, h, 24), '#5E3315'); fill(rr(x - w / 2, y - h / 2, w, h, 24), s === 2 ? '#A8652C' : '#8E5327'); line(rr(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 22), 'rgba(255,220,170,.35)', 4);
  for (let k = 0; k < 3; k++) line(K.S(`M${x - w / 2 + 22} ${y - 26 + k * 34} Q${x} ${y - 36 + k * 34} ${x + w / 2 - 22} ${y - 26 + k * 34}`), 'rgba(60,28,8,.3)', 9);
  if (s === 2) { const last = p.grow + p.ripe - p.age < 0.8; fill(el(x, y + 6, 96, 62), K.rg(x, y + 6, 96, 'rgba(255,230,90,.85)', 'rgba(255,210,40,0)')); line(rr(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, 22), last && sin(g.t, 6) > 0 ? '#FF9A3D' : '#FFE14D', 7); }
  const sway = 0.05 * sin(g.t, 0.8, i * 0.13) + p.wob * 0.25 * sin(g.t, 7);
  at(x, y + 48, 1, sway, () => {
    fill(el(0, 4, 54, 13), '#6B3A16');
    if (s === 0) { const k = cl(p.born / 0.3); fill(el(-14, -4, 11 * k, 8 * k, -0.4), '#F3D79B'); fill(el(14, -1, 10 * k, 7 * k, 0.5), '#E5C07A'); if (p.age > p.grow * 0.2) { line(K.S('M0 -2 Q-2 -16 2 -24'), '#6FBF45', 7); fill(el(10, -26, 12, 7, -0.5), '#8EDB5B'); } }
    else if (s === 1) { const k = 0.6 + 0.4 * cl((p.age - p.grow * 0.42) / (p.grow * 0.58)); at(0, 0, k, 0, () => { line(K.S('M0 0 L0 -70'), '#3E8F32', 10); for (const d of [-1, 1]) { fill(el(d * 26, -30, 30, 13, d * -0.5), '#57B33E'); fill(el(d * 22, -58, 26, 12, d * -0.8), '#74CF4F'); } fill(el(0, -78, 14, 18), '#9AE46A'); }); }
    else if (s === 2) at(0, -38 - 5 * Math.abs(sin(g.t, 1.4, i * 0.21)), back(cl((p.age - p.grow) / 0.25)) * 1.08, 0, () => fruit(p.kind, 0, 0, 1));
    else { line(K.S('M0 0 Q-4 -46 30 -40'), '#8A7248', 10); fill(el(36, -30, 24, 15, 0.8), '#9C8356'); fill(el(-26, -10, 30, 12, 0.2), '#7E6A45'); fill(el(30, -4, 22, 10, -0.2), '#8A7248'); }
  });
  if (s === 2) for (let k = 0; k < 2; k++) { const a = g.t * 1.6 + i + k * 3; star(x + (k ? 66 : -66), y - 26 + (k ? 26 : 0), 11 + 6 * Math.abs(Math.sin(a * 2)), '#FFF7B0', a, '#fff'); }
}
function fruit(kind, x, y, s) { // 成熟的作物：麥穗、南瓜、玉米、稀有星星果
  at(x, y, s, 0, () => {
    if (kind === 0) { for (const [dx, a] of [[-22, -0.28], [22, 0.28], [0, 0]]) at(dx, 34, 1, a, () => { line(K.S('M0 0 L0 -50'), '#C98F12', 7); for (let j = 0; j < 4; j++) for (const d of [-1, 1]) { const e = el(d * 9, -40 - j * 13, 8, 12, d * 0.5); fill(e, '#FFC824'); line(e, '#9A6200', 2.5); } const e = el(0, -92, 8, 13); fill(e, '#FFD94F'); line(e, '#9A6200', 2.5); }); }
    else if (kind === 1) { for (const [dx, rx] of [[-28, 30], [28, 30], [0, 36]]) { const e = el(dx, 4, rx, 40); fill(e, dx ? '#F59A16' : '#FFB52E'); line(e, '#A55A00', 4); } line(K.S('M0 -34 Q2 -52 16 -56'), '#4C8F2F', 11); fill(el(-12, -8, 7, 15, 0.3), 'rgba(255,255,255,.45)'); }
    else if (kind === 2) { const e = el(0, -8, 27, 52); fill(e, '#FFD23F'); line(e, '#A96F00', 4); for (let r = -3; r < 4; r++) for (let q = -1; q < 2; q++) fill(el(q * 14, -8 + r * 12, 5.5, 4.5), '#FFEB84'); for (const d of [-1, 1]) { const l = K.S(`M0 46 Q${d * 52} 30 ${d * 34} -22 Q${d * 20} 18 0 46Z`); fill(l, '#63B83F'); line(l, '#2F7A24', 4); } }
    else { fill(el(0, -6, 58), K.rg(0, -6, 58, 'rgba(255,250,200,.95)', 'rgba(255,220,80,0)')); star(0, -6, 46, '#FFC21A', 0.1, '#fff'); star(0, -6, 24, '#FFEE90'); line(K.S('M0 40 L0 24'), '#4C8F2F', 9); }
  });
}
function robot(x, y, s, t, on) {
  at(x, y + 3 * sin(t, 2.4), s, 0, () => {
    for (const d of [-1, 1]) { fill(el(d * 24, -6, 17), '#3A4764'); fill(el(d * 24, -6, 7), '#AEB9CE'); }
    const body = rr(-36, -62, 72, 52, 18); fill(body, on ? '#FFB52E' : '#B8C0CF'); line(body, INK, 5);
    line(K.S('M0 -112 L0 -126'), INK, 5); fill(el(0, -130, 8), on ? '#FF6B5E' : '#8D9AB0');
    const head = rr(-33, -116, 66, 52, 20); fill(head, '#fff'); line(head, INK, 5); fill(rr(-24, -106, 48, 30, 12), '#22304F');
    for (const d of [-1, 1]) fill(el(d * 11, -92, 6, on ? 7 : 2), '#6FF0FF');
    star(0, -37, 14, '#fff');
  });
}
function hat(x, y, s, r) { at(x, y, s, r, () => { const brim = el(0, 0, 58, 15); fill(brim, '#E8B44A'); line(brim, '#8A5A12', 4); const top = K.S('M-30 -2 Q-24 -40 0 -42 Q24 -40 30 -2 Q0 9 -30 -2Z'); fill(top, '#F4C75E'); line(top, '#8A5A12', 4); line(K.S('M-28 -9 Q0 1 28 -9'), '#D9503E', 8); }); }
function scarecrow(g, x, y) {
  const wig = g.scare > 0 ? 0.22 * sin(g.t, 6) : 0.03 * sin(g.t, 0.6);
  at(x, y, 1, wig, () => {
    line(K.S('M0 -40 L0 4'), '#7A4A1E', 16); line(K.S('M-66 -66 L66 -66'), '#8E5A27', 13);
    for (const d of [-1, 1]) for (let k = 0; k < 3; k++) line(K.S(`M${d * 62} -66 l${d * 18} ${-12 + k * 12}`), '#E8B44A', 5);
    K.logoCat(12, -12, 0.62, K.BLUE, { rim: '#fff', rw: 10 }); hat(12, -134, 0.78, -0.06);
  });
  const ready = g.cool <= 0;
  text(ready ? '點我趕鳥' : `休息 ${Math.ceil(g.cool)}`, x - 96, y - 36, 30, { col: ready ? '#fff' : '#D5DBE8', out: INK, ow: 9 });
}
function basket(g) {
  const s = 1 + (g.mood > 0.35 ? 0.06 : 0);
  at(BK.x, BK.y, s, 0, () => {
    for (let i = 0; i < Math.min(7, Math.ceil(g.score / 4)); i++) fruit([0, 1, 2][i % 3], -54 + (i % 4) * 36 + (i > 3 ? 18 : 0), -86 - (i > 3 ? 22 : 0), 0.42);
    K.logoA(0, 0, 0.56, '#B5732F', { rim: '#fff', rw: 12 });
    for (let k = 0; k < 3; k++) line(K.S(`M${-52 + k * 9} ${-22 - k * 24} L${52 - k * 9} ${-22 - k * 24}`), 'rgba(255,224,160,.75)', 6);
  });
  text('收成籃', BK.x - 122, BK.y - 30, 30, { col: '#fff', out: '#6B3A16', ow: 9 });
}
function crow(c, t) {
  const face = c.gone ? Math.sign(c.vx) : c.sx < 0 ? 1 : -1, flying = c.gone || c.t < 1.1, flap = flying ? sin(t, 5) : 0.3 * sin(t, 1.5);
  at(c.x, c.y, [face, 1], 0, () => {
    fill(poly([[-30, 0], [-68, -14], [-64, 16]]), '#1D2238'); const body = el(0, 0, 40, 29); fill(body, '#2C3354'); line(body, '#fff', 5); fill(body, '#2C3354');
    const head = el(30, -24, 23); line(head, '#fff', 5); fill(head, '#2C3354');
    fill(poly([[48, -30], [80, -18], [48, -12]]), '#FFA726'); fill(el(36, -28, 9), '#fff'); fill(el(38, -27, 4.5), INK); line(K.S('M26 -42 L46 -34'), '#0E1226', 5);
    at(-6, -8, 1, -0.5 - flap * 0.9, () => { const w = el(-18, 0, 30, 14); fill(w, '#404A75'); line(w, '#171B30', 4); });
    if (!flying) for (const d of [-9, 11]) line(K.S(`M${d} 27 L${d} 40`), '#FFA726', 5);
  });
  if (!c.gone && !flying) text('！', c.x, c.y - 72, 52, { col: '#FF6B5E', out: '#fff' });
}
