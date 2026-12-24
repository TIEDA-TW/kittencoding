// 科迪貓紅綠燈：按住＝前進、放開＝停；綠卡前進、紅卡停、黃卡連點唱歌。每過一段，點陣標誌多亮一塊
import * as K from '../js/kit.js';
const { W, TAU, cl, lerp, io, out, back, sin, fill, line, rr, el, text, spr, star, alpha, shade, poly, lg, rg, at } = K;
const SEGS = 12, SEG = 330, CX = 250, FLOOR = 728, SPEED = 0.46;
const BTN = { x: 90, y: 822, w: 620, h: 130 };
const BEATS = [0.45, 0.9, 1.35], TUNE = [72, 76, 79];
const CARD = { go: ['#35C95A', '#1F8C3C', '綠燈', '按住，前進！'], stop: ['#F0524A', '#AE2A25', '紅燈', '放開，停！'], sing: ['#FFC52E', '#C98F00', '黃燈', '點三下唱歌！'] };
let DOTS = null;

function makeDots() { // 把標誌畫到小畫布上，再取樣成點陣燈
  const prev = K.c, v = document.createElement('canvas'); v.width = 270; v.height = 200; const q = v.getContext('2d', { willReadFrequently: true });
  K.use(q); K.logo(6, 196, 0.78, 0); K.use(prev);
  const d = q.getImageData(0, 0, 270, 200).data, list = [];
  for (let y = 4; y < 200; y += 8) for (let x = 4; x < 270; x += 8) { const i = (y * 270 + x) * 4; if (d[i + 3] > 120) list.push({ x, y, gold: d[i] > 180 && d[i + 2] < 120 }); }
  list.sort((a, b) => a.x - b.x || b.y - a.y); list.forEach((p, i) => { p.seg = Math.floor((i * SEGS) / list.length); });
  return list;
}

const holding = (g) => g.ptr.down || !!(g.keys.Space || g.keys.ArrowRight);
function card(g, type) {
  g.n++; const fast = Math.max(0.55, 1 - g.n * 0.025);
  g.card = type; g.clock = 0; g.caught = false; g.taps = 0; g.tapAt = -1; g.sung = false; g.beat = 0;
  g.dur = type === 'go' ? (g.n === 1 ? 3 : g.range(1.7, 3.1) * fast) : type === 'stop' ? g.range(1.3, 2.1) * Math.max(0.7, fast) : Math.max(2, 2.8 * fast);
  if (g.n > 1) { g.note(type === 'go' ? 79 : type === 'stop' ? 60 : 72, 0.18); g.sfx('click'); }
}
function nextCard(g) {
  if (g.card === 'go') { g.since++; if (g.since >= 3 || (g.since === 2 && g.rnd() < 0.3)) { g.since = 0; return card(g, 'sing'); } return card(g, 'stop'); }
  card(g, 'go');
}
function move(g, d) {
  const before = Math.floor(g.dist + 1e-6); g.dist = cl(g.dist + d, 0, SEGS); const after = Math.floor(g.dist + 1e-6); g.score = after;
  if (after > before) { g.glow = 1; g.sfx('star'); g.pop(`第 ${after} 段！`, 470, 620, '#FFD45C', 48); g.burst(CX + 80, 600); g.burst(400, 200, '#7FE0FF', 10); }
  if (after >= SEGS && !g.done) { g.done = 0.001; g.sfx('win'); }
}
function tap(g) {
  if (g.done || g.card !== 'sing' || g.sung || g.taps >= 3) return;
  if (g.clock - g.tapAt < 0.15) return; // 不必踩準拍子，只擋掉連發
  g.tapAt = g.clock;
  g.note(TUNE[g.taps], 0.3); g.burst(280 + g.taps * 120, 420, '#FFE27A', 10); g.taps++; g.hop = 0.3;
  if (g.taps === 3) { g.sung = true; g.pop('唱得好！前進一段', 530, 696, '#FFD45C', 46); g.glide = 1; g.sfx('good'); }
}

