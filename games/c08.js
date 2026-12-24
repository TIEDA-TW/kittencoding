// 鐵匠鋪：指針走到金色區就敲，賺金幣；金幣夠了按「強化」，鐵棒一路升級成金箍棒
import * as K from '../js/kit.js';
const { W, TAU, cl, lerp, out, back, sin, hit, fill, line, rr, el, text, spr, star, alpha, shade, poly, rg, lg, at } = K;
const BAR = { x: 80, y: 694, w: 640, h: 58 }, HALF = 62, PERF = 22;
const COST = [50, 100, 160, 230];
const WEAPON = [ // 名字、主色、暗面、亮面
  ['鐵棒', '#8C93A3', '#555B6C', '#C9CFDB'], ['銅箍棒', '#C7814A', '#8A4F27', '#F0B984'], ['銀紋棒', '#C3D2E6', '#7688A6', '#FFFFFF'],
  ['赤焰棒', '#E4573D', '#9C2A1C', '#FFA77A'], ['金箍棒', '#F9B826', '#B97A06', '#FFE58A']];
const HITB = { x: 40, y: 818, w: 430, h: 130 }, UPB = { x: 500, y: 818, w: 260, h: 130 };
const AX = 452, AY = 540; // 鐵砧上緣中心

const needle = (g) => { const q = g.phase % 1; return BAR.x + BAR.w * (q < 0.5 ? q * 2 : 2 - q * 2); };
const heat = (g) => 1 + Math.min(2, Math.floor(g.combo / 3)) * 0.5;

