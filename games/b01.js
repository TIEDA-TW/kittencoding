// 四座島翻翻牌：翻到同一個角色，就送他回自己的島
import * as K from '../js/kit.js';
import { octo } from '../js/octo.js';
const { cl, lerp, out, back, sin, hit, fill, line, rr, el, S, at, alpha, lg, text, spr, star, shade, INK, GOLD } = K;
// 島與夥伴的對應照品牌影片（src/films/B01.js）
const ISLE = [['遊戲開發', 'bg_arena', '#FF6B5E', ['bluecat_cheer', 'tabby_cheer']], ['程式設計', 'bg_moon', '#2F86D8', ['astrocat_cheer', 'vrcat_cheer']], ['生成式AI', 'bg_studio', '#8A55D6', ['octo', 'stickercat_thumb']], ['程式啟蒙', 'bg_toyroom', '#23955A', ['xiaoq_cheer', 'whitecat_cheer']]];
const PALS = ISLE.flatMap((q) => q[3]), homeOf = (n) => ISLE.findIndex((q) => q[3].includes(n)), CAT = 'logocat';
const IX = (i) => 109 + i * 194, GY = 312;

// 夥伴：腳底中心 (x,y)、身高 h
function pal(n, x, y, h, t, o = {}) {
  if (n === 'octo') { const s = h / 430; at(x, y - 226 * s, s, 0, () => octo(t, { blink: o.happy ? 1 : 0, up: o.happy ? 0.35 : 0 })); }
  else spr(n, x, y, h, o);
}
function island(i, t, glow = 0) {
  const [name, bg, col] = ISLE[i], x = IX(i), y = GY + 5 * sin(t, 0.35, i * 0.27);
  at(x, y, 1 + 0.07 * glow, 0, () => {
    const rock = S('M-86 4 Q-64 52 -18 56 L0 74 L20 52 Q66 48 86 4Z'); line(rock, INK, 7); fill(rock, '#9B6B4A'); fill(S('M0 8 L20 52 Q66 48 86 4Z'), 'rgba(50,20,40,.28)');
    const dome = S('M-86 2 C-90 -200 90 -200 86 2Z'), im = K.img(bg); K.c.save(); K.c.clip(dome); if (im) { const s = 190 / im.width; K.c.drawImage(im, -95, -76 - im.height * s * 0.44, 190, im.height * s); } K.c.restore(); line(dome, '#fff', 6);
    fill(el(0, 4, 92, 20), '#3F9E52'); fill(el(0, 0, 90, 17), '#6FD56B'); line(el(0, 4, 92, 20), INK, 4);
    K.pill(name, 0, 100, 30, { bg: col, col: '#fff', w: 178 });
  });
}
function cardBack(w, h, t) {
  const p = rr(-w / 2, -h / 2, w, h, 20); fill(p, lg(-h / 2, h / 2, '#2E93DB', '#135C99')); line(rr(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 13), 'rgba(255,255,255,.55)', 3);
  const s = Math.min(w / 390, h / 300); K.logo(-162 * s, 112 * s, s, t, { a: '#fff', cat: '#fff' }); line(p, '#fff', 6);
}
function cardFace(k, w, h, t, done) {
  const p = rr(-w / 2, -h / 2, w, h, 20), col = k === CAT ? GOLD : ISLE[homeOf(k)][2];
  fill(p, '#FFFDF6'); K.c.save(); K.c.clip(p); alpha(0.2, () => fill(el(0, 4, w * 0.44, h * 0.42), col)); fill(rr(-w / 2, h / 2 - 13, w, 13), col); K.c.restore();
  if (k === CAT) { K.logoCat(-6, h / 2 - 18, (h - 34) / 209, K.BLUE); star(w * 0.3, -h * 0.2, 17 + 3 * sin(t, 1.4), GOLD, 0.2 * sin(t, 0.6), '#fff'); }
  else pal(k, 0, h / 2 - 16, h - 28, t, { happy: done });
  line(p, col, 7);
}

