// month.js: the month view of the notebook (• menu → month, ⌥m), like a bullet journal's month page.
//   left:  one line a day, 'TUE 27', then what you wrote that day:
//          '3 tasks · 1 event · text(the words you wrote without a bullet…)'. Tap a day to open it.
// Two halves like an open book: the days on the left page, the habits and the sleep on the right.
//   right: one column per habit, its name running up and its icon under it, then + to add one.
//          Tap a square: empty (not done) → × (done) → — (skipped) → empty.
//          Tap a habit's name: rename it, change its icon or remove it (this month only).
//          Then sleep: how long you slept, 1 to 24 hours, a dot a day joined by a line down the month.
//          Click a date to pick it, then drag on the sleep area, or type the hours (7.5) and press Enter.
//          (Click what you wrote to open the day.) Half hours. The hours are written at the end of the row.
// A month starts with the habits of the month before it; changing them changes only this month.
// Saved like a day (js/planner.js save), so backup, autosave and auto sync carry it (js/backup.js, js/sync.js):
//   'planner:habits:2026-12' = { habits: [{ id, icon, name }], marks: { '27 mx4a1b': 'done' or 'skip' }, sleep: { '27': 7.5 } }
// On a phone each half fills the screen: swipe and it snaps to the other page; nothing is squeezed to fit.
// On a computer the whole month fits in the window, and the po.wor header is hidden (css/style.css .month-full).

(() => {

const $ = (id) => document.getElementById(id);
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];   // getDay(): 0 is Sunday
const ICONS = ['🚶', '🏃', '🚴', '🏊', '🧘', '🏋️', '⚽', '🛌',
               '💧', '☕', '🍎', '🥗', '🍳', '🍺', '🚭', '💊',
               '📖', '✏️', '💻', '🎸', '🎨', '🌐', '🧠', '📝',
               '📵', '🧹', '🪴', '💰', '🙏', '☀️', '🌙', '❤️'];
const NEXT = { '': 'done', done: 'skip', skip: '' };   // what a tap on a square makes it

// ===== Saved =====
const monthOf = (date) => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');   // '2026-12'
const read = (ym) => { try { return JSON.parse(load('habits:' + ym)); } catch (e) { return null; } };   // js/planner.js load

// This month's habits, or (not changed yet) a copy of the last month before it that has some
function habitsOf(ym) {
  const own = read(ym);
  if (own) return own;
  const earlier = Object.keys(localStorage)
    .filter((k) => k.startsWith('planner:habits:') && k.slice('planner:habits:'.length) < ym)
    .sort().pop();
  const from = earlier && read(earlier.slice('planner:habits:'.length));
  return { habits: from ? from.habits.map((h) => ({ ...h })) : [], marks: {}, sleep: {} };
}
const keep = (ym, data) => save('habits:' + ym, JSON.stringify(data));   // js/planner.js save: stamps it and syncs

// ===== One line a day: what you wrote, counted =====
const KINDS = [   // [what the line starts with, one, many]
  [/^[•×] /, 'task', 'tasks'],
  [/^[○⊗] /, 'event', 'events'],
  [/^– /, 'note', 'notes'],
  [/^= /, 'mood', 'moods'],
  [/^[◯◎□◌·] /, 'idea', 'ideas']   // js/ideas.js
];
function summary(text) {
  const counts = KINDS.map(() => 0);
  const plain = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || /^(---|<hr\s*\/?>)$/i.test(line)) continue;
    const k = KINDS.findIndex(([start]) => start.test(line));
    if (k >= 0) counts[k]++;
    else if (line.replace(/<[^>]*>/g, '').trim()) plain.push(line.replace(/<[^>]*>/g, '').trim());   // <h2>…</h2>: only the words
  }
  const parts = KINDS.map(([, one, many], k) => counts[k] && counts[k] + ' ' + (counts[k] === 1 ? one : many)).filter(Boolean);
  return { parts, plain: plain.join(' / ') };
}

// ===== Draw =====
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

