// Strength plan: sets, weights and a rest timer that sits above the NotZ bar.
// Saved keys: set:<day>-<exercise>-<n>  "1" when done       weight:<day>-<exercise>  kilograms       day  the open day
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

const M = {
  squat: 'Squat',
  dead: 'Deadlift',
  pull: T('Barfiks', 'Pull-up'),
  bench: 'Bench press',
  db: T('Omuz press', 'Shoulder press'),
};
const P = [
  [
    T('Pzt', 'Mon'),
    T('Alt vücut', 'Lower body'),
    'squat',
    [
      ['squat', 5, 5, 80, 120],
      ['dead', 3, 5, 100, 150],
      ['pull', 4, 8, 0, 90],
    ],
  ],
  [T('Sal', 'Tue')],
  [
    T('Çar', 'Wed'),
    T('Üst vücut', 'Upper body'),
    'bench',
    [
      ['bench', 5, 5, 65, 120],
      ['db', 4, 8, 18, 90],
      ['pull', 4, 8, 0, 90],
    ],
  ],
  [T('Per', 'Thu')],
  [
    T('Cum', 'Fri'),
    T('Tüm vücut', 'Full body'),
    'dead',
    [
      ['dead', 5, 3, 110, 150],
      ['squat', 3, 8, 70, 120],
      ['bench', 3, 8, 55, 90],
    ],
  ],
  [T('Cmt', 'Sat')],
  [T('Paz', 'Sun')],
];
let gun = +get('day', 0),
  kalan = 90,
  son = 90,
  saat = null;
const sk = (e, s) => `set:${gun}-${e}-${s + 1}`,
  kk = (e) => `weight:${gun}-${e}`;
const kilo = (x) => +get(kk(x[0]), x[3]),
  ds = (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
$('#h').textContent = T('8 haftalık güç programı, 3. hafta', '8-week strength plan, week 3');
function ozet() {
  const x = P[gun][3] || [];
  let s = 0,
    t = 0,
    v = 0,
    sure = 0;
  x.forEach((e) => {
    for (let i = 0; i < e[1]; i++) {
      t++;
      sure += e[4] + 45;
      if (get(sk(e[0], i))) {
        s++;
        v += e[2] * kilo(e);
      }
    }
  });
  $('#s').hidden = !x.length;
  $('#s').innerHTML = [
    [`${s}/${t}`, T('set', 'sets')],
    [v.toLocaleString(L), T('kg kaldırıldı', 'kg lifted')],
    [Math.round(sure / 60), T('dakika', 'minutes')],
  ]
    .map((y) => `<div><b>${y[0]}</b><span>${y[1]}</span></div>`)
    .join('');
  const sira = x.find((e) => Array.from({ length: e[1] }, (_, i) => get(sk(e[0], i))).some((y) => !y));
  $('#n').innerHTML = sira
    ? `<b>${M[sira[0]]}</b>${T('sıradaki hareket', 'is up next')}`
    : `<b>${T('Antrenman bitti', 'Workout done')}</b>${T('Eline sağlık.', 'Nice work.')}`;
}
function ciz() {
  const g = P[gun],
    x = g[3];
  $('#t').textContent = x ? g[1] : T('Dinlen', 'Rest day');
  $('#k').src = I(x ? g[2] : 'rack');
  $('#d').hidden = !x;
  $('#w').innerHTML = P.map(
    (p, i) =>
      `<button role="tab" class="${p[3] ? '' : 'r'}" data-g="${i}" aria-selected="${i === gun}">${p[0]}</button>`,
  ).join('');
  $('#l').innerHTML = !x
    ? `<div class="bos"><p>${T('20 dakikalık yürüyüş ya da esneme yeterli. Yarın programa devam.', 'A 20-minute walk or some stretching is enough. Back to the plan tomorrow.')}</p></div>`
    : x
        .map(
          (
            e,
          ) => `<section class="ex" data-e="${e[0]}"><div class="bas"><img src="${I(e[0])}" alt=""><div><h2>${M[e[0]]}</h2><p>${T(`${e[1]} set, ${e[2]} tekrar`, `${e[1]} sets of ${e[2]}`)}</p>
    ${e[3] ? `<div class="kg"><button data-kg="-2.5" aria-label="${T('Azalt', 'Less')}">${ic('minus')}</button><span>${kilo(e).toLocaleString(L)} kg</span><button data-kg="2.5" aria-label="${T('Artır', 'More')}">${ic('plus')}</button></div>` : `<p style="margin-top:8px;color:var(--ink);font-weight:600">${T('Vücut ağırlığı', 'Bodyweight')}</p>`}</div></div>
    <div class="set">${Array.from({ length: e[1] }, (_, i) => {
      const v = !!get(sk(e[0], i));
      return `<button data-s="${i}" aria-pressed="${v}" aria-label="${M[e[0]]}, set ${i + 1}">${v ? ic('check') : i + 1}</button>`;
    }).join('')}</div></section>`,
        )
        .join('');
  ozet();
}
function calis(ac) {
  clearInterval(saat);
  saat = null;
  $('#b').innerHTML = ic(ac ? 'pause' : 'play');
  $('#b').setAttribute('aria-label', ac ? T('Duraklat', 'Pause') : T('Başlat', 'Start'));
  if (ac)
    saat = setInterval(() => {
      kalan--;
      if (kalan <= 0) {
        kalan = son;
        calis(false);
      }
      $('#c').textContent = ds(kalan);
    }, 1000);
}
$('#b').onclick = () => calis(!saat);
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-g]'),
    s = ev.target.closest('[data-s]'),
    k = ev.target.closest('[data-kg]'),
    ex = ev.target.closest('[data-e]');
  if (g) {
    gun = +g.dataset.g;
    set('day', gun);
    calis(false);
    ciz();
  }
  if (!ex) return;
  const e = P[gun][3].find((x) => x[0] === ex.dataset.e);
  if (s) {
    const key = sk(e[0], +s.dataset.s),
      v = !get(key);
    set(key, v ? 1 : null);
    s.setAttribute('aria-pressed', v);
    s.innerHTML = v ? ic('check') : +s.dataset.s + 1;
    ozet();
    if (v) {
      kalan = son = e[4];
      $('#c').textContent = ds(kalan);
      calis(true);
    }
  }
  if (k) {
    set(kk(e[0]), Math.max(0, kilo(e) + +k.dataset.kg));
    ex.querySelector('.kg span').textContent = kilo(e).toLocaleString(L) + ' kg';
    ozet();
  }
});
ciz();
calis(false);
