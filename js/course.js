// 課程頁：掛上這一頁的小遊戲。開始玩就暫停影片，播影片就暫停遊戲。
import { mount } from './engine.js';
const el = document.getElementById('game'), v = document.querySelector('video'), id = el.dataset.id;
const def = (await import(`../games/${id}.js`)).default;
const api = await mount(el, def, { base: '../', next: el.dataset.next, onStart: () => v?.pause() });
v?.addEventListener('play', () => api.pause());
