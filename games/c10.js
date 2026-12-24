// 小Q停看聽：小Q往積木門走，撞到前按「停」，停得越近分數越高；靠距離感測器的燈和嗶聲判斷
import * as K from '../js/kit.js';
const { W, cl, lerp, io, out, back, sin, fill, line, rr, el, text, spr, star, alpha, shade, poly, lg, rg, at } = K;
const FLOOR = 690, DOOR = 575, PX = 2.75, H = 250, FRONT = 66; // 地板、門面位置、每公分像素、小Q身高、身體前緣
const BTN = { x: 150, y: 830, w: 500, h: 122 };
// 十回合：速度（公分/秒）、起點距離、門前後移動幅度、是否關燈、提示
const R = [
  [42, 115, 0, 0, '快撞到門之前按「停」'], [52, 128, 0, 0, '停得越近，分數越高'], [68, 140, 0, 0, '這次走快一點'], [52, 120, 14, 0, '積木門會前後移動！'],
  [46, 130, 0, 1, '燈關掉了！看燈號、聽嗶聲'], [84, 150, 0, 0, '快步走！'], [62, 130, 20, 0, '又快又會動'], [62, 140, 0, 1, '關燈快走，聽仔細'], [92, 155, 10, 0, '衝刺中！'], [66, 140, 14, 1, '最後一關：關燈、門會動']];

const lit = (d) => cl(10 - Math.floor(d / 10), 0, 10); // 亮幾格：10 公分一格，全亮就是剛剛好
const doorAt = (g) => g.D + g.amp * Math.sin(g.clock * 2.1);
const dNow = (g) => doorAt(g) - g.pos;
const frontX = (g) => DOOR - g.shownD * PX;

function round(g) {
  const [v, D, amp, dark, tip] = R[g.n];
  Object.assign(g, { phase: 'ready', clock: 0, v: v * g.range(0.94, 1.06), D: D + g.int(-6, 6), amp, dark, tip, pos: 0, beep: 0, pts: -1, stopT: 0 });
  g.shownD = dNow(g);
}
function stop(g) {
  if (g.phase !== 'walk') return;
  g.phase = 'brake'; g.press = 1; g.stopT = 0; g.sfx('click');
  g.stopD = Math.max(0.4, dNow(g) - g.v * 0.05); g.from = dNow(g);
}
function score(g) {
  const d = g.shownD, p = d <= 10 ? 3 : d <= 25 ? 2 : d <= 50 ? 1 : 0;
  g.phase = 'result'; g.clock2 = 0; g.pts = p;
  if (p) { g.add(p, frontX(g), 490); g.sfx(p === 3 ? 'power' : 'good'); if (p === 3) { g.burst(DOOR + 80, 520, '#FFD45C', 20); g.note(84); g.note(91); } } else g.sfx('bad');
  g.log.push(p);
}
function crash(g) { g.phase = 'result'; g.clock2 = 0; g.pts = -1; g.shownD = 0; g.sfx('thud'); g.sfx('bad'); g.shake(20); g.burst(DOOR, 540, '#fff', 14); g.log.push(0); }