export default {
  id: 'c08', title: '鐵匠鋪', how: '指針走到金色區就敲！金幣夠了按強化，打造金箍棒。', learn: '「如果金幣夠，才能強化」：這就是程式裡的條件判斷。',
  bg: 'bg_ink', use: ['wukong_front', 'wukong_cheer', 'wukong_sad', 'wukong_staff'], time: 45, goals: [1, 3, 4], unit: ' 次強化',
  init(g) { Object.assign(g, { lv: 0, coin: 0, combo: 0, phase: 0.05, zone: 400, cool: 0, swing: 9, stun: 0, happy: 0, no: 0, up: 9, press: [0, 0], lastZone: false, sparks: 0, done: 0, tries: 0 }); },
  down(g, p) { if (hit(p, UPB.x, UPB.y, UPB.w, UPB.h + 14)) upgrade(g); else if (p.y > 100) strike(g); },
  key(g, k) { if (k === 'Space' || k === 'ArrowDown') strike(g); else if (k === 'Enter' || k === 'ArrowUp') upgrade(g); },
  update(g, dt) {
    g.press = g.press.map((v) => Math.max(0, v - dt * 5));
    g.cool = Math.max(0, g.cool - dt); g.swing += dt; g.up += dt; g.stun = Math.max(0, g.stun - dt); g.happy = Math.max(0, g.happy - dt); g.no = Math.max(0, g.no - dt); g.sparks = Math.max(0, g.sparks - dt);
    if (g.done) { g.done += dt; if (g.done > 1.6) g.end({ msg: '金箍棒打造完成！' }); return; }
    if (g.cool <= 0) g.phase += dt / (2.2 - g.lv * 0.26); // 敲下去的瞬間指針停住，看得出敲在哪
  },
  draw(g) {
    K.cover('bg_ink', 0.5, 0.5);
    fill(rr(0, 0, W, 1000), 'rgba(255,248,232,.28)');
    const h = heat(g);
    forge(g, h); bellows(g, h);
    // 上方牌子：目前的武器與五段進度
    fill(rr(150, 100, 500, 104, 30), 'rgba(30,34,62,.88)'); text(WEAPON[g.lv][0], 400, 134, 46, { col: WEAPON[g.lv][3] });
    for (let i = 0; i < 5; i++) { const x = 260 + i * 70; if (i < 4) line(poly([[x + 16, 178], [x + 54, 178]]), i < g.lv ? '#FFC83D' : '#59607F', 6); fill(el(x, 178, 14), i <= g.lv ? WEAPON[i][1] : '#59607F'); line(el(x, 178, 14), i === g.lv ? '#fff' : 'rgba(255,255,255,.3)', 3); }
    // 金幣
    fill(rr(24, 222, 210, 66, 33), 'rgba(30,34,62,.88)'); coinIcon(62, 255, 24); text(String(g.coin), 214, 257, 40, { col: '#FFE27A', align: 'right', max: 120 });
    // 悟空、鐵砧、棒子、鐵鎚
    const bounce = 4 * sin(g.t, 0.9);
    shade(150, 640, 200);
    const pose = g.done || g.happy > 0 ? 'wukong_cheer' : g.no > 0 || g.stun > 0 ? 'wukong_sad' : 'wukong_front';
    const sq = g.swing < 0.3 ? 0.06 * Math.sin((g.swing / 0.3) * Math.PI) : 0;
    spr(pose, 140 + (g.no > 0 ? 8 * sin(g.t, 6) : 0), 644 + bounce * 0.4, 330, { sy: 1 - sq, sx: 1 + sq });
    anvil();
    if (!g.done) staff(g.lv, AX, AY - 17, 340, g.t, cl(g.combo / 6));
    if (!g.done) hammer(g);
    if (g.done) { const q = back(cl(g.done / 0.5)); alpha(0.5, () => fill(el(400, 420, 300 * q), rg(400, 420, 300, '#FFF2A8', 'rgba(255,220,90,0)'))); for (let i = 0; i < 8; i++) star(400 + Math.cos(i * 0.785 + g.done * 2) * 230 * q, 420 + Math.sin(i * 0.785 + g.done * 2) * 170 * q, 26, K.GOLD, g.done * 3, '#fff'); at(400, 420, q, -0.5 + 0.1 * sin(g.done, 2), () => staff(4, 0, 0, 420, g.done, 1)); }
    if (g.sparks > 0) { const q = 1 - g.sparks / 0.3; for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.05 + 0.9 * K.hash(i + g.tries * 13)), r = 30 + 150 * q * (0.5 + K.hash(i * 3 + g.tries)); line(poly([[HX + Math.cos(a) * r * 0.65, AY - 36 + Math.sin(a) * r * 0.65], [HX + Math.cos(a) * r, AY - 36 + Math.sin(a) * r]]), i % 2 ? '#FFB02E' : '#FF6A2A', 7 * (1 - q) + 2); } }
    if (g.stun > 0) text('敲歪了', 300, 420, 50, { col: '#fff', out: K.INK });
    bar(g);
    // 按鈕
    K.button(HITB.x, HITB.y, HITB.w, HITB.h, g.stun > 0 ? '#9AA0B4' : '#F0643C', g.stun > 0 ? '#6B7086' : '#B33F1E', g.press[0]); text('敲！', HITB.x + HITB.w / 2, HITB.y + 66 + 10 * g.press[0], 72, { col: '#fff', out: '#8E2F14', ow: 14 });
    const max = g.lv >= 4, can = !max && g.coin >= COST[g.lv], dx = g.no > 0 ? 12 * sin(g.no, 7) : 0, pulse = can ? 4 * sin(g.t, 2.4) : 0;
    at(dx, -Math.abs(pulse), 1, 0, () => { K.button(UPB.x, UPB.y, UPB.w, UPB.h, can ? '#FFC83D' : '#C7CBD8', can ? '#C08A0C' : '#8D93A8', g.press[1]); if (can) line(rr(UPB.x - 6, UPB.y - 6, UPB.w + 12, UPB.h + 24, 32), '#fff', 6);
      const y = UPB.y + 10 * g.press[1]; text('強化', UPB.x + 130, y + 45, 50, { col: can ? '#5A3A00' : '#4B5068' }); if (!max) { coinIcon(UPB.x + 84, y + 97, 18); text(String(COST[g.lv]), UPB.x + 114, y + 99, 38, { col: can ? '#5A3A00' : '#4B5068', align: 'left' }); } else text('滿級', UPB.x + 130, y + 97, 38); });
  },
  // 開場塗鴉：悟空拿鐵鎚敲標誌上的星星，敲出火花
  doodle(g, t, p) {
    const sx = p.x + 178.5 * p.s, sy = p.y - 235 * p.s;
    at(408, 556, 1, -0.06, () => staff(4, 0, 0, 500, t, 0.8));
    const q = (t * 0.9) % 1, ang = q < 0.7 ? lerp(0.5, -0.5, out(q / 0.7)) : lerp(-0.5, 0.62, ((q - 0.7) / 0.3) ** 2);
    spr('wukong_front', 112, 596, 250);
    at(sx - 150, sy + 92, 1, ang - 0.55, () => hammerShape(170));
    if (q < 0.25) for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 45 + 260 * q; star(sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.8, 15 * (1 - q * 3), i % 2 ? '#FF7A3D' : K.GOLD, t * 4, '#fff'); }
  },
  bot(g, api) {
    if (g.done) return;
    if (g.lv < 4 && g.coin >= COST[g.lv]) return api.tap(UPB.x + 130, UPB.y + 60);
    if (g.cool > 0 || g.stun > 0) return;
    const aim = g.zone + (K.hash(g.tries + 5) - 0.5) * 105, x = needle(g); // 像人一樣，偶爾抓不準
    if (Math.abs(x - aim) < 11) api.tap(HITB.x + 200, HITB.y + 60);
  },
};
const HX = 392; // 鎚頭落點

