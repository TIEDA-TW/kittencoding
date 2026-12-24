// 消失平台：小白貓自己彈跳，左右拖曳往上爬；踩過的平台 1 秒後消失，A 平台不會消失
import * as K from '../js/kit.js';
const { W, H, cl, lerp, out, back, sin, fill, line, rr, el, text, spr, star, alpha, shade, poly, rg, TAU } = K;
const GR = 2000, JUMP = 960, SPRING = 1420, BASE = 862; // 重力、起跳速度、彈簧、畫面上起點的高度
const BGS = ['bg_stars', 'bg_neon', 'bg_green_city', 'bg_volcano', 'bg_moon'];

export default {
  id: 'c16', title: '消失平台', how: '小白貓會一直跳，左右拖曳往上爬，摸到高處的貓手！', learn: '「踩到平台 → 等 1 秒 → 消失」：這就是事件觸發後，照順序做事。',
  bg: 'bg_stars', use: [...BGS.slice(1), 'whitecat_front', 'whitecat_cheer', 'whitecat_fall', 'whitecat_point'], time: 60, goals: [1, 3, 6], unit: ' 次摸到貓手',
  init(g) {
    Object.assign(g, { x: 400, y: 0, vx: 0, vy: JUMP, cam: 0, sec: 0, plats: [], saved: false, hand: 9, land: 0, lastY: 0, fade: 1, prevBg: 0, hint: true });
    g.check = { x: 400, y: 0, w: 320, type: 'A', touch: -1 }; g.plats.push(g.check); section(g);
  },
  down(g) { g.hint = false; },
  update(g, dt) {
    const ax = g.axis(); let v = ax * 560; if (g.ptr.down) v = cl((g.ptr.x - g.x) * 13, -640, 640); if (ax || g.ptr.down) g.hint = false;
    g.vx = ax || g.ptr.down ? v : g.vx * 0.8; g.x = cl(g.x + g.vx * dt, 44, 756);
    g.land = Math.max(0, g.land - dt * 5); g.hand += dt; g.fade = Math.min(1, g.fade + dt * 1.6);
    for (const p of g.plats) {
      if (p.type === 'm') { p.x += p.v * dt; if (p.x < 100 || p.x > 700) { p.v *= -1; p.x = cl(p.x, 100, 700); } }
      if (p.touch >= 0) { const was = p.touch; p.touch += dt; if (was < 1 && p.touch >= 1) g.sfx('pop'); if (p.touch > 4.5) p.touch = -1; }
    }
    const y0 = g.y; g.vy = Math.max(-1150, g.vy - GR * dt); g.y += g.vy * dt;
    if (g.vy < 0) for (const p of g.plats) if (!(p.touch >= 1) && y0 >= p.y && g.y <= p.y && Math.abs(g.x - p.x) < p.w / 2 + 24) { // 落地
      g.y = p.y; g.land = 1; g.lastY = p.y;
      if (p.type === 's') { g.vy = SPRING; p.boing = g.t; g.sfx('power'); g.burst(p.x, BASE - (p.y - g.cam), '#FFD45C', 10); } else { g.vy = JUMP; g.sfx('jump'); }
      if (p.type !== 'A' && p.touch < 0) p.touch = 0;
      break;
    }
    const goal = g.goal; // 摸到貓手
    if (Math.abs(g.x - goal.x) < 105 && g.y > goal.y - 70 && g.y < goal.y + 210) {
      const py = BASE - (goal.y + 160 - g.cam); g.add(1, goal.x, py); g.sfx('win'); g.pop('摸到貓手！', 400, 330, '#FFE066', 72); g.burst(goal.x, py, '#fff', 20);
      g.check = goal; g.vy = Math.max(g.vy, 1150); g.lastY = goal.y; g.plats = [goal]; g.sec++; g.prevBg = g.sec - 1; g.fade = 0; section(g);
    }
    g.cam += (Math.max(g.cam, g.y - 360) - g.cam) * Math.min(1, dt * 9);
    if (g.y < g.cam - 140) {
      if (!g.saved) { g.saved = true; g.hand = 0; g.y = g.cam - 110; g.vy = 1560; g.sfx('thud'); g.shake(12); g.pop('貓手把你拍回來！', 400, 620, '#fff', 56); }
      else { const c = g.check; g.x = c.x; g.y = c.y; g.lastY = c.y; g.vy = JUMP; g.cam = c.y; g.left = Math.max(0.05, g.left - 3); g.sfx('bad'); g.pop('回到 A 平台，少 3 秒', 400, 520, '#FF8A7A', 50); for (const p of g.plats) p.touch = -1; }
    }
  },
  draw(g) {
    const bg = (i, a) => alpha(a, () => K.cover(BGS[i % BGS.length], 0.5, 1 - cl((g.cam - g.check.y) / 1500) * 0.8, 1.12));
    if (g.fade < 1) bg(g.prevBg, 1); bg(g.sec, g.fade);
    fill(rr(0, 0, W, H), 'rgba(14,20,52,.34)');
    const sy = (y) => BASE - (y - g.cam);
    // 目標：A 平台上的標誌貓伸手
    const G = g.goal, gy = sy(G.y);
    if (gy > -40) { fill(el(G.x, gy - 160, 85), rg(G.x, gy - 160, 85, 'rgba(255,230,120,.75)', 'rgba(255,230,120,0)')); K.logoCat(G.x + 57, gy + 4, 0.8, K.BLUE, { rim: '#fff', rw: 10 }); star(G.x, gy - 160, 30 + 4 * sin(g.t, 2), K.GOLD, g.t, '#fff'); }
    else { text('▲ 貓手在上面', G.x > 560 ? 600 : cl(G.x, 180, 620), 128, 30, { col: '#FFE066', out: K.INK }); }
    for (const p of g.plats) { const y = sy(p.y); if (y > -60 && y < H + 60) plat(g, p, y); }
    // 小白貓
    const y = sy(g.y), n = g.vy > 420 ? 'whitecat_cheer' : g.vy < -420 ? 'whitecat_fall' : 'whitecat_front', q = g.land;
    spr(n, g.x, y + 4, 132, { sx: 1 + 0.22 * q - (g.vy > 700 ? 0.06 : 0), sy: 1 - 0.2 * q + (g.vy > 700 ? 0.08 : 0), rot: cl(g.vx / 3800, -0.16, 0.16) });
    if (g.hand < 0.7) { const k = Math.sin(cl(g.hand / 0.7) * Math.PI); K.logoCat(g.x + 55, H + 190 - 220 * k, 0.95, K.BLUE, { rim: '#fff', rw: 10 }); }
    if (g.hint && g.t < 6) { const x = 400 + 190 * sin(g.t, 0.45); text('←　按住左右拖曳　→', 400, 190, 36, { col: '#fff', out: K.INK }); fill(el(x, 245, 24), 'rgba(255,255,255,.55)'); fill(el(x, 245, 13), '#fff'); }
  },
  doodle(g, t, p) {
    const block = (x, y, w, a) => alpha(a, () => plat(g, { x, w, type: 'n', touch: -1 }, y));
    block(120, 470, 130, 1); block(690, 330, 130, 0.45); block(100, 260, 120, 0.3);
    const j = Math.abs(sin(t, 0.55)); spr(j > 0.5 ? 'whitecat_cheer' : 'whitecat_front', 120, 472 - 120 * j, 140);
    spr('whitecat_point', 690, p.y + 36, 190); star(560, 160, 30, K.GOLD, t, '#fff');
  },
  bot(g, api) { // 挑得到的最高平台，往它移動
    const reach = g.vy > 0 ? g.y + (g.vy * g.vy) / (2 * GR) - 14 : g.y - 1;
    let best = null; for (const p of g.plats) if (!(p.touch >= 0.45) && p.y <= reach && (!best || p.y > best.y)) best = p;
    if (!best || (g.vy > 0 && best.y <= g.lastY + 5)) best = g.plats.find((p) => !(p.touch >= 0.45) && p.y > g.lastY + 5) ?? best ?? g.check;
    const dx = best.x + (best.v ?? 0) * 0.25 - g.x; g.keys.ArrowLeft = dx < -16; g.keys.ArrowRight = dx > 16;
  },
};
// 往上蓋一段：幾個平台，最上面是有貓手的 A 平台
function section(g) {
  const k = g.sec, base = g.check.y, n = 6 + Math.min(k, 3); let x = g.check.x, y = base;
  for (let i = 0; i <= n; i++) {
    const side = x < 250 ? 1 : x > 550 ? -1 : g.rnd() < 0.5 ? -1 : 1, last = i === n;
    x = cl(x + side * g.range(160, last ? 230 : 290), 110, 690); y += g.range(132 + Math.min(k, 4) * 6, 158 + Math.min(k, 4) * 6);
    if (last) { g.goal = { x, y, w: 240, type: 'A', touch: -1 }; g.plats.push(g.goal); break; }
    const q = g.rnd(), type = k > 0 && q < Math.min(0.4, 0.14 + k * 0.08) ? 'm' : q > 0.87 && i < n - 2 ? 's' : 'n';
    g.plats.push({ x, y, w: Math.max(112, 160 - k * 9), type, v: type === 'm' ? (g.rnd() < 0.5 ? -1 : 1) * (90 + k * 14) : 0, touch: -1 });
    if (type === 's') y += 190; // 彈簧飛得高，下一塊放遠一點
  }
}
function plat(g, p, y) {
  const x = p.x - p.w / 2;
  if (p.type === 'A') {
    K.logoA(p.x, y + 118, 0.6, K.BLUE, { rim: '#fff', rw: 9 });
    fill(rr(x, y, p.w, 28, 12), '#FFD45C'); fill(rr(x + 8, y + 4, p.w - 16, 8, 4), 'rgba(255,255,255,.55)'); line(rr(x, y, p.w, 28, 12), K.INK, 5); return;
  }
  if (p.touch >= 1) { if (p.touch < 1.25) alpha(1 - (p.touch - 1) * 4, () => line(rr(x - 8, y - 4, p.w + 16, 42, 16), '#fff', 4)); else if (p.touch > 3.6) { K.c.setLineDash([10, 12]); alpha(0.5, () => line(rr(x, y, p.w, 30, 12), '#fff', 3)); K.c.setLineDash([]); } return; }
  const [a, b] = p.type === 'm' ? ['#FF9F4A', '#C96A1C'] : p.type === 's' ? ['#57D68D', '#2C9C60'] : ['#6FD3FF', '#2A8FC4'], jit = p.touch >= 0 ? Math.sin(p.touch * 70) * 4 * p.touch : 0;
  alpha(p.touch >= 0 ? 0.55 : 1, () => {
    fill(rr(x + jit, y, p.w, 36, 12), b); fill(rr(x + jit, y, p.w, 25, 12), a); fill(rr(x + 10 + jit, y + 4, p.w - 20, 7, 4), 'rgba(255,255,255,.55)'); line(rr(x + jit, y, p.w, 36, 12), K.INK, 5);
    if (p.type === 'm') text('← →', p.x, y + 20, 30, { col: '#fff' });
    if (p.type === 's') { const h = p.boing != null && g.t - p.boing < 0.25 ? 36 : 20; for (let i = 0; i < 3; i++) line(rr(p.x - 24, y - h + (i * h) / 3 + 3, 48, 0.1), '#D7DEEA', 6); fill(rr(p.x - 34, y - h - 8, 68, 12, 6), '#FF5F6D'); line(rr(p.x - 34, y - h - 8, 68, 12, 6), K.INK, 4); }
  });
}
