// month.js: the month view of the notebook (• menu → month, ⌥m), like a bullet journal's month page.
//   left:  one line a day, 'TUE 27', then what you wrote that day:
//          '3 tasks · 1 event · text(the words you wrote without a bullet…)'. Tap a day to open it.
//   right: one column per habit, its name running up and its icon under it, then + to add one.
//          Tap a square: empty (not done) → × (done) → — (skipped) → empty.
//          Tap a habit's name: rename it, change its icon or remove it (this month only).
// A month starts with the habits of the month before it; changing them changes only this month.
// Saved like a day (js/planner.js save), so backup, autosave and auto sync carry it (js/backup.js, js/sync.js):
//   'planner:habits:2026-12' = { habits: [{ id, icon, name }], marks: { '27 mx4a1b': 'done' or 'skip' } }
// On a phone the page scrolls sideways (the habits) and down; nothing is squeezed to fit.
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
  return { habits: from ? from.habits.map((h) => ({ ...h })) : [], marks: {} };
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

function drawMonth(date) {
  const ym = monthOf(date);
  const data = habitsOf(ym);
  const grid = $('month');
  grid.replaceChildren();
  // the habit columns: repeat(0, …) isn't allowed in CSS (it breaks the whole grid), so no habits: no columns at all
  const n = data.habits.length;
  if (n) grid.style.setProperty('--habit-cols', 'repeat(' + n + ', var(--habit-w))');
  else grid.style.removeProperty('--habit-cols');

  // the top row: two empty cells, then each habit (name up, icon under), then +
  grid.append(make('div', 'j-head'), make('div', 'j-head'));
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
  grid.append(add);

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
    when.addEventListener('click', open);

    const { parts, plain } = summary(load(d));
    const line = make('button', 'j-sum');
    line.type = 'button';
    if (parts.length) line.append(make('span', 'j-counts', parts.join(' · ') + (plain ? ' · ' : '')));
    if (plain) line.append(make('span', 'j-text-start', 'text('), make('span', 'j-text', plain), make('span', 'j-text-end', ')'));
    line.title = plain || parts.join(' · ');
    line.addEventListener('click', open);
    grid.append(when, line);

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
  }
  fit();
}

// On a computer the whole month fits in the window: the days share the height (rows at least 16px).
// On a phone (700px wide or less) it scrolls instead, and the rows stay finger-sized (css/style.css).
const PHONE = matchMedia('(max-width: 700px)');
function fit() {
  const grid = $('month');
  grid.style.height = '';
  grid.style.gridTemplateRows = '';
  if (PHONE.matches || view !== 'month') return;
  const days = grid.querySelectorAll('.j-date').length;
  const head = grid.querySelector('.j-head').offsetHeight;
  const room = innerHeight - grid.getBoundingClientRect().top - 12;
  grid.style.gridTemplateRows = 'auto repeat(' + days + ', 1fr)';
  grid.style.height = Math.max(room + scrollY, head + days * 16) + 'px';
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