export default {
  id: 'b01', title: '四座島翻翻牌', how: '翻出兩張一樣的夥伴，送他回自己的島！翻到標誌貓可以偷看。', learn: '「如果兩張一樣就配對，不一樣就蓋回去」：這是條件判斷；記住看過的牌，就像變數。',
  bg: 'bg_stars', use: [...PALS.filter((n) => n !== 'octo'), 'bg_arena', 'bg_moon', 'bg_studio', 'bg_toyroom'], time: 60, goals: [4, 8, 13], unit: ' 對',
  init(g) { Object.assign(g, { round: 0, home: {}, glow: [0, 0, 0, 0], fly: [], cur: 0, keyed: false, mem: {}, think: 0.6 }); deal(g); },
  down(g, p) { g.keyed = false; const i = g.cards.findIndex((c) => hit(p, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h)); if (i >= 0) flip(g, i); },
  key(g, k) {
    const n = g.cards.length, mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4, KeyA: -1, KeyD: 1, KeyW: -4, KeyS: 4 }[k];
    if (mv) { g.cur = g.keyed ? (g.cur + mv + n) % n : g.cur; g.keyed = true; g.sfx('click'); } else if (k === 'Space' || k === 'Enter') { g.keyed = true; flip(g, g.cur); }
  },
  update(g, dt) {
    g.glow = g.glow.map((v) => Math.max(0, v - dt * 2.5)); g.peek = Math.max(0, g.peek - dt); g.preview = Math.max(0, g.preview - dt); g.age += dt;
    for (const c of g.cards) { const to = c.open || c.done || g.peek > 0 || g.preview > 0 ? 1 : 0; c.f += cl(to - c.f, -dt * 6, dt * 6); c.pop = Math.max(0, c.pop - dt * 3); c.no = Math.max(0, c.no - dt * 2); }
    if (g.wait > 0 && (g.wait -= dt) <= 0) close(g);
    for (const f of g.fly) { f.t += dt; if (f.t >= 0.7) land(g, f); } g.fly = g.fly.filter((f) => f.t < 0.7);
    if (g.cards.every((c) => c.done) && !g.fly.length) { g.over += dt; if (g.over > 0.9) { if (g.round < 2) deal(g); else g.end({ msg: '四座島的夥伴都到齊了！' }); } }
  },
  draw(g) {
    K.cover('bg_stars', 0.5, 0.15); fill(rr(0, 0, 800, 1000), 'rgba(20,14,60,.18)');
    for (let i = 0; i < 4; i++) {
      island(i, g.t, g.glow[i]); const y = GY + 5 * sin(g.t, 0.35, i * 0.27);
      ISLE[i][3].forEach((n, j) => { const x = IX(i) + (j ? 40 : -40), at0 = g.home[n];
        if (at0 == null) { alpha(0.8, () => { fill(el(x, y - 34, 27), 'rgba(255,255,255,.8)'); line(el(x, y - 34, 27), ISLE[i][2], 4); }); text('?', x, y - 32, 36, { col: ISLE[i][2] }); }
        else { const u = g.t - at0, jump = u < 1.2 ? 26 * Math.abs(Math.sin(u * 8)) * (1 - u / 1.2) : 4 * Math.max(0, sin(g.t, 0.7, j * 0.4 + i * 0.2)); shade(x, y, 68); pal(n, x, y + 2 - jump, n.startsWith('vrcat') ? 112 : 104, g.t, { happy: true, flip: !j }); } });
    }
    fill(rr(18, 436, 764, 552, 30), 'rgba(16,20,62,.55)');
    g.cards.forEach((c, i) => {
      const f = c.f, sx = Math.max(0.04, Math.abs(Math.cos(f * Math.PI))), enter = back(cl((g.age - i * 0.025) / 0.3)), lift = Math.sin(f * Math.PI) * 14 + 12 * Math.sin(c.pop * Math.PI);
      if (enter <= 0) return;
      alpha(c.done ? 0.55 : 1, () => {
        fill(rr(c.x - (c.w / 2) * sx * enter, c.y - c.h / 2 + 8, c.w * sx * enter, c.h, 20), 'rgba(8,8,36,.4)');
        at(c.x + 9 * Math.sin(c.no * 25) * c.no, c.y - lift, [sx * enter, enter], 0, () => (f > 0.5 ? cardFace(c.k, c.w, c.h, g.t, c.done) : cardBack(c.w, c.h, g.t + i)));
      });
      if (c.done) star(c.x + c.w / 2 - 22, c.y - c.h / 2 + 22, 17, GOLD, 0.2 * sin(g.t, 0.5, i * 0.1), '#fff');
      if (g.keyed && g.cur === i) { line(rr(c.x - c.w / 2 - 6, c.y - c.h / 2 - 6, c.w + 12, c.h + 12, 25), INK, 10); line(rr(c.x - c.w / 2 - 6, c.y - c.h / 2 - 6, c.w + 12, c.h + 12, 25), GOLD, 6); }
    });
    for (const f of g.fly) { const k = out(f.t / 0.7), h = ISLE[homeOf(f.k)][3].indexOf(f.k), tx = IX(homeOf(f.k)) + (h ? 40 : -40), x = lerp(f.x, tx, k), y = lerp(f.y, GY, k) - 170 * Math.sin(k * Math.PI); star(x - (tx - f.x) * 0.06, y - 20, 18 * (1 - k) + 6, GOLD, g.t * 9, '#fff'); pal(f.k, x, y, lerp(140, 104, k), g.t, { happy: true, rot: 0.25 * Math.sin(k * Math.PI) * (tx > f.x ? 1 : -1) }); }
    if (g.preview > 0) K.pill(g.round === 1 ? '先記住位置！' : '第二輪：先記住！', 400, 122, 36, { bg: GOLD });
    if (g.peek > 0) { at(400, 122, back(cl((1.3 - g.peek) / 0.25)), 0, () => K.pill('標誌貓幫你偷看！', 0, 0, 38, { bg: GOLD })); }
  },
  doodle(g, t, p) {
    const card = (x, y, r, k, d) => { const q = back(cl((t - d) / 0.35)); if (q > 0) at(x, y + 7 * sin(t, 0.5, d), q, r, () => (k ? cardFace(k, 118, 140, t) : cardBack(118, 140, t))); };
    card(98, 180, -0.2, 'bluecat_cheer', 0.2); card(710, 176, 0.2, 'astrocat_cheer', 0.35); card(62, 340, 0.12, null, 0.5); card(738, 345, -0.12, null, 0.65);
    pal('stickercat_thumb', 108, p.y + 26, 150, t); pal('xiaoq_cheer', 708, p.y + 20 - 14 * Math.abs(sin(t, 0.7)), 150, t); pal('octo', 400, p.y + 40, 150, t, { happy: sin(t, 0.4) > 0.6 });
  },
  // 只記得「自己翻開看過」的牌
  bot(g, api) {
    for (const [i, c] of g.cards.entries()) if (c.open) g.mem[i] = c.k;
    if ((g.think -= 1 / 60) > 0 || g.wait > 0 || g.preview > 0 || g.peek > 0 || g.over > 0) return;
    const free = g.cards.map((c, i) => i).filter((i) => !g.cards[i].done && !g.cards[i].open), known = (i) => g.mem[i];
    let pick;
    if (g.first >= 0) { const k = g.cards[g.first].k; pick = free.find((i) => known(i) === k) ?? free.find((i) => !known(i)) ?? free[0]; }
    else pick = free.find((i) => known(i) && free.some((j) => j !== i && known(j) === known(i))) ?? free.find((i) => !known(i)) ?? free[0];
    if (pick == null) return; g.think = 0.55; api.tap(g.cards[pick].x, g.cards[pick].y);
  },
};
function deal(g) {
  g.round++; const n = g.round === 1 ? 5 : 7;
  let pals = g.round === 1 ? ISLE.map((q) => g.pick(q[3])) : PALS.filter((q) => g.home[q] == null);
  pals = [...pals, ...g.shuffle(PALS.filter((q) => !pals.includes(q)))].slice(0, n);
  const deck = g.shuffle([...pals, CAT, ...pals, CAT]), rows = deck.length / 4, w = 170, h = rows === 3 ? 160 : 125, gy = rows === 3 ? 14 : 9;
  const top = 712 - (rows * h + (rows - 1) * gy) / 2 + (rows === 3 ? 6 : 0);
  g.cards = deck.map((k, i) => ({ k, x: 142 + (i % 4) * 172, y: top + h / 2 + Math.floor(i / 4) * (h + gy), w: w - 8, h, open: false, done: false, f: 0, pop: 0, no: 0 }));
  Object.assign(g, { first: -1, second: -1, wait: 0, peek: 0, preview: 1.4, over: 0, age: 0, mem: {}, cur: 0 });
  if (g.round > 1) { g.sfx('power'); g.pop('第二輪！', 400, 640, GOLD); }
}
function close(g) { for (const i of [g.first, g.second]) if (i >= 0) g.cards[i].open = false; g.first = g.second = -1; g.wait = 0; }
function flip(g, i) {
  const c = g.cards[i]; if (!c || c.done || c.open || g.over > 0) return;
  if (g.wait > 0) { if (g.wait > 0.5) return; close(g); }
  g.preview = 0; c.open = true; c.pop = 1; g.cur = i; g.sfx('click'); g.note(72 + (g.first < 0 ? 0 : 4), 0.15, 0.09);
  if (g.first < 0) { g.first = i; return; }
  const a = g.cards[g.first];
  if (a.k !== c.k) { g.second = i; g.wait = 0.85; a.no = c.no = 1; g.sfx('slide'); return; }
  a.done = c.done = true; a.pop = c.pop = 1; g.first = -1; g.add(1, c.x, c.y - 20); g.burst(a.x, a.y, GOLD, 10);
  if (c.k === CAT) { g.peek = 1.3; g.sfx('power'); }
  else { g.fly.push({ k: c.k, x: c.x, y: c.y + c.h / 2 - 14, t: 0 }); g.sfx('jump'); }
}
function land(g, f) { const i = homeOf(f.k); g.home[f.k] = g.t; g.glow[i] = 1; g.burst(IX(i), GY - 50, ISLE[i][2], 14); g.sfx('good'); }
