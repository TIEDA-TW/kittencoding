// 貼圖訂單：顧客說出提示詞，照條件做出貼圖
import * as K from '../js/kit.js';
const { cl, lerp, out, back, sin, hit, fill, line, rr, el, S, at, alpha, lg, text, spr, star, shade, poly, INK, GOLD, BLUE } = K;
const ROW = [ // [代號, 顧客的說法, 按鈕上的字]
  [['party', '派對帽', '派對帽'], ['crown', '皇冠', '皇冠'], ['chef', '廚師帽', '廚師帽']],
  [['thumb', '比讚', '比讚'], ['laugh', '大笑', '大笑'], ['cheer', '歡呼', '歡呼']],
  [['#FF9CC4', '粉紅底', '粉紅'], ['#8FD4FF', '天藍底', '天藍'], ['#FFE066', '黃色底', '黃色']],
  [['讚啦', '寫「讚啦」', '讚啦'], ['加油', '寫「加油」', '加油'], ['晚安', '寫「晚安」', '晚安']],
];
const WHO = [['girl_front', 'girl_cheer', 'girl_worry'], ['hoodie_front', 'hoodie_cheer', 'hoodie_worry'], ['headset_front', 'headset_cheer', 'headset_worry'], ['redboy_front', 'redboy_cheer', 'redboy_worry'], ['tabby_front', 'tabby_cheer', 'tabby_worry'], ['pinkgirl_front', 'pinkgirl_cheer', 'pinkgirl_left'], ['miao_stand', 'miao_cheer', 'miao_shout']];
const PLAN = [[2, 11], [2, 10], [3, 12], [3, 11], [3, 11], [4, 13], [4, 12], [4, 12]]; // [條件數, 耐心秒數]
const BX = (j) => 24 + j * 254, BY = (i) => 614 + i * 92, BW = 244, BH = 78, DONE = { x: 556, y: 430, w: 220, h: 132 };

function hat(kind, x, y, s) { // (x,y)＝帽子底部中心
  at(x, y, s, -0.04, () => {
    if (kind === 'party') { const p = S('M-46 0 L0 -96 L46 0 Q0 16 -46 0Z'); line(p, '#fff', 16); fill(p, '#7B5CD6'); K.c.save(); K.c.clip(p); for (let i = 0; i < 4; i++) line(S(`M-60 ${-76 + i * 28} l120 22`), '#FFC93C', 10); K.c.restore(); line(p, INK, 5); fill(el(0, -98, 17), '#FF6B6B'); line(el(0, -98, 17), INK, 5); }
    else if (kind === 'crown') { const p = S('M-58 4 L-66 -62 L-30 -32 L0 -78 L30 -32 L66 -62 L58 4 Q0 18 -58 4Z'); line(p, '#fff', 16); fill(p, '#FFC83D'); fill(S('M0 -78 L30 -32 L66 -62 L58 4 Q30 12 0 12Z'), '#E8A317'); line(p, INK, 5); for (const [a, b, col] of [[-30, -10, '#2FB4FF'], [0, -16, '#FF4F7B'], [30, -10, '#58CF5F']]) { fill(el(a, b, 9), col); line(el(a, b, 9), INK, 3); } }
    else { const p = new Path2D(); for (const [a, b, r] of [[-36, -54, 30], [0, -70, 38], [36, -54, 30]]) p.addPath(el(a, b, r)); p.addPath(rr(-42, -54, 84, 40, 6)); line(p, INK, 11); K.c.fillStyle = '#fff'; K.c.fill(p); const q = rr(-48, -26, 96, 32, 8); fill(q, '#F4F1FF'); line(q, INK, 5); for (const a of [-22, 0, 22]) line(S(`M${a} -20 v19`), '#C9C2E8', 5); }
  });
}
// 標誌貓印章
function seal(x, y, r, rot = -0.2) { at(x, y, r / 36, rot, () => { fill(el(0, 0, 37), '#fff'); fill(el(0, 0, 32), K.BLUE); K.logoCat(4, 25, 0.24, '#fff'); K.star(-15, -20, 7); }); }
// 貼圖：sel＝四列各選了第幾個（-1＝沒選）。(x,y)＝中心，寬高約 270
function sticker(x, y, s, sel, t, rot = 0) {
  at(x, y, s, rot, () => {
    const card = rr(-132, -132, 264, 264, 46); fill(rr(-132, -122, 264, 264, 46), 'rgba(30,20,60,.3)');
    if (sel[2] < 0) { fill(card, '#F4F2F8'); K.c.save(); K.c.setLineDash([14, 12]); line(rr(-116, -116, 232, 232, 34), '#B9B2CC', 5); K.c.restore(); }
    else { fill(card, ROW[2][sel[2]][0]); K.c.save(); K.c.clip(card); alpha(0.35, () => { for (let i = 0; i < 10; i++) { const a = i * 0.628 + t * 0.15; fill(poly([[0, 10], [Math.cos(a) * 260, Math.sin(a) * 260], [Math.cos(a + 0.25) * 260, Math.sin(a + 0.25) * 260]]), '#fff'); } }); K.c.restore(); }
    line(card, '#fff', 12);
    const pose = sel[1] < 0 ? 'front' : ROW[1][sel[1]][0], n = 'stickercat_' + pose, H = 208, fy = 118;
    const w = K.tint(n, '#ffffff', 1); for (let i = 0; i < 12; i++) spr(w, Math.cos(i * 0.524) * 7, fy + Math.sin(i * 0.524) * 7, H); spr(n, 0, fy, H);
    if (sel[0] >= 0) hat(ROW[0][sel[0]][0], 0, fy - H * 0.866, 0.66);
    if (sel[3] >= 0) at(0, 100, 1, -0.07, () => text(ROW[3][sel[3]][0], 0, 0, 66, { col: '#FF5A4F', out: '#fff', ow: 18 }));
    seal(102, -102, 28);
  });
}

