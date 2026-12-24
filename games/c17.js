// 音符方塊：四條軌道的方塊落到線上時敲響；連擊讓樂團成員一個個加入
import * as K from '../js/kit.js';
const { W, cl, lerp, out, back, sin, fill, line, rr, el, text, spr, star, alpha, shade, poly, lg, rg, at } = K;
const X0 = 60, LW = 170, TOP = 322, HITY = 786, FALL = 1.75, WIN = 0.19;
const LX = (i) => X0 + LW * i + LW / 2;
const COL = [['#3FC1FF', '#1679B8', '#BDEBFF'], ['#FF7FBF', '#C0397C', '#FFD3E8'], ['#FFCB3D', '#B98600', '#FFF0B4'], ['#62D96B', '#2C8E3A', '#CDF6D0']];
const BAND = [['bluecat_cheer', 4, 'drum'], ['orangecat_cheer', 10, 'keys'], ['tabby_cheer', 18, 'guitar'], ['stickercat_cheer', 28, 'bell']];
// 旋律：公版童謠《小星星》，[MIDI 音高, 拍數]
const A = [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2]], B = [[65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]], C = [[67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2]];
const LANES = new Map([[A, [0, 0, 2, 2, 3, 3, 2]], [B, [3, 3, 2, 2, 1, 1, 0]], [C, [1, 1, 3, 3, 0, 0, 2]]]); // 每句的軌道
const SONG = (() => { // 排好每顆方塊該到線上的時間
  const list = [], beats = []; let t = 2.1;
  [[[A, B], 0.56, false], [[C, C], 0.54, false], [[A, B], 0.5, false], [[C, C], 0.44, true], [[A, B], 0.44, true]].forEach(([ps, beat, duo]) => ps.forEach((p) => p.forEach(([m, n], j) => { const lane = LANES.get(p)[j];
    list.push({ t, m, lane }); if (duo && n === 2) list.push({ t, m: m + 7, lane: (lane + 2) % 4 });
    for (let i = 0; i < n; i++) beats.push({ t: t + i * beat, m }); t += n * beat; })));
  return { list, beats, end: t };
})();

function press(g, lane) {
  g.press[lane] = 1;
  let best = null, bd = WIN;
  for (const q of g.notes) { if (q.lane !== lane || q.state) continue; const d = Math.abs(q.t - g.t); if (d <= bd) { bd = d; best = q; } }
  if (!best) { g.combo = 0; g.sfx('thud'); return; } // 敲空了只有悶聲
  best.state = 'hit'; best.at = g.t; g.combo++; g.bump[lane] = 1; g.score++;
  const perfect = bd < 0.075; g.note(best.m, perfect ? 0.55 : 0.35, perfect ? 0.2 : 0.14);
  g.pop(perfect ? '超準！' : '好！', LX(lane), HITY - 80, perfect ? '#FFE27A' : '#fff', perfect ? 44 : 36); g.burst(LX(lane), HITY, COL[lane][0], perfect ? 14 : 7);
  BAND.forEach(([, need], i) => { if (g.combo >= need && g.band[i] == null) { g.band[i] = g.t; g.sfx('power'); g.pop('新團員加入！', 400, 345, '#7FF0D0', 46); g.burst(130 + i * 180, 220, '#FFE27A', 18); g.shake(8); } });
}

