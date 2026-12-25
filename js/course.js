// 課程頁：掛上這一頁的小遊戲。開始玩就暫停影片，播影片就暫停遊戲。
import { mount } from './engine.js';
const el = document.getElementById('game'), v = document.querySelector('video'), id = el.dataset.id, now = document.querySelector('.now');
const def = (await import(`../games/${id}.js`)).default;
const api = await mount(el, def, { base: '../', next: el.dataset.next, onStart: () => { v?.pause(); call(false); } });
v?.addEventListener('play', () => api.pause());
// 影片播到最後的「換你玩」時，出現真的可以按的按鈕，遊戲框同時發亮
function call(on) { if (now) now.hidden = !on; el.classList.toggle('call', on); }
v?.addEventListener('timeupdate', () => call((!v.paused || v.ended) && v.duration > 20 && v.currentTime > v.duration - 4.4));
now?.addEventListener('click', () => { v.pause(); call(false); el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); el.querySelector('.gplay')?.focus({ preventScroll: true }); });
