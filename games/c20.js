// 紅石石門：撥水晶開關，讓能量穿過「而且、或、不是」送到石門
import * as K from '../js/kit.js';
const { cl, lerp, io, out, back, sin, hit, fill, line, rr, el, S, text, spr, star, alpha, shade, lg, rg, hash, poly } = K;
// ── 純邏輯。接點：0＝A 水晶、1＝星水晶、2＝貓水晶、3 起＝第幾個閘；最後一個閘通到石門
// sw：這一關用到的水晶和位置；gates：[種類, x, y, 輸入…]
export const LEVELS = [
  { sw: { 0: 400 }, gates: [], start: [0, 0, 0], tip: '點一下水晶開關，讓能量流上去' },
  { sw: { 0: 250, 1: 550 }, gates: [['and', 400, 550, 0, 1]], start: [0, 0, 0], tip: '「而且」：兩邊都要亮' },
  { sw: { 0: 250, 1: 550 }, gates: [['or', 400, 550, 0, 1]], start: [0, 0, 0], tip: '「或」：有一邊亮就可以' },
  { sw: { 0: 400 }, gates: [['not', 400, 550, 0]], start: [1, 0, 0], tip: '「不是」：會把亮和暗反過來' },
  { sw: { 0: 250, 1: 550 }, gates: [['not', 550, 630, 1], ['and', 400, 505, 0, 3]], start: [0, 1, 0], tip: '一個要開，一個要關' },
  { sw: { 0: 150, 1: 400, 2: 650 }, gates: [['or', 275, 620, 0, 1], ['and', 460, 500, 3, 2]], start: [0, 0, 0], tip: '三顆水晶，走最少步拿最高分' },
  { sw: { 0: 150, 1: 400, 2: 650 }, gates: [['not', 400, 645, 1], ['and', 275, 555, 0, 3], ['and', 420, 465, 4, 2]], start: [0, 1, 0], tip: '從最上面往下想' },
  { sw: { 1: 150, 0: 400, 2: 650 }, gates: [['not', 150, 645, 1], ['not', 540, 645, 0], ['or', 270, 550, 0, 3], ['and', 530, 550, 4, 2], ['and', 400, 465, 5, 6]], start: [1, 1, 0], tip: '大魔王機關：看清楚每一個閘' },
];
export function values(L, on) { // 每個接點有沒有能量
  const v = [...on.map(Boolean)];
  for (const [type, , , a, b] of L.gates) v.push(type === 'and' ? v[a] && v[b] : type === 'or' ? v[a] || v[b] : !v[a]);
  return v;
}
const outOf = (L) => (L.gates.length ? 2 + L.gates.length : +Object.keys(L.sw)[0]);
export const opened = (L, on) => values(L, on)[outOf(L)];
export function solve(L, on = L.start) { // 從目前狀態撥最少顆就能開門的組合
  const used = Object.keys(L.sw).map(Number); let best = null;
  for (let m = 0; m < 1 << used.length; m++) { const s = [...on]; used.forEach((i, k) => { s[i] = (m >> k) & 1; }); const n = used.filter((i) => s[i] !== on[i]).length; if (opened(L, s) && (!best || n < best.n)) best = { s, n }; }
  return best;
}
export function why(L, on) { // 為什麼門不開：找到最下面那個沒亮的閘
  const v = values(L, on); let i = outOf(L);
  while (i >= 3) { const [type, , , a, b] = L.gates[i - 3]; const next = type === 'not' ? null : [a, b].find((j) => j >= 3 && !v[j]);
    if (next != null) { i = next; continue; }
    if (type === 'and') return { i, s: v[a] || v[b] ? '「而且」要兩邊都亮，現在只有一邊' : '「而且」要兩邊都亮，現在都沒亮' };
    return { i, s: type === 'or' ? '「或」有一邊亮就好，現在都沒亮' : '「不是」下面亮著，上面就會暗' }; }
  return { i: -1, s: '撥開水晶開關，讓能量流上去' };
}
// ── 版面
const GY = 420, SY = 772, DX = 400; // 石門下緣、水晶中心
const GH = 64, COL = { and: ['#7B55D9', '#4C2F99', '而且'], or: ['#1E9FB3', '#106A7A', '或'], not: ['#D94F86', '#98285A', '不是'] };
const NAME = ['#1371B9', '#E89A00', '#1F9E72'];