export default {
  id: 'c17', title: '音符方塊', how: '方塊落到線上時，點那一軌敲響它！連續敲中，樂團就會加入。', learn: '「對樂譜裡的每個音，敲響方塊」：這就是迴圈。',
  bg: 'bg_stars', use: BAND.map((b) => b[0]), time: 0, goals: [28, 48, 62], unit: ' 顆', multi: true,
  init(g) { Object.assign(g, { notes: SONG.list.map((q) => ({ ...q, state: null, at: 0 })), combo: 0, press: [0, 0, 0, 0], bump: [0, 0, 0, 0], band: [null, null, null, null], beat: 0 }); },
  down(g, p) { if (p.y > 100) press(g, cl(Math.floor((p.x - X0) / LW), 0, 3)); },
  key(g, k) { const n = +k.replace('Digit', ''); if (n >= 1 && n <= 4) press(g, n - 1); },
  update(g, dt) {
    g.press = g.press.map((v) => Math.max(0, v - dt * 6)); g.bump = g.bump.map((v) => Math.max(0, v - dt * 3));
    for (const q of g.notes) if (!q.state && g.t - q.t > WIN) { q.state = 'miss'; q.at = g.t; g.combo = 0; }
    const b = SONG.beats[g.beat]; if (b && g.t >= b.t) { g.note(b.m - 24, 0.22, 0.05); g.beat++; } // 輕輕的低音打拍子
    if (g.t > SONG.end + 1) g.end({ msg: g.notes.every((q) => q.state === 'hit') ? '整首一顆不漏！' : undefined });
  },
  draw(g) {
    K.cover('bg_stars', 0.5, 0.4);
    fill(rr(0, 0, W, 1000), 'rgba(14,8,48,.4)');
    stage(g);
    // 軌道
    for (let i = 0; i < 4; i++) { fill(rr(X0 + i * LW + 4, TOP, LW - 8, 636, 24), 'rgba(16,10,56,.74)'); if (g.press[i] > 0) alpha(g.press[i] * 0.4, () => fill(rr(X0 + i * LW + 4, TOP, LW - 8, 636, 24), lg(TOP, HITY, 'rgba(0,0,0,0)', COL[i][0]))); }
    // 進度條
    fill(rr(X0 + 4, 306, 672, 10, 5), 'rgba(255,255,255,.2)'); fill(rr(X0 + 4, 306, 672 * cl(g.t / SONG.end), 10, 5), '#7FF0D0');
    line(poly([[X0, HITY], [X0 + LW * 4, HITY]]), '#fff', 8);
    for (let i = 0; i < 4; i++) line(rr(LX(i) - 70, HITY - 36, 140, 72, 18), COL[i][0], 5);
    // 音符方塊
    for (const q of g.notes) {
      const y = HITY - ((q.t - g.t) / FALL) * (HITY - TOP);
      if (q.state === 'hit') { const k = (g.t - q.at) / 0.28; if (k < 1) alpha(1 - k, () => at(LX(q.lane), HITY, 1 + k * 0.5, 0, () => block(q.lane, 0, 0, true))); continue; }
      if (y < TOP + 30 || y > 960) continue;
      alpha(q.state === 'miss' ? 0.3 : cl((y - TOP - 20) / 70), () => block(q.lane, LX(q.lane), y, false));
    }
    // 判定線下方的四個零件：A、貓、星、音符
    for (let i = 0; i < 4; i++) {
      const x = LX(i), hop = Math.sin(g.bump[i] * Math.PI) * 34, s = 1 + 0.16 * g.bump[i];
      fill(el(x, 928, 66, 16), 'rgba(0,0,0,.35)'); fill(rr(x - 68, 842 + 8 * g.press[i], 136, 94, 26), g.press[i] > 0 ? COL[i][0] : 'rgba(255,255,255,.14)');
      at(x, 928 - hop, s, 0, () => part(i, g.t));
    }
    if (g.combo >= 3) K.pill(`連擊 ${g.combo}`, 400, 348, 34, { bg: '#FFE27A' });
    if (g.t < 2.1) K.pill('方塊到白線時點它！', 400, 560, 38, { bg: '#fff' });
  },
  // 開場塗鴉：音符方塊落在標誌四周，兩位團員一起開演
  doodle(g, t, p) {
    [[0, 150, 230], [1, 400, 140], [2, 660, 260], [3, 690, 440]].forEach(([i, x, y], j) => at(x, y + 12 * sin(t, 0.6, j * 0.23), 0.62, 0.14 * sin(t, 0.35, j * 0.3), () => block(i, 0, 0, false)));
    spr('bluecat_cheer', 110, 594 - 14 * Math.abs(sin(t, 1)), 170); spr('orangecat_cheer', 692, 594 - 14 * Math.abs(sin(t, 1, 0.25)), 170);
  },
  bot(g, api) {
    g.notes.forEach((q, i) => {
      if (q.state || K.hash(i + 77) < 0.04) return; // 偶爾漏掉一顆
      if (g.t >= q.t + (K.hash(i + 5) - 0.5) * 0.16) { api.tap(LX(q.lane), 870); }
    });
  },
};

