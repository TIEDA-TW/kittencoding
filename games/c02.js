// 剛好滿載：一箱一箱裝貨，船越吃越深，水面剛好碰到滿載線就出航
import * as K from '../js/kit.js';
const { W, H, cl, lerp, io, out, back, sin, hit, fill, line, rr, el, text, spr, star, alpha, poly, lg, TAU } = K;
const WL = 640, U = 13, D0 = 40, HH = 232, X0 = 160, HW = 490, CX = X0 + HW / 2, BELT = 262; // 水面、每 1 重量下沉幾像素、空船吃水、船身
const BTN = { skip: [50, 872, 290, 96], load: [380, 872, 370, 96] };
const BOXCOL = [null, ['#9EDB7A', '#5FA843'], ['#7FD3F5', '#3A94C4'], ['#FFD75E', '#D29B12'], ['#FFA45C', '#D96A1F'], ['#F58AB4', '#C74B7C']];

export default {
  id: 'c02', title: '剛好滿載', how: '一箱一箱決定要裝或跳過，讓水面剛好碰到星星滿載線！', learn: '「重複裝貨，直到水到滿載線就停」：這就是迴圈加上條件判斷。',
  bg: 'bg_harbor', use: ['archimedes_front', 'archimedes_talk', 'archimedes_stop', 'archimedes_left'], time: 60, goals: [2, 4, 6], unit: ' 艘',
  init(g) { Object.assign(g, { ships: 0, press: [0, 0], bubbles: [], drought: 0 }); newShip(g); },
  down(g, p) { if (hit(p, ...BTN.load)) act(g, true); else if (hit(p, ...BTN.skip)) act(g, false); },
  key(g, k) { if (k === 'Space' || k === 'Enter' || k === 'Digit1' || k === 'ArrowDown') act(g, true); else if (k === 'ArrowRight' || k === 'Digit2') act(g, false); },
  update(g, dt) {
    g.clock += dt; g.press = g.press.map((v) => Math.max(0, v - dt * 5));
    g.sink += (g.load * U - g.sink) * Math.min(1, dt * 9);
    g.bubbles = g.bubbles.filter((b) => (b.y -= b.v * dt) > WL);
    const P = g.phase;
    if (P === 'enter' && g.clock > 0.55) deal(g);
    else if (P === 'in' && g.clock > 0.28) set(g, 'wait');
    else if (P === 'wait' && g.clock > g.wait) set(g, 'skip');
    else if (P === 'skip' && g.clock > 0.3) deal(g);
    else if (P === 'drop' && g.clock > 0.34) { // 箱子落到甲板
      g.load += g.box; g.cargo.push(g.box); g.box = 0; g.sfx('thud'); g.shake(5 + g.cargo.at(-1));
      if (g.load === g.cap) { set(g, 'sail'); g.ships++; g.add(1, CX, 360); g.sfx('win'); g.pop('剛剛好！', CX, 440, '#FFE066', 76); }
      else if (g.load > g.cap) { set(g, 'sunk'); g.sfx('splash'); g.shake(20); g.left = Math.max(0.05, g.left - 5); g.pop(`超重 ${g.load - g.cap}！少 5 秒`, CX, 420, '#FF8A7A'); }
      else set(g, 'settle');
    } else if (P === 'settle' && g.clock > 0.22) deal(g);
    else if (P === 'sail') { if (g.clock > 0.45 && g.rnd() < 0.2) g.burst(cl(g.range(X0, X0 + HW) + shipX(g), 30, 770), WL, '#fff', 4); if (g.clock > 1.25) newShip(g); }
    else if (P === 'sunk') { if (g.rnd() < 0.5) g.bubbles.push({ x: g.range(X0, X0 + HW), y: WL + g.range(40, 220), v: g.range(90, 220), r: g.range(6, 17) }); if (g.clock > 2) newShip(g); }
  },
  draw(g) {
    K.cover('bg_harbor', 0.5, 0.35);
    const amp = 4 + Math.min(14, g.ships * 4), bob = Math.sin(g.t * 2.1) * (g.ships >= 2 ? amp : 3), sx = shipX(g);
    const sunk = g.phase === 'sunk' ? io(cl(g.clock / 0.9)) * 150 : 0, keel = WL + D0 + g.sink + bob + sunk;
    fill(rr(0, WL, W, H - WL), lg(WL, H, '#4FC3E8', '#1C6FA8'));
    conveyor(g);
    K.c.save(); K.c.translate(sx, 0); ship(g, keel); K.c.restore();
    // 前景的水（半透明，看得到水下船身）
    const wave = (y, a, ph, col) => { const p = new Path2D(); p.moveTo(0, H); for (let x = 0; x <= W; x += 40) p.lineTo(x, y + bob + a * Math.sin(x * 0.021 + g.t * 2.6 + ph)); p.lineTo(W, H); p.closePath(); fill(p, col); };
    wave(WL, amp * 0.5, 0, 'rgba(45,165,222,.5)');
    const edge = new Path2D(); for (let x = 0; x <= W; x += 40) edge[x ? 'lineTo' : 'moveTo'](x, WL + bob + amp * 0.5 * Math.sin(x * 0.021 + g.t * 2.6)); line(edge, '#fff', 7);
    wave(WL + 190, amp, 2, 'rgba(20,100,165,.4)');
    for (const b of g.bubbles) { fill(el(b.x, b.y, b.r), 'rgba(255,255,255,.35)'); line(el(b.x, b.y, b.r), '#fff', 3); }
    archimedes(g);
    // 數字
    const rem = g.cap - g.load;
    K.pill(`目前 ${g.load}　滿載 ${g.cap}`, 400, 126, 36, { w: 370 });
    K.pill(rem > 0 ? `還差 ${rem}` : rem === 0 ? '滿載！' : '超重了', 690, 126, 32, { w: 164, bg: rem < 0 ? '#FF6B5E' : rem === 0 ? '#FFD45C' : '#1E2A44', col: rem === 0 ? '#1E2A44' : '#fff' });
    const on = g.phase === 'wait' || g.phase === 'in';
    alpha(on ? 1 : 0.6, () => {
      K.button(...BTN.skip, '#B8C4D6', '#7D8AA3', g.press[1]); text('跳過 →', 195, 922 + 10 * g.press[1], 46, { col: '#fff', out: '#5A667F', ow: 10 });
      K.button(...BTN.load, '#4CCB6A', '#2B9446', g.press[0]); text(g.box ? `裝上船 ＋${g.box}` : '裝上船', 565, 922 + 10 * g.press[0], 48, { col: '#fff', out: '#1F7A37', ow: 11 });
    });
  },
  doodleBack(g, t, p) { fill(rr(0, 545, W, 460), 'rgba(40,150,210,.9)'); line(rr(p.x + 112, p.y - 420, 14, 420, 7), '#8A5A2B', 14); fill(poly([[p.x + 128, p.y - 420], [p.x + 205, p.y - 396], [p.x + 128, p.y - 372]]), '#FF6B5E'); },
  doodle(g, t, p) {
    const y = p.y - 26 + 4 * sin(t, 0.45), hull = poly([[55, y], [745, y], [670, y + 100], [130, y + 100]]);
    fill(hull, '#C9813F'); line(hull, K.INK, 7); fill(rr(62, y + 4, 676, 20, 8), '#F2C27A');
    line(rr(100, y + 34, 600, 0.1, 0), '#E8432E', 8); star(100, y + 34, 22, K.GOLD, t, '#fff'); star(700, y + 34, 22, K.GOLD, -t, '#fff');
    crate(690, y - 2 - 8 * Math.abs(sin(t, 0.7)), 4, 1); spr('archimedes_talk', 105, y + 8, 190);
    const w = new Path2D(); w.moveTo(0, H); for (let x = 0; x <= W; x += 40) w.lineTo(x, y + 62 + 8 * Math.sin(x * 0.03 + t * 2.4)); w.lineTo(W, H); fill(w, 'rgba(45,165,222,.75)');
  },
  bot(g, api) { if (g.phase !== 'wait' || g.clock < 0.55) return; const rem = g.cap - g.load; const [x, y, w, h] = g.box <= rem && rem - g.box !== 0.5 ? BTN.load : BTN.skip; api.tap(x + w / 2, y + h / 2); },
};
const set = (g, p) => { g.phase = p; g.clock = 0; };
function newShip(g) { Object.assign(g, { cap: g.ships === 0 ? 6 : g.int(Math.min(8 + g.ships, 11), Math.min(10 + g.ships, 14)), load: 0, sink: 0, cargo: [], box: 0, drought: 0, bubbles: [] }); set(g, 'enter'); g.wait = Math.max(2.4, 4.2 - g.ships * 0.3); }
function deal(g) { // 只差 5 以內時，最多隔兩箱就會來剛好的那一箱
  const rem = g.cap - g.load; let w = g.int(1, 5);
  if (rem <= 5) { if (g.drought >= 2) w = rem; g.drought = w === rem ? 0 : g.drought + 1; }
  g.box = w; set(g, 'in');
}
function act(g, load) {
  if (g.phase !== 'wait') return;
  g.press[load ? 0 : 1] = 1; g.sfx(load ? 'jump' : 'slide'); set(g, load ? 'drop' : 'skip');
}
const shipX = (g) => (g.phase === 'enter' ? -(1 - out(g.clock / 0.55)) * 780 : g.phase === 'sail' ? io(cl((g.clock - 0.35) / 0.9)) * 800 : 0);
function crate(x, y, w, s = 1) {
  const n = 46 + w * 9, [a, b] = BOXCOL[w];
  K.at(x, y, s, 0, () => { const p = rr(-n / 2, -n, n, n, 10); fill(p, a); fill(rr(-n / 2, -n * 0.24, n, n * 0.24, 8), b); fill(rr(-n / 2 + 7, -n + 6, n - 14, 8, 4), 'rgba(255,255,255,.55)'); line(p, K.INK, 5); text(String(w), 0, -n / 2 + 2, Math.max(36, n * 0.55), { col: '#fff', out: K.INK, ow: 9 }); });
}
// 甲板上的貨物排列：由左往右放，放不下就往上一層
function stack(list) { let x = 0, y = 0, rowH = 0; return list.map((w) => { const n = 46 + w * 9; if (x + n > 268) { x = 0; y += rowH; rowH = 0; } const q = { x: 292 + x + n / 2, y: -y, w }; x += n + 2; rowH = Math.max(rowH, (46 + w * 9) * 0.82); return q; }); }
function conveyor(g) {
  fill(rr(-20, BELT + 34, 840, 14, 7), 'rgba(15,20,50,.18)'); fill(rr(-20, BELT, 840, 36, 18), '#4A5672'); fill(rr(-20, BELT + 4, 840, 8, 4), '#7C89A8');
  const run = g.phase === 'in' || g.phase === 'skip' ? g.t * 420 : 0;
  for (let i = 0; i < 9; i++) { const x = ((i * 100 + run) % 900) - 30; fill(el(x, BELT + 24, 9), '#C9D2E6'); fill(el(x, BELT + 24, 3), '#4A5672'); }
  if (g.phase === 'in') crate(lerp(-80, 400, out(g.clock / 0.28)), BELT, g.box);
  if (g.phase === 'skip' && g.box) crate(lerp(400, 900, io(cl(g.clock / 0.3))), BELT, g.box);
  if (g.phase === 'wait') { crate(400, BELT - 4 * Math.abs(sin(g.t, 1.4)), g.box); const k = 1 - g.clock / g.wait; fill(rr(478, BELT - 34, 120, 16, 8), 'rgba(16,24,58,.6)'); fill(rr(481, BELT - 31, 114 * k, 10, 5), k < 0.3 ? '#FF6B5E' : '#FFD45C'); }
}
function ship(g, keel) {
  const top = keel - HH;
  // 桅杆與 A 字船帆
  line(rr(218, top - 190, 6, 190, 3), '#8A5A2B', 12); fill(poly([[226, top - 196], [292, top - 176], [226, top - 156]]), '#FF6B5E');
  K.logoA(221, top - 22, 0.62, K.BLUE, { rim: '#fff', rw: 11 });
  stack(g.cargo).forEach((q) => crate(q.x, top + q.y + 4, q.w));
  if (g.phase === 'drop') { const q = stack([...g.cargo, g.box]).at(-1), k = cl(g.clock / 0.34); crate(lerp(400, q.x, k), lerp(BELT, top + q.y + 4, k * k), q.w); }
  // 船頭的貓
  K.logoCat(610, top + 4, 0.6, K.BLUE, { rim: '#fff', rw: 11 });
  const p = poly([[X0 - 26, top], [X0 + HW + 46, top], [X0 + HW - 6, top + 60], [X0 + HW - 20, keel - 34], [X0 + HW - 56, keel], [X0 + 46, keel], [X0 + 8, keel - 34], [X0, top + 40]]);
  fill(p, '#C9813F'); K.c.save(); K.c.clip(p);
  fill(rr(X0 - 30, top, HW + 90, 24), '#F2C27A'); for (let i = 1; i < 5; i++) line(rr(X0 - 30, top + 24 + i * 44, HW + 90, 0.1), 'rgba(80,40,10,.35)', 5); fill(rr(X0 - 30, keel - 30, HW + 90, 40), '#8E3F35'); K.c.restore(); line(p, K.INK, 7);
  // 滿載線：兩端是星星
  const y = keel - D0 - g.cap * U, near = g.cap - g.load <= 2;
  line(rr(X0 + 34, y, HW - 92, 0.1), '#fff', 15); line(rr(X0 + 34, y, HW - 92, 0.1), '#E8432E', 8);
  const r = 25 + (near ? 4 * sin(g.t, 2.5) : 0); star(X0 + 34, y, r, K.GOLD, g.t, '#fff'); star(X0 + HW - 58, y, r, K.GOLD, -g.t, '#fff');
}
function archimedes(g) {
  const P = g.phase, rem = g.cap - g.load;
  const [n, say] = P === 'sail' ? ['archimedes_talk', '找到了！'] : P === 'sunk' ? ['archimedes_stop', '太重啦！'] : rem <= 3 ? ['archimedes_stop', '小心喔'] : P === 'drop' || P === 'settle' ? ['archimedes_talk', '沉下去了'] : ['archimedes_front', null];
  const jump = P === 'sail' ? 30 * Math.abs(sin(g.t, 2)) : 0;
  fill(rr(682, 772, 130, 26, 10), '#9A6A3E'); fill(rr(700, 796, 18, 70), '#7A4F2C'); fill(rr(778, 796, 18, 70), '#7A4F2C');
  spr(n, 736, 780 - jump, 210);
  if (say) K.pill(say, 690, 540 - jump, 30);
}
