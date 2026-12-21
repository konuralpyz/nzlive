// One classic script, no imports. State lives in localStorage with one key per item, so two people
// sharing the page can change different items without erasing each other's work.
//   item:<id>  the item's name       done:<id>  '1' when it is ticked
//   hide:<id>  '1' when a built-in item was removed

const BUILT_IN = { passport: 'Passport', charger: 'Phone charger', toothbrush: 'Toothbrush' };

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => {
  try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); }
  catch { show('Not saved: this page is full.'); }
};

function items() {
  const all = { ...BUILT_IN };
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('item:')) all[key.slice(5)] = read(key);
  }
  return Object.entries(all).filter(([id]) => read('hide:' + id) !== '1');
}

const list = document.getElementById('list');
const undo = document.getElementById('undo');
let restore = null;

function show(message, onUndo = null) {
  undo.hidden = false;
  undo.querySelector('span').textContent = message;
  undo.querySelector('button').hidden = !onUndo;
  restore = onUndo;
}

function render() {
  const all = items();
  list.replaceChildren(...all.map(([id, name]) => {
    const row = document.createElement('li');
    const label = document.createElement('label');
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: read('done:' + id) === '1' });
    box.onchange = () => { write('done:' + id, box.checked ? '1' : null); count(); };
    // textContent, never innerHTML, for anything a person typed.
    label.append(box, Object.assign(document.createElement('span'), { textContent: name }));
    const remove = Object.assign(document.createElement('button'), { type: 'button', textContent: '×' });
    remove.setAttribute('aria-label', 'Remove ' + name);
    remove.onclick = () => {
      write('hide:' + id, '1');
      render();
      show(name + ' removed.', () => write('hide:' + id, null));
    };
    row.append(label, remove);
    return row;
  }));
  count();
}

function count() {
  const all = items();
  const done = all.filter(([id]) => read('done:' + id) === '1').length;
  document.getElementById('count').textContent = `${done} of ${all.length} packed`;
}

document.getElementById('add').onsubmit = (event) => {
  event.preventDefault();
  const input = document.getElementById('name');
  const name = input.value.trim();
  if (!name) return;
  // A readable id: NotZ shows it in the activity list of a shared page.
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 24);
  write('item:' + slug + '-' + Date.now().toString(36), name);
  input.value = '';
  render();
};

undo.querySelector('button').onclick = () => { restore?.(); undo.hidden = true; render(); };

render();
