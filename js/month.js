// month.js: the month view of the notebook (• menu → month, ⌥m), like a bullet journal's month page.
//   left:  a list or a calendar; the button beside the month's name changes it (kept on this device).
//          The list: one line a day: the date, the words you wrote, the tasks still to do. Tap a day to open it.
//          The calendar: Monday to Sunday, each day's events and tasks left; the dates move beside the habits.
//          Tap a day: a small box to read it, add to it and open it.
// Self-check: node js/month.test.js
// Simple: no boxes and no line down the middle. One thin line above each Monday, and the row you point at is tinted.
//   right: one column per habit, its icon and its name, then + to add one.
//          Tap a day's dot: · (not done) → × (done) → – (skipped) → ·
//          Tap a habit's name: rename it, change its icon or remove it (this month only).
//          Then sleep: how long you slept, 1 to 24 hours, a dot a day joined by a line down the month.
//          Press on a day's sleep row and drag: the dot follows (half hours).
//          The hours are written at the end of the row: click them to type (7.5, Enter). Click a date to open the day.
//          A habit named code, CS, music or reading is done by itself on a day with a done task (×) of its kind,
//          and journal on a day with anything written on its page (js/habits.js).
//          The last rows: days done this month, and days in a row (this month only).
// A month starts with the habits of the month before it; changing them changes only this month.
// Saved like a day (js/planner.js save), so backup, autosave and auto sync carry it (js/backup.js, js/sync.js):
//   'planner:habits:2026-12' = { habits: [{ id, icon, name }], marks: { '27 mx4a1b': 'done' or 'skip' }, sleep: { '27': 7.5 } }
// On a phone the left side fills the screen: swipe and it snaps to the habits; nothing is squeezed to fit.
// On a computer the whole month fits in the window, and the po.wor header is hidden (css/style.css .month-full).

