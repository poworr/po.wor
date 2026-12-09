// habit.js: the habit view of .life (life.html), with two views of its own.
//   month: days down the side with a line to write about each day, one column per habit, the days done at the bottom,
//          and on the right a line of how long you slept each night (1 to 24 hours).
//   year:  like GitHub's contribution graph: one grid per habit, a column per week, a square per day.
// A square is empty (not yet), filled (done) or half filled (skipped).
// Click a square to go empty → done → skip → empty. Click the sleep area at the hours you slept.
// Every key is listed in KEYS below (hold ctrl to see them on the page).
// A habit's name starts with its icon ('🚶 walk'); the + and the icons on top open a box to pick one.
// It's all inside (() => { ... })() so its names (draw, picked, load...) stay apart from js/planner.js.
// Saved in this browser under 'habit', and in the backup file with the planner (js/backup.js):
//   { habits: [{ id, name }],
//     marks: { '2026-12-03 17': 'done' or 'skip' },   (the date, then the habit's id)
//     sleep: { '2026-12-03': 7.5 },                   (hours)
//     notes: { '2026-12-03': 'first snow' } }         (what you wrote about the day)

(() => {

const $ = (id) => document.getElementById(id);
const grid = $('habit-grid');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
                'july', 'august', 'september', 'october', 'november', 'december'];
const LEAST = 1, MOST = 24;   // the sleep line goes from 1 to 24 hours
let HOUR = 8;                 // pixels for one hour on the sleep line: at least 8, more to fill the page (see fitSleep)
const LABELS = [1, 6, 12, 18, 24];   // the hours written above the sleep line
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];   // getDay(): 0 is Sunday
const ICONS = ['🚶', '🏃', '🚴', '🏊', '🧘', '🏋️', '⚽', '🛌',
               '💧', '☕', '🍎', '🥗', '🍳', '🍺', '🚭', '💊',
               '📖', '✏️', '💻', '🎸', '🎨', '🌐', '🧠', '📝',
               '📵', '🧹', '🪴', '💰', '🙏', '☀️', '🌙', '❤️'];

let data = load();
let range = 'month';       // the habit view shows a 'month' or a 'year'
let month = new Date();    // the month on the page (its first day)
month.setDate(1);
let picked = { day: new Date().getDate(), col: 0 };   // the square the keys work on (-1 is the note, the last col is sleep)

function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem('habit')); }
  catch (e) {}
  return { habits: [], marks: {}, sleep: {}, notes: {}, ...saved };   // ...saved: what's saved fills in (and replaces) the empty ones
}

function save() {
  localStorage.setItem('habit', JSON.stringify(data));
  stamp('habit');   // when the habits changed, so the newest wins when syncing (js/backup.js)
  autosave();
}

// How many days the month on the page has (day 0 of the next month is the last day of this one)
function daysInMonth() {
  return new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
}

// Any day as '2026-12-03' (marks and sleep are saved under it)
function dateOf(when) {
  const m = String(when.getMonth() + 1).padStart(2, '0');
  const d = String(when.getDate()).padStart(2, '0');
  return when.getFullYear() + '-' + m + '-' + d;
}

// A day of the month on the page as '2026-12-03'
function date(day) {
  return dateOf(new Date(month.getFullYear(), month.getMonth(), day));
}

// The name a mark is saved under: '2026-12-03 17'
function key(day, habit) {
  return date(day) + ' ' + habit.id;
}

// A habit's name in two: { icon: '🚶', rest: 'walk' }. The icon is the first word when it isn't letters.
function parts(name) {
  const first = name.split(' ')[0];
  if (/[\p{L}\p{N}]/u.test(first)) return { icon: '', rest: name };
  return { icon: first, rest: name.slice(first.length).trim() };
}

// What shows on top: the icon, or the first letter when there's none
function icon(name) {
  return parts(name).icon || name[0];
}