export default {
  id: 'c15', title: '貼圖訂單', how: '照顧客說的條件挑帽子、動作、底色和字，做好按完成！', learn: '把要求一項一項說清楚，就是在寫提示詞；條件越清楚，做出來越接近想要的樣子。',
  bg: 'bg_toyroom', use: [...new Set(WHO.flat()), 'stickercat_front', 'stickercat_thumb', 'stickercat_laugh', 'stickercat_cheer', 'stickercat_worry', 'girl_point'], time: 0, goals: [40, 80, 125],
  init(g) { Object.assign(g, { n: -1, made: [], who: g.shuffle(WHO.map((_, i) => i)), press: {}, sel: [-1, -1, -1, -1], cur: [0, 0], keyed: false, think: 0.7, last: null }); next(g); },
  down(g, p) {
    g.keyed = false;
    if (hit(p, DONE.x, DONE.y, DONE.w, DONE.h + 12)) return submit(g);
    ROW.forEach((r, i) => r.forEach((_, j) => hit(p, BX(j), BY(i), BW, BH + 12) && choose(g, i, j)));
  },
  key(g, k) {
    const d = +k.replace('Digit', ''); if (d >= 1 && d <= 4) return choose(g, d - 1, (g.sel[d - 1] + 1) % 3);
    if (k === 'Enter') return submit(g);
    let [i, j] = g.cur;
    if (k === 'ArrowUp') i = (i + 3) % 4; else if (k === 'ArrowDown') i = (i + 1) % 4; else if (k === 'ArrowLeft') j = (j + 2) % 3; else if (k === 'ArrowRight') j = (j + 1) % 3; else if (k === 'Space') { g.keyed = true; return choose(g, i, j); } else return;
    g.cur = [i, j]; g.keyed = true; g.sfx('click');
  },
  update(g, dt) {
    g.clock += dt; for (const k in g.press) g.press[k] = Math.max(0, g.press[k] - dt * 5); g.bump = Math.max(0, g.bump - dt * 3); g.no = Math.max(0, g.no - dt * 1.4);
    if (g.phase === 'make') { g.left2 -= dt; if (g.left2 < 4 && Math.ceil(g.left2) !== Math.ceil(g.left2 + dt)) g.sfx('tick'); if (g.left2 <= 0) { g.phase = 'gone'; g.clock = 0; g.left2 = 0; g.sfx('bad'); g.pop('顧客等太久走了', 400, 560, '#FF8A7A', 46); } }
    else if (g.phase === 'ok' && g.clock > 1.15) next(g);
    else if (g.phase === 'gone' && g.clock > 0.9) next(g);
    else if (g.phase === 'show' && g.clock > 2.4) g.end(g.made.length === PLAN.length ? { msg: g.score >= 125 ? '訂單全部完成，超棒！' : '訂單全部完成！' } : {});
  },
  draw(g) {
    K.cover('bg_toyroom', 0.5, 0.6); fill(rr(0, 0, 800, 1000), 'rgba(255,240,220,.28)');
    if (g.phase === 'show') return finale(g);
    // 顧客與他的要求
    const [a, b, c] = WHO[g.who[g.n % WHO.length]], face = g.phase === 'ok' ? b : g.phase === 'gone' || g.no > 0 ? c : a;
    const wx = g.phase === 'gone' ? lerp(102, -120, cl(g.clock / 0.8)) : lerp(-120, 102, out(g.clock * 3 + (g.phase === 'make' ? g.wasIn : 1)));
    const hop = g.phase === 'ok' ? 34 * Math.abs(Math.sin(g.clock * 8)) : 3 * sin(g.t, 0.9);
    shade(wx, 304, 110); spr(face, wx, 304 - hop, 184, { sx: g.no > 0 ? 1 + 0.05 * sin(g.t, 7) : 1 });
    const sh = 9 * Math.sin(g.no * 28) * g.no;
    at(sh, 0, 1, 0, () => {
      const bub = rr(196, 100, 582, 206, 34); fill(rr(196, 108, 582, 206, 34), 'rgba(40,20,70,.22)'); fill(poly([[200, 200], [170, 232], [204, 246]]), '#fff'); fill(bub, '#fff'); line(bub, '#7B5CD6', 5);
      text(g.phase === 'ok' ? '就是這張，謝謝！' : g.phase === 'gone' ? '下次再來…' : '我想要這樣的貼圖：', 487, 130, 32, { col: '#7B5CD6' });
      g.need.forEach((i, k) => { const x = 212 + (k % 2) * 278, y = 154 + Math.floor(k / 2) * 58, want = g.want[i], ok = g.sel[i] === want, wrong = g.no > 0 && !ok;
        fill(rr(x, y, 272, 52, 26), wrong ? '#FF7A6B' : ok ? '#BFEFC4' : '#F1ECFF'); line(rr(x, y, 272, 52, 26), wrong ? '#D13A3A' : ok ? '#33A03C' : '#B7A6E8', 3);
        fill(el(x + 28, y + 26, 16), '#fff'); if (ok) line(S(`M${x + 20} ${y + 26} l6 7 l12 -13`), '#33A03C', 6); else text('?', x + 28, y + 28, 30, { col: '#7B5CD6' });
        text(ROW[i][want][1], x + 154, y + 28, 32, { max: 208 }); });
      const k = cl(g.left2 / g.max); fill(rr(218, 278, 540, 16, 8), '#E6E0F4'); if (k > 0) fill(rr(218, 278, Math.max(16, 540 * k), 16, 8), k < 0.3 ? '#FF6B5E' : k < 0.6 ? GOLD : '#4FCB6B');
    });
    // 已完成的貼圖本
    fill(rr(20, 322, 184, 274, 24), 'rgba(255,255,255,.82)'); text('貼圖本', 112, 346, 30, { col: '#7B5CD6' });
    for (let i = 0; i < PLAN.length; i++) { const x = 66 + (i % 2) * 90, y = 396 + Math.floor(i / 2) * 55, m = g.made[i]; if (m) sticker(x, y, 0.2, m, 0, i % 2 ? 0.08 : -0.08); else { fill(rr(x - 25, y - 24, 50, 48, 10), 'rgba(123,92,214,.12)'); text(String(i + 1), x, y + 2, 30, { col: '#B7A6E8' }); } }
    // 工作台上的貼圖
    const fly = g.phase === 'ok' ? cl((g.clock - 0.65) / 0.45) : 0, k = out(fly), slot = g.made.length - 1;
    const pop = 1 + 0.09 * Math.sin(g.bump * Math.PI);
    if (g.phase !== 'ok') sticker(378, 460, pop, g.sel, g.t); else { sticker(lerp(378, 66 + (slot % 2) * 90, k), lerp(460, 396 + Math.floor(slot / 2) * 55, k) - 60 * Math.sin(k * Math.PI), lerp(1.04, 0.2, k), g.last, g.t, 0.1 * Math.sin(k * 6));
      const q = cl(g.clock / 0.22); if (fly === 0) { seal(480, 358, lerp(100, 34, out(q)), -0.25); for (let i = 0; i < 3; i++) star(268 + i * 110, 360 - (i === 1 ? 14 : 0), 30 * back(cl((g.clock - 0.15 - i * 0.1) / 0.25)), GOLD, 0, '#fff'); } }
    // 完成鈕
    text(`第 ${g.n + 1} / ${PLAN.length} 張`, 667, 356, 36, { col: INK, out: '#fff' });
    text(`小費 +${Math.ceil(10 * cl(g.left2 / g.max))}`, 667, 400, 32, { col: '#C76A00', out: '#fff' });
    const ready = g.need.every((i) => g.sel[i] === g.want[i]), pr = g.press.done ?? 0, grow = ready && g.phase === 'make' ? 1 + 0.035 * sin(g.t, 1.8) : 1;
    at(DONE.x + DONE.w / 2, DONE.y + DONE.h / 2, grow, 0, () => { K.button(-DONE.w / 2, -DONE.h / 2, DONE.w, DONE.h, ready ? '#3FC463' : '#9B8FC4', ready ? '#23893F' : '#6E63A0', pr, 36); text('完成', 0, 4 + 10 * pr, 60, { col: '#fff', out: ready ? '#23893F' : '#6E63A0', ow: 12 }); });
    // 四排選項
    fill(rr(12, 602, 776, 386, 30), 'rgba(58,40,100,.55)');
    ROW.forEach((r, i) => r.forEach(([v, , name], j) => {
      const x = BX(j), y = BY(i), on = g.sel[i] === j, pr = g.press[i * 3 + j] ?? 0, yy = y + 10 * pr * 0.6, col = i === 2 ? v : on ? '#FFF0B8' : '#fff';
      K.button(x, y, BW, BH, col, i === 2 ? '#7A6A9A' : on ? '#D9A400' : '#B9AFD0', pr * 0.6, 22);
      if (i === 0) { hat(v, x + 62, yy + 64, 0.55); text(name, x + 162, yy + 42, 34); }
      else if (i === 1) { const im = K.img('stickercat_' + v); if (im) { const s = 72 / (im.height * 0.62); K.c.drawImage(im, 0, 0, im.width, im.height * 0.62, x + 62 - (im.width * s) / 2, yy + 3, im.width * s, 72); } text(name, x + 168, yy + 42, 34); }
      else if (i === 2) text(name, x + BW / 2, yy + 42, 36);
      else text(name, x + BW / 2, yy + 42, 46, { col: '#FF5A4F', out: INK, ow: 8 });
      if (on) { line(rr(x - 1, yy - 1, BW + 2, BH + 2, 23), '#FF8A1F', 7); fill(el(x + BW - 18, y + 8, 17), '#33A03C'); line(S(`M${x + BW - 26} ${y + 8} l6 7 l11 -13`), '#fff', 5); }
      if (g.keyed && g.cur[0] === i && g.cur[1] === j) line(rr(x - 7, y - 7, BW + 14, BH + 24, 27), BLUE, 6);
    }));
  },
  doodle(g, t, p) {
    [[100, 196, -0.18, [0, 0, 0, 0]], [704, 190, 0.18, [1, 1, 1, -1]]].forEach(([x, y, r, sel], i) => { const q = back(cl((t - 0.2 - i * 0.2) / 0.35)); if (q > 0) sticker(x, y + 7 * sin(t, 0.5, i * 0.4), 0.5 * q, sel, t, r); });
    hat('party', p.x + 90 * p.s, p.y - 186 * p.s, 0.85 * back(cl((t - 0.55) / 0.3)));
    spr('stickercat_thumb', 706, p.y + 30, 215, { rot: 0.04 * sin(t, 0.6) }); spr('girl_point', 88, p.y + 30, 200);
    const q = back(cl((t - 0.8) / 0.3)); if (q > 0) at(400, p.y - 6, q, -0.05, () => K.pill('做一張派對貼圖！', 0, 0, 36, { bg: GOLD }));
  },
  // 看著顧客的要求一項一項點
  bot(g, api) {
    if (g.phase !== 'make' || g.clock < 0.3 || (g.think -= 1 / 60) > 0) return; g.think = 0.55;
    const i = g.need.find((q) => g.sel[q] !== g.want[q]);
    if (i != null) api.tap(BX(g.want[i]) + BW / 2, BY(i) + BH / 2); else api.tap(DONE.x + DONE.w / 2, DONE.y + DONE.h / 2);
  },
};
function finale(g) {
  if (!g.last) { text('今天打烊了', 400, 480, 64, { col: INK, out: '#fff' }); spr('stickercat_worry', 400, 800, 240); return; }
  const k = back(cl(g.clock / 0.5));
  for (let i = 0; i < 12; i++) { const a = i * 0.524 + g.t * 0.3; fill(poly([[400, 520], [400 + Math.cos(a) * 900, 520 + Math.sin(a) * 900], [400 + Math.cos(a + 0.2) * 900, 520 + Math.sin(a + 0.2) * 900]]), 'rgba(255,255,255,.3)'); }
  K.pill('最後一張貼圖，完成！', 400, 170, 44, { bg: GOLD });
  sticker(400, 540 + 8 * sin(g.t, 0.6), 2 * k, g.last, g.t, 0.05 * sin(g.t, 0.4));
  [[110, 300], [690, 330], [130, 800], [670, 790]].forEach(([x, y], i) => star(x, y, 36 * back(cl((g.clock - 0.3 - i * 0.12) / 0.3)), GOLD, 0.2 * sin(g.t, 0.7, i * 0.3), '#fff'));
  text(`完成 ${g.made.length} 張訂單`, 400, 880, 48, { col: INK, out: '#fff' });
}
function next(g) {
  if (g.n + 1 >= PLAN.length) { g.phase = 'show'; g.clock = 0; if (g.last) g.sfx('win'); return; }
  g.n++; const [cnt, sec] = PLAN[g.n], first = g.n === 0;
  g.need = g.shuffle([0, 1, 2, 3]).slice(0, cnt).sort(); g.want = [0, 1, 2, 3].map(() => g.int(0, 2));
  Object.assign(g, { sel: [-1, -1, -1, -1], max: sec, left2: sec, phase: 'make', clock: 0, wasIn: first ? 1 : 0, no: 0, bump: 0 }); if (!first) g.sfx('slide');
}
function choose(g, i, j) { if (g.phase !== 'make') return; g.press[i * 3 + j] = 1; g.sel[i] = g.sel[i] === j && !g.need.includes(i) ? -1 : j; g.bump = 1; g.sfx('pop'); if (g.need.includes(i) && g.sel[i] === g.want[i]) { g.note(72 + 2 * g.need.filter((q) => g.sel[q] === g.want[q]).length, 0.18, 0.1); g.burst(BX(j) + BW / 2, BY(i) + 20, '#7BE08A', 7); } }
function submit(g) {
  if (g.phase !== 'make') return; g.press.done = 1;
  if (!g.need.every((i) => g.sel[i] === g.want[i])) { g.no = 1; g.left2 = Math.max(0.01, g.left2 - 2.5); g.sfx('bad'); g.shake(10); g.pop('還有條件不一樣', 400, 560, '#FF8A7A', 42); return; }
  const tip = Math.ceil(10 * cl(g.left2 / g.max)); g.phase = 'ok'; g.clock = 0; g.last = [...g.sel]; g.made.push(g.last); g.sfx('thud'); g.shake(9);
  g.add(10 + tip, 667, 630); g.pop(`小費 +${tip}`, 130, 210, GOLD, 40); g.burst(378, 460, '#FF8FBA', 16);
}
