// 妙妙貓過小河：把「走、跳、轉身、重複」排進程式列，按執行看妙妙貓照順序走到星星
import * as K from '../js/kit.js';
const { cl, lerp, io, out, back, sin, hit, fill, line, rr, el, S, text, spr, star, alpha, shade, hash, lg, TAU } = K;
// ── 純邏輯。地形：. 草地　~ 河　o 石頭　_ 浮木　^ 高一階（A 階梯）
export const LEVELS = [
  { land: '......', start: 1, goal: 4, cap: 3, tip: '走幾步，就能走到星星？' },
  { land: '..~..', start: 0, goal: 4, cap: 4, tip: '遇到小河，要用「跳」' },
  { land: '..~.o..', start: 0, goal: 6, cap: 4, tip: '順序排對，才不會掉下去' },
  { land: '......~..', start: 0, goal: 8, cap: 3, tip: '格子不夠？按「重複」多走幾次' },
  { land: '...~.^^^', start: 0, goal: 7, cap: 4, tip: '跳，可以跳上高一階的階梯' },
  { land: '.~..~..', start: 2, goal: 6, item: 0, cap: 7, tip: '先回頭拿蠟筆，再去找星星' },
  { land: '.~_~_~_..', start: 0, goal: 8, cap: 2, tip: '踩著浮木過大河，只能放兩塊' },
  { land: '....o.~^^', start: 3, goal: 8, item: 0, cap: 6, tip: '最後挑戰：拿蠟筆、過河、上階梯' },
];
const hOf = (L, x) => (L.land[x] === '^' ? 1 : 0);
export const begin = (L) => ({ x: L.start, dir: 1, got: L.item == null });
export function act(L, s, b) { // 做一個動作 → 新狀態；res：splash 落水、bump 撞到、out 走出去、win
  if (b === 'T') return { ...s, dir: -s.dir };
  const d = b === 'J' ? 2 : 1, x = s.x + d * s.dir, c = L.land[x], top = hOf(L, s.x) + (b === 'J' ? 1 : 0);
  if (c == null) return { ...s, res: 'out' };
  if (b === 'J' && hOf(L, s.x + s.dir) > top) return { ...s, res: 'bump' };
  if (hOf(L, x) > top || c === 'o') return { ...s, res: 'bump' };
  const n = { x, dir: s.dir, got: s.got || x === L.item };
  if (c === '~') n.res = 'splash'; else if (x === L.goal && n.got) n.res = 'win';
  return n;
}
export function run(L, prog) { // 整串程式：回傳每個動作（i＝第幾塊）
  let s = begin(L); const steps = [];
  for (let i = 0; i < prog.length; i++) for (let k = 0; k < prog[i].n; k++) { const n = act(L, s, prog[i].b); steps.push({ i, b: prog[i].b, a: s, z: n }); s = n; if (n.res) return { steps, res: n.res, end: s }; }
  return { steps, res: null, end: s };
}
export function solve(L) { // 廣度搜尋：最少幾塊
  let q = [{ s: begin(L), p: [] }]; const seen = new Set();
  for (let len = 0; len < L.cap; len++) {
    const next = [];
    for (const { s, p } of q) for (const b of ['W', 'J', 'T']) { let c = s; for (let n = 1; n <= (b === 'T' ? 1 : 5); n++) { c = act(L, c, b); const prog = [...p, { b, n }];
      if (c.res === 'win') return prog; if (c.res) break; const key = `${c.x}|${c.dir}|${c.got}`; if (!seen.has(key)) { seen.add(key); next.push({ s: c, p: prog }); } } }
    q = next;
  }
  return null;
}
// ── 版面
const B = { W: ['走', '#2F9FE0', '#1B6FA6'], J: ['跳', '#3DB56B', '#26804A'], T: ['轉身', '#8E63D9', '#63409E'], R: ['重複', '#F59A23', '#B96C0C'] };
const ORDER = ['W', 'J', 'T', 'R'], PX = (i) => 22 + i * 192, PY = 748, PW = 180, PH = 110, AY = 884, AH = 84;
const Y0 = 450, CW = 84, STEP = 58;
const colX = (L, i) => 400 + (i - (L.land.length - 1) / 2) * CW;
const slot = (cap) => { const w = Math.min(100, 736 / cap); return (i) => [400 - (cap * w) / 2 + i * w + 3, 634, w - 6, 86]; };
const FACE = { // 妙妙貓各姿勢的兩眼中點（佔圖的比例）、兩眼距離（佔圖寬）、傾斜
  cat_stand: [0.466, 0.244, 0.254, -0.2], cat_walk: [0.473, 0.253, 0.239, -0.2], cat_walk2: [0.513, 0.253, 0.248, -0.16], cat_cheer: [0.462, 0.244, 0.201, -0.2], cat_shout: [0.529, 0.24, 0.244, -0.24] };