const LEAST = 1, MOST = 24;   // the sleep scale, in hours
const hoursText = (h) => (h === undefined ? '' : String(h));   // 7.5, 8
let picked = null;   // { ym, n }: the date picked for sleep
let typed = null;    // the hours typed so far for it ('7.' …), or null
let shown = null;    // { ym, data } of the month on screen

function drawMonth(date) {
  const ym = monthOf(date);
  const data = habitsOf(ym);
  data.sleep ||= {};   // months saved before sleep
  shown = { ym, data };
  if (picked && picked.ym !== ym) { picked = null; typed = null; }
  const grid = $('month');
  grid.replaceChildren();
  // the habit columns: repeat(0, …) isn't allowed in CSS (it breaks the whole grid), so no habits: no columns at all
  const n = data.habits.length;
  grid.style.setProperty('--habits', n);   // the phone's right page fills the screen (css/style.css)
  if (n) grid.style.setProperty('--habit-cols', 'repeat(' + n + ', var(--habit-w))');
  else grid.style.removeProperty('--habit-cols');

  // the top row: two empty cells, the spine, each habit (name up, icon under), +, the sleep scale, h
  grid.append(make('div', 'j-head j-page-left'), make('div', 'j-head'), make('div', 'j-head j-gutter j-page-right'));
  data.habits.forEach((habit) => {
    const head = make('button', 'j-head j-habit');
    head.type = 'button';
    head.title = habit.name + ': rename, change the icon or remove';
    head.append(make('span', 'j-habit-name', habit.name), make('span', 'j-habit-icon', habit.icon));
    head.addEventListener('click', () => editHabit(ym, habit.id));
    grid.append(head);
  });
  const add = make('button', 'j-head j-add', '+');
  add.type = 'button';
  add.title = 'add a habit';
  add.setAttribute('aria-label', 'add a habit');
  add.addEventListener('click', () => editHabit(ym, null));
  const scale = make('div', 'j-head j-sleep-head');
  scale.append(make('span', 'j-sleep-title', 'sleep'));
  for (const h of [1, 6, 12, 18, 24]) {
    const label = make('span', 'j-sleep-hour', h);
    label.style.left = (h - LEAST) / (MOST - LEAST) * 100 + '%';
    scale.append(label);
  }
  grid.append(add, scale, make('div', 'j-head j-hours', 'h'));

  // one row a day
  const today = keyOf(new Date());   // js/planner.js
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= days; n++) {
    const d = new Date(date.getFullYear(), date.getMonth(), n);
    const open = () => { day = d; view = 'day'; render(); };   // js/planner.js: open that day
    const when = make('button', 'j-date', WEEKDAYS[d.getDay()] + ' ' + n);
    when.type = 'button';
    when.classList.toggle('today', keyOf(d) === today);
    when.classList.toggle('weekend', d.getDay() === 0 || d.getDay() === 6);
    when.classList.toggle('picked', !!picked && picked.n === n);
    when.title = 'pick for sleep: then drag on the sleep area, or type the hours';
    when.addEventListener('click', () => pick(n));

    const { parts, plain } = summary(load(d));
    const line = make('button', 'j-sum');
    line.type = 'button';
    if (parts.length) line.append(make('span', 'j-counts', parts.join(' · ') + (plain ? ' · ' : '')));
    if (plain) line.append(make('span', 'j-text-start', 'text('), make('span', 'j-text', plain), make('span', 'j-text-end', ')'));
    line.title = plain || parts.join(' · ');
    line.addEventListener('click', open);
    grid.append(when, line, make('div', 'j-gutter'));

    for (const habit of data.habits) {
      const key = n + ' ' + habit.id;
      const mark = make('button', 'j-mark');
      mark.type = 'button';
      const show = () => {
        const state = data.marks[key] || '';
        mark.dataset.mark = state;
        mark.setAttribute('aria-label', habit.name + ', ' + WEEKDAYS[d.getDay()] + ' ' + n + ': ' + (state === 'done' ? 'done' : state === 'skip' ? 'skipped' : 'not done'));
      };
      show();
      mark.addEventListener('click', () => {
        const state = NEXT[data.marks[key] || ''];
        if (state) data.marks[key] = state; else delete data.marks[key];
        keep(ym, data);   // the first mark also keeps this month's habits as they are
        show();
      });
      grid.append(mark);
    }
    grid.append(make('div', 'j-end'));   // under the +
    const sleep = make('div', 'j-sleep');
    sleep.dataset.n = n;
    sleep.classList.toggle('picked', !!picked && picked.n === n);
    if (data.sleep[n] !== undefined) {
      const dot = make('span', 'j-sleep-dot');
      dot.style.left = (data.sleep[n] - LEAST) / (MOST - LEAST) * 100 + '%';
      sleep.append(dot);
    }
    const hours = make('div', 'j-hours', picked && picked.n === n && typed !== null ? typed + '▏' : hoursText(data.sleep[n]));
    hours.dataset.n = n;
    grid.append(sleep, hours);
  }
  fit();
}