function noteIcon(x, y, s, col) { at(x, y, s, 0, () => { fill(el(-10, 16, 15, 12, -0.4), col); line(poly([[3, 14], [3, -26]]), col, 7); line(poly([[3, -26], [20, -16], [20, -6]]), col, 7); }); }
function block(lane, x, y, lit) {
  const [m, d, l] = COL[lane];
  fill(rr(x - 68, y - 26, 136, 66, 16), d); const p = rr(x - 68, y - 36, 136, 62, 16); fill(p, lit ? l : m); fill(rr(x - 58, y - 30, 116, 14, 7), 'rgba(255,255,255,.5)'); line(p, '#fff', 4);
  noteIcon(x, y - 2, 0.85, lit ? d : '#fff');
}
function part(i, t) { // 原點＝零件底部中心
  if (i === 0) K.logoA(0, 2, 0.48, COL[0][0], { rim: '#fff', rw: 10 });
  else if (i === 1) K.logoCat(0, 16, 0.52, COL[1][0], { rim: '#fff', rw: 10 });
  else if (i === 2) star(0, -36, 52, COL[2][0], 0.1 * sin(t, 0.5), '#fff');
  else { noteIcon(0, -36, 1.85, '#fff'); noteIcon(0, -36, 1.55, COL[3][0]); }
}
function stage(g) {
  fill(rr(30, 100, 740, 200, 30), 'rgba(20,12,66,.82)'); line(rr(30, 100, 740, 200, 30), '#9B7BFF', 5);
  for (let i = 0; i < 4; i++) {
    const x = 130 + i * 180, [n, need, inst] = BAND[i], since = g.band[i];
    if (since == null) { fill(el(x, 190, 56), 'rgba(255,255,255,.09)'); text('？', x, 176, 54, { col: '#8F86D6' }); text(`連擊 ${need}`, x, 266, 30, { col: '#C9C2FF' }); continue; }
    const k = back(cl((g.t - since) / 0.35)), hop = Math.abs(sin(g.t, 1, i * 0.2)) * 12;
    alpha(0.4, () => fill(el(x, 210, 90), rg(x, 210, 90, COL[i][0], COL[i][0] + '00')));
    shade(x, 284, 120, 0.4); spr(n, x, 276 - hop, 160 * k, { rot: 0.05 * sin(g.t, 0.9, i * 0.3) });
    instrument(inst, x, 270, k, g.t, COL[i]);
  }
}
function instrument(kind, x, y, k, t, [m, d, l]) {
  at(x, y, k, 0, () => {
    if (kind === 'drum') { fill(rr(-42, -28, 84, 46, 10), d); fill(rr(-42, -28, 84, 34, 10), m); fill(el(0, -28, 42, 12), '#fff'); line(el(0, -28, 42, 12), K.INK, 3); for (const q of [-1, 1]) line(poly([[q * 52, -66 + 12 * sin(t, 4, q * 0.25)], [q * 16, -32]]), '#FFE7B8', 7); }
    else if (kind === 'keys') { fill(rr(-58, -24, 116, 38, 8), d); for (let i = 0; i < 7; i++) fill(rr(-52 + i * 15, -18, 13, 28, 3), i === Math.floor(t * 5) % 7 ? l : '#fff'); }
    else if (kind === 'guitar') at(0, -22, 1, -0.28, () => { line(poly([[0, 0], [68, 0]]), '#A8703F', 11); fill(el(-18, 0, 30, 26), m); fill(el(8, 0, 22, 19), m); fill(el(-6, 0, 10), K.INK); line(el(-18, 0, 30, 26), d, 3); line(poly([[-24, 0], [68, 0]]), '#fff', 2); });
    else { for (let i = 0; i < 5; i++) fill(rr(-52 + i * 22, -30 + i * 3, 18, 40 - i * 6, 5), ['#3FC1FF', '#FF7FBF', '#FFCB3D', '#62D96B', '#B58CFF'][i]); const q = 12 * Math.abs(sin(t, 2)); line(poly([[34, -66 + q], [10, -34 + q]]), '#fff', 6); fill(el(10, -34 + q, 8), '#FFE27A'); }
  });
}
