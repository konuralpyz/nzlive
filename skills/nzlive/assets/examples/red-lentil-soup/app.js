// Recipe card: servings that rescale the amounts, a shopping list and a timer.
// Saved keys: servings  how many people       have:<ingredient>  "1" when ticked       note  free text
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

const M = [
  ['mercimek', 50, 'g', T('kırmızı mercimek', 'red lentils')],
  ['sogan', 0.25, '', T('soğan', 'onion')],
  ['havuc', 0.25, '', T('havuç', 'carrot')],
  ['salca', 0.25, T('yk', 'tbsp'), T('domates salçası', 'tomato paste')],
  ['su', 300, 'ml', T('su', 'water')],
  ['tereyagi', 10, 'g', T('tereyağı', 'butter')],
  ['pul-biber', 0.25, T('tk', 'tsp'), T('pul biber', 'chili flakes')],
];
const A = [
  [
    'adim1',
    T('Soğanı kavur', 'Soften the onion'),
    T(
      'Zeytinyağında beş dakika çevir, salçayı ekleyip bir dakika daha pişir.',
      'Stir it in olive oil for five minutes. Add the tomato paste for one more.',
    ),
  ],
  [
    'adim2',
    T('Mercimeği ekle', 'Add the lentils'),
    T(
      'Mercimeği yıka. Doğranmış havuç ve suyla birlikte tencereye koy.',
      'Rinse them, then add to the pot with the carrot and water.',
    ),
  ],
  [
    'adim3',
    T('Kısık ateşte pişir', 'Let it simmer'),
    T('Mercimek dağılana kadar, arada karıştırarak.', 'Until the lentils fall apart. Stir now and then.'),
    25,
  ],
  [
    'adim4',
    T('Pürüzsüz yap, servis et', 'Blend and serve'),
    T(
      'Blenderdan geçir. Üstüne kızdırılmış pul biberli tereyağı ve limon.',
      'Blend until smooth. Finish with chili butter and lemon.',
    ),
  ],
];
let k = +get('servings', 4),
  saat = null,
  bitis = 0;
const sayi = (n) => {
  const f = { 0.25: '¼', 0.5: '½', 0.75: '¾' },
    t = Math.floor(n),
    r = f[n - t];
  return r ? (t || '') + r : (Math.round(n * 10) / 10).toLocaleString(L);
};
$('#t').innerHTML = T('Mercimek<br>çorbası', 'Red lentil<br>soup');
$('#m').textContent = T('Malzemeler', 'Ingredients');
$('#y').textContent = T('Yapılışı', 'Method');
$('#n').textContent = T('Senin notun', 'Your note');
$('#b').innerHTML = [
  [T('35 dk', '35 min'), T('toplam', 'total')],
  [T('Kolay', 'Easy'), T('tek tencere', 'one pot')],
  [T('3 gün', '3 days'), T('dolapta durur', 'in the fridge')],
]
  .map((x) => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`)
  .join('');
$('#az').innerHTML = ic('minus');
$('#art').innerHTML = ic('plus');
$('#az').setAttribute('aria-label', T('Kişi azalt', 'Fewer servings'));
$('#art').setAttribute('aria-label', T('Kişi artır', 'More servings'));
$('#a').innerHTML = A.map(
  (x) =>
    `<li><img src="${I(x[0])}" alt=""><h3>${x[1]}</h3><p>${x[2]}</p>${x[3] ? `<button class="say" id="z">${ic('clock')}<span>${T(`${x[3]} dakika kur`, `Set ${x[3]} minutes`)}</span></button>` : ''}</li>`,
).join('');
const ciz = () => {
  $('#k').textContent = k;
  $('#l').innerHTML = M.map((x) => {
    const v = !!get('have:' + x[0]);
    return `<li><button data-m="${x[0]}" aria-pressed="${v}"><i>${ic('check')}</i><span>${x[3]}</span><b>${sayi(x[1] * k)} ${x[2]}</b></button></li>`;
  }).join('');
};
$('.kis').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  k = Math.max(1, Math.min(12, k + (b.id === 'art' ? 1 : -1)));
  set('servings', k);
  ciz();
};
$('#l').onclick = (e) => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  const v = !get('have:' + b.dataset.m);
  set('have:' + b.dataset.m, v ? 1 : null);
  b.setAttribute('aria-pressed', v);
};
$('#z').onclick = () => {
  const z = $('#z'),
    s = $('span', z);
  if (saat) {
    clearInterval(saat);
    saat = null;
    z.removeAttribute('data-on');
    s.textContent = T('25 dakika kur', 'Set 25 minutes');
    return;
  }
  bitis = Date.now() + 25 * 60000;
  z.setAttribute('data-on', '');
  const f = () => {
    const r = Math.max(0, Math.round((bitis - Date.now()) / 1000));
    s.textContent = r
      ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`
      : T('Hazır, tadına bak', 'Ready, taste it');
    if (!r) {
      clearInterval(saat);
      saat = null;
    }
  };
  f();
  saat = setInterval(f, 1000);
};
const x = $('#x');
x.value = get('note', '');
x.placeholder = T('Ör. biraz kimyon ekle', 'e.g. try it with a little cumin');
x.setAttribute('aria-label', T('Senin notun', 'Your note'));
let tz;
x.oninput = () => {
  clearTimeout(tz);
  tz = setTimeout(() => set('note', x.value), 500);
};
ciz();