export default {
  id: 'c20', title: '紅石石門', how: '撥水晶開關，讓能量通過邏輯閘，把石門打開！', learn: '「如果 A 而且 B，就開門」：邏輯閘決定什麼時候事情會發生。',
  bg: 'bg_magic', use: ['redboy_cast', 'redboy_cheer', 'redboy_front', 'redboy_worry'], time: 75, goals: [6, 14, 21], unit: ' 分',
  init(g) { g.lv = 0; load(g); },
  down(g, p) { for (const [i, x] of Object.entries(g.L.sw)) if (hit(p, x - 75, 712, 150, 220)) flip(g, +i); },
  key(g, k) { const order = Object.entries(g.L.sw).sort((a, b) => a[1] - b[1]).map((e) => +e[0]), n = +k.replace('Digit', ''); if (n >= 1 && n <= order.length) flip(g, order[n - 1]); },
  update(g, dt) {
    g.press = g.press.map((v) => Math.max(0, v - dt * 4));
    g.flow = g.flow.map((v, i) => cl(v + (g.v[i] ? dt * 4 : -dt * 6)));
    if (g.phase !== 'open') return;
    g.left += dt; g.clock += dt; // 開門動畫不扣時間
    if (g.clock > 1.75) { if (g.lv >= LEVELS.length - 1) g.end({ msg: g.score >= 21 ? '八道石門全開！' : undefined }); else { g.lv++; load(g); } }
  },
  draw(g) {
    const t = g.t, L = g.L, open = g.phase === 'open' ? io(cl((g.clock - 0.25) / 0.8)) : 0;
    K.cover('bg_magic', 0.5, 0.35); fill(rr(0, 0, 800, 1000), 'rgba(16,8,44,.55)');
    door(t, open, g.v[outOf(L)] ? g.flow[outOf(L)] : 0);
    // 冒險者
    if (open < 0.6) { shade(122, GY + 8, 120); spr(g.phase === 'open' ? 'redboy_cheer' : g.sad > t ? 'redboy_worry' : g.moves ? 'redboy_front' : 'redboy_cast', 122, GY + 6 + 3 * sin(t, 0.8), 215); }
    else { const u = cl((g.clock - 0.75) / 0.9); spr('redboy_cheer', lerp(122, DX, io(u)), GY + 4 - 20 * Math.abs(sin(g.clock, 2.2)), 215 - 70 * u, { a: 1 - cl((u - 0.75) * 4) }); }
    // 能量線
    const pos = (i) => (i < 3 ? [L.sw[i], SY - 58] : [L.gates[i - 3][1], L.gates[i - 3][2] - GH / 2]);
    const wires = L.gates.flatMap(([, x, y, ...ins], k) => { const sorted = [...ins].sort((a, b) => pos(a)[0] - pos(b)[0]); return sorted.map((src, j) => [src, x + (sorted.length > 1 ? (j ? 34 : -34) : 0), y + GH / 2]); });
    wires.push([outOf(L), DX, GY]);
    for (const on of [false, true]) for (const [src, x, y] of wires) { // 沒通電的先畫，亮的蓋在上面
      if (!!g.v[src] !== on) continue; const [sx, sy] = pos(src), mid = y + 15; wire(t, [[sx, sy], [sx, mid], [x, mid], [x, y]], g.flow[src]);
    }
    const bad = g.phase === 'play' && g.moves ? why(L, g.on) : null;
    L.gates.forEach(([type, x, y, ...ins], k) => gate(t, type, x, y, g.v[3 + k], ins.map((i) => [i, pos(i)[0]]).sort((a, b) => a[1] - b[1]).map(([i]) => g.v[i]), bad?.i === 3 + k));
    for (const [i, x] of Object.entries(L.sw)) crystal(t, +i, x, g.on[+i], g.press[+i]);
    // 文字
    pill(24, 100, 188, `第 ${g.lv + 1} / ${LEVELS.length} 關`);
    pill(588, 100, 188, `最少 ${g.par} 步`, '#FFF1C2');
    pill(588, 172, 188, `撥了 ${g.moves} 次`, g.moves > g.par ? '#FFD9D2' : '#E4F7FF');
    const msg = g.phase === 'open' ? (g.pts === 3 ? '石門開了！最少步數，太準了' : '石門開了！') : !g.moves ? L.tip : bad.s;
    K.pill(msg, 400, 958, 36, { bg: g.phase === 'open' ? '#FFF1B8' : '#fff' });
  },
  // 開場塗鴉：標誌是石門上的浮雕，下面三顆水晶把能量送上去
  doodle(g, t, p) {
    const k = (t * 0.55) % 1.6;
    [[210, 0], [400, 1], [590, 2]].forEach(([x, i]) => { wire(t, [[x, 572], [x, p.y + 8]], cl(k * 2 - i * 0.25)); });
    [[210, 0], [400, 1], [590, 2]].forEach(([x, i]) => gem(t, i, x, 578, k * 2 > i * 0.25 + 0.3, 0.72));
    shade(706, 575, 100); spr('redboy_cast', 706, 574 + 4 * sin(t, 0.8), 215);
    for (let i = 0; i < 12; i++) { const u = (t * 0.3 + hash(i)) % 1; alpha(Math.sin(u * 3.14), () => fill(el(80 + 640 * hash(i + 5), 520 - 360 * u, 3 + 4 * hash(i + 9)), '#FFE28A')); }
  },
  // 自動試玩：算出最少要撥哪幾顆
  bot(g, api) {
    if (g.phase !== 'play' || g.t - g.botAt < 0.45) return; g.botAt = g.t;
    const s = solve(g.L, g.on).s, i = Object.keys(g.L.sw).map(Number).find((j) => s[j] !== g.on[j]);
    if (i != null) api.tap(g.L.sw[i], SY);
  },
  // 證明：每關有解、一開始門是關的，而且每顆水晶都有作用
  check() {
    return LEVELS.map((L, j) => { const s = solve(L); if (!s) throw new Error(`第 ${j + 1} 關無解`); if (opened(L, L.start)) throw new Error(`第 ${j + 1} 關一開始就開了`);
      for (const i of Object.keys(L.sw).map(Number)) { let matters = false; for (let m = 0; m < 8; m++) { const a = [m & 1, (m >> 1) & 1, (m >> 2) & 1], b = [...a]; b[i] ^= 1; matters ||= opened(L, a) !== opened(L, b); } if (!matters) throw new Error(`第 ${j + 1} 關水晶 ${i} 沒作用`); }
      return s.n; }).join(',');
  },
};

