// month.js: the month view of the notebook (• menu → month, ⌥m), like a bullet journal's month page.
//   left:  one line a day, 'TUE 27', then what you wrote that day:
//          '3 tasks · 1 event · text(the words you wrote without a bullet…)'. Tap a day to open it.
// Two halves like an open book: the days on the left page, the habits and the sleep on the right.
//   right: one column per habit, its name running up and its icon under it, then + to add one.
//          Tap a square: empty (not done) → × (done) → – (skipped) → empty.
//          Tap a habit's name: rename it, change its icon or remove it (this month only).
//          Then sleep: how long you slept, 1 to 24 hours, a dot a day joined by a line down the month.
//          Press on a day's sleep row and drag: the dot follows (half hours).
//          The hours are written at the end of the row: click them to type (7.5, Enter). Click a date to open the day.
//          A habit named code, CS, music or reading is done by itself on a day with a done task (×) of its kind,
//          and journal on a day with anything written on its page (js/habits.js).
//          Under each icon: 🔥 days in a row; the last row: days done this month.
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

// A habit on a day: what you tapped, else done when that day's page does it by itself (js/habits.js autoDone).
// Earlier months: the same habit by id, or by name. months: a cache of read(), for one drawing.
function stateOn(habit, date, months) {
  const ym = monthOf(date);
  const data = ym === shown.ym ? shown.data : (months[ym] ??= read(ym));
  const same = data && (data.habits.find((h) => h.id === habit.id) || data.habits.find((h) => h.name === habit.name));
  const tapped = same && data.marks[date.getDate() + ' ' + same.id];
  return tapped || (autoDone(habit.name, load(date), stepKind) ? 'done' : '');   // js/planner.js load
}

// ===== One line a day: what you wrote, counted =====
const KINDS = [   // [what the line starts with, one, many]
  [/^[•×] /, 'task', 'tasks'],
  [/^[○⊗] /, 'event', 'events'],
  [/^– /, 'note', 'notes'],
  [/^= /, 'mood', 'moods'],
  [/^› /, 'moved', 'moved'],   // planned on another day (js/week.js)
  [/^[◯◎□◌·] /, 'idea', 'ideas']   // js/ideas.js
];
function summary(text) {
  const counts = KINDS.map(() => 0);
  let done = 0, crossed = 0;   // tasks: clicked done (×), struck through (~~…~~)
  const plain = [];
  for (const raw of text.split('\n')) {
    const line = plainMarks(raw).trim();   // js/board.js: without the circles
    if (!line || /^(---|<hr\s*\/?>)$/i.test(line)) continue;
    const k = KINDS.findIndex(([start]) => start.test(line));
    if (k === 0 && /~~.+~~/.test(line)) crossed++;
    else if (k === 0 && line[0] === '×') done++;
    if (k >= 0) counts[k]++;
    else if (line.replace(/<[^>]*>/g, '').trim()) plain.push(line.replace(/<[^>]*>/g, '').trim());   // <h2>…</h2>: only the words
  }
  const parts = KINDS.map(([, one, many], k) => counts[k] && counts[k] + ' ' + (counts[k] === 1 ? one : many)).filter(Boolean);
  if (counts[0]) parts.splice(1, 0, ...[done && done + ' done', crossed && crossed + ' crossed out'].filter(Boolean));   // 3 tasks · 2 done · 1 crossed out
  return { parts, plain: plain.join(' / ') };
}

// ===== Draw =====
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

const LEAST = 4, MOST = 10;   // the sleep scale, in hours: more or less sits at the edge, the number says how much
// where h hours sits across the sleep area, in %: half an hour of room each side, so 4 and 10 aren't on the edge
const across = (h) => (Math.min(MOST, Math.max(LEAST, h)) - LEAST + 0.5) / (MOST - LEAST + 1) * 100;
const hoursText = (h) => (h === undefined ? '' : String(h));   // 7.5, 8
let shown = null;    // { ym, data } of the month on screen