// ===== Sleep =====
// Pick a date (again: unpick), then drag on the sleep area or type the hours
function pick(n) {
  picked = picked && picked.n === n ? null : { ym: shown.ym, n };
  typed = null;
  render();
}
function setSleep(n, hours) {
  const { ym, data } = shown;
  if (hours === null) delete data.sleep[n];
  else data.sleep[n] = Math.min(MOST, Math.max(LEAST, Math.round(hours * 2) / 2));   // half hours, 1 to 24
  keep(ym, data);
}
// x on the sleep area → hours
function hoursAt(event) {
  const cell = $('month').querySelector('.j-sleep');
  const box = cell.getBoundingClientRect();
  return LEAST + (event.clientX - box.left) / box.width * (MOST - LEAST);
}
let dragging = false;
$('month').addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.j-sleep')) return;
  if (!picked) { showNote('click a date first, then drag its sleep'); return; }   // js/planner.js
  dragging = true;
  event.target.closest('.j-sleep').setPointerCapture(event.pointerId);
  event.preventDefault();
  setSleep(picked.n, hoursAt(event));
  render();
});
$('month').addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const n = picked.n, before = shown.data.sleep[n];
  setSleep(n, hoursAt(event));
  if (shown.data.sleep[n] !== before) moveDot(n);   // only the dot and the line move while you drag
});
const stopDrag = () => { if (dragging) { dragging = false; render(); } };
$('month').addEventListener('pointerup', stopDrag);
$('month').addEventListener('pointercancel', stopDrag);
function moveDot(n) {
  const cell = $('month').querySelector('.j-sleep[data-n="' + n + '"]');
  let dot = cell.querySelector('.j-sleep-dot');
  if (!dot) dot = cell.appendChild(make('span', 'j-sleep-dot'));
  dot.style.left = (shown.data.sleep[n] - LEAST) / (MOST - LEAST) * 100 + '%';
  $('month').querySelector('.j-hours[data-n="' + n + '"]').textContent = hoursText(shown.data.sleep[n]);
  drawLine();
}
// Typing while a date is picked: 7.5 Enter. Backspace takes a digit away; empty + Enter clears it; esc lets go.
document.addEventListener('keydown', (event) => {
  if (view !== 'month' || !picked || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.matches('input, textarea, select') || $('habit-box').open) return;
  const k = event.key;
  if (/^[0-9.]$/.test(k)) typed = ((typed ?? '') + k).slice(0, 4);
  else if (k === 'Backspace') typed = (typed ?? hoursText(shown.data.sleep[picked.n])).slice(0, -1);
  else if (k === 'Enter') {
    if (typed !== null) {
      const h = parseFloat(typed);
      setSleep(picked.n, typed === '' ? null : Number.isFinite(h) ? h : shown.data.sleep[picked.n] ?? null);
    }
    typed = null;
  } else if (k === 'Escape') { picked = null; typed = null; }
  else return;
  event.preventDefault();
  event.stopImmediatePropagation();   // not the notebook's own keys (js/planner.js)
  render();
}, true);

