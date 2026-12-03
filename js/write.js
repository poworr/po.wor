// write.js: the write view of .life (life.html): songs, lyrics and stories.
// The list shows every writing. "+ new" opens an empty page; the topic on top is optional.
// The address ends in #write/id while a writing is open, so the browser's back button goes back to the list (#write).
// It's all inside (() => { ... })() so its names (page, load, save, render...) stay apart from js/planner.js.
// Saved in this browser under 'write': a list of { id, title, text }, newest on top
// (and in the backup file with the planner, js/backup.js).

(() => {

const $ = (id) => document.getElementById(id);
const page = $('write-text');

let writings = load();
let open = null;   // the writing on the page, or null on the list
let picked = 0;    // the row j / k is on in the list
const phone = matchMedia('(hover: none)').matches;   // a touch screen, no mouse

function load() {
  try { return JSON.parse(localStorage.getItem('write')) || []; }
  catch (e) { return []; }
}

function save() {
  try {
    stampWritings(writings);   // when each one changed, so the newest wins when syncing (js/backup.js)
    localStorage.setItem('write', JSON.stringify(writings));
    autosave();
  }
  catch (e) { $('write-note').textContent = 'not saved: this browser blocked saving'; }   // like a private window
}

// Is the write view showing? (js/planner.js shows and hides it)
function showing() {
  return !$('write-view').hidden;
}

// The open writing's id, from the end of the address (#write/mx44g8bx), or '' on the list
function openId() {
  return location.hash.startsWith('#write/') ? location.hash.slice('#write/'.length) : '';
}

// ===== Show the list or one writing, from the end of the address =====

function render() {
  // a writing left with no topic and no text goes away
  const id = openId();
  const before = writings.length;
  writings = writings.filter((w) => w.id === id || w.title.trim() || w.text.trim());
  if (writings.length !== before) save();

  open = writings.find((w) => w.id === id) || null;
  $('write-list-view').hidden = !!open;
  $('write-open-view').hidden = !open;

  if (open) {
    $('write-title').value = open.title;
    page.value = open.text;
    count();
    grow();
    window.scrollTo(0, 0);   // start at the top
    if (!open.title && !open.text) $('write-title').focus();   // a new one: start on the topic (enter skips it)
    else if (!phone) page.focus();                             // phones: no keyboard until you tap the text
  } else {
    drawList();
  }
}

function drawList() {
  $('write-list').innerHTML = '';
  picked = Math.max(0, Math.min(picked, writings.length - 1));
  writings.forEach((w, i) => {
    const row = document.createElement('li');
    row.textContent = w.title.trim() || 'untitled';
    if (!w.title.trim()) row.className = 'untitled';
    if (i === picked) row.classList.add('on');
    row.addEventListener('click', () => { location.hash = 'write/' + w.id; });
    $('write-list').appendChild(row);
  });
}

function newWriting() {
  const w = { id: Date.now().toString(36), title: '', text: '' };
  writings.unshift(w);
  picked = 0;
  location.hash = 'write/' + w.id;   // render() runs on hashchange
}

window.addEventListener('hashchange', () => { if (showing()) render(); });
$('write-new').addEventListener('click', newWriting);
$('write-back').addEventListener('click', () => { location.hash = 'write'; });

// ===== Writing =====

// lines, words, and 字 (characters, for Japanese)
function count() {
  const text = page.value;
  const lines = text ? text.split('\n').length : 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  const chars = [...text.replace(/\s/g, '')].length;
  $('write-count').textContent = lines + ' lines  ' + words + ' words  ' + chars + '字';
}

$('write-title').addEventListener('input', () => { open.title = $('write-title').value; save(); });
page.addEventListener('input', () => { open.text = page.value; save(); count(); grow(); });

// The text box grows with the text, so the whole page scrolls
// (instead of a small box scrolling inside the page)
function grow() {
  page.style.height = 'auto';
  page.style.height = page.scrollHeight + 'px';
}

// enter on the topic goes down to the page
$('write-title').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') { event.preventDefault(); page.focus(); }
});

page.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    document.execCommand('insertText', false, '  ');   // two spaces; this way cmd+z still works
  }
});

// ===== Keys =====

document.addEventListener('keydown', (event) => {
  if (!showing() || event.ctrlKey || event.metaKey || event.altKey) return;
  if (open) {
    if (event.key === 'Escape') location.hash = 'write';   // back to the list
    return;
  }
  if (event.target.matches('input, textarea')) return;
  // on the list
  if (event.key === 'n') newWriting();
  else if ((event.key === 'j' || event.key === 'ArrowDown') && picked < writings.length - 1) picked++;
  else if ((event.key === 'k' || event.key === 'ArrowUp') && picked > 0) picked--;
  else if (event.key === 'Enter' && writings[picked]) location.hash = 'write/' + writings[picked].id;
  else return;
  event.preventDefault();
  drawList();
});

// ===== Hold control to see the keys =====

$('write-legend').textContent =
  'on the list\nn  new writing     j k  or  ↑ ↓  move     enter  open' +
  '\n\nwriting\nenter on the topic  go down to the page     tab  two spaces     esc  back to the list' +
  '\n\nthe topic is optional: leave it empty for untitled\na writing with nothing in it goes away';

document.addEventListener('keydown', (event) => {
  if (event.key === 'Control' && showing()) $('write-legend').hidden = false;
});
document.addEventListener('keyup', (event) => { if (event.key === 'Control') $('write-legend').hidden = true; });
window.addEventListener('blur', () => { $('write-legend').hidden = true; });

// ===== Showing the write view =====
// js/planner.js calls this when you pick write, and after an import or the autosave file brings in changes.
// Never while you're typing: a redraw would take the cursor out.
window.showWriting = () => {
  if (document.activeElement === page || document.activeElement === $('write-title')) return;
  const y = window.scrollY;
  writings = load();
  render();
  if (!open) window.scrollTo(0, y);   // on the list: stay where you were
};
if (showing()) showWriting();   // the page opened on the write view (life.html#write)

})();