function drawMonth(date) {
  const ym = monthOf(date);
  const data = habitsOf(ym);
  data.sleep ||= {};   // months saved before sleep
  shown = { ym, data };
  const grid = $('month');
  grid.replaceChildren();
  // the habit columns: repeat(0, …) isn't allowed in CSS (it breaks the whole grid), so no habits: no columns at all
  const n = data.habits.length;
  grid.style.setProperty('--habits', n);   // the phone's right page fills the screen (css/style.css)
  if (n) grid.style.setProperty('--habit-cols', 'repeat(' + n + ', var(--sq))');   // a square each
  else grid.style.removeProperty('--habit-cols');

  // each habit's streak (under its icon, this month only) and done days (the last row), drawn again after a tap
  const months = {};
  const thisMonth = ym === monthOf(new Date());
  const tally = {};
  const recount = (habit) => {
    const t = tally[habit.id];
    let done = 0;
    for (let n = 1; n <= new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(); n++)
      if (stateOn(habit, new Date(date.getFullYear(), date.getMonth(), n), months) === 'done') done++;
    t.count.textContent = done;
    t.count.title = habit.name + ': done ' + done + (done === 1 ? ' day' : ' days') + ' this month';
    const run = thisMonth ? streak((d) => stateOn(habit, d, months), new Date()) : 0;   // js/habits.js
    t.streak.replaceChildren(...(run ? [make('span', '', '🔥'), make('span', '', run)] : []));
    t.streak.title = run ? run + (run === 1 ? ' day' : ' days') + ' in a row' : '';
  };
  for (const habit of data.habits) tally[habit.id] = { streak: make('span', 'j-habit-streak'), count: make('div', 'j-count') };

  // the top row: the month on the left page, the spine, each habit (name up, icon under), +, the sleep scale, h
  const title = make('div', 'j-head j-title j-page-left', format(date, { month: 'long', year: 'numeric' }).toUpperCase());   // js/planner.js
  grid.append(title, make('div', 'j-head j-gutter j-page-right'));
  data.habits.forEach((habit) => {
    const head = make('button', 'j-head j-habit');
    head.type = 'button';
    head.title = habit.name + ': rename, change the icon or remove';
    head.append(make('span', 'j-habit-name', habit.name), make('span', 'j-habit-icon', habit.icon), tally[habit.id].streak);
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
  for (let h = LEAST; h <= MOST; h++) {
    const label = make('span', 'j-sleep-hour', h);
    label.style.left = across(h) + '%';
    scale.append(label);
  }
  grid.append(add, scale, make('div', 'j-head j-hours', 'h'));

  // one row a day
  const today = keyOf(new Date());   // js/planner.js
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= days; n++) {
    const d = new Date(date.getFullYear(), date.getMonth(), n);
    const open = () => { day = d; view = 'day'; render(); };   // js/planner.js: open that day
    const when = make('button', 'j-date');
    when.append(make('span', 'j-wd', WEEKDAYS[d.getDay()]), make('span', 'j-dn', n));   // the numbers line up on the right
    when.type = 'button';
    when.classList.toggle('today', keyOf(d) === today);
    when.classList.toggle('weekend', d.getDay() === 0 || d.getDay() === 6);
    when.addEventListener('click', open);
    when.dataset.n = n;   // the keys below find a day's cells by it

    const text = load(d);
    const { parts, plain } = summary(text);
    const line = make('button', 'j-sum');
    line.dataset.n = n;
    line.type = 'button';
    if (parts.length) line.append(make('span', 'j-counts', parts.join(' · ') + (plain ? ' · ' : '')));
    if (plain) line.append(make('span', 'j-text-start', 'text ('), make('span', 'j-text', plain), make('span', 'j-text-end', ')'));
    line.title = plain || parts.join(' · ');
    line.addEventListener('click', open);
    grid.append(when, line, make('div', 'j-gutter'));

    for (const habit of data.habits) {
      const key = n + ' ' + habit.id;
      const mark = make('button', 'j-mark');
      mark.dataset.n = n;
      mark.type = 'button';
      const task = autoDone(habit.name, text, stepKind);   // what on that day's page does it by itself (js/habits.js)
      const now = () => data.marks[key] || (task ? 'done' : '');
      const show = () => {
        const state = now();
        mark.dataset.mark = state;
        mark.title = task && !data.marks[key] ? 'from: ' + task : '';
        mark.setAttribute('aria-label', habit.name + ', ' + WEEKDAYS[d.getDay()] + ' ' + n + ': ' + (state === 'done' ? 'done' : state === 'skip' ? 'skipped' : 'not done'));
      };
      show();
      mark.addEventListener('click', () => {
        const state = NEXT[now()];
        if (state && !(state === 'done' && task)) data.marks[key] = state; else delete data.marks[key];   // done by a task: nothing to keep
        keep(ym, data);   // the first mark also keeps this month's habits as they are
        show();
        recount(habit);
      });
      grid.append(mark);
    }
    grid.append(make('div', 'j-end'));   // under the +
    const sleep = make('div', 'j-sleep');
    sleep.dataset.n = n;
    if (data.sleep[n] !== undefined) {
      const dot = make('span', 'j-sleep-dot');
      dot.style.left = across(data.sleep[n]) + '%';
      sleep.append(dot);
    }
    const hours = make('button', 'j-hours', hoursText(data.sleep[n]));
    hours.type = 'button';
    hours.dataset.n = n;
    hours.title = 'type the hours you slept';
    hours.addEventListener('click', () => typeHours(hours, n));
    grid.append(sleep, hours);
  }
  // the last row: how many days each habit was done this month
  if (data.habits.length) {
    grid.append(make('div', 'j-foot j-foot-label', 'done this month'), make('div', 'j-foot j-gutter'));
    for (const habit of data.habits) { grid.append(tally[habit.id].count); recount(habit); }
    grid.append(make('div', 'j-foot j-foot-end'));
  }
  fit();
}

// ===== Sleep =====
function setSleep(n, hours) {
  const { ym, data } = shown;
  if (hours === null) delete data.sleep[n];
  else data.sleep[n] = Math.min(24, Math.max(1, Math.round(hours * 2) / 2));   // half hours, 1 to 24 (typed)
  keep(ym, data);
}
// x on the sleep area → hours
function hoursAt(event) {
  const cell = $('month').querySelector('.j-sleep');
  const box = cell.getBoundingClientRect();
  const h = LEAST - 0.5 + (event.clientX - box.left) / box.width * (MOST - LEAST + 1);
  return Math.min(MOST, Math.max(LEAST, h));   // a drag stays on the scale, 4 to 10
}
let dragging = null;   // the day being dragged (its row's number)
$('month').addEventListener('pointerdown', (event) => {
  const cell = event.target.closest('.j-sleep');
  if (!cell) return;
  dragging = Number(cell.dataset.n);   // the row you pressed on: that day's sleep
  cell.setPointerCapture(event.pointerId);
  event.preventDefault();
  setSleep(dragging, hoursAt(event));
  moveDot(dragging);
});
$('month').addEventListener('pointermove', (event) => {
  if (dragging === null) return;
  const n = dragging, before = shown.data.sleep[n];
  setSleep(n, hoursAt(event));
  if (shown.data.sleep[n] !== before) moveDot(n);   // only the dot and the line move while you drag
});
const stopDrag = () => { if (dragging !== null) { dragging = null; render(); } };
$('month').addEventListener('pointerup', stopDrag);
$('month').addEventListener('pointercancel', stopDrag);
function moveDot(n) {
  const cell = $('month').querySelector('.j-sleep[data-n="' + n + '"]');
  let dot = cell.querySelector('.j-sleep-dot');
  if (!dot) dot = cell.appendChild(make('span', 'j-sleep-dot'));
  dot.style.left = across(shown.data.sleep[n]) + '%';
  $('month').querySelector('.j-hours[data-n="' + n + '"]').textContent = hoursText(shown.data.sleep[n]);
  drawLine();
}
// Click the hours at the end of a row: a small box to type them in. Enter or leaving it saves; empty clears; esc doesn't.
function typeHours(cell, n) {
  const input = make('input', 'j-hours-input');
  input.value = hoursText(shown.data.sleep[n]);
  input.inputMode = 'decimal';
  input.setAttribute('aria-label', 'hours slept');
  let done = false;
  const finish = (keepIt, goTo = n) => {   // goTo: the day whose hours get the cursor after (keys only)
    if (done) return;
    done = true;
    const h = parseFloat(input.value);
    if (keepIt) setSleep(n, input.value.trim() === '' ? null : Number.isFinite(h) ? h : shown.data.sleep[n] ?? null);
    render();
    if (goTo) $('month').querySelector('.j-hours[data-n="' + goTo + '"]')?.focus();
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); finish(true); }
    if (event.key === 'Escape') { event.preventDefault(); finish(false); }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {   // save, and go to the day above or below
      event.preventDefault();
      finish(true, n + (event.key === 'ArrowUp' ? -1 : 1));
    }
  });
  input.addEventListener('blur', () => finish(true, 0));
  cell.replaceWith(input);
  input.focus();
  input.select();
}