// Habit names are typed by you, so < & and " are turned into plain text before going into the page
function plain(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

// ===== Draw the page =====

function draw() {
  $('habit-show-month').setAttribute('aria-pressed', range === 'month');
  $('habit-show-year').setAttribute('aria-pressed', range === 'year');
  $('habit-month-view').hidden = range !== 'month';
  $('habit-year-view').hidden = range !== 'year';
  if (range === 'year') drawYear();
  else drawMonth();
}

function drawMonth() {
  $('habit-month').textContent = MONTHS[month.getMonth()] + ' ' + month.getFullYear();
  const now = new Date();
  const thisMonth = now.getFullYear() === month.getFullYear() && now.getMonth() === month.getMonth();

  // The top row: the habit icons (point at one for its name), then the hours of the sleep line
  let html = '<tr><th></th><th></th>';
  data.habits.forEach((habit, col) => {
    const on = col === picked.col ? ' here' : '';
    html += '<th><button class="habit-name' + on + '" data-col="' + col + '" title="' + plain(habit.name) + '">' +
            plain(icon(habit.name)) + '</button></th>';
  });
  html += '<th class="gap"><button id="add" title="add a habit (n)">+</button></th><th class="sleep-hours">sleep';
  for (const hours of LABELS) {
    html += '<span style="left: ' + (hours - LEAST) * HOUR + 'px">' + hours + '</span>';
  }
  html += '</th></tr>';

  // One row per day
  const sleepCol = data.habits.length;
  for (let day = 1; day <= daysInMonth(); day++) {
    const today = thisMonth && day === now.getDate();
    const weekday = WEEKDAYS[new Date(month.getFullYear(), month.getMonth(), day).getDay()];
    const note = plain(data.notes[date(day)] || '');
    html += '<tr' + (today ? ' class="today"' : '') + '><td class="day">' + day + ' <span>' + weekday + '</span></td>' +
            '<td class="note' + (day === picked.day && picked.col === -1 ? ' here' : '') + '">' +
            '<input data-day="' + day + '" value="' + note + '" spellcheck="false"></td>';
    data.habits.forEach((habit, col) => {
      const mark = data.marks[key(day, habit)] || '';   // 'done', 'skip' or '' (not yet)
      const on = day === picked.day && col === picked.col ? ' here' : '';
      html += '<td class="' + mark + on + '" data-day="' + day + '" data-col="' + col + '"></td>';
    });
    const on = day === picked.day && sleepCol === picked.col ? ' here' : '';
    html += '<td class="gap"></td><td class="sleep' + on + '" data-day="' + day + '">' + sleepLine(day) + '</td></tr>';
  }

  // The bottom row: how many days each habit was done, and the average sleep
  html += '<tr class="totals"><td></td><td></td>';
  for (const habit of data.habits) {
    let done = 0;
    for (let day = 1; day <= daysInMonth(); day++) if (data.marks[key(day, habit)] === 'done') done++;
    html += '<td title="days done">' + done + '</td>';
  }
  const nights = [];
  for (let day = 1; day <= daysInMonth(); day++) if (data.sleep[date(day)] !== undefined) nights.push(data.sleep[date(day)]);
  const average = nights.length ? (nights.reduce((a, b) => a + b, 0) / nights.length).toFixed(1) + ' h' : '';
  html += '<td></td><td class="sleep-average">' + (average && 'average ' + average) + '</td></tr>';
  grid.innerHTML = html;
  fitSleep();
}

// The sleep line takes the space left next to the habits: one hour is that width / 23 (at least 8 px)
function fitSleep() {
  const room = $('habit-month-view').clientWidth;
  if (!room) return;   // not on screen
  const sleepWidth = (MOST - LEAST) * HOUR;
  const phone = matchMedia('(max-width: 700px)').matches;   // phones: it may get thinner, to fit the screen
  const best = Math.max(phone ? 4 : 8, Math.floor((room - (grid.offsetWidth - sleepWidth) - (phone ? 4 : 24)) / (MOST - LEAST)));
  grid.style.setProperty('--hour', best + 'px');
  if (best !== HOUR) { HOUR = best; drawMonth(); }   // draw once more with the new width
}
addEventListener('resize', () => { if (range === 'month' && !$('habit-view').hidden) fitSleep(); });

// One day's piece of the sleep line: a dot at the hours slept, and a line half way up to
// yesterday's dot and half way down to tomorrow's, so the pieces join into one line
function sleepLine(day) {
  const x = (hours) => (hours - LEAST) * HOUR;   // hours → pixels from the left
  const here = data.sleep[date(day)];
  if (here === undefined) return '';
  const before = day > 1 ? data.sleep[date(day - 1)] : undefined;
  const after = day < daysInMonth() ? data.sleep[date(day + 1)] : undefined;
  let points = x(here) + ',12';
  if (before !== undefined) points = (x(before) + x(here)) / 2 + ',-0.5 ' + points;
  if (after !== undefined) points += ' ' + (x(here) + x(after)) / 2 + ',24.5';
  return '<svg width="' + (MOST - LEAST) * HOUR + '" height="24">' +
         '<polyline points="' + points + '"/><circle cx="' + x(here) + '" cy="12" r="3"/></svg>';
}

// The year, like GitHub: for each habit, a grid with a column per week (Monday on top) and a square per day
function drawYear() {
  const year = month.getFullYear();
  $('habit-month').textContent = year;
  const first = new Date(year, 0, 1);
  const blanks = (first.getDay() + 6) % 7;   // empty squares before 1 January, so Monday stays on top
  const today = dateOf(new Date());

  // The month names on top, each over the week its first day is in (a column is 12px: 10 + 2 gap)
  let names = '';
  for (let m = 0; m < 12; m++) {
    const dayOfYear = Math.round((new Date(year, m, 1) - first) / 86400000);   // 86400000 ms in a day
    names += '<span style="left: ' + Math.floor((blanks + dayOfYear) / 7) * 12 + 'px">' + MONTHS[m].slice(0, 3) + '</span>';
  }

  let html = '';
  for (const habit of data.habits) {
    let squares = '<i></i>'.repeat(blanks);
    let done = 0;
    for (let when = new Date(first); when.getFullYear() === year; when.setDate(when.getDate() + 1)) {
      const name = dateOf(when);
      const mark = data.marks[name + ' ' + habit.id] || '';
      if (mark === 'done') done++;
      const note = data.notes[name] ? ' · ' + plain(data.notes[name]) : '';
      squares += '<b class="' + mark + (name === today ? ' today' : '') + '" data-date="' + name + '" title="' +
                 name + (mark ? ': ' + mark : '') + note + '"></b>';
    }
    html += '<section class="year-habit">' +
            '<p><span class="year-icon">' + plain(icon(habit.name)) + '</span> ' + plain(parts(habit.name).rest || habit.name) +
            ' <span class="year-count">' + done + ' days</span></p>' +
            '<div class="year-months">' + names + '</div>' +
            '<div class="year-body"><div class="year-days"><span>MON</span><span>WED</span><span>FRI</span></div>' +
            '<div class="year-grid">' + squares + '</div></div></section>';
  }
  $('habit-year-view').innerHTML = html || '<p class="habit-help">no habits yet: press n to add one</p>';
}

// ===== Change things =====

// Put a mark on the square the keys are on: 'done', 'skip' or '' (clear it)
function mark(value) {
  const habit = data.habits[picked.col];
  if (!habit) return;
  const name = key(picked.day, habit);
  if (value) data.marks[name] = value;
  else delete data.marks[name];
  save();
  draw();
}

// Sleep on the picked day: hours, or null to clear it
function setSleep(hours) {
  if (hours === null) delete data.sleep[date(picked.day)];
  else data.sleep[date(picked.day)] = Math.max(LEAST, Math.min(MOST, hours));
  save();
  draw();
}

// ===== The note next to each date: saved as you type =====

grid.addEventListener('input', (event) => {
  const day = Number(event.target.dataset.day);
  const text = event.target.value;
  if (text.trim()) data.notes[date(day)] = text;
  else delete data.notes[date(day)];
  save();   // no redraw here: it would take the cursor out of the box
});

// Clicking into a note makes it the picked square
grid.addEventListener('focusin', (event) => {
  if (event.target.tagName === 'INPUT') picked = { day: Number(event.target.dataset.day), col: -1 };
});

// While typing a note: ↑ ↓ go to the day above or below, enter or esc stop typing
function noteKeys(event) {
  const box = event.target;
  if (event.key === 'Enter' || event.key === 'Escape') {
    box.blur();
    draw();
  }
  else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    const next = grid.querySelector('input[data-day="' + (picked.day + (event.key === 'ArrowUp' ? -1 : 1)) + '"]');
    if (!next) return;
    picked.day = Number(next.dataset.day);
    next.focus();
  }
}