export default {
  id: 'c19', title: '妙妙貓過小河', how: '把積木排進程式列，按「執行」幫妙妙貓走到星星！', learn: '程式就像排隊，先後順序很重要；「重複」能讓程式變短。',
  bg: 'bg_farm', use: ['cat_stand', 'cat_walk', 'cat_walk2', 'cat_cheer', 'cat_shout'], time: 100, goals: [3, 5, 8], unit: ' 關',
  init(g) { g.lv = 0; load(g); },
  down(g, p) {
    if (g.phase !== 'edit') return;
    ORDER.forEach((b, i) => hit(p, PX(i), PY, PW, PH + 12) && add(g, b));
    const at = slot(g.L.cap); g.prog.forEach((_, i) => { const [x, y, w, h] = at(i); if (hit(p, x, y, w, h)) remove(g, i); });
    if (hit(p, 22, AY, 210, AH + 12)) clear(g); if (hit(p, 250, AY, 528, AH + 12)) go(g);
  },
  key(g, k) {
    if (g.phase !== 'edit') return; const n = +k.replace('Digit', '');
    if (n >= 1 && n <= 4) add(g, ORDER[n - 1]); else if (k === 'Digit0') clear(g); else if (k === 'ArrowLeft' || k === 'ArrowDown') remove(g, g.prog.length - 1); else if (k === 'Space' || k === 'Enter') go(g);
  },
  update(g, dt) {
    for (const k in g.press) g.press[k] = Math.max(0, g.press[k] - dt * 5);
    g.drop = Math.max(0, g.drop - dt * 5);
    if (g.phase === 'edit') return;
    g.clock += dt; if (g.plan.res === 'win') g.left += dt; // 走得到的程式播放時不扣時間
    const L = g.L;
    if (g.phase === 'run') {
      const dur = 0.42, k = Math.floor(g.clock / dur);
      while (g.done < Math.min(k, g.plan.steps.length)) { const q = g.plan.steps[g.done++], x = colX(L, q.z.x); g.cat = q.z;
        if (q.z.got && !q.a.got) { g.sfx('star'); g.burst(colX(L, L.item), Y0 - 60, '#5FB8FF', 14); g.pop('拿到蠟筆！', cl(x, 130, 670), Y0 - 200, '#BDE4FF'); }
        else if (!q.z.res) g.sfx(q.b === 'J' ? 'thud' : 'tick'); }
      if (g.done >= g.plan.steps.length && g.clock >= g.plan.steps.length * dur) finishRun(g);
    } else if (g.phase === 'win') { if (g.clock > 1.2) { if (g.lv >= LEVELS.length - 1) g.end({ msg: '八關全部過河成功！' }); else { g.lv++; load(g); } } }
    else if (g.clock > 1.15) { g.phase = 'edit'; g.cat = begin(L); g.clock = 0; } // 失敗：回到起點，程式留著改
  },
  draw(g) {
    const t = g.t, L = g.L;
    K.cover('bg_farm', 0.5, 0.2); fill(rr(0, 0, 800, 1000), 'rgba(255,246,222,.35)');
    scene(g, t);
    // 關卡與提示
    pill(24, 98, 172, `第 ${g.lv + 1} / ${LEVELS.length} 關`);
    pill(208, 98, 568, g.msg, g.fail >= 0 ? '#FFE0DA' : '#FFF7D6');
    // 程式列
    fill(rr(16, 582, 768, 150, 26), 'rgba(30,42,68,.25)'); fill(rr(16, 576, 768, 150, 26), '#FFF9EC'); line(rr(16, 576, 768, 150, 26), '#C9A56A', 5);
    text(`我的程式（最多 ${L.cap} 塊，點積木可拿掉）`, 400, 600, 30, { col: '#7A5A2A' });
    const at = slot(L.cap), now = g.phase === 'run' ? g.plan.steps[Math.min(g.done, g.plan.steps.length - 1)]?.i : -1;
    for (let i = 0; i < L.cap; i++) {
      const [x, y, w, h] = at(i), q = g.prog[i];
      if (!q) { K.c.setLineDash([10, 9]); line(rr(x + 3, y + 3, w - 6, h - 6, 16), '#D6BF93', 4); K.c.setLineDash([]); text(`${i + 1}`, x + w / 2, y + h / 2, 34, { col: '#D6BF93' }); continue; }
      const on = now === i, bad = g.fail === i, pop = i === g.dropAt ? g.drop : 0;
      K.at(x + w / 2, y + h / 2 - (on ? 4 : 0), 1 + 0.12 * pop + (on ? 0.08 : 0), bad ? 0.07 * sin(t, 3) : 0, () => {
        if (on) fill(rr(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 24), '#FFD34D');
        block(q.b, -w / 2, -h / 2, w, h - 6, 0, false);
        if (bad) line(rr(-w / 2 - 4, -h / 2 - 4, w + 8, h + 4, 20), '#FF5A4E', 7);
        if (q.n > 1) { fill(el(w / 2 - 17, -h / 2 + 12, 22), '#fff'); line(el(w / 2 - 17, -h / 2 + 12, 22), B.R[1], 5); text(`×${q.n}`, w / 2 - 17, -h / 2 + 13, 28, { col: B.R[2] }); }
      });
    }
    const idle = g.phase === 'edit';
    ORDER.forEach((b, i) => alpha(idle ? 1 : 0.55, () => block(b, PX(i), PY, PW, PH, g.press[b], true)));
    alpha(idle ? 1 : 0.55, () => {
      K.button(22, AY, 210, AH, '#fff', '#B9B3A6', g.press.C); text('清除', 127, AY + AH / 2 + 10 * g.press.C, 42, { col: '#5A5348' });
      const ready = idle && g.prog.length, s = ready ? 1 + 0.015 * sin(t, 1.4) : 1;
      K.at(514, AY + AH / 2, [s, s], 0, () => { K.button(-264, -AH / 2, 528, AH, ready ? '#FF6B5E' : '#F2A49C', '#B83D33', g.press.G); fill(S('M-94 -20 L-58 0 L-94 20 Z'), '#fff'); text('執行', 14, 10 * g.press.G, 48, { col: '#fff', out: '#B83D33', ow: 10 }); });
    });
  },
  // 開場塗鴉：標誌蓋在小河上，妙妙貓正要過河
  doodle(g, t, p) {
    fill(rr(96, p.y - 6, 608, 52, 26), '#3DA9E8'); for (let i = 0; i < 6; i++) { const x = 130 + i * 100 + 16 * sin(t, 0.35, i * 0.2); line(S(`M${x} ${p.y + 20} q14 -10 28 0 q14 10 28 0`), '#CDEFFF', 5); }
    grass(40, p.y - 12, 130, 60); grass(650, p.y - 12, 130, 60);
    const hop = Math.abs(sin(t, 0.7)); shade(96, p.y - 8, 90); cat('cat_walk', 96, p.y - 8 - 46 * hop, 215, 1, t);
    [['W', 30, 226, -0.14], ['J', 678, 372, 0.13]].forEach(([b, x, y, r], j) => { const k = back(cl((t - 0.3 - j * 0.2) / 0.4)); if (k > 0) K.at(x + 46, y + 40 + 8 * sin(t, 0.5, j * 0.4), k, r, () => block(b, -46, -40, 92, 80, 0, false)); });
  },
  // 自動試玩：照解答一塊一塊排，再按執行
  bot(g, api) {
    if (g.phase !== 'edit' || g.t - g.botAt < 0.32) return; g.botAt = g.t;
    const want = solve(g.L), p = g.prog, i = p.length - 1;
    if (p.some((q, k) => !want[k] || q.b !== want[k].b || (k < i && q.n !== want[k].n) || q.n > want[k].n)) return api.tap(127, AY + 40);
    if (i >= 0 && p[i].n < want[i].n) return api.tap(PX(3) + 90, PY + 50);
    if (p.length < want.length) return api.tap(PX(ORDER.indexOf(want[p.length].b)) + 90, PY + 50);
    api.tap(514, AY + 40);
  },
  // 證明：每關在格數限制內有解，而且一開始不是已經完成
  check() {
    LEVELS.forEach((L, j) => { const s = solve(L); if (!s || s.length > L.cap) throw new Error(`第 ${j + 1} 關無解`); if (run(L, s).res !== 'win') throw new Error('解答跑不過'); if (run(L, []).res || L.start === L.goal) throw new Error('一開始就完成'); });
    return LEVELS.map((L) => solve(L).map((q) => q.b + q.n).join(' '));
  },
};