// ===== Keys: a cursor on the month =====
// ↑ ↓ go to the day above or below, ← → across the row (date, what you wrote, each habit, the hours).
// Enter or Space presses what the cursor is on: a date opens the day, a habit goes × → – → empty, the hours open to type.
// To change the hours: Enter, type them, then Enter (or ↑ ↓ to save and go to the day above or below).
// With no cursor yet, ↓ or ↑ starts on today; ← → still change the month.
const cellsOf = (n) => [...$('month').querySelectorAll('button[data-n="' + n + '"]')];
$('month').addEventListener('keydown', (event) => {
  const cell = event.target.closest('button[data-n]');
  if (!cell || event.altKey || event.metaKey || event.ctrlKey || !/^Arrow/.test(event.key)) return;
  event.preventDefault();
  event.stopPropagation();   // not js/planner.js's ← → (they change the month)
  const n = Number(cell.dataset.n);
  const up = event.key === 'ArrowUp', down = event.key === 'ArrowDown';
  const row = cellsOf(n), at = row.indexOf(cell);
  if (up || down) {
    const next = cellsOf(n + (up ? -1 : 1));
    next[Math.min(at, next.length - 1)]?.focus();
  } else {
    row[at + (event.key === 'ArrowLeft' ? -1 : 1)]?.focus();
  }
});
document.addEventListener('keydown', (event) => {   // no cursor yet: ↓ or ↑ puts it on today (or the 1st)
  if (view !== 'month' || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest?.('#month, input, textarea, select, dialog')) return;
  const today = new Date();
  const n = monthOf(today) === shown.ym ? today.getDate() : 1;
  const start = cellsOf(n)[0];
  if (!start) return;
  event.preventDefault();
  start.focus();
});

