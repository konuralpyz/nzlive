// Trip route: photo cards, day tabs and stops you tick off.
// Saved keys: visited:<day>-<stop>  "1" when visited       day  the open tab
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

const D = [
  [
    [
      '09.30',
      'galata2',
      T('Galata Kulesi', 'Galata Tower'),
      T('Sıra kısayken çık, üst kat 360 derece.', 'Go up before the queues. The top floor is 360 degrees.'),
      T(
        'Biletini önceden al. Hafta sonu 10.00’dan sonra kuyruk uzuyor.',
        'Buy your ticket ahead. The line grows after 10:00 on weekends.',
      ),
    ],
    ['walk', T('Yürüyüş, 12 dakika', 'Walk, 12 minutes')],
    [
      '11.00',
      'cart',
      T('Eminönü’de simit', 'Simit in Eminönü'),
      T('Arabadan sıcak simit, yanına çay.', 'Warm simit from the cart, with tea.'),
      T(
        'Süleymaniye’yi görmek için Yeni Cami tarafındaki kıyıya geç.',
        'Cross to the New Mosque side for the Süleymaniye view.',
      ),
    ],
    ['ferry', T('Vapur, 20 dakika', 'Ferry, 20 minutes')],
    [
      '13.00',
      'fish',
      T('Kadıköy Çarşı', 'Kadıköy Market'),
      T('Balıkçılar ve meze dükkânları.', 'Fish stalls and meze shops.'),
      T(
        'Balığı tezgâhtan seç, karşıdaki lokantada pişirsinler.',
        'Pick a fish at the stall and have it cooked across the street.',
      ),
    ],
    ['walk', T('Yürüyüş, 15 dakika', 'Walk, 15 minutes')],
    [
      '17.30',
      'moda',
      T('Moda İskelesi', 'Moda Pier'),
      T('Gün batımı ve çay bahçesi.', 'Sunset and a tea garden.'),
      T(
        'Sahil yolundan yürü. İskelenin önü 18.00’de doluyor.',
        'Take the coast path. The pier fills up by 18:00.',
      ),
    ],
  ],
  [
    [
      '10.00',
      'ferry',
      T('Kadıköy vapuru', 'The Kadıköy ferry'),
      T('Kahvaltıdan sonra karşıya dönüş.', 'Back across after breakfast.'),
      T(
        'Sabah üst güverte boş olur, martılara simit ayır.',
        'The top deck is empty in the morning. Save some simit for the gulls.',
      ),
    ],
    ['ferry', T('Vapur, 25 dakika', 'Ferry, 25 minutes')],
    [
      '11.00',
      'ferry2',
      T('Haydarpaşa önü', 'Passing Haydarpaşa'),
      T('Güvertede kal, fotoğraf zamanı.', 'Stay on deck for the photo.'),
      T('Sol tarafta otur, gar en iyi oradan görünür.', 'Sit on the left for the best view of the station.'),
    ],
    ['walk', T('Yürüyüş, 10 dakika', 'Walk, 10 minutes')],
    [
      '12.30',
      'galata',
      T('Galata sokakları', 'Galata side streets'),
      T('Kalabalıktan uzak ara yollar.', 'Quiet lanes away from the crowds.'),
      T('Kahve için Kamondo Merdivenleri’nde dur.', 'Stop at the Kamondo Stairs for coffee.'),
    ],
  ],
];
let gun = +get('day', 0),
  acik = '';
$('#t').innerHTML = T('İstanbul’da<br>iki gün', 'Two days in<br>Istanbul');
$('#s').textContent = T(
  'Yedi durak, iki vapur, on bir kilometre yürüyüş.',
  'Seven stops, two ferries and eleven kilometers on foot.',
);
$('#a').textContent = T('Fotoğraflar: Unsplash', 'Photos: Unsplash');
function ciz() {
  const d = D[gun],
    k = (i) => `visited:${gun + 1}-${i}`,
    durak = d.map((x, i) => i).filter((i) => d[i].length > 2),
    n = durak.filter((i) => get(k(i))).length;
  $('#g').innerHTML =
    [T('Cumartesi', 'Saturday'), T('Pazar', 'Sunday')]
      .map((x, i) => `<button role="tab" data-g="${i}" aria-selected="${i === gun}">${x}</button>`)
      .join('') + `<span>${n}/${durak.length}</span>`;
  $('#r').innerHTML = d
    .map((x, i) =>
      x.length === 2
        ? `<li class="yol">${ic(x[0])}${x[1]}</li>`
        : `<li class="dur ${get(k(i)) ? 'done' : ''} ${acik === k(i) ? 'acik' : ''}" data-k="${k(i)}">
    <div class="ph"><img src="${I(x[1])}" alt="${x[2]}"><time>${T(x[0], x[0].replace('.', ':'))}</time><i>${ic('check')}</i></div><h2>${x[2]}</h2><p class="d">${x[3]}</p>
    <div class="tip"><p>${x[4]}</p></div><div class="act"><button class="git" aria-pressed="${!!get(k(i))}">${ic('check')}<span>${get(k(i)) ? T('Gezildi', 'Visited') : T('Gezdim', 'Mark visited')}</span></button><button class="ip" aria-expanded="${acik === k(i)}">${T('İpucu', 'Tip')}${ic('down')}</button></div></li>`,
    )
    .join('');
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-g]'),
    li = e.target.closest('.dur');
  if (g) {
    gun = +g.dataset.g;
    set('day', gun);
    acik = '';
    ciz();
    return;
  }
  if (!li) return;
  const k = li.dataset.k;
  if (e.target.closest('.git')) {
    const v = get(k) ? null : 1;
    set(k, v);
    li.classList.toggle('done', !!v);
    li.querySelector('.git').setAttribute('aria-pressed', !!v);
    li.querySelector('.git span').textContent = v ? T('Gezildi', 'Visited') : T('Gezdim', 'Mark visited');
    $('.days span').textContent = `${$$('.done').length}/${$$('.dur').length}`;
  }
  if (e.target.closest('.ip')) {
    const a = li.classList.toggle('acik');
    acik = a ? k : '';
    li.querySelector('.ip').setAttribute('aria-expanded', a);
  }
});
ciz();