function load(g) { const L = LEVELS[g.lv]; Object.assign(g, { L, prog: [], phase: 'edit', cat: begin(L), clock: 0, press: { W: 0, J: 0, T: 0, R: 0, C: 0, G: 0 }, drop: 0, dropAt: -1, fail: -1, msg: L.tip, botAt: g.t + 0.6 }); }
function edit(g) { g.fail = -1; g.msg = g.L.tip; }
function add(g, b) {
  g.press[b] = 1; const p = g.prog, last = p[p.length - 1];
  if (b === 'R') { if (!last || last.b === 'T') { g.sfx('bad'); g.pop(last ? '轉身不用重複' : '先放一塊，再按重複', 400, 560, '#FFD9A0'); return; } last.n = (last.n % 5) + 1; g.dropAt = p.length - 1; }
  else { if (p.length >= g.L.cap) { g.sfx('bad'); g.pop('放滿了！試試「重複」', 400, 560, '#FFD9A0'); return; } p.push({ b, n: 1 }); g.dropAt = p.length - 1; }
  g.drop = 1; edit(g); g.note(64 + ORDER.indexOf(b) * 3 + (b === 'R' ? last.n : 0)); const [x, y, w] = slot(g.L.cap)(g.dropAt); g.burst(x + w / 2, y + 30, B[b][1], 8);
}
function remove(g, i) { if (i < 0 || i >= g.prog.length) return; g.prog.splice(i, 1); g.dropAt = -1; edit(g); g.sfx('pop'); }
function clear(g) { g.press.C = 1; g.prog = []; edit(g); g.sfx('slide'); }
function go(g) {
  g.press.G = 1; if (!g.prog.length) { g.sfx('bad'); g.pop('先排幾塊積木', 400, 560, '#FFD9A0'); return; }
  g.plan = run(g.L, g.prog); g.phase = 'run'; g.clock = 0; g.done = 0; g.fail = -1; g.cat = begin(g.L); g.msg = '妙妙貓照順序走…'; g.sfx('click');
}
function finishRun(g) {
  const L = g.L, r = g.plan.res, x = colX(L, g.cat.x), y = Y0 - hOf(L, g.cat.x) * STEP; g.clock = 0;
  if (r === 'win') { g.phase = 'win'; g.msg = '成功走到星星了！'; g.add(1); g.sfx('good'); g.burst(x, y - 120, '#FFD34D', 24); g.pop('過關！', cl(x, 130, 670), y - 220, '#FFE066'); return; }
  g.phase = 'fail'; g.fail = g.plan.steps.at(-1).i; g.why = r;
  g.msg = { splash: '撲通！掉進河裡了，改一改', bump: '咚！撞到了，換「跳」試試', out: '走出去了，少走一點', null: g.cat.got ? '還沒走到星星，再加幾步' : '還沒拿到蠟筆喔' }[r];
  g.sfx(r === 'splash' ? 'splash' : 'bad'); if (r === 'splash') g.burst(x, Y0 + 20, '#9EDCFF', 24); else g.shake(10);
}
// ── 畫面
function pill(x, y, w, s, bg = '#fff') { fill(rr(x, y + 5, w, 60, 30), 'rgba(40,30,20,.25)'); fill(rr(x, y, w, 60, 30), bg); text(s, x + w / 2, y + 32, 33, { max: w - 34 }); }
function grass(x, y, w, h) { fill(rr(x, y, w, h, 14), '#A4672F'); fill(rr(x, y + h * 0.55, w, h * 0.45, 12), '#8A5325'); fill(rr(x - 2, y - 6, w + 4, 30, 14), '#4F9E36'); fill(rr(x - 2, y - 8, w + 4, 24, 12), '#7BC950'); alpha(0.35, () => fill(rr(x + 8, y - 4, w - 16, 7, 4), '#fff')); }
function scene(g, t) {
  const L = g.L, box = rr(16, 170, 768, 392, 30), n = L.land.length;
  K.c.save(); K.c.clip(box);
  fill(box, lg(170, 562, '#8FD3FF', '#E4F7FF'));
  for (const [x, y, s] of [[140, 236, 1], [520, 214, 0.75], [700, 290, 0.6]]) K.at(x + 14 * sin(t, 0.08, x / 500), y, s, 0, () => { for (const [a, b, r] of [[-46, 8, 30], [0, -10, 44], [46, 6, 32]]) fill(el(a, b, r), '#fff'); fill(rr(-72, 6, 144, 32, 16), '#fff'); });
  fill(el(180, 500, 320, 130), '#BFE39A'); fill(el(640, 520, 340, 150), '#A9D883');
  fill(rr(0, Y0 + 22, 800, 120), lg(Y0 + 22, 562, '#3DB0EE', '#1D78C0'));
  const edge = [0, n - 1].map((i) => colX(L, i)); // 兩岸補滿
  if (L.land[0] !== '~') grass(edge[0] - CW / 2 - 90, Y0, 90, 120);
  if (L.land[n - 1] !== '~') { const h = hOf(L, n - 1) * STEP; grass(edge[1] + CW / 2, Y0 - h, 90, 120 + h); }
  for (let i = 0; i < n; i++) {
    const c = L.land[i], x = colX(L, i), h = hOf(L, i) * STEP;
    if (c === '.' || c === 'o' || c === '^') grass(x - CW / 2 + 1, Y0 - h, CW - 2, 120 + h);
    if (c === '_') { const b = 3 * sin(t, 0.6, i * 0.2), y = Y0 + b; fill(rr(x - CW / 2 + 5, y - 2, CW - 10, 36, 18), '#7A4A22'); fill(rr(x - CW / 2 + 5, y - 6, CW - 10, 30, 15), '#B57A3E'); line(S(`M${x - 24} ${y + 4}h34 M${x - 4} ${y + 15}h28`), '#8A5A2A', 4); }
    if (c === 'o') { shade(x, Y0 - 5, 76); const r = S(`M${x - 36} ${Y0 - 4} Q${x - 40} ${Y0 - 44} ${x - 10} ${Y0 - 52} Q${x + 28} ${Y0 - 56} ${x + 36} ${Y0 - 4} Z`); fill(r, '#8E96A8'); line(r, '#4C5466', 5); fill(el(x - 10, Y0 - 36, 13, 9, -0.4), '#C9CFDC'); }
    if (c === '^' && L.land[i - 1] !== '^') K.logoA(x + 2, Y0 + 6, 0.27, K.BLUE, { rim: '#fff', rw: 16 });
  }
  for (let i = 0; i < 9; i++) { const x = ((i * 97 + t * 26) % 860) - 40, y = Y0 + 54 + (i % 3) * 22; alpha(0.55, () => line(S(`M${x} ${y} q11 -8 22 0 q11 8 22 0`), '#D8F2FF', 4)); }
  for (let i = 0; i < n; i++) if (L.land[i] === '~') { const x = colX(L, i); line(S(`M${x - 34} ${Y0 + 34 + 4 * sin(t, 0.8, i * 0.3)} q17 -12 34 0 q17 12 34 0`), '#fff', 5); }
  // 起點旗子與蠟筆
  if (L.item != null && !g.cat.got) { const x = colX(L, L.item), y = Y0 - 58 - hOf(L, L.item) * STEP + 8 * sin(t, 0.9); fill(el(x, y, 40), 'rgba(255,255,255,.7)'); K.at(x, y, 1, 0.6, () => { fill(rr(-11, -20, 22, 50, 5), '#2F6FE0'); fill(rr(-11, -6, 22, 22, 0), '#9CC2FF'); fill(S('M-11 -20 L0 -40 L11 -20 Z'), '#1D4FA8'); line(rr(-11, -20, 22, 50, 5), '#17366E', 4); }); }
  // 終點：標誌貓舉著星星
  const gx = colX(L, L.goal), gy = Y0 - hOf(L, L.goal) * STEP, s = 0.56, won = g.phase === 'win';
  shade(gx + 12, gy - 4, 80); K.logoCat(gx + 24, gy, s, K.BLUE, { rim: '#fff', rw: 14 });
  const px = gx + 24 - 71 * s, py = gy - 200 * s - 6 + 4 * sin(t, 0.8);
  if (!won) star(px, py, 30 * (1 + 0.08 * sin(t, 1.4)), '#FFC83D', 0.15 * sin(t, 0.5), '#fff'); else star(lerp(px, gx, out(g.clock * 2)), py - 80 * out(g.clock * 1.5), 34 + 26 * back(cl(g.clock * 2)), '#FFC83D', g.clock * 4, '#fff');
  drawCat(g, t);
  K.c.restore(); line(box, '#fff', 8); line(rr(12, 166, 776, 400, 33), '#C9A56A', 4);
}
function drawCat(g, t) {
  const L = g.L; let { x: ix, dir } = g.cat, x = colX(L, ix), y = Y0 - hOf(L, ix) * STEP, n = 'cat_stand', face = dir, sq = 1, rot = 0;
  if (g.phase === 'run' && g.done < g.plan.steps.length) {
    const q = g.plan.steps[g.done], u = cl(g.clock / 0.42 - g.done), a = q.a, z = q.z, d = q.b === 'J' ? 2 : 1;
    face = a.dir;
    if (q.b === 'T') { sq = Math.max(0.08, Math.abs(1 - 2 * u)); face = u < 0.5 ? a.dir : z.dir; }
    else {
      const to = z.res === 'bump' ? a.x + a.dir * 0.4 * d : z.res === 'out' ? a.x + a.dir * d : z.x, y1 = z.res === 'bump' || z.res === 'out' ? y : Y0 - hOf(L, z.x) * STEP;
      const y0 = y; x = colX(L, lerp(a.x, to, u)); y = lerp(y0, y1, u) - (q.b === 'J' ? 120 : 8) * Math.sin(u * Math.PI);
      n = q.b === 'J' ? 'cat_cheer' : u % 0.5 < 0.25 ? 'cat_walk' : 'cat_walk2';
    }
  } else if (g.phase === 'win') { n = 'cat_cheer'; y -= 30 * Math.abs(sin(g.clock, 1.8)); }
  else if (g.phase === 'fail') {
    n = 'cat_shout'; if (g.why === 'splash') { y = Y0 + 70 * out(g.clock * 2.5) + 5 * sin(t, 1.5); rot = 0.15 * sin(t, 1.2); } else rot = 0.14 * sin(g.clock, 3.2) * cl(1.2 - g.clock);
    if (g.why === 'out') x = cl(x + g.cat.dir * 50, 60, 740);
  } else y += 2 * sin(t, 0.8);
  if (!(g.phase === 'fail' && g.why === 'splash')) shade(x, Y0 - hOf(L, Math.round(g.cat.x)) * STEP, 84, g.phase === 'run' ? 0.12 : 0.22);
  K.c.save(); if (g.phase === 'fail' && g.why === 'splash') { K.c.beginPath(); K.c.rect(0, 0, 800, Y0 + 34); K.c.clip(); }
  K.c.translate(x, y); if (rot) K.c.rotate(rot); K.c.scale(sq, 1); cat(n, 0, 0, 172, face, t, g.phase === 'win' ? 'joy' : g.phase === 'fail' ? 'sad' : ''); K.c.restore();
}
// 妙妙貓：姿勢圖沒有眼睛嘴巴，用畫的疊上去。原圖朝左，dir＝1 時翻面朝右
function cat(n, x, y, h, dir, t, mood = '') {
  const i = K.img(n); if (!i) return; const w = (h * i.width) / i.height, [fx, fy, d, a] = FACE[n];
  K.c.save(); K.c.translate(x, y); if (dir > 0) K.c.scale(-1, 1); K.c.drawImage(i, -w / 2, -h, w, h);
  K.c.translate(-w / 2 + fx * w, -h + fy * h); K.c.rotate(a); K.c.scale((d * w) / 164, (d * w) / 164);
  const ink = '#1F1613', blink = t % 3.1 > 2.95;
  for (const s of [-1, 1]) { const ex = s * 82;
    if (mood === 'joy') line(S(`M${ex - 30} 12 Q${ex} -36 ${ex + 30} 12`), ink, 15);
    else if (blink) line(S(`M${ex - 26} 0 Q${ex} 22 ${ex + 26} 0`), ink, 13);
    else { fill(el(ex, 0, 22, 34), ink); fill(el(ex + 2, -13, 8, 13), '#fff'); }
    if (mood === 'sad') line(S(`M${ex - s * 26} -54 L${ex + s * 24} -40`), ink, 11);
  }
  fill(S('M-44 22 Q-18 6 8 22 Q-8 46 -18 46 Q-32 42 -44 22Z'), ink);
  if (mood === 'sad') line(S('M-56 92 Q-18 58 24 92'), ink, 12);
  else { const m = S(`M-66 62 Q-42 72 -18 54 Q12 74 46 56 Q30 ${mood === 'joy' ? 140 : 112} -12 ${mood === 'joy' ? 136 : 110} Q-52 108 -66 62Z`); fill(m, '#EFA3B0'); line(m, ink, 10); }
  K.c.restore();
}
function block(b, x, y, w, h, press, label) {
  const [name, col, dark] = B[b], yy = y + 10 * press, k = Math.min(w / 180, h / 110);
  fill(rr(x, y + 9, w, h, 18), dark); fill(rr(x, yy, w, h, 18), col); alpha(0.25, () => fill(rr(x + 8, yy + 6, w - 16, h * 0.28, 12), '#fff'));
  K.at(x + w / 2, yy + h * (label ? 0.38 : 0.5), label ? Math.max(0.55, k) : cl(Math.min(w, h) / 82, 0.5, 1.1), 0, () => {
    if (b === 'W') fill(S('M-34 -9 H4 V-25 L36 0 L4 25 V9 H-34Z'), '#fff');
    if (b === 'J') { line(S('M-30 18 Q-6 -46 22 2'), '#fff', 13); fill(S('M34 26 L4 12 L34 -10Z'), '#fff'); }
    if (b === 'T') { line(S('M-18 20 V-4 A18 18 0 0 1 18 -4 V6'), '#fff', 12); fill(S('M2 4 H34 L18 28Z'), '#fff'); }
    if (b === 'R') { line(S('M-24 4 A24 24 0 0 1 16 -18'), '#fff', 11); line(S('M24 -4 A24 24 0 0 1 -16 18'), '#fff', 11); fill(S('M10 -32 L34 -12 L8 -2Z M-10 32 L-34 12 L-8 2Z'), '#fff'); }
  });
  if (label) text(name, x + w / 2, yy + h * 0.79, 34, { col: '#fff', out: dark, ow: 8 });
}