function strike(g) {
  if (g.cool > 0 || g.stun > 0 || g.done) return;
  const d = Math.abs(needle(g) - g.zone); g.press[0] = 1; g.swing = 0; g.tries++;
  if (d <= HALF) {
    const perfect = d <= PERF; g.combo++; const n = Math.round((perfect ? 15 : 10) * heat(g));
    g.coin += n; g.cool = 0.45; g.sparks = 0.3; g.happy = perfect ? 0.45 : 0; g.sfx('hit'); g.note(72 + Math.min(12, g.combo)); g.shake(perfect ? 16 : 8);
    g.pop((perfect ? '正中！+' : '+') + n, 400, 450, perfect ? '#FFD45C' : '#fff', perfect ? 58 : 50); g.burst(HX, AY - 40, '#FFB02E', perfect ? 14 : 7);
    if (g.combo === 3 || g.combo === 6) { g.sfx('power'); g.burst(640, 280, '#FF9A4A', 14); }
    g.zone = Math.round(g.range(BAR.x + 110, BAR.x + BAR.w - 110));
  } else { g.combo = 0; g.cool = 0.45; g.stun = 0.75; g.coin = Math.max(0, g.coin - 3); g.sfx('thud'); g.shake(6); }
}
function upgrade(g) {
  if (g.lv >= 4 || g.done) return;
  g.press[1] = 1;
  if (g.coin < COST[g.lv]) { if (g.no <= 0) { g.no = 0.7; g.sfx('bad'); g.pop(`還差 ${COST[g.lv] - g.coin} 金幣`, 600, 790, '#FF8A7A', 40); } return; }
  g.coin -= COST[g.lv]; g.lv++; g.score = g.lv; g.up = 0; g.happy = 1; g.sfx('power'); g.sfx('star'); g.shake(14);
  g.pop(`升級：${WEAPON[g.lv][0]}！`, 400, 380, '#FFD45C', 62); g.burst(AX - 120, AY - 30); g.burst(AX + 120, AY - 30); g.burst(AX, AY - 60, '#fff', 14);
  if (g.lv === 4) { g.done = 0.001; g.sfx('win'); }
}
// ── 畫道具
function coinIcon(x, y, r) { fill(el(x, y + 3, r), '#A66B00'); fill(el(x, y, r), '#FFC83D'); line(el(x, y, r * 0.66), '#E09A10', r * 0.16); star(x, y, r * 0.46, '#FFF3B8'); }
function staff(lv, x, y, len, t, glow) {
  const [, m, d, l] = WEAPON[lv], h = 30 + lv * 3, x0 = x - len / 2;
  if (glow > 0) alpha(glow * (0.55 + 0.2 * sin(t, 2)), () => fill(el(x, y, len * 0.62, h * 1.7), rg(x, y, len * 0.62, lv === 4 ? '#FFF0A0' : '#FF9A3D', 'rgba(255,120,40,0)')));
  const p = rr(x0, y - h / 2, len, h, h / 2); fill(p, m); fill(rr(x0 + 8, y + h * 0.12, len - 16, h * 0.3, h * 0.15), d); fill(rr(x0 + 14, y - h * 0.34, len - 28, h * 0.18, h * 0.09), l); line(p, K.INK, 5);
  if (lv >= 1) for (const q of [x0 + 34, x0 + len - 66]) { const b = rr(q, y - h / 2 - 7, 32, h + 14, 8); fill(b, lv === 4 ? '#E04A32' : lv === 1 ? '#E9A568' : lv === 2 ? '#EDF4FF' : '#FFC24A'); line(b, K.INK, 5); line(poly([[q + 9, y - h / 2 - 3], [q + 9, y + h / 2 + 3]]), 'rgba(255,255,255,.7)', 4); }
  if (lv === 2) for (let i = 0; i < 4; i++) star(x - 75 + i * 50, y, 11, '#5C9BE8');
  if (lv === 3) for (let i = 0; i < 6; i++) { const q = x - 100 + i * 40, f = 16 + 9 * sin(t, 2.4, i * 0.31); fill(poly([[q - 10, y - h / 2 - 3], [q + 2, y - h / 2 - 3 - f], [q + 11, y - h / 2 - 3]]), '#FF9A2E'); }
  if (lv === 4) { text('如意金箍棒', x, y + 1, 32, { col: '#8A3B00' }); for (let i = 0; i < 4; i++) star(x - 150 + i * 100, y - 36 - 8 * sin(t, 1.3, i * 0.25), 10 + 3 * sin(t, 2, i * 0.4), '#FFF6BF'); }
}
function anvil() {
  shade(AX, 668, 380, 0.3);
  const stump = rr(AX - 110, 610, 220, 62, 14); fill(stump, '#A8703F'); fill(rr(AX + 40, 610, 70, 62, 12), '#85532B'); line(stump, K.INK, 5); line(poly([[AX - 100, 630], [AX + 100, 630]]), '#6E4222', 8);
  const body = poly([[AX - 190, AY], [AX + 165, AY], [AX + 230, AY + 8], [AX + 165, AY + 34], [AX + 96, AY + 38], [AX + 78, AY + 62], [AX + 108, AY + 78], [AX - 108, AY + 78], [AX - 78, AY + 62], [AX - 96, AY + 38], [AX - 190, AY + 34]]);
  fill(body, lg(AY, AY + 78, '#6E7791', '#3D4460')); fill(rr(AX - 184, AY + 4, 344, 9, 4), '#A9B3CC'); line(body, K.INK, 6);
  fill(rr(AX - 46, AY + 8, 92, 68, 14), '#FFE9B0'); line(rr(AX - 46, AY + 8, 92, 68, 14), K.INK, 4); K.logoA(AX, AY + 70, 0.31, '#8A4310'); // 鐵砧烙印 A
}
function hammerShape(len) { // 握柄在原點，鎚頭往右
  const h = rr(-18, -12, len, 24, 12); fill(h, '#B4793F'); fill(rr(-12, 2, len - 16, 7, 3), '#85532B'); line(h, K.INK, 5);
  const m = rr(len - 36, -54, 74, 108, 14); fill(m, '#7B849C'); fill(rr(len + 8, -50, 26, 100, 10), '#4C5370'); fill(rr(len - 28, -46, 14, 92, 7), '#B9C2D8'); line(m, K.INK, 6);
}
function hammer(g) {
  const q = g.swing; let a; // 敲下→停一下→舉回
  if (q < 0.07) a = lerp(-1.25, 0.14, q / 0.07); else if (q < 0.18) a = 0.14; else if (q < 0.45) a = lerp(0.14, -1.25, out((q - 0.18) / 0.27)); else a = -1.25 + 0.05 * sin(g.t, 1);
  at(232, 476, 1, a, () => hammerShape(165));
  fill(el(232, 476, 19), '#FFD2A8'); line(el(232, 476, 19), K.INK, 4);
}
function forge(g, h) { // 爐火與火候星
  const x = 640, y = 352, f = (h - 1);
  alpha(0.55 + 0.3 * f, () => fill(el(x, y, 120 + 40 * f), rg(x, y, 160, '#FF9A3D', 'rgba(255,140,40,0)')));
  for (let i = 0; i < 5; i++) { const q = x - 56 + i * 28, hh = (46 + 40 * f) * (0.75 + 0.25 * sin(g.t, 2.1, i * 0.37)); fill(poly([[q - 22, y + 46], [q - 6, y + 46 - hh * 0.6], [q + 2, y + 46 - hh], [q + 12, y + 46 - hh * 0.5], [q + 22, y + 46]]), i % 2 ? '#FFB02E' : '#FF6A2A'); }
  const pot = rr(x - 88, y + 40, 176, 56, 16); fill(pot, '#7A6E72'); fill(rr(x - 88, y + 74, 176, 22, 10), '#55494F'); line(pot, K.INK, 5);
  star(x, y - 74, 24 + 18 * f, f >= 1 ? '#FFF2A0' : f > 0 ? K.GOLD : '#C9A56A', g.t * (0.5 + 3 * f), '#fff');
  text(f > 0 ? `火候 ×${h}` : '火候', x, 224, 32, { col: K.INK, out: '#fff', ow: 8 });
}
function bellows(g, h) { // 標誌貓拉風箱
  const q = 0.5 + 0.5 * sin(g.t, h * 0.9), x = 606, y = 520;
  const w = 60 + 42 * q, p = poly([[x - 14, y - 46], [x - 14, y + 6], [x + w, y + 28], [x + w, y - 68]]); fill(p, '#B4613A'); for (let i = 1; i < 4; i++) line(poly([[x - 14 + (w + 14) * i / 4, y - 47 - 5 * i], [x - 14 + (w + 14) * i / 4, y + 6 + 5 * i]]), '#7D3B1F', 5); line(p, K.INK, 5);
  fill(rr(x - 44, y - 30, 36, 18, 8), '#55494F'); fill(rr(x + w - 4, y - 74, 16, 108, 8), '#8A5A32');
  K.logoCat(x + w + 36, 640, 0.66, K.BLUE, { rim: '#fff', rw: 8, rot: -0.04 * q });
}
function bar(g) {
  const { x, y, w, h } = BAR, z = g.zone;
  fill(rr(x - 16, y - 16, w + 32, h + 32, 30), 'rgba(30,34,62,.9)');
  fill(rr(x, y, w, h, 16), '#59607F');
  fill(rr(z - HALF, y, HALF * 2, h, 12), '#FFB52E'); fill(rr(z - PERF, y, PERF * 2, h, 8), '#FFF09A'); star(z, y + h / 2, 16, '#E07A10');
  const n = needle(g); fill(rr(n - 7, y - 24, 14, h + 48, 7), '#fff'); line(rr(n - 7, y - 24, 14, h + 48, 7), K.INK, 4); fill(poly([[n - 17, y - 34], [n + 17, y - 34], [n, y - 12]]), '#FF6A3D');
}