// Typing hours on the sleep line: 7 is 7 hours, 1 then 2 within a second is 12
let typed = '';
let typedAt = 0;
function typeHours(digit) {
  typed = Date.now() - typedAt < 1000 ? typed + digit : digit;
  typedAt = Date.now();
  if (Number(typed) > MOST) typed = digit;   // 3 then 5 is not 35: start again from 5
  if (Number(typed) >= LEAST) setSleep(Number(typed));
}

function removeHabit(col) {
  const habit = data.habits[col];
  data.habits.splice(col, 1);
  for (const name of Object.keys(data.marks)) {
    if (name.endsWith(' ' + habit.id)) delete data.marks[name];
  }
  picked.col = Math.min(picked.col, data.habits.length);
}

// Go to the month before (-1) or after (+1); in the year view, a year
function changeMonth(step) {
  month.setMonth(month.getMonth() + (range === 'year' ? step * 12 : step));
  picked.day = Math.min(picked.day, daysInMonth());
  draw();
}

// Back to this month, on today
function goToday() {
  month = new Date();
  picked.day = month.getDate();
  month.setDate(1);
  draw();
}

// ===== The box to add a habit or change one: pick an icon, type the name =====

let editing = -1;   // the habit's column, or -1 for a new one
let chosen = '';    // the icon picked in the box