function load(g) { const L = LEVELS[g.lv], on = [...L.start]; Object.assign(g, { L, on, v: values(L, on), flow: values(L, on).map(Number), press: [0, 0, 0], moves: 0, par: solve(L).n, phase: 'play', clock: 0, pts: 0, sad: 0, botAt: g.t + 0.6 }); }
function flip(g, i) {
  if (g.phase !== 'play') return; g.on[i] = g.on[i] ? 0 : 1; g.press[i] = 1; g.moves++; g.v = values(g.L, g.on); const x = g.L.sw[i];
  g.sfx('click'); g.note(g.on[i] ? 67 + i * 4 : 55 + i * 4); if (g.on[i]) g.burst(x, SY - 40, '#7FF5E8', 10);
  if (g.v[outOf(g.L)]) { g.phase = 'open'; g.clock = 0; g.pts = g.moves <= g.par ? 3 : 1; g.add(g.pts, DX, 250); g.sfx('power'); g.shake(9); g.burst(DX, 260, '#FFD34D', 26); }
  else if (g.moves > g.par) g.sad = g.t + 0.8;
}
// ── 畫面
function pill(x, y, w, s, bg = '#fff') { fill(rr(x, y + 5, w, 58, 29), 'rgba(5,2,20,.4)'); fill(rr(x, y, w, 58, 29), bg); text(s, x + w / 2, y + 31, 32, { max: w - 26 }); }
function door(t, p, power) {
  const frame = S('M222 420 V224 C222 140 300 96 400 96 C500 96 578 140 578 224 V420 Z'), hole = S('M250 420 V232 C250 162 314 124 400 124 C486 124 550 162 550 232 V420 Z');
  fill(S('M222 428 V224 C222 140 300 96 400 96 C500 96 578 140 578 224 V428 Z'), 'rgba(5,2,20,.5)'); fill(frame, lg(96, 420, '#A79BC4', '#6B5F8E')); line(frame, '#2A2148', 7);
  for (const [a, b, c, d] of [[222, 250, 250, 250], [222, 318, 250, 318], [222, 386, 250, 386], [550, 250, 578, 250], [550, 318, 578, 318], [550, 386, 578, 386], [300, 114, 314, 142], [500, 114, 486, 142]]) line(S(`M${a} ${b}L${c} ${d}`), '#4A3F70', 4);
  K.c.save(); K.c.clip(hole);
  fill(hole, rg(DX, 300, 220, '#FFFBE6', '#FFD86A', '#E8743B', '#3D1D6E'));
  if (p > 0) { for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 0.4; fill(poly([[DX, 290], [DX + Math.cos(a) * 300, 290 + Math.sin(a) * 300], [DX + Math.cos(a + 0.22) * 300, 290 + Math.sin(a + 0.22) * 300]]), 'rgba(255,255,255,.2)'); } star(DX, 260, 44 * back(p), '#FFC83D', t, '#fff'); }
  for (const side of [-1, 1]) {
    K.c.save(); K.c.translate(side * 152 * p, 0); K.c.beginPath(); K.c.rect(side < 0 ? 250 : 400, 100, 150, 340); K.c.clip();
    fill(hole, lg(124, 420, '#8D82AC', '#554A78')); for (const y of [185, 260, 340]) line(S(`M250 ${y}H550`), '#46396B', 4);
    for (let i = 0; i < 22; i++) fill(el(260 + 280 * hash(i), 140 + 270 * hash(i + 40), 3 + 4 * hash(i + 7)), 'rgba(40,28,70,.3)');
    // 浮雕標誌（刻在兩扇門上）
    const col = power > 0.5 ? '#FFD34D' : '#C9C0E4'; K.logo(294, 368, 0.65, 0, { a: '#322758', cat: '#322758', star: '#322758' }); K.logo(291, 363, 0.65, 0, { a: col, cat: col, star: col });
    K.c.restore();
  }
  if (p < 1) line(S(`M${400 - 152 * p} 126V420 M${400 + 152 * p} 126V420`), '#241B42', 5);
  K.c.restore(); line(hole, power > 0.5 ? '#FFE28A' : '#2A2148', 7);
  const gemCol = power > 0.5 ? '#FFD34D' : '#4D4370'; if (power > 0.5) fill(el(DX, 108, 54), rg(DX, 108, 54, 'rgba(255,220,90,.9)', 'rgba(255,220,90,0)'));
  const d = poly([[DX, 86], [DX + 24, 108], [DX, 132], [DX - 24, 108]]); fill(d, gemCol); line(d, '#1D1638', 6);
  fill(rr(206, 416, 388, 20, 8), '#4A3F70'); fill(rr(206, 414, 388, 10, 5), '#7E73A2');
}
function wire(t, pts, k) {
  const p = new Path2D(); pts.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y));
  line(p, '#0F0A2A', 24); line(p, '#6C5FA8', 16); line(p, '#2A2058', 9);
  if (k <= 0) return; alpha(k, () => { line(p, 'rgba(255,190,60,.35)', 28); line(p, '#FFC83D', 13); line(p, '#FFF6C8', 4); K.c.setLineDash([1, 30]); K.c.lineDashOffset = -t * 70; line(p, '#fff', 9); K.c.setLineDash([]); });
}
function gate(t, type, x, y, on, ins, bad) {
  const [col, dark, name] = COL[type], w = type === 'and' ? 150 : 132, h = GH, hex = (dy) => poly([[x - w / 2, y + dy], [x - w / 2 + 24, y - h / 2 + dy], [x + w / 2 - 24, y - h / 2 + dy], [x + w / 2, y + dy], [x + w / 2 - 24, y + h / 2 + dy], [x - w / 2 + 24, y + h / 2 + dy]]);
  if (on) fill(el(x, y, w * 0.75, h), rg(x, y, w * 0.75, 'rgba(255,211,77,.65)', 'rgba(255,211,77,0)'));
  fill(hex(7), on ? '#A96F00' : dark); fill(hex(0), on ? '#FFC83D' : col); line(hex(0), on ? '#fff' : '#D9D0FF', 4);
  alpha(0.25, () => fill(rr(x - w / 2 + 26, y - h / 2 + 5, w - 52, 14, 7), '#fff'));
  text(name, x, y - 3, 38, { col: on ? '#4A2E00' : '#fff', out: on ? undefined : dark, ow: 8 });
  ins.forEach((q, j) => { const ix = x + (ins.length > 1 ? (j ? 34 : -34) : 0); fill(el(ix, y + h / 2 - 3, 9), q ? '#FFF6C8' : '#1B1438'); line(el(ix, y + h / 2 - 3, 9), '#fff', 3); });
  if (bad) alpha(0.6 + 0.4 * sin(t, 1.6), () => line(rr(x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 25, 22), '#FF6B7A', 6));
}
function gem(t, i, x, y, on, s = 1) { // 水晶本體：A、星、貓
  K.at(x, y - (on ? 5 * sin(t, 0.8, i * 0.3) : 0), s, 0, () => {
    if (on) fill(el(0, 0, 80), rg(0, 0, 80, 'rgba(100,245,225,.85)', 'rgba(100,245,225,0)'));
    const q = poly([[0, -58], [46, -22], [36, 34], [0, 52], [-36, 34], [-46, -22]]); line(q, '#161030', 12); fill(q, on ? '#C9FFF6' : '#8E86AE'); fill(poly([[0, -58], [-46, -22], [-36, 34], [0, 52], [-14, -10]]), 'rgba(255,255,255,.4)');
    const col = on ? NAME[i] : '#463C68';
    if (i === 0) K.logoA(0, 24, 0.27, col); else if (i === 1) star(0, -2, 30, col); else K.logoCat(2, 34, 0.33, col);
  });
}
function crystal(t, i, x, on, press) {
  fill(rr(x - 64, SY + 58, 128, 62, 16), '#241B42'); fill(rr(x - 62, SY + 50, 124, 62, 16), lg(SY + 50, SY + 112, '#8578B8', '#4F4480')); line(rr(x - 62, SY + 50, 124, 62, 16), on ? '#7FF5E8' : '#B9AEF0', 4);
  fill(rr(x - 50, SY + 44, 100, 18, 9), '#6C60A0');
  gem(t, i, x, SY + press * 10, on);
  const p = rr(x - 46, SY + 100, 92, 48, 24); fill(p, on ? '#17A890' : '#352C60'); line(p, '#fff', 4); text(on ? '開' : '關', x, SY + 125, 32, { col: '#fff' });
}
