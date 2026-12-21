// Gym notebook: a photo list that opens into detail screens without a router.
// Saved keys: weight:<exercise>  kilograms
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

const H = [
  [
    'goblet',
    T('Bacak', 'Legs'),
    T('Goblet squat', 'Goblet squat'),
    16,
    T(
      'Dambılı göğsüne yakın tut. Ayaklarını rahatça çömelebileceğin kadar aç.',
      'Hold the dumbbell close to your chest. Set your feet wide enough to squat comfortably.',
    ),
    T(
      'Dizlerini ayaklarının yönünde bükerek alçal. Tabanların yerde kalırken ayağa kalk.',
      'Lower with your knees tracking your toes. Stand up with your feet flat on the floor.',
    ),
    T('Topukların kalkıyorsa daha az in.', 'If your heels lift, go less deep.'),
  ],
  [
    'cekis',
    T('Sırt', 'Back'),
    T('Oturarak kablo çekiş', 'Seated cable row'),
    35,
    T(
      'Ayaklarını dayanağa koy. Tutacağı al, omuzlarını rahat bırak.',
      'Put your feet on the platform. Take the handle and relax your shoulders.',
    ),
    T(
      'Gövden sabitken dirseklerini geriye götür. Tutacağı yavaşça geri bırak.',
      'Keep your torso still and drive your elbows back. Return the handle slowly.',
    ),
    T('Çekmek için gövdeni geriye savurma.', 'Don’t swing your body to pull.'),
  ],
  [
    'itis',
    T('Göğüs', 'Chest'),
    T('Makinede göğüs itiş', 'Machine chest press'),
    30,
    T(
      'Koltuğu, tutacaklar göğüs hizana gelecek kadar ayarla. Sırtını yasla.',
      'Set the seat so the handles line up with your chest. Rest your back on the pad.',
    ),
    T(
      'Tutacakları ileri it. Omuzlarını kaldırmadan yavaşça dön.',
      'Press the handles forward. Return slowly without shrugging.',
    ),
    T('Plakalar dönüşte birbirine çarpmasın.', 'Don’t let the plates slam on the way back.'),
  ],
  [
    'rdl',
    T('Kalça', 'Hips'),
    T('Romanian deadlift', 'Romanian deadlift'),
    20,
    T(
      'Dambılları uyluklarının önünde tut. Dizlerini hafifçe bük.',
      'Hold the dumbbells in front of your thighs. Bend your knees slightly.',
    ),
    T(
      'Kalçanı geriye gönder, dambılları bacaklarına yakın indir. Kalçanla doğrul.',
      'Push your hips back and keep the dumbbells close to your legs. Stand up with your hips.',
    ),
    T('Sırtın yuvarlanmadan önce dur.', 'Stop before your back rounds.'),
  ],
];
const m = $('#m'),
  kg = (x) => +get('weight:' + x[0], x[3]);
function liste() {
  m.innerHTML = `<div class="lst"><h1>${T('Bugün ne çalışıyoruz?', 'What are we training today?')}</h1><p>${T('Yapılışı ve son kilon için bir hareket seç.', 'Pick an exercise for the form and your last weight.')}</p>${H.map((x, i) => `<button class="krt" data-i="${i}"><img src="${I(x[0])}" alt=""><div><span>${x[1]}</span><b>${x[2]}</b></div><i>${ic('right')}</i></button>`).join('')}</div>`;
}
function ac(i) {
  const x = H[i],
    s = H[(i + 1) % H.length];
  m.innerHTML = `<div class="foto"><img src="${I(x[0])}" alt=""><button class="ger">${ic('left')}${T('Hareketler', 'Exercises')}</button><h1><span>${x[1]}</span>${x[2]}</h1></div><div class="gvd">
  <section class="kay"><h2>${T('Son kilon', 'Your weight')}</h2><div><button data-d="-1" aria-label="${T('Azalt', 'Less')}">${ic('minus')}</button><output>${kg(x)} kg</output><button data-d="1" aria-label="${T('Artır', 'More')}">${ic('plus')}</button></div></section>
  <section><h2>${T('Başlangıç', 'Setup')}</h2><p>${x[4]}</p></section><section><h2>${T('Hareket', 'Movement')}</h2><p>${x[5]}</p></section><section class="ipu"><p>${x[6]}</p></section>
  <button class="sir" data-i="${(i + 1) % H.length}"><span><small>${T('Sıradaki', 'Next')}</small>${s[2]}</span>${ic('right')}</button></div>`;
  m.onkilo = (d) => {
    set('weight:' + x[0], Math.max(1, kg(x) + +d));
    $('output').textContent = kg(x) + ' kg';
  };
}
m.onclick = (e) => {
  const i = e.target.closest('[data-i]'),
    d = e.target.closest('[data-d]');
  if (i) {
    ac(+i.dataset.i);
    scrollTo(0, 0);
  } else if (d) m.onkilo(d.dataset.d);
  else if (e.target.closest('.ger')) {
    liste();
    scrollTo(0, 0);
  }
};
liste();