// What a day shows: its events by time (no time: on top), how many tasks, how many still to do,
// and its words in the order you wrote them, without the bullets (the list)
function monthDay(text) {
  const here = typeof findTime === 'function';   // js/week.js and js/board.js: globals on the page, required in node
  const { findTime: find, timeText: clock } = here ? { findTime, timeText } : require('./week.js');
  const plain = here ? plainMarks : require('./board.js').plainMarks;
  const events = [], words = [];
  let tasks = 0, left = 0;
  const bare = (l) => l.replace(/\s\*{1,3}\s*$/, '').replace(/\*{1,3}|==|`|\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
  for (const raw of text.split('\n')) {
    const line = plain(raw).trim();
    if (/\u0336/.test(line)) continue;   // cancelled
    const said = bare(line.replace(/<[^>]*>|~~.+?~~/g, '').replace(/^([•×○⊗–=›◯◎□◌·>]|#{1,6})(\s+|$)/, ''));
    if (said && !/^(---|\/[a-z]+(\s+\d+)*)$/.test(said)) words.push(said);   // not a rule, not the name of a /block
    if (/~~.+~~/.test(line)) continue;   // let go: not a task or an event
    if (/^[•×] \S/.test(line)) { tasks++; if (line[0] === '•') left++; }
    if (!/^[○⊗] /.test(line)) continue;
    const t = find(line);
    const name = bare((t ? line.slice(0, t.at) + line.slice(t.at + t.length) : line).slice(2));
    if (name || t) events.push({ words: name, time: t ? clock(t.start) : '', done: line[0] === '⊗' });
  }
  return { events: events.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0)), tasks, left, words };
}

if (typeof module !== 'undefined') module.exports = { monthDay };   // node js/month.test.js

if (typeof document !== 'undefined') (() => {

const $ = (id) => document.getElementById(id);
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];   // getDay(): 0 is Sunday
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
const calOn = () => Boolean(localStorage.getItem('po.wor:month-calendar'));   // this device only

function drawMonth(date) {
  const ym = monthOf(date);
  if (opened && (opened.ym !== ym || !calOn())) closeDay();   // first: what you wrote belongs to the day you opened
  const data = habitsOf(ym);
  data.sleep ||= {};   // months saved before sleep
  shown = { ym, data };
  const grid = $('month');
  grid.replaceChildren();
  pointed = '';
  const cal = calOn();
  grid.classList.toggle('with-cal', cal);
  // the habit columns: repeat(0, …) isn't allowed in CSS (it breaks the whole grid), so no habits: no columns at all
  const n = data.habits.length;
  if (n) grid.style.setProperty('--habit-cols', 'repeat(' + n + ', max-content)');   // as wide as its name
  else grid.style.removeProperty('--habit-cols');

  // each habit's done days and, this month only, days in a row (the last rows), drawn again after a tap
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
    t.streak.textContent = run || '–';
    t.streak.title = habit.name + ': ' + run + (run === 1 ? ' day' : ' days') + ' in a row';
  };
  for (const habit of data.habits) tally[habit.id] = { streak: make('div', 'j-count'), count: make('div', 'j-count') };

  // the top row: the month, a gap, each habit (icon and name), +, the sleep scale
  const title = make('div', 'j-head j-title j-page-left', format(date, { month: 'long', year: 'numeric' }));   // js/planner.js
  const swap = make('button', 'cal-switch', cal ? 'list' : 'calendar');   // it names the other one
  swap.type = 'button';
  swap.addEventListener('click', () => {
    if (cal) localStorage.removeItem('po.wor:month-calendar'); else localStorage.setItem('po.wor:month-calendar', '1');
    render();
    grid.querySelector('.cal-switch').focus();
  });
  title.append(swap);
  grid.append(title, make('div', 'j-head j-gap j-page-right'));
  data.habits.forEach((habit) => {
    const head = make('button', 'j-head j-habit');
    head.type = 'button';
    head.title = habit.name + ': rename, change the icon or remove';
    head.append(make('span', 'j-habit-icon', habit.icon), make('span', 'j-habit-name', habit.name));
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
  grid.append(add, scale, make('div', 'j-head'));

  // one row a day
  const today = keyOf(new Date());   // js/planner.js
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  if (cal) grid.append(calendar(date, days, today));
  for (let n = 1; n <= days; n++) {
    const d = new Date(date.getFullYear(), date.getMonth(), n);
    const open = () => { day = d; view = 'day'; render(); };   // js/planner.js: open that day
    const when = make('button', 'j-date');
    when.append(make('span', 'j-wd', WEEKDAYS[d.getDay()]), make('span', 'j-dn', n));   // the numbers line up on the right
    when.type = 'button';
    when.classList.toggle('today', keyOf(d) === today);
    when.classList.toggle('weekend', d.getDay() === 0 || d.getDay() === 6);
    const first = grid.children.length;
    when.addEventListener('click', open);
    when.dataset.n = n;   // the keys below find a day's cells by it

    const text = load(d);
    if (cal) grid.append(when);   // beside the habits (css/style.css)
    else {
    const { tasks, left, words } = monthDay(text);
    const line = make('button', 'j-sum');
    line.dataset.n = n;
    line.type = 'button';
    line.append(make('span', 'j-text', words.join(' · ')));
    if (tasks) line.append(make('span', 'j-left', left ? '• ' + left : '✓'));
    line.title = words.join('\n');
    line.setAttribute('aria-label', [words.join(', '), tasksSaid(tasks, left)].filter(Boolean).join(', ') || 'nothing written');
    line.addEventListener('click', open);
    grid.append(when, line, make('div', 'j-gap'));
    }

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
    for (const el of [...grid.children].slice(first)) {
      el.dataset.row = n;   // pointing at one tints the row
      el.classList.toggle('week-start', d.getDay() === 1 && n > 1);
    }
  }
  // the last rows: how many days each habit was done this month, and how many in a row up to today
  if (data.habits.length) {
    for (const [kind, label] of [['count', 'done'], ...(thisMonth ? [['streak', 'in a row']] : [])])
      grid.append(make('div', 'j-foot', label), ...data.habits.map((h) => tally[h.id][kind]), make('div', 'j-foot-end'));
    data.habits.forEach(recount);
  }
  fit();
  if (opened) fillDay();
}

// The row under the mouse is tinted, so a day's words, habits and sleep read as one line
let pointed = '';
function pointAt(n = '') {
  if (n === pointed) return;
  pointed = n;
  for (const el of $('month').querySelectorAll('[data-row]')) el.classList.toggle('pointed', el.dataset.row === n);
}
if (matchMedia('(hover: hover)').matches) {
  $('month').addEventListener('mouseover', (event) => pointAt(event.target.closest('[data-row]')?.dataset.row));
  $('month').addEventListener('mouseleave', () => pointAt());
}

// ===== The calendar =====
const tasksSaid = (tasks, left) => (!tasks ? '' : left ? left + (left === 1 ? ' task' : ' tasks') + ' to do' : 'all tasks done');
const dayOf = (n) => { const [y, m] = opened.ym.split('-'); return new Date(y, m - 1, n); };
const longDay = (d) => format(d, { weekday: 'long', day: 'numeric', month: 'long' });   // js/planner.js
function calendar(date, days, today) {
  const el = make('div', 'cal');
  const before = (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + 6) % 7;   // the week starts on Monday
  el.style.gridRow = '2 / span ' + days;
  el.style.setProperty('--weeks', Math.ceil((before + days) / 7));
  for (let w = 1; w <= 7; w++) el.append(make('span', 'cal-wd', WEEKDAYS[w % 7]));
  for (let w = 0; w < before; w++) el.append(make('span', 'cal-blank'));
  for (let n = 1; n <= days; n++) {
    const d = new Date(date.getFullYear(), date.getMonth(), n);
    const { events, tasks, left } = monthDay(load(d));
    const cell = make('button', 'cal-day');
    cell.type = 'button';
    cell.dataset.day = n;
    cell.classList.toggle('today', keyOf(d) === today);
    cell.classList.toggle('weekend', (before + n) % 7 === 6 || (before + n) % 7 === 0);
    const top = make('span', 'cal-top');
    top.append(make('span', 'cal-n', n));
    if (events.length) top.append(make('span', 'cal-count', '○ ' + events.length));   // a phone: words don't fit
    if (tasks) top.append(make('span', 'cal-tasks', left ? '• ' + left : '✓'));
    const list = make('span', 'cal-events');
    for (const e of events) list.append(make('span', 'cal-event' + (e.done ? ' done' : ''), (e.time + ' ' + e.words).trim()));
    list.append(make('span', 'cal-more'));
    cell.append(top, list);
    cell.title = events.map((e) => (e.time + ' ' + e.words).trim()).join('\n');
    cell.setAttribute('aria-label', [longDay(d), events.length && events.length + (events.length === 1 ? ' event' : ' events'),
      tasksSaid(tasks, left)].filter(Boolean).join(', '));
    cell.addEventListener('click', (event) => openDay(n, event.detail === 0));
    el.append(cell);
  }
  for (let w = before + days; w % 7; w++) el.append(make('span', 'cal-blank'));
  return el;
}

// A day shows as many of its events as fit in full, then '+2 more'. One that's too long on its own ends with …
function fitDays() {
  for (const list of $('month').querySelectorAll('.cal-events')) {
    const more = list.lastChild, events = [...list.children].slice(0, -1);
    for (const e of events) { e.hidden = false; e.style.webkitLineClamp = ''; }
    more.hidden = true;
    const over = () => list.scrollHeight > list.clientHeight + 1;
    let n = events.length;
    while (n > 1 && over()) {
      events[--n].hidden = true;
      more.hidden = false;
      more.textContent = '+' + (events.length - n) + ' more';
    }
    if (n === 1 && over()) {
      const lines = Math.floor((list.clientHeight + 1) / parseFloat(getComputedStyle(list).lineHeight)) - (more.hidden ? 0 : 1);
      events[0].style.webkitLineClamp = Math.max(1, lines);
      if (lines < 1) { events[0].hidden = true; more.hidden = false; more.textContent = '+' + events.length; }   // a very low window
    }
  }
}

// ===== A day's box: read it, add to it, open it =====
const sheet = $('month-day'), entry = $('month-day-new');
let opened = null;   // { ym, n }
const cellOf = (n) => $('month').querySelector('.cal-day[data-day="' + n + '"]');
function openDay(n, byKey) {
  closeDay();
  opened = { ym: shown.ym, n };
  entry.value = '';
  sheet.hidden = false;
  $('month-day-list').scrollTop = 0;
  fillDay();
  (byKey || matchMedia('(hover: hover)').matches ? entry : sheet).focus({ preventScroll: true });   // a finger: the phone's keyboard would cover the list
}
function fillDay() {
  const { n } = opened, d = dayOf(n);
  $('month-day-name').textContent = longDay(d);
  const isEvent = (l) => /^ *[○⊗] /.test(l);
  const lines = load(d).split('\n').filter((l) => l.trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(l));
  const blocks = [];   // a line and the lines under it stay together
  for (let i = 0; i < lines.length; i += blocks.at(-1).length) blocks.push(taskLines(lines, i));   // js/week.js
  const events = blocks.filter((b) => isEvent(b[0])).sort((a, b) => (timeOf(a[0]) ?? -1) - (timeOf(b[0]) ?? -1));
  const rows = [...events, ...blocks.filter((b) => !isEvent(b[0]))].flat().map((l) => { const row = make('div', 'row'); row.append(show(l)); return row; });   // js/planner.js
  $('month-day-list').replaceChildren(...(rows.length ? rows : [make('p', 'note-muted', 'nothing written yet')]));
  for (const c of $('month').querySelectorAll('.cal-day')) c.classList.toggle('picked', Number(c.dataset.day) === n);
  const r = cellOf(n).getBoundingClientRect();   // a phone: css puts it at the bottom
  sheet.style.left = Math.max(8, Math.min(r.left, innerWidth - sheet.offsetWidth - 8)) + 'px';
  sheet.style.top = (r.bottom + 6 + sheet.offsetHeight < innerHeight ? r.bottom + 6 : Math.max(8, r.top - sheet.offsetHeight - 6)) + 'px';
  overKeyboard();
}
// A phone's keyboard shrinks the "visual viewport": the box moves up over it (like the bullet bar, js/planner.js)
function overKeyboard() {
  if (!opened) return;
  const see = visualViewport;
  sheet.style.maxHeight = see.height - 16 + 'px';
  sheet.style.translate = '';
  sheet.style.translate = '0 ' + Math.min(0, see.offsetTop + see.height - 8 - sheet.getBoundingClientRect().bottom) + 'px';
}
visualViewport.addEventListener('resize', overKeyboard);
visualViewport.addEventListener('scroll', overKeyboard);
function add() {   // what you wrote goes to the end of that day. The page is read again: it may have changed meanwhile
  const line = bulletLine(entry.value);   // js/planner.js
  entry.value = '';
  if (!line) return false;
  const d = dayOf(opened.n);
  save(d, putIn(load(d), [line]));   // js/week.js
  return true;
}
function closeDay() {
  if (!opened) return;
  add();
  opened = null;
  sheet.hidden = true;
  $('month').querySelector('.cal-day.picked')?.classList.remove('picked');
}
window.closeMonthDay = closeDay;   // js/planner.js render: you left the month
entry.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  if (add()) { render(); $('month-day-list').scrollTop = $('month-day-list').scrollHeight; }
});
entry.addEventListener('blur', () => { if (opened && document.hasFocus() && add()) render(); });
// The page is going away: your words are kept. A computer's other tab isn't leaving, you may be half way
const keepWords = () => { if (opened && add()) render(); };
addEventListener('pagehide', keepWords);
document.addEventListener('visibilitychange', () => { if (document.hidden && matchMedia('(hover: none)').matches) keepWords(); });
sheet.addEventListener('mousedown', (event) => { if (event.target.closest('button, .wikilink, .hashtag, .weblink')) event.preventDefault(); });   // the words stay until the click: adding them first would move what you click
$('month-day-open').addEventListener('click', () => { const d = dayOf(opened.n); closeDay(); day = d; view = 'day'; render(); });
document.addEventListener('pointerdown', (event) => {
  if (!opened || sheet.contains(event.target)) return;
  const wrote = entry.value.trim();
  closeDay();
  if (!wrote) return;
  const ends = ['pointerup', 'pointercancel'];   // cancel: it became a swipe
  const after = () => {   // after the click: a redraw now would lose it
    for (const e of ends) removeEventListener(e, after);
    setTimeout(() => { if (view === 'month' && !document.activeElement.matches('#month input')) render(); });
  };
  for (const e of ends) addEventListener(e, after);
}, true);
sheet.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.stopPropagation();
  entry.value = '';   // thrown away
  const { n } = opened;
  closeDay();
  cellOf(n)?.focus();
});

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
// On the calendar: ← → a day, ↑ ↓ a week, Enter opens the day's box. Beside it, and in the list:
// ↑ ↓ go to the day above or below, ← → across the row (date, what you wrote, each habit, the hours).
// Enter or Space presses what the cursor is on: a date opens the day, a habit goes × → – → empty, the hours open to type.
// To change the hours: Enter, type them, then Enter (or ↑ ↓ to save and go to the day above or below).
// With no cursor yet, ↓ or ↑ starts on today; ← → still change the month.
const cellsOf = (n) => [...$('month').querySelectorAll('button[data-n="' + n + '"]')];
$('month').addEventListener('keydown', (event) => {
  const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  const on = event.target.closest('.cal-day');
  if (on && steps[event.key] && !event.altKey && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    event.stopPropagation();
    cellOf(Number(on.dataset.day) + steps[event.key])?.focus();
    return;
  }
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
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest?.('#month, #month-day, input, textarea, select, dialog')) return;
  const today = new Date();
  const n = monthOf(today) === shown.ym ? today.getDate() : 1;
  const start = cellOf(n) || cellsOf(n)[0];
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
const headHeight = (grid) => Math.max(...[...grid.querySelectorAll('.j-head')].map((h) => h.offsetHeight));   // the top row: its tallest part
function fit() {
  const grid = $('month');
  for (const p of ['height', 'gridTemplateRows', 'gridAutoRows', 'gridTemplateColumns', 'marginTop', 'marginLeft', 'width']) grid.style[p] = '';
  if (view !== 'month') return;
  if (PHONE.matches) { drawLine(); return; }
  if (document.documentElement.dataset.theme === 'blueprint') { snap(grid); drawLine(); fitDays(); return; }
  const days = grid.querySelectorAll('.j-date').length;
  const head = headHeight(grid);
  const foot = grid.querySelectorAll('.j-foot').length * 22;   // the last rows (css/style.css grid-auto-rows)
  const room = innerHeight - grid.getBoundingClientRect().top - 12;
  grid.style.gridTemplateRows = 'auto repeat(' + days + ', 1fr)';
  grid.style.height = Math.max(room + scrollY, head + days * 16 + foot) + 'px';
  drawLine();
  fitDays();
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
  const habits = [...grid.querySelectorAll('.j-habit')].map((h) => up(h.offsetWidth));   // whole squares round each name
  const cal = grid.querySelector('.cal');
  const gap = (cal ? 5 : 2) * SQ, date = 4 * SQ;   // the calendar: the dates are in the gap
  const right = [gap, ...habits, 2 * SQ, (MOST - LEAST + 1) * SQ, 2 * SQ];
  const writing = Math.max(down(width * 0.3), width - right.reduce((a, b) => a + b)) - date;
  grid.style.gridTemplateColumns = [date, writing, ...right].map((px) => px + 'px').join(' ');
  const days = grid.querySelectorAll('.j-date').length;
  const head = up(headHeight(grid));
  const foot = grid.querySelectorAll('.j-foot').length * SQ;   // the last rows: a square each
  const space = innerHeight - (up(top) - scrollY) - 3 * SQ;   // room above the title block
  const row = Math.max(SQ, down((space - head - foot) / days));
  grid.style.gridTemplateRows = head + 'px repeat(' + days + ', ' + row + 'px)';
  grid.style.gridAutoRows = SQ + 'px';
  grid.style.height = head + days * row + foot + 'px';
  if (!cal) return;   // its days are whole squares too
  const weeks = cal.style.getPropertyValue('--weeks');
  cal.style.gridTemplateColumns = 'repeat(7, ' + down((date + writing) / 7) + 'px)';
  cal.style.gridTemplateRows = SQ + 'px repeat(' + weeks + ', ' + down((days * row - SQ) / weeks) + 'px)';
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