function openPicker(col) {
  editing = col;
  const habit = data.habits[col];
  const { icon: now, rest } = habit ? parts(habit.name) : { icon: ICONS[0], rest: '' };
  chosen = now;
  $('habit-text').value = rest;
  drawIcons();
  $('picker').showModal();
  $('habit-text').focus();
}

function drawIcons() {
  $('icons').innerHTML = ICONS.map((one) =>
    '<button type="button" class="' + (one === chosen ? 'on' : '') + '">' + one + '</button>').join('');
}

$('icons').addEventListener('click', (event) => {
  if (event.target.tagName !== 'BUTTON') return;
  chosen = event.target.textContent;
  drawIcons();
  $('habit-text').focus();
});

// Enter: save (the box closes by itself, it's a <form method="dialog">). Esc closes it without saving.
$('picker-form').addEventListener('submit', () => {
  const rest = $('habit-text').value.trim();
  const name = (chosen ? chosen + ' ' : '') + rest;
  if (editing === -1) {
    if (rest) data.habits.push({ id: Date.now(), name });
  }
  else if (rest) data.habits[editing].name = name;
  else if (confirm('remove ' + data.habits[editing].name + ' and all its squares?')) removeHabit(editing);
  save();
  draw();
});

// ===== Mouse and keys =====

const NEXT = { '': 'done', done: 'skip', skip: '' };   // what a click turns a square into

grid.addEventListener('click', (event) => {
  const square = event.target.closest('td[data-col]');
  const name = event.target.closest('.habit-name');
  const sleep = event.target.closest('td.sleep');
  if (sleep) {
    // where you clicked, to the nearest half hour; clicking the same place again clears it
    picked = { day: Number(sleep.dataset.day), col: data.habits.length };
    const hours = LEAST + Math.round(event.offsetX / HOUR * 2) / 2;
    setSleep(data.sleep[date(picked.day)] === hours ? null : hours);
  }
  else if (square) {
    picked = { day: Number(square.dataset.day), col: Number(square.dataset.col) };
    mark(NEXT[data.marks[key(picked.day, data.habits[picked.col])] || '']);
  }
  else if (name) openPicker(Number(name.dataset.col));
  else if (event.target.id === 'add') openPicker(-1);
});

// In the year view, a click on a day opens its month
$('habit-year-view').addEventListener('click', (event) => {
  const day = event.target.dataset.date;
  if (!day) return;
  const [y, m, d] = day.split('-').map(Number);
  month = new Date(y, m - 1, 1);
  picked.day = d;
  range = 'month';
  draw();
});