export default {
  id: 'c10', title: '小Q停看聽', how: '小Q往前走，撞到門之前按「停」！停得越近分數越高。', learn: '「如果前面有東西，就停下來」：感測器讓機器人自己知道要停。',
  bg: 'bg_toyroom', use: ['xiaoq_walk', 'xiaoq_right', 'xiaoq_stop', 'xiaoq_cheer', 'xiaoq_front'], time: 0, goals: [9, 16, 22],
  init(g) { Object.assign(g, { n: 0, log: [], press: 0, clock2: 0 }); round(g); },
  down(g, p) { if (p.y > 100) stop(g); },
  key(g, k) { if (k === 'Space' || k === 'Enter' || k === 'ArrowDown') stop(g); },
  update(g, dt) {
    g.press = Math.max(0, g.press - dt * 4);
    if (g.phase === 'ready') { g.clock2 += dt; if (g.clock2 > (g.n === 0 ? 0.35 : 0.75) + (g.dark ? 0.5 : 0)) { g.phase = 'walk'; g.clock = 0; g.sfx('pop'); } g.shownD = dNow(g); return; }
    if (g.phase === 'walk') {
      g.clock += dt; g.pos += g.v * dt; g.shownD = dNow(g);
      if (g.shownD <= 0) return crash(g);
      g.beep -= dt; if (g.shownD < 110 && g.beep <= 0) { g.beep = lerp(0.07, 0.5, cl(g.shownD / 110)); g.note(g.shownD < 10 ? 93 : 84, 0.06, 0.1); }
    } else if (g.phase === 'brake') { g.stopT += dt; g.shownD = lerp(g.from, g.stopD, out(g.stopT / 0.16)); if (g.stopT >= 0.16) score(g); }
    else { g.clock2 += dt; if (g.clock2 > 1.45) { g.n++; if (g.n >= R.length) { g.n = R.length - 1; const p = g.log.filter((q) => q === 3).length; g.end({ msg: p >= 5 ? `剛剛好 ${p} 次，好眼力！` : undefined }); } else { g.clock2 = 0; round(g); } } }
  },
  draw(g) {
    K.cover('bg_toyroom', 0.5, 0.5);
    fill(rr(0, 0, W, 1000), 'rgba(255,255,255,.14)');
    const res = g.phase === 'result', open = res && g.pts === 3 ? back(cl(g.clock2 / 0.4)) : res && g.pts > 0 ? 0.0 : 0;
    // 地上的分數區
    const sway = g.amp ? (doorAt(g) - g.D) * PX : 0, door = DOOR + sway * 0.45, x0 = door - g.shownD * PX;
    [[50, '#8FD0FF', '1分'], [25, '#8EE08A', '2分'], [10, '#FFD45C', '3分']].forEach(([d, col, s]) => { fill(rr(door - d * PX, FLOOR + 4, d * PX, 40, 8), col); line(rr(door - d * PX, FLOOR + 4, d * PX, 40, 8), '#fff', 3); });
    [[37, '1'], [17.5, '2'], [5, '3']].forEach(([d, s]) => text(s, door - d * PX, FLOOR + 25, 30, { col: K.INK }));
    gate(g, door, open, res && g.pts === -1 ? Math.sin(g.clock2 * 40) * 8 * cl(1 - g.clock2 * 2) : 0);
    // 小Q
    let pose = 'xiaoq_right', flip = false, rot = 0, y = FLOOR, x = x0 - FRONT;
    if (g.phase === 'walk') { const step = Math.floor(g.pos / 9) % 2; pose = step ? 'xiaoq_walk' : 'xiaoq_right'; flip = !!step; y -= Math.abs(Math.sin((g.pos / 9) * Math.PI)) * 14; rot = 0.03 * Math.sin((g.pos / 18) * Math.PI); }
    else if (g.phase === 'brake') { pose = 'xiaoq_stop'; rot = -0.08; }
    else if (res) { if (g.pts === 3) { pose = 'xiaoq_cheer'; y -= Math.abs(sin(g.clock2, 1.5)) * 50; } else if (g.pts === -1) { pose = 'xiaoq_stop'; x += 14 * Math.sin(g.clock2 * 30) * cl(1 - g.clock2); x -= 30 * out(g.clock2 * 3); } else pose = 'xiaoq_stop'; }
    else y -= 3 * Math.abs(sin(g.t, 1.2));
    shade(x, FLOOR, 160);
    const sq = g.phase === 'brake' ? 0.07 : 0; spr(pose, x, y, H, { flip, rot, sx: 1 + sq, sy: 1 - sq });
    // 感測器波紋
    if (g.phase === 'walk' && g.shownD < 110) for (let i = 0; i < 3; i++) { const q = (g.t * (1.5 + lit(g.shownD) * 0.25) + i / 3) % 1, p = new Path2D(); p.arc(x + 45, FLOOR - 105, 18 + q * 70, -0.6, 0.6); alpha(1 - q, () => line(p, lit(g.shownD) >= 8 ? '#FF5A55' : '#1FA8E8', 8)); }
    // 關燈
    if (g.dark && (g.phase === 'walk' || g.phase === 'brake' || g.phase === 'ready')) { const a = g.phase === 'ready' ? cl((g.clock2 - 0.5) / 0.4) : cl(1 - (g.clock * 2 - 0.5)) * 0 + 1; alpha(a, () => { fill(rr(0, 284, W, 488), 'rgba(8,10,34,.97)'); for (let i = 0; i < 18; i++) star(40 + K.hash(i) * 720, 310 + K.hash(i + 50) * 440, 4 + 5 * K.hash(i + 9), 'rgba(255,240,170,.5)'); text('燈關掉了', 400, 470, 64, { col: '#fff' }); text('看上面的燈號、聽嗶聲', 400, 545, 36, { col: '#BFD0FF' }); const on = g.shownD < 110 && g.phase !== 'ready'; fill(el(400, 660, 26 + 8 * lit(g.shownD)), on ? rg(400, 660, 110, `rgba(255,90,85,${0.25 + 0.5 * Math.abs(sin(g.t, 1 + lit(g.shownD)))})`, 'rgba(255,90,85,0)') : 'rgba(0,0,0,0)'); }); }
    sensor(g);
    // 結果
    if (res) { const k = back(cl(g.clock2 / 0.25)), s = g.pts === 3 ? '剛剛好！開門' : g.pts === 2 ? '很接近！' : g.pts === 1 ? '還差一點' : g.pts === 0 ? '太早停了' : '嗶嗶！撞到了'; at(400, 335, k, 0, () => { K.pill(s, 0, 0, 52, { bg: g.pts > 0 ? '#FFD45C' : '#fff' }); }); if (g.pts >= 0) K.pill(`距離 ${Math.round(g.shownD)} 公分`, 400, 415, 34, { bg: 'rgba(255,255,255,.92)' }); }
    else if (g.phase === 'ready' || (g.phase === 'walk' && g.clock < 1.1 && !g.dark)) K.pill(g.tip, 400, 335, 36, { bg: '#fff' });
    // 回合點點與按鈕
    for (let i = 0; i < R.length; i++) { const v = g.log[i]; fill(el(220 + i * 40, 792, 14), v == null ? (i === g.n ? '#fff' : 'rgba(30,42,68,.35)') : v === 3 ? '#FFB400' : v > 0 ? '#3EB85A' : '#E86A5C'); line(el(220 + i * 40, 792, 14), '#fff', 3); }
    K.button(BTN.x, BTN.y, BTN.w, BTN.h, '#FF5A4E', '#B8302A', g.press, 50); text('停！', 400, BTN.y + 62 + 10 * g.press, 76, { col: '#fff', out: '#9C221E', ow: 14 });
  },
  // 開場塗鴉：小Q舉手喊停，感測器對著標誌的 A 發出波紋
  doodle(g, t, p) {
    for (let i = 0; i < 3; i++) { const q = (t * 0.8 + i / 3) % 1, a = new Path2D(); a.arc(176, p.y - 105, 14 + q * 90, -0.65, 0.65); alpha(1 - q, () => { line(a, '#fff', 15); line(a, '#FF5A55', 8); }); }
    spr('xiaoq_stop', 118, 600 + 4 * sin(t, 0.8), 235);
    [[690, 596, '#FF7A6E'], [690, 530, '#FFD45C'], [690, 464, '#6FC4FF']].forEach(([x, y, col], i) => block(x - 34 + 3 * sin(t, 0.6, i * 0.3), y - 62, 68, 62, col));
  },
  bot(g, api) {
    if (g.phase !== 'walk') return;
    const want = 6 + (K.hash(g.n + 3) - 0.5) * 9; // 像人一樣，有時早一點有時晚一點
    if (g.dark ? lit(dNow(g) - g.v * 0.05) >= 9 : dNow(g) <= want + g.v * 0.05) api.tap(400, BTN.y + 60); // 關燈時只能看燈號格
  },
};