export default {
  id: 'c12', title: '科迪貓紅綠燈', how: '綠燈按住前進，紅燈放開停下，黃燈點三下唱歌！', learn: '不停重複「如果看到綠色就前進、看到紅色就停」。',
  use: ['codey'], time: 50, goals: [3, 6, 10], unit: ' 段',
  init(g) { DOTS ??= makeDots(); Object.assign(g, { dist: 0, n: 0, since: 0, card: 'go', glide: 0, dizzy: 0, hop: 0, glow: 0, done: 0, roll: 0, face: 'idle' }); card(g, 'go'); },
  down(g, p) { if (p.y > 100) tap(g); },
  key(g, k) { if (k === 'Space' || k === 'Enter' || k === 'ArrowRight' || k === 'ArrowUp') tap(g); },
  update(g, dt) {
    g.dizzy = Math.max(0, g.dizzy - dt); g.hop = Math.max(0, g.hop - dt); g.glow = Math.max(0, g.glow - dt);
    if (g.done) { g.done += dt; if (g.done > 1.8) g.end({ msg: '標誌全部點亮了！' }); return; }
    g.clock += dt; const h = holding(g);
    if (g.glide > 0) { const d = Math.min(g.glide, dt * 2); g.glide -= d; g.roll += d; move(g, d); }
    g.moving = false;
    if (g.card === 'go') { if (h && g.dizzy <= 0) { g.moving = true; g.roll += SPEED * dt; move(g, SPEED * dt); } }
    else if (g.card === 'stop') {
      if (h && !g.caught && g.clock > 0.45) { g.caught = true; g.dizzy = 0.9; g.sfx('bad'); g.shake(18); g.pop('紅燈！退一段', CX + 90, 520, '#FF8A7A', 48); move(g, -1); }
      else if (h && !g.caught) { g.moving = true; g.roll += SPEED * 0.4 * dt; }
    } else {
      if (g.beat < 3 && g.clock >= BEATS[g.beat]) { g.note(TUNE[g.beat], 0.12, 0.07); g.beat++; }
    }
    if (g.clock >= g.dur) { if (g.card === 'sing' && !g.sung) { g.dizzy = 0.5; g.sfx('bad'); g.pop('沒唱完，退一段', CX + 90, 520, '#FF8A7A', 46); move(g, -1); } nextCard(g); }
  },
  draw(g) {
    board(g.t);
    logoBoard(g);
    cardPanel(g);
    track(g);
    const h = holding(g), col = g.card === 'go' ? (h ? 0 : 1) : 0;
    const press = h ? 1 : 0, pulse = col ? 3 * sin(g.t, 2.5) : 0;
    at(0, -Math.abs(pulse), 1, 0, () => K.button(BTN.x, BTN.y, BTN.w, BTN.h, h ? '#1E9BE8' : '#35B4FF', '#14679C', press, 50));
    text(g.card === 'sing' ? '點三下！' : h ? '前進中…' : '按住＝前進', 400, BTN.y + 66 + 10 * press - Math.abs(pulse), 62, { col: '#fff', out: '#0F567F', ow: 13 });
  },
  scene(g, t) { board(t); },
  // 開場塗鴉：科迪貓開在燈板跑道上，旁邊立著紅綠燈
  doodle(g, t, p) {
    for (let i = 0; i < 24; i++) { const x = 24 + i * 33, on = (i - Math.floor(t * 5)) % 4 === 0; fill(el(x, 592, 10), on ? '#7FE0FF' : '#3C4699'); }
    codey(96 + 6 * sin(t, 0.4), 590, 152, 'happy', t, 0);
    fill(rr(690, 320, 76, 196, 26), '#10122E'); line(rr(690, 320, 76, 196, 26), '#fff', 5); fill(rr(718, 516, 20, 76, 6), '#8C93C8');
    const k = Math.floor(t * 1.2) % 3; ['#F0524A', '#FFC52E', '#35C95A'].forEach((c, i) => { if (i === k) alpha(0.6, () => fill(el(728, 358 + i * 60, 44), rg(728, 358 + i * 60, 44, c, c + '00'))); fill(el(728, 358 + i * 60, 24), i === k ? c : '#3A3E66'); });
  },
  bot(g, api) {
    if (g.done) return;
    const late = 0.16 + K.hash(g.n + 2) * 0.24; // 像人一樣要一點反應時間
    if (g.card === 'sing') { if (g.ptr.down) api.release(); else if (!g.sung && g.taps < 3 && g.clock > BEATS[g.taps] + late * 0.6) api.tap(400, BTN.y + 60); return; }
    if (g.clock < late) return;
    if (g.card === 'go' && !g.ptr.down) api.press(400, BTN.y + 60);
    if (g.card === 'stop' && g.ptr.down) api.release();
  },
};

