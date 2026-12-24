// 遊戲音效：全部用 WebAudio 合成，不載音檔。要等使用者按了「開始玩」才會出聲。
let ac = null, off = false; try { off = localStorage.getItem('meow.mute') === '1'; } catch { /* 無痕模式 */ }
export const muted = () => off;
export const setMuted = (v) => { off = v; try { localStorage.setItem('meow.mute', v ? '1' : '0'); } catch { /* 同上 */ } };
const ctx = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
export function tone(f, d = 0.12, { type = 'triangle', v = 0.13, at = 0, to = 0 } = {}) { if (off) return; const a = ctx(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.03); }
function noise(d = 0.15, v = 0.12, f = 900) { if (off) return; const a = ctx(); if (!a) return; const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = a.createBufferSource(), g = a.createGain(), l = a.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(l).connect(g).connect(a.destination); s.start(); }
export const note = (midi, d = 0.35, v = 0.16) => { tone(440 * 2 ** ((midi - 69) / 12), d, { type: 'triangle', v }); tone(880 * 2 ** ((midi - 69) / 12), d * 0.6, { type: 'sine', v: v * 0.35 }); };
const seq = (ns, gap = 0.09, d = 0.16) => ns.forEach((m, i) => tone(440 * 2 ** ((m - 69) / 12), d, { at: i * gap }));
const S = {
  start: () => seq([67, 72, 76]), star: () => seq([79, 84], 0.06, 0.12), good: () => seq([72, 76], 0.07), bad: () => tone(220, 0.22, { type: 'square', v: 0.05, to: 130 }), pop: () => tone(520, 0.07, { to: 760 }),
  jump: () => tone(300, 0.16, { to: 720 }), tick: () => tone(980, 0.05, { type: 'sine' }), hit: () => noise(0.16, 0.2, 700), thud: () => noise(0.22, 0.24, 260), splash: () => noise(0.3, 0.12, 1800), click: () => tone(700, 0.04, { type: 'square', v: 0.04 }),
  slide: () => tone(420, 0.14, { type: 'sine', to: 260 }), power: () => tone(180, 0.35, { type: 'sawtooth', v: 0.05, to: 680 }), win: () => seq([72, 76, 79, 84, 88], 0.11, 0.24), lose: () => seq([67, 64, 60], 0.14, 0.22) };
export const sfx = (n) => S[n]?.();