function block(x, y, w, h, col) { const p = rr(x, y, w, h, 10); fill(p, col); fill(rr(x + 5, y + 5, w - 10, h * 0.22, 6), 'rgba(255,255,255,.45)'); fill(rr(x + 5, y + h * 0.74, w - 10, h * 0.2, 6), 'rgba(0,0,0,.16)'); line(p, K.INK, 4); }
function gate(g, x, open, wob) {
  at(x + wob, 0, 1, 0, () => {
    // 門後：貓舉著星星
    fill(rr(10, 428, 154, 262, 8), lg(428, 690, '#FFF3C4', '#FFD98A'));
    K.logoCat(98, 690, 0.95, K.BLUE);
    if (open > 0) star(98 - 68, 690 - 205 - 40 * open, 20 + 18 * open, K.GOLD, g.t * 2, '#fff');
    K.c.save(); K.c.clip(rr(0, 424, 172, 270)); const up = -262 * open;
    block(0, 428 + up, 172, 262, '#FFCB3D'); fill(rr(18, 452 + up, 136, 196, 16), '#FFF1C2'); line(rr(18, 452 + up, 136, 196, 16), '#D99A10', 5); K.logoA(86, 615 + up, 0.53, K.BLUE); fill(el(24, 668 + up, 9), '#8A5A10');
    K.c.restore();
    block(0, 372, 58, 54, '#FF7A6E'); block(58, 372, 58, 54, '#6FC4FF'); block(116, 372, 58, 54, '#8EDB6A');
    fill(poly([[0, 372], [87, 310], [174, 372]]), '#A98BFF'); line(poly([[0, 372], [87, 310], [174, 372]]), K.INK, 4);
    for (let i = 0; i < 4; i++) block(172, 372 + i * 80, 40, 79, ['#6FC4FF', '#FF7A6E', '#8EDB6A', '#A98BFF'][i]);
  });
}
function sensor(g) {
  const on = g.phase === 'ready' ? 0 : g.shownD < 100 ? lit(g.shownD) : 0;
  fill(rr(40, 108, 720, 164, 30), 'rgba(24,30,66,.93)');
  text(`第 ${g.n + 1} 回合`, 70, 144, 34, { col: '#FFE27A', align: 'left' });
  text('距離感測器', 730, 144, 30, { col: '#BFD0FF', align: 'right' });
  text(g.phase === 'ready' || (g.dark && g.phase !== 'result') ? '？公分' : `${Math.max(0, Math.round(g.shownD))} 公分`, 400, 144, 40, { col: '#fff' });
  for (let i = 0; i < 10; i++) { const x = 68 + i * 67, q = i < on, col = i < 5 ? '#4FE06A' : i < 8 ? '#FFD23F' : '#FF5A55'; const p = rr(x, 180, 57, 70, 14); fill(p, q ? col : '#3A4272'); if (q) { fill(rr(x + 8, 187, 41, 16, 8), 'rgba(255,255,255,.55)'); line(p, '#fff', 4); } }
}