$('habit-before').addEventListener('click', () => changeMonth(-1));
$('habit-after').addEventListener('click', () => changeMonth(1));
$('habit-show-month').addEventListener('click', () => { range = 'month'; draw(); });
$('habit-show-year').addEventListener('click', () => { range = 'year'; draw(); });

const MOVES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

// Every key, for the list you see while holding ctrl
const KEYS =
  '↑ ↓ ← →   move (left of the habits is the note, right is sleep)\n' +
  'enter     on the note: start typing (enter or esc to stop)\n' +
  'x         done\n' +
  '\\         skip\n' +
  'space     clear\n' +
  '1 to 24   sleep: that many hours (type 1 then 2 for 12)\n' +
  '- =       sleep: half an hour less / more\n' +
  '[ ]       month before / after (year in the year view)\n' +
  'm y       month view / year view\n' +
  't         today\n' +
  'n         new habit\n' +
  'enter     change the habit you are on';

document.addEventListener('keydown', (event) => {
  if ($('habit-view').hidden) return;                           // another view of .life is showing
  if (event.metaKey || event.ctrlKey || event.altKey) return;   // leave cmd+r and the like alone
  if ($('picker').open) return;                                 // typing in the box
  if (event.target.tagName === 'INPUT') return noteKeys(event);  // typing a note
  const inSleep = range === 'month' && picked.col === data.habits.length;   // on the sleep line
  const slept = data.sleep[date(picked.day)];
  if (range === 'month' && MOVES[event.key]) {
    const [down, across] = MOVES[event.key];
    picked.day = Math.max(1, Math.min(daysInMonth(), picked.day + down));
    picked.col = Math.max(-1, Math.min(data.habits.length, picked.col + across));
    event.preventDefault();   // don't scroll the page
    draw();
  }
  else if (range === 'month' && (event.key === ' ' || event.key === 'Backspace')) {
    event.preventDefault();
    if (inSleep) setSleep(null);
    else mark('');
  }
  else if (inSleep && event.key === '-') setSleep((slept ?? 7.5) - 0.5);   // ?? : when nothing is set yet
  else if (inSleep && (event.key === '=' || event.key === '+')) setSleep((slept ?? 6.5) + 0.5);
  else if (inSleep && event.key >= '0' && event.key <= '9') typeHours(event.key);
  else if (range === 'month' && event.key === 'x') mark('done');
  else if (range === 'month' && event.key === '\\') mark('skip');
  else if (event.key === '[') changeMonth(-1);
  else if (event.key === ']') changeMonth(1);
  else if (event.key === 'm') { range = 'month'; draw(); }
  else if (event.key === 'y') { range = 'year'; draw(); }
  else if (event.key === 't') goToday();
  else if (event.key === 'n') { event.preventDefault(); openPicker(-1); }   // preventDefault: no n in the box
  else if (event.key === 'Enter' && range === 'month' && picked.col === -1) {
    event.preventDefault();   // no new line in the box
    grid.querySelector('input[data-day="' + picked.day + '"]').focus();
  }
  else if (event.key === 'Enter' && !inSleep && range === 'month' && data.habits.length) {
    event.preventDefault();
    openPicker(picked.col);
  }
});

// Hold ctrl: the list of keys shows at the bottom right
$('habit-legend').textContent = KEYS;
document.addEventListener('keydown', (event) => {
  if (event.key === 'Control' && !$('habit-view').hidden) $('habit-legend').hidden = false;
});
document.addEventListener('keyup', (event) => { if (event.key === 'Control') $('habit-legend').hidden = true; });
window.addEventListener('blur', () => { $('habit-legend').hidden = true; });

// ===== Showing the habit view =====
// js/planner.js calls this when you pick habit, and after an import or the autosave file brings in changes.
// Never while you're typing a note: a redraw would take the cursor out of it.
window.showHabits = () => {
  if (grid.contains(document.activeElement)) return;
  data = load();
  draw();
};
if (!$('habit-view').hidden) showHabits();   // the page opened on the habit view (life.html#habit)

})();
