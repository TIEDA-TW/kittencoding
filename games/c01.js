// 變色躲貓貓：牆是什麼顏色，就把自己塗成什麼顏色，躲過探照燈
import * as K from '../js/kit.js';
const { W, cl, lerp, io, out, back, sin, hit, fill, line, rr, el, text, spr, star, alpha, shade, poly } = K;
const COL = [['#FFD23F', '#D9A400', '黃'], ['#FF5FA2', '#D13A7C', '粉'], ['#2FB4FF', '#1482C4', '藍'], ['#58CF5F', '#33A03C', '綠']];
const BX = (i) => 40 + i * 184, BY = 826, BW = 168, BH = 118, PX = 400, PY = 700; // 顏色鈕、玩家位置

export default {
  id: 'c01', title: '變色躲貓貓', how: '看牆壁是什麼顏色，點一樣的顏色把自己藏起來，躲過探照燈！', learn: '「如果顏色一樣，就看不見」：這就是程式裡的條件判斷。',
  bg: 'bg_hide', use: ['paint_front', 'paint_sneak', 'paint_cheer', 'seeker_left', 'seeker_front', 'seeker_confused'], time: 40, goals: [5, 9, 14], unit: ' 次躲過',
  init(g) { Object.assign(g, { me: -1, wall: 0, old: 1, round: 0, clock: 0, phase: 'look', press: [0, 0, 0, 0], ok: true, swap: 0 }); next(g); },
  down(g, p) { COL.forEach((_, i) => hit(p, BX(i), BY, BW, BH + 14) && paint(g, i)); },
  key(g, k) { const n = +k.replace('Digit', ''); if (n >= 1 && n <= 4) paint(g, n - 1); },
  update(g, dt) {
    g.clock += dt; g.press = g.press.map((v) => Math.max(0, v - dt * 5));
    if (g.phase === 'look') { // 探照燈準備中：星星越轉越亮
      if (g.swap && g.clock > g.need * 0.42) { g.swap = 0; g.old = g.wall; g.wall = other(g, g.wall); g.slid = g.t; g.sfx('slide'); }
      if (g.clock >= g.need) { g.phase = 'scan'; g.clock = 0; g.ok = g.me === g.wall; if (g.ok) g.add(1, PX, PY - 330); else { g.sfx('bad'); g.shake(16); g.left = Math.max(0.05, g.left - 2); g.pop('被發現！少 2 秒', PX, PY - 330, '#FF8A7A'); } }
    } else if (g.clock > 0.75) next(g);
  },
  draw(g) {
    K.cover('bg_hide', 0.5, 0.72); wall(g);
    // 牆頭的標誌貓：舉手指著星星，星星就是探照燈的倒數
    const k = g.phase === 'look' ? cl(g.clock / g.need) : 1, sx = 600, sy = 196; K.logoCat(sx + 71, 326, 0.8, K.BLUE, { rim: '#fff', rw: 8 });
    if (g.phase === 'scan') alpha(0.55 * (1 - g.clock / 0.8), () => fill(poly([[sx, sy], [PX - 210, PY + 10], [PX + 210, PY + 10]]), g.ok ? '#FFF6B8' : '#FF7A6B'));
    star(sx, sy - 16, 24 + 22 * k, k > 0.75 ? '#FF7A3D' : K.GOLD, g.t * (1 + 5 * k), '#fff');
    // 玩家
    shade(PX, PY, 190); const s = g.phase === 'scan' && g.ok ? 1 + 0.03 * sin(g.t, 3) : 1, n = g.phase === 'scan' && !g.ok ? 'paint_sneak' : 'paint_front', hidden = g.me === g.wall;
    spr(g.me < 0 ? n : K.tint(n, COL[g.me][0], hidden ? 0.9 : 0.78), PX, PY, 300, { sy: s, sx: 2 - s, a: g.phase === 'scan' && g.ok ? 0.45 : 1 });
    // 找人的隊員
    const caught = g.phase === 'scan' && !g.ok; spr(caught ? 'seeker_front' : g.phase === 'scan' ? 'seeker_confused' : 'seeker_left', 130, 770 + 5 * sin(g.t, 1.2), 250, { flip: g.phase !== 'scan' });
    if (g.phase === 'scan' && g.ok) text('？', 205, 520 - 20 * out(g.clock * 2), 80, { col: '#fff', out: K.INK });
    COL.forEach(([a, b, name], i) => { K.button(BX(i), BY, BW, BH, a, b, g.press[i]); text(name, BX(i) + BW / 2, BY + BH / 2 + 10 * g.press[i], 54, { col: '#fff', out: b, ow: 12 }); if (g.me === i) line(rr(BX(i) - 5, BY - 5 + 10 * g.press[i], BW + 10, BH + 10, 30), '#fff', 7); });
  },
  // 開場塗鴉：標誌被潑上顏料，角色探頭（p＝標誌左下角 x、y 與倍率 s）
  doodle(g, t, p) { [[210, 470, 0], [330, 545, 1], [610, 520, 3], [165, 300, 2]].forEach(([x, y, i], j) => { const r = 34 * back(cl((t - 0.3 - j * 0.18) / 0.4)); for (let q = 0; q < 6; q++) fill(el(x + Math.cos(q * 1.05 + j) * r * 0.8, y + Math.sin(q * 1.05 + j) * r * 0.7, r * (0.5 + 0.2 * K.hash(q + j * 7))), COL[i][0]); fill(el(x, y, r), COL[i][0]); }); spr('paint_cheer', 400, p.y + 30, 210, { rot: 0.05 * sin(t, 0.6) }); },
  // 自動試玩：聰明的玩家會怎麼按
  bot(g, api) { if (g.phase === 'look' && g.me !== g.wall && g.clock > 0.35) api.tap(BX(g.wall) + 80, BY + 50); },
};
const other = (g, i) => (i + 1 + g.int(0, 2)) % 4;
function next(g) { g.old = g.wall; g.wall = g.round ? other(g, g.wall) : g.int(0, 3); g.round++; g.phase = 'look'; g.clock = 0; g.need = Math.max(0.95, 2.6 - g.round * 0.1); g.swap = g.round > 7 && g.rnd() < 0.35 ? 1 : 0; if (g.swap) g.need += 0.55; g.slid = g.t; }
function paint(g, i) { if (g.phase !== 'look') return; g.press[i] = 1; if (g.me !== i) { g.me = i; g.sfx('splash'); g.burst(PX, PY - 160, COL[i][0], 14); } }
function wall(g) { // 新顏色的牆從右邊推進來
  const x = lerp(W, 0, io(cl((g.t - g.slid) / 0.28)));
  const one = (i, ox) => { const [a, b] = COL[i]; fill(rr(ox, 330, W, 380), a); K.c.save(); K.c.clip(rr(ox, 330, W, 380)); K.c.globalAlpha = 0.28; for (let r = 0; r < 4; r++) for (let q = -1; q < 7; q++) line(rr(ox + q * 134 + (r % 2) * 67, 330 + r * 95, 134, 95, 6), b, 4); K.c.restore(); fill(rr(ox, 316, W, 26, 10), b); };
  one(g.old, x - W); one(g.wall, x);
}
