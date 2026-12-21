// Budget book: photo categories, a gauge and an expense sheet in a <dialog>.
// Saved keys: expense:<ISO date>  "<category>|<amount>"
// Texts are written as T(turkish, english). The lang attribute in index.html picks one.

const L = document.documentElement.lang;
const T = (tr, en) => (L === 'tr' ? tr : en);
const get = (key, fallback = null) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const set = (key, value) => {
  try {
    value === null ? localStorage.removeItem(key) : localStorage.setItem(key, String(value));
  } catch {}
};
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = (name) => 'img/' + name + '.webp';
const ICONS = {
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  walk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M13 9l-3 4 3 3v5M10 13l-3 7M13 9l3 3h3M13 9l-4 1-2 3"/>',
  ferry: '<path d="M3 14h18l-2.500 5h-13zM6 14V9h12v5M10 9V5h4v4"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>',
  pause: '<path d="M8.500 5.500v13M15.500 5.500v13"/>',
  person: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  book: '<path d="M4 5.500C7 4 10 4.500 12 6c2-1.500 5-2 8-.5v13c-3-1.500-6-1-8 .5-2-1.500-5-2-8-.5zM12 6v13"/>',
};
const ic = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const Q = T(10, 1),
  para = (n) => T(n.toLocaleString('tr') + ' ₺', '$' + n.toLocaleString('en'));
const K = {
  market: [T('Market', 'Groceries'), 600 * Q, 415 * Q],
  ulasim: [T('Ulaşım', 'Transport'), 180 * Q, 92 * Q],
  yemek: [T('Dışarıda yemek', 'Eating out'), 250 * Q, 228 * Q],
  eglence: [T('Eğlence', 'Fun'), 150 * Q, 45 * Q],
};
const ILK = [
  ['market', T('Pazar alışverişi', 'Farmers market'), 42 * Q, T('Bugün', 'Today')],
  ['yemek', T('Akşam yemeği', 'Dinner with Leo'), 68 * Q, T('Dün', 'Yesterday')],
  ['eglence', T('Sinema', 'Cinema'), 25 * Q, T('Dün', 'Yesterday')],
  ['ulasim', T('Metro kartı', 'Metro card'), 20 * Q, T('Pazartesi', 'Monday')],
];
const eklenen = () => {
  const o = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('expense:')) {
        const [c, n] = get(k).split('|');
        if (K[c]) o.push([k, c, +n]);
      }
    }
  } catch {}
  return o.sort((a, b) => (a[0] < b[0] ? 1 : -1));
};
$('#t').textContent = T('Aralık bütçesi', 'December budget');
$('#a').textContent = T('ay sonuna kadar kalan', 'left for the month');
$('#h').textContent = T('Nereye gidiyor?', 'Where it goes');
$('#s').textContent = T('Son harcamalar', 'Latest');
$('[data-x]').innerHTML = ic('close');
$('[data-x]').setAttribute('aria-label', T('Kapat', 'Close'));
$('[data-n="-1"]').innerHTML = ic('minus');
$('[data-n="1"]').innerHTML = ic('plus');
$('[data-n="-1"]').setAttribute('aria-label', T('Azalt', 'Less'));
$('[data-n="1"]').setAttribute('aria-label', T('Artır', 'More'));
function ciz() {
  const e = eklenen(),
    h = {};
  for (const k in K) h[k] = K[k][2];
  e.forEach((x) => (h[x[1]] += x[2]));
  const top = Object.values(K).reduce((a, x) => a + x[1], 0),
    har = Object.values(h).reduce((a, x) => a + x, 0);
  $('#k').textContent = para(top - har);
  $('.yay .d').style.strokeDashoffset = 100 - Math.max(1, Math.min(100, (har / top) * 100));
  $('#i').innerHTML =
    `<div><b>${para(har)}</b><span>${T('harcandı', 'spent')}</span></div><div><b>${para(Math.max(0, Math.round((top - har) / 10)))}</b><span>${T('günlük pay', 'a day to spend')}</span></div>`;
  $('#c').innerHTML = Object.entries(K)
    .map(
      ([k, x]) =>
        `<button data-k="${k}" class="${h[k] > x[1] ? 'asti' : ''}"><img src="${I(k)}" alt=""><div><b>${x[0]}</b><small>${T(`${h[k].toLocaleString('tr')} / ${para(x[1])}`, `${para(h[k])} of ${para(x[1])}`)}</small><span class="ser"><i style="width:${Math.min(100, (h[k] / x[1]) * 100)}%"></i></span></div></button>`,
    )
    .join('');
  $('#l').innerHTML = [...e.map((x) => [x[1], K[x[1]][0], x[2], T('Az önce', 'Just now')]), ...ILK]
    .slice(0, 6)
    .map(
      (x) =>
        `<li><img src="${I(x[0])}" alt=""><div><b>${x[1]}</b><span>${x[3]}</span></div><strong>${para(x[2])}</strong></li>`,
    )
    .join('');
}
let sec = 'market',
  tut = 10 * Q;
const d = $('#d');
const yaz = () => {
  $('output').textContent = para(tut);
};
$('#c').onclick = (e) => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  sec = b.dataset.k;
  tut = 10 * Q;
  $('h3', d).textContent = K[sec][0];
  $('.ek').textContent = T('Harcama ekle', 'Add expense');
  yaz();
  d.showModal();
};
d.onclick = (e) => {
  const n = e.target.closest('[data-n]');
  if (n) {
    tut = Math.max(5 * Q, tut + n.dataset.n * 5 * Q);
    yaz();
  }
  if (e.target === d || e.target.closest('[data-x]')) d.close();
  if (e.target.closest('.ek')) {
    set('expense:' + new Date().toISOString(), sec + '|' + tut);
    d.close();
    ciz();
  }
};
ciz();