// The line joining the dots, drawn over the sleep column (redrawn when the rows change size)
function drawLine() {
  const grid = $('month');
  grid.querySelector('.j-sleep-line')?.remove();
  if (!shown) return;
  const top = grid.getBoundingClientRect();
  const points = [...grid.querySelectorAll('.j-sleep')].filter((c) => shown.data.sleep[c.dataset.n] !== undefined).map((c) => {
    const b = c.getBoundingClientRect();
    const h = shown.data.sleep[c.dataset.n];
    return (b.left - top.left + across(h) / 100 * b.width).toFixed(1) + ',' + (b.top - top.top + b.height / 2).toFixed(1);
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
  for (const p of ['height', 'gridTemplateRows', 'gridTemplateColumns', 'marginTop', 'marginLeft', 'width']) grid.style[p] = '';
  grid.style.removeProperty('--sq');
  if (view !== 'month') return;
  if (PHONE.matches) { drawLine(); return; }
  if (document.documentElement.dataset.theme === 'blueprint') { snap(grid); drawLine(); return; }
  const days = grid.querySelectorAll('.j-date').length;
  const head = grid.querySelector('.j-head').offsetHeight;
  const foot = grid.querySelector('.j-foot')?.offsetHeight || 0;   // the done-this-month row
  const room = innerHeight - grid.getBoundingClientRect().top - 12;
  grid.style.gridTemplateRows = 'auto repeat(' + days + ', 1fr) auto';
  const height = Math.max(room + scrollY, head + days * 16 + foot);
  grid.style.height = height + 'px';
  grid.style.setProperty('--sq', Math.min(28, Math.floor((height - head - foot) / days)) + 'px');   // a habit is a square as tall as a row
  drawLine();
}
// Blueprint: every line of the month lies on a line of the paper's 20px grid, which starts at the page's top left
// (css/style.css). Each column is whole squares, a day is a square tall, and the sleep graph's hour lines land on grid lines.
const SQ = 20;
function snap(grid) {
  const up = (x) => Math.ceil(x / SQ) * SQ, down = (x) => Math.floor(x / SQ) * SQ;
  const box = grid.getBoundingClientRect();
  const top = box.top + scrollY, left = box.left + scrollX;
  const width = down(left + box.width) - up(left);
  grid.style.marginTop = up(top) - top + 'px';
  grid.style.marginLeft = up(left) - left + 'px';
  grid.style.width = width + 'px';
  const habits = shown.data.habits.length;
  const gutter = 2 * SQ, date = 3 * SQ, hours = 2 * SQ;
  const pad = SQ / 2;   // an hour is one square: shift half a square so each hour's middle is on a line
  const sleep = (MOST - LEAST + 1) * SQ;
  const writing = down((width - gutter) / 2) - date;   // half and half: the left page, the spine, then the right page
  grid.style.gridTemplateColumns = [date, writing, gutter, ...Array(habits).fill(SQ), SQ + pad, sleep, hours]
    .map((px) => px + 'px').join(' ');
  grid.style.setProperty('--sq', SQ + 'px');
  const days = grid.querySelectorAll('.j-date').length;
  const head = up(grid.querySelector('.j-head').offsetHeight);
  const foot = grid.querySelector('.j-foot') ? SQ : 0;   // the done-this-month row: one square
  const space = innerHeight - (up(top) - scrollY) - 3 * SQ;   // room above the title block
  const row = Math.max(SQ, down((space - head - foot) / days));
  grid.style.gridTemplateRows = head + 'px repeat(' + days + ', ' + row + 'px)' + (foot ? ' ' + foot + 'px' : '');
  grid.style.height = head + days * row + foot + 'px';
}
addEventListener('resize', fit);
PHONE.addEventListener('change', () => { if (view === 'month') render(); });
// the theme changes in settings: lay the month out again
new MutationObserver(() => { if (view === 'month') render(); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-board'] });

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
  $('habit-five').hidden = !!habit;   // only when adding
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
// one tap: the 5 study and practice habits, each one you don't have yet (its kind: js/habits.js kindOf)
const FIVE = [['code', '💻'], ['CS', '🧠'], ['music', '🎸'], ['journal', '📝'], ['reading', '📖']];
$('habit-five').addEventListener('click', () => {
  const data = habitsOf(editing.ym);
  const have = new Set(data.habits.map((h) => kindOf(h.name)));
  FIVE.forEach(([name, icon], i) => {
    if (!have.has(kindOf(name))) data.habits.push({ id: Date.now().toString(36) + i, icon, name });
  });
  keep(editing.ym, data);
  box.close();
  render();
});
$('habit-cancel').addEventListener('click', () => box.close());
box.addEventListener('click', (event) => { if (event.target === box) box.close(); });

window.drawMonth = drawMonth;   // js/planner.js renderMonth
if (view === 'month') render();   // the page opened on the month: it drew before this file was here

})();
