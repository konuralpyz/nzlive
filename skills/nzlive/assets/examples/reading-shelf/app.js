// Reading shelf: a cover shelf with progress for every book.
// Saved keys: page:<book>  current page       book  the open book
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

const K = [
  [
    'fener',
    T('Ay Doğunca Fener', 'The Lighthouse at Moonrise'),
    'Ada Winter',
    312,
    186,
    T(
      'Işık gemiler içindi ama en çok ona yarıyordu.',
      'The light was meant for ships, but it helped her most.',
    ),
  ],
  [
    'palto',
    T('Kırmızı Palto', 'The Red Coat'),
    'Jonas Reed',
    248,
    248,
    T('Ağaç bütün kış o paltoyu giydi.', 'The tree wore that coat all winter.'),
  ],
  [
    'limon',
    T('Limon Penceresi', 'A Window of Lemons'),
    'Lucia Marino',
    276,
    64,
    T('Sabah önce kokusu geldi, sonra ışığı.', 'Morning came as a scent first, then as light.'),
  ],
  [
    'tren',
    T('Son Gece Treni', 'The Last Night Train'),
    'Viktor Hale',
    398,
    0,
    T('Köprü bitene kadar kimse konuşmadı.', 'Nobody spoke until the bridge was behind them.'),
  ],
  [
    'yuzucu',
    T('Fokun Yılı', 'Year of the Seal'),
    'Noor Selim',
    184,
    184,
    T('Kıyı küçüldükçe düşünceleri de küçüldü.', 'As the shore grew smaller, so did her worries.'),
  ],
  [
    'kagitev',
    T('Kâğıt Ev', 'The Paper House'),
    'Kenji Mori',
    220,
    0,
    T('Katlanan her duvar bir odayı saklıyordu.', 'Every folded wall was hiding a room.'),
  ],
];
let sec = get('book', 'fener');
const sy = (x) => +get('page:' + x[0], x[4]);
$('#h1').textContent = T('Bu yılın rafı', 'This year’s shelf');
$('#h2').textContent = T('Bu hafta 148 sayfa', '148 pages this week');
$('#h3').textContent = T('Altını çizdiğin', 'You underlined');
$('#w').innerHTML = T('Pt Sa Ça Pe Cu Ct Pz', 'Mo Tu We Th Fr Sa Su')
  .split(' ')
  .map((g, i) => {
    const v = [20, 34, 12, 4, 26, 41, 15][i];
    return `<div class="${v === 41 ? 'b' : ''}"><i style="height:${v * 2.9}px"></i>${g}</div>`;
  })
  .join('');
$('#g').innerHTML = ic('minus');
$('#g').setAttribute('aria-label', T('10 sayfa geri al', 'Take back 10 pages'));
function ciz(kitap) {
  const x = K.find((k) => k[0] === sec) || K[0],
    n = sy(x),
    y = Math.round((n / x[3]) * 100);
  if (kitap !== false) {
    $('#ar').src = $('#kp').src = I(x[0]);
    $('#t').textContent = x[1];
    $('#y').textContent = x[2];
    $('#q').textContent = x[5];
    $('#qs').textContent = x[1];
  }
  $('#s').textContent = T(`${n} / ${x[3]}`, `${n} / ${x[3]}`);
  $('#n').textContent = T('%' + y, y + '%');
  $('#p').style.width = y + '%';
  $('#o').innerHTML =
    n >= x[3]
      ? ic('check') + T('Bitirdin', 'Finished')
      : ic('book') + T('10 sayfa okudum', 'I read 10 pages');
  $('#r').innerHTML = K.map(
    (k) =>
      `<button data-k="${k[0]}" aria-pressed="${k[0] === x[0]}"><i><img src="${I(k[0])}" alt=""></i><b>${k[1]}</b><span>${sy(k) >= k[3] ? T('Bitti', 'Finished') : sy(k) ? T('Okunuyor', 'Reading') : T('Sırada', 'Up next')}</span></button>`,
  ).join('');
}
$('#r').onclick = (e) => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  const s = $('#r').scrollLeft;
  sec = b.dataset.k;
  set('book', sec);
  ciz();
  $('#r').scrollLeft = s;
  scrollTo({ top: 0, behavior: 'smooth' });
};
const ekle = (d) => {
  const x = K.find((k) => k[0] === sec) || K[0],
    s = $('#r').scrollLeft;
  set('page:' + x[0], Math.max(0, Math.min(x[3], sy(x) + d)));
  ciz(false);
  $('#r').scrollLeft = s;
};
$('#o').onclick = () => ekle(10);
$('#g').onclick = () => ekle(-10);
ciz();