const dot = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); };
function board(t) {
  fill(rr(0, 0, W, 1000), lg(0, 1000, '#1B1A52', '#0E0F2C'));
  const P = [new Path2D(), new Path2D(), new Path2D()];
  for (let j = 0; j < 27; j++) for (let i = 0; i < 21; i++) { const w = Math.sin(i * 0.42 + j * 0.23 - t * 1.6) + Math.sin(j * 0.31 - i * 0.17 + t * 0.9); dot(P[w > 1.4 ? 2 : w > 0.6 ? 1 : 0], 20 + i * 38, 14 + j * 38, w > 1.4 ? 7 : 5); }
  ['#262A66', '#333C8E', '#4A55C0'].forEach((q, i) => fill(P[i], q));
}
function logoBoard(g) {
  fill(rr(190, 98, 420, 212, 30), 'rgba(6,8,28,.92)'); line(rr(190, 98, 420, 212, 30), g.glow > 0 ? '#FFD45C' : '#4B53B8', 6);
  const ox = 265, oy = 102, lit = g.score;
  const P = new Map();
  for (const d of DOTS) { const on = d.seg < lit, q = on ? (d.gold ? '#FFC83D' : d.seg === lit - 1 && g.glow > 0 ? '#FFFFFF' : '#48C6FF') : '#2D3266'; if (!P.has(q)) P.set(q, new Path2D()); dot(P.get(q), ox + d.x, oy + d.y, on ? 3.9 : 3); }
  P.forEach((path, q) => fill(path, q));
  text(`${lit}`, 228, 188, 46, { col: '#FFE27A' }); text(`/${SEGS}`, 228, 232, 30, { col: '#AEB6F0' });
}
function cardPanel(g) {
  const [col, dark, name, what] = CARD[g.card], k = back(cl(g.clock / 0.2)), left = cl(1 - g.clock / g.dur);
  at(400, 414, [lerp(0.2, 1, k), 1], 0, () => {
    fill(rr(-330, -88, 660, 188, 36), dark); fill(rr(-330, -94, 660, 184, 36), col); line(rr(-330, -94, 660, 184, 36), '#fff', 7);
    if (g.card === 'sing') {
      text(what, 0, -54, 44, { col: '#5A3A00' });
      for (let i = 0; i < 3; i++) { const x = -120 + i * 120, on = i < g.taps, now = !on && g.clock >= BEATS[i] - 0.15; fill(el(x, 30, now ? 46 + 4 * sin(g.t, 3) : 42), on ? '#35C95A' : now ? '#fff' : '#E5A800'); line(el(x, 30, 44), '#fff', 5); noteIcon(x, 30, on ? '#fff' : '#7A5200'); }
    } else {
      // 圖示：前進箭頭或舉手停
      fill(el(-222, -2, 70), '#fff');
      if (g.card === 'go') fill(poly([[-266, -22], [-226, -22], [-226, -48], [-168, -2], [-226, 44], [-226, 18], [-266, 18]]), dark); else fill(rr(-260, -40, 76, 76, 14), dark);
      text(name, 70, -34, 76, { col: '#fff', out: dark, ow: 14 }); text(what, 70, 40, 44, { col: '#fff', out: dark, ow: 10 });
    }
    fill(rr(-280, 70, 560 * left, 10, 5), 'rgba(255,255,255,.9)');
  });
}
function noteIcon(x, y, col) { fill(el(x - 8, y + 14, 13, 10, -0.4), col); line(poly([[x + 4, y + 12], [x + 4, y - 22]]), col, 6); line(poly([[x + 4, y - 22], [x + 18, y - 10]]), col, 6); }
function track(g) {
  fill(rr(0, FLOOR - 6, W, 66), '#171A48'); line(poly([[0, FLOOR - 6], [W, FLOOR - 6]]), '#7C86F0', 6); line(poly([[0, FLOOR + 60], [W, FLOOR + 60]]), '#4B53B8', 6);
  const off = (g.roll * SEG) % 60; for (let x = -off; x < W + 30; x += 60) fill(el(x, FLOOR + 28, 11), '#56E0FF');
  for (let k = 1; k <= SEGS; k++) { const x = CX + 90 + (k - g.dist) * SEG; if (x < -40 || x > W + 40) continue; const done = k <= g.score;
    line(poly([[x, FLOOR], [x, FLOOR - 120]]), '#C9CEF8', 8); star(x, FLOOR - 140, k === SEGS ? 34 : 24, done ? K.GOLD : '#6D76C8', g.t * 0.6, '#fff'); text(k === SEGS ? '終點' : String(k), x, FLOOR - 74, 32, { col: '#fff', out: '#171A48', ow: 8 }); }
  if (g.moving) for (let i = 0; i < 4; i++) { const q = (g.t * 2.2 + i / 4) % 1; alpha(1 - q, () => fill(el(CX - 100 - q * 90, FLOOR - 18 - (i % 2) * 26 - q * 18, 12 - q * 6), '#9FE8FF')); }
  const face = g.done ? 'love' : g.dizzy > 0 ? 'dizzy' : g.card === 'sing' ? (g.taps ? 'happy' : 'sing') : g.card === 'stop' ? 'stop' : g.moving ? 'happy' : 'idle';
  const hop = g.done ? Math.abs(sin(g.done, 1.6)) * 44 : g.hop > 0 ? Math.sin((g.hop / 0.3) * Math.PI) * 30 : 0;
  shade(CX, FLOOR + 6, 220, 0.45);
  codey(CX + (g.dizzy > 0 ? 12 * sin(g.t, 7) : 0), FLOOR + 6 - hop - (g.moving ? 3 * Math.abs(sin(g.t, 6)) : 0), 220, face, g.t, g.moving ? -0.05 : g.dizzy > 0 ? 0.06 * sin(g.t, 5) : 0);
}
// 科迪貓：產品圖鏡像朝右，再把點陣表情畫在它的螢幕上
function codey(x, y, h, face, t, rot) {
  spr('codey', x, y, h, { flip: true, rot });
  const k = h / 352;
  at(x, y, 1, rot, () => {
    const c = K.c; c.scale(-k, k); c.translate(-172, -352);
    c.transform(151.5 / 200, 39 / 200, -23.5 / 100, 76.5 / 100, 102.5, 31); // 螢幕＝200×100
    fill(rr(4, 4, 192, 92, 22), '#1D1F2B');
    const col = face === 'stop' ? '#FF6258' : face === 'dizzy' ? '#FF9A5A' : face === 'sing' ? '#FFD84A' : face === 'love' ? '#FF7FBF' : '#4FD2FF';
    const M = { idle: ['.###.', '#####', '#####', '.###.'], happy: ['..#..', '.###.', '##.##', '#...#'], stop: ['.....', '#####', '#####', '.....'], dizzy: ['#...#', '.#.#.', '.#.#.', '#...#'], sing: ['..###', '..#.#', '###..', '###..'], love: ['##.##', '#####', '.###.', '..#..'] }[face];
    const blink = face === 'idle' && (t % 3) > 2.85;
    for (const ex of [56, 144]) M.forEach((r, j) => [...r].forEach((q, i) => q === '#' && (!blink || j === 2) && fill(el(ex + (i - 2) * 12.5, 50 + (j - 1.5) * 13, 6), col)));
  });
}