// The line joining the dots, drawn over the sleep column (redrawn when the rows change size)
function drawLine() {
  const grid = $('month');
  grid.querySelector('.j-sleep-line')?.remove();
  if (!shown) return;
  const top = grid.getBoundingClientRect();
  const points = [...grid.querySelectorAll('.j-sleep')].filter((c) => shown.data.sleep[c.dataset.n] !== undefined).map((c) => {
    const b = c.getBoundingClientRect();
    const h = shown.data.sleep[c.dataset.n];
    return (b.left - top.left + (h - LEAST) / (MOST - LEAST) * b.width).toFixed(1) + ',' + (b.top - top.top + b.height / 2).toFixed(1);
  });
  if (points.length < 2) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'j-sleep-line');
  svg.setAttribute('width', grid.scrollWidth);
  svg.setAttribute('height', grid.scrollHeight);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  line.setAttribute('points', points.join(' '));
  svg.append(line);
  grid.append(svg);
}

// On a computer the whole month fits in the window: the days share the height (rows at least 16px).
// On a phone (700px wide or less) it scrolls instead, and the rows stay finger-sized (css/style.css).
const PHONE = matchMedia('(max-width: 700px)');
function fit() {
  const grid = $('month');
  grid.style.height = '';
  grid.style.gridTemplateRows = '';
  if (view !== 'month') return;
  if (PHONE.matches) { drawLine(); return; }
  const days = grid.querySelectorAll('.j-date').length;
  const head = grid.querySelector('.j-head').offsetHeight;
  const room = innerHeight - grid.getBoundingClientRect().top - 12;
  grid.style.gridTemplateRows = 'auto repeat(' + days + ', 1fr)';
  grid.style.height = Math.max(room + scrollY, head + days * 16) + 'px';
  drawLine();
}
addEventListener('resize', fit);
PHONE.addEventListener('change', () => { if (view === 'month') render(); });

// ===== Add, rename, change the icon, remove: a small box =====
const box = $('habit-box');
let editing = null;   // { ym, id } (id null: a new habit)
let icon = ICONS[0];

for (const i of ICONS) {
  const b = make('button', 'habit-icon', i);
  b.type = 'button';
  b.addEventListener('click', () => { icon = i; showIcons(); });
  $('habit-icons').append(b);
}
function showIcons() {
  for (const b of $('habit-icons').children) b.setAttribute('aria-pressed', b.textContent === icon);
}
function editHabit(ym, id) {
  const habit = id && habitsOf(ym).habits.find((h) => h.id === id);
  editing = { ym, id };
  icon = habit ? habit.icon : ICONS[0];
  $('habit-name').value = habit ? habit.name : '';
  $('habit-title').textContent = habit ? 'habit (this month)' : 'new habit';
  $('habit-remove').hidden = !habit;
  showIcons();
  box.showModal();
  $('habit-name').focus();
}
$('habit-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('habit-name').value.trim();
  if (!name) { $('habit-name').focus(); return; }
  const data = habitsOf(editing.ym);
  const habit = data.habits.find((h) => h.id === editing.id);
  if (habit) Object.assign(habit, { name, icon });
  else data.habits.push({ id: Date.now().toString(36), icon, name });
  keep(editing.ym, data);
  box.close();
  render();
});
$('habit-remove').addEventListener('click', () => {
  const data = habitsOf(editing.ym);
  data.habits = data.habits.filter((h) => h.id !== editing.id);   // its marks stay saved, unseen
  keep(editing.ym, data);
  box.close();
  render();
});
$('habit-cancel').addEventListener('click', () => box.close());
box.addEventListener('click', (event) => { if (event.target === box) box.close(); });

window.drawMonth = drawMonth;   // js/planner.js renderMonth
if (view === 'month') render();   // the page opened on the month: it drew before this file was here

})();
