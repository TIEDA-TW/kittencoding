// 繪圖工具：所有座標以 800×1000 的遊戲畫面為準。c 由引擎在每次繪圖前設定。
import { A, CAT, STAR } from './logo.js';
import { META } from './meta.js';
export const W = 800, H = 1000, INK = '#1E2A44', BLUE = '#1371B9', GOLD = '#FBB02D', TAU = Math.PI * 2;
export let c = null; export const use = (x) => { c = x; };
// 數學
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const inv = (t, a, d) => cl((t - a) / d);
export const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const out = (x) => 1 - (1 - cl(x)) ** 3;
export const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);
export const sin = (t, hz = 1, p = 0) => Math.sin((t * hz + p) * TAU);
export const dist = (a, b, x, y) => Math.hypot(a - x, b - y);
export const hit = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; // p 在左上角 (x,y) 寬 w 高 h 的框內
export const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }; // 固定的假亂數，給裝飾用
// 路徑與上色
export const el = (x, y, rx, ry = rx, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), r, 0, TAU); return p; };
export const rr = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export const S = (d) => new Path2D(d);
export const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0], q[1])); p.closePath(); return p; };
export const fill = (p, col) => { c.fillStyle = col; c.fill(p, 'evenodd'); };
export const line = (p, col, w = 6) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
export const at = (x, y, s, r, f) => { c.save(); c.translate(x, y); if (r) c.rotate(r); if (Array.isArray(s)) c.scale(s[0], s[1]); else if (s !== 1) c.scale(s, s); f(); c.restore(); };
export const alpha = (a, f) => { if (a <= 0) return; c.save(); c.globalAlpha *= cl(a); f(); c.restore(); };
export const lg = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((x, i) => g.addColorStop(i / (cs.length - 1), x)); return g; };
export const rg = (x, y, r, ...cs) => { const g = c.createRadialGradient(x, y, 0, x, y, r); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
export const shade = (x, y, w, a = 0.22) => fill(el(x, y, w / 2, w * 0.09), `rgba(20,20,50,${a})`); // 腳下影子
// 文字：預設置中。o = { col, out:外框色, ow:外框粗, align:'center'|'left'|'right', max:最大寬（自動縮小） }
export function text(str, x, y, size, o = {}) {
  c.save(); c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const F = (z) => `${z}px Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif`; c.font = F(size);
  if (o.max) { const w = c.measureText(str).width; if (w > o.max) c.font = F((size * o.max) / w); }
  if (o.out) { c.strokeStyle = o.out; c.lineWidth = o.ow ?? size * 0.28; c.strokeText(str, x, y); }
  c.fillStyle = o.col ?? INK; c.fillText(str, x, y); c.restore();
}
export const tw = (str, size) => { c.save(); c.font = `${size}px Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif`; const w = c.measureText(str).width; c.restore(); return w; };
export function pill(str, x, y, size, o = {}) { const w = o.w ?? tw(str, size) + size * 1.3, h = size * 1.75; fill(rr(x - w / 2, y - h / 2 + 5, w, h, h / 2), 'rgba(15,20,50,.25)'); fill(rr(x - w / 2, y - h / 2, w, h, h / 2), o.bg ?? '#fff'); text(str, x, y + size * 0.04, size, { col: o.col ?? INK, max: w - size * 0.7 }); }
// 圓角立體按鈕（遊戲內的操作鈕）：press 0～1 往下壓
export function button(x, y, w, h, col, dark, press = 0, r = 26) { fill(rr(x, y + 12, w, h, r), dark); fill(rr(x, y + 10 * press, w, h, r), col); alpha(0.25, () => fill(rr(x + 12, y + 8 + 10 * press, w - 24, h * 0.3, r * 0.6), '#fff')); }
// 圖片
const IMG = {}; export const img = (n) => IMG[n];
export const load = (ns, base) => Promise.all(ns.map((n) => IMG[n] ?? new Promise((ok) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = () => { console.error('缺圖 ' + n); ok(); }; i.src = `${base}img/${n}.webp`; })));
// 角色：腳底中心 (x,y)、身高 h。o = { flip, rot, sx, sy（擠壓）, a }
export function spr(n, x, y, h, o = {}) {
  const i = IMG[n]; if (!i) return; const m = META[n], k = h / i.height, sx = (o.flip ? -1 : 1) * (o.sx ?? 1);
  c.save(); c.globalAlpha *= o.a ?? 1; c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(k * sx, k * (o.sy ?? 1)); c.drawImage(i, -(m ?? 0.5) * i.width, -i.height); c.restore();
}
export function cover(n, fx = 0.5, fy = 0.5, z = 1) { const i = IMG[n]; if (!i) return; const k = Math.max(W / i.width, H / i.height) * z, w = i.width * k, h = i.height * k; c.drawImage(i, (W - w) * fx, (H - h) * fy, w, h); } // 場景鋪滿；fy 0 看上緣、1 看下緣
// 品牌標誌零件（向量，可任意放大）。s＝倍率：A 高 189、貓高 209、星約 42
const PA = typeof Path2D === 'undefined' ? null : S(A), PC = PA && S(CAT), PS = PA && S(STAR);
const part = (p, ox, x, y, s, col, o) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * (o.flip ? -1 : 1), s); c.translate(-ox, 0); if (o.rim) { c.shadowColor = 'rgba(10,20,60,.28)'; c.shadowBlur = 18; c.shadowOffsetY = 6; line(p, o.rim, (o.rw ?? 9)); c.shadowColor = 'transparent'; } if (o.rim && p === PA) fill(S('M66 -118 L98 -150 L160 -140 L172 -60 L160 -6 L74 -6Z'), o.rim); fill(p, col); c.restore(); };
export const logoA = (x, y, s = 1, col = BLUE, o = {}) => part(PA, 117, x, y, s, col, o); // A：底部中心 (x,y)，寬 234s、高 189s
export const logoCat = (x, y, s = 1, col = BLUE, o = {}) => part(PC, 279, x, y, s, col, o); // 貓：底部中心 (x,y)，寬約 92s（含手 118s）、高 209s；手掌在 (x-71s, y-200s)，flip 時在右邊
export const PAW = [-71, -200];
export const star = (x, y, r, col = GOLD, rot = 0, rim) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(r / 21, r / 21); c.translate(-178.5, 235.5); if (rim) line(PS, rim, 7); fill(PS, col); c.restore(); }; // 標誌的四角星，r＝半高
export const logo = (x, y, s, t = 0, o = {}) => { logoA(x + 117 * s, y, s, o.a ?? BLUE, { rim: o.rim }); logoCat(x + 279 * s, y, s, o.cat ?? BLUE, { rim: o.rim }); star(x + 178.5 * s, y - 235 * s + 5 * s * sin(t, 0.5), 21 * s * (1 + 0.06 * sin(t, 1)), o.star ?? GOLD, 0.12 * sin(t, 0.35), o.rim); }; // 整個標誌：左下角 (x,y)，寬 325s
// 把角色染成單一顏色（保留明暗）：回傳新圖名，之後用 spr(新圖名…) 畫
export function tint(n, col, a = 0.8) { const k = `${n}|${col}|${a}`; if (!IMG[k] && IMG[n]) { const i = IMG[n], v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const q = v.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = a; q.fillStyle = col; q.fillRect(0, 0, v.width, v.height); IMG[k] = v; META[k] = META[n]; } return k; }
