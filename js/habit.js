// habit.js: a habit tracker. One page per month: days down the side, one column per habit,
// and on the right a line of how long you slept each night (4 to 10 hours).
// A square is empty (not yet), filled (done) or half filled (skipped).
// Click a square to go empty → done → skip → empty. Click the sleep area at the hours you slept.
// Every key is listed in KEYS below (hold ctrl to see them on the page).
// A habit's name starts with its icon: '🚶 walk' shows 🚶 on top (cmd+ctrl+space opens the emoji keyboard).
// Saved in this browser under 'habit', and in the backup file with the planner (js/backup.js):
//   { habits: [{ id, name }],
//     marks: { '2026-12-03 17': 'done' or 'skip' },   (the date, then the habit's id)
//     sleep: { '2026-12-03': 7.5 } }                  (hours)

const $ = (id) => document.getElementById(id);
const grid = $('grid');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
                'july', 'august', 'september', 'october', 'november', 'december'];
const LEAST = 4, MOST = 10;   // the sleep line goes from 4 to 10 hours
const HOUR = 30;              // pixels for one hour on the sleep line (so it's 180 wide)

let data = load();
let month = new Date();    // the month on the page (its first day)
month.setDate(1);
let picked = { day: new Date().getDate(), col: 0 };   // the square the keys work on (the last col is sleep)

function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem('habit')); }
  catch (e) {}
  return { habits: [], marks: {}, sleep: {}, ...saved };   // ...saved: what's saved fills in (and replaces) the empty ones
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

// A day of the month on the page as '2026-12-03' (sleep is saved under it)
function date(day) {
  const m = String(month.getMonth() + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return month.getFullYear() + '-' + m + '-' + d;
}

// The name a mark is saved under: '2026-12-03 17'
function key(day, habit) {
  return date(day) + ' ' + habit.id;
}

// A habit's icon: the first word when it isn't letters ('🚶 walk' → 🚶), otherwise the first letter
function icon(name) {
  const first = name.split(' ')[0];
  return /[\p{L}\p{N}]/u.test(first) ? first[0] : first;
}

// Habit names are typed by you, so < and & are turned into plain text before going into the page
function plain(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

// ===== Draw the month =====

function draw() {
  $('month-name').textContent = MONTHS[month.getMonth()] + ' ' + month.getFullYear();
  const now = new Date();
  const thisMonth = now.getFullYear() === month.getFullYear() && now.getMonth() === month.getMonth();

  // The top row: the habit icons (point at one for its name), then the hours of the sleep line
  let html = '<tr><th></th>';
  data.habits.forEach((habit, col) => {
    const on = col === picked.col ? ' here' : '';
    html += '<th><button class="habit-name' + on + '" data-col="' + col + '" title="' + plain(habit.name) + '">' +
            plain(icon(habit.name)) + '</button></th>';
  });
  html += '<th class="gap"><button id="add" title="add a habit (n)">+</button></th><th class="sleep-hours">sleep';
  for (let hours = LEAST; hours <= MOST; hours++) {
    html += '<span style="left: ' + (hours - LEAST) * HOUR + 'px">' + hours + '</span>';
  }
  html += '</th></tr>';

  // One row per day
  const sleepCol = data.habits.length;
  for (let day = 1; day <= daysInMonth(); day++) {
    const today = thisMonth && day === now.getDate();
    html += '<tr' + (today ? ' class="today"' : '') + '><td class="day">' + day + '</td>';
    data.habits.forEach((habit, col) => {
      const mark = data.marks[key(day, habit)] || '';   // 'done', 'skip' or '' (not yet)
      const on = day === picked.day && col === picked.col ? ' here' : '';
      html += '<td class="' + mark + on + '" data-day="' + day + '" data-col="' + col + '"></td>';
    });
    const on = day === picked.day && sleepCol === picked.col ? ' here' : '';
    html += '<td class="gap"></td><td class="sleep' + on + '" data-day="' + day + '">' + sleepLine(day) + '</td></tr>';
  }
  grid.innerHTML = html;
}

// One day's piece of the sleep line: a dot at the hours slept, and a line half way up to
// yesterday's dot and half way down to tomorrow's, so the pieces join into one line
function sleepLine(day) {
  const x = (hours) => (hours - LEAST) * HOUR;   // hours → pixels from the left
  const here = data.sleep[date(day)];
  if (here === undefined) return '';
  const before = data.sleep[date(day - 1)];
  const after = day < daysInMonth() ? data.sleep[date(day + 1)] : undefined;
  let points = x(here) + ',12';
  if (before !== undefined) points = (x(before) + x(here)) / 2 + ',-0.5 ' + points;
  if (after !== undefined) points += ' ' + (x(here) + x(after)) / 2 + ',24.5';
  return '<svg width="' + (MOST - LEAST) * HOUR + '" height="24">' +
         '<polyline points="' + points + '"/><circle cx="' + x(here) + '" cy="12" r="3"/></svg>';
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

function addHabit() {
  const name = prompt('new habit: its icon, then its name (🚶 walk). cmd+ctrl+space for emoji');
  if (!name || !name.trim()) return;
  data.habits.push({ id: Date.now(), name: name.trim() });
  save();
  draw();
}

function renameHabit(col) {
  const habit = data.habits[col];
  const name = prompt('icon and name (clear it to remove the habit)', habit.name);
  if (name === null) return;   // cancel
  if (name.trim()) habit.name = name.trim();
  else if (confirm('remove ' + habit.name + ' and all its squares?')) {
    data.habits.splice(col, 1);
    for (const name of Object.keys(data.marks)) {
      if (name.endsWith(' ' + habit.id)) delete data.marks[name];
    }
    picked.col = Math.max(0, Math.min(picked.col, data.habits.length - 1));
  }
  save();
  draw();
}

// Go to the month before (-1) or after (+1)
function changeMonth(step) {
  month.setMonth(month.getMonth() + step);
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
  else if (name) renameHabit(Number(name.dataset.col));
  else if (event.target.id === 'add') addHabit();
});

$('before').addEventListener('click', () => changeMonth(-1));
$('after').addEventListener('click', () => changeMonth(1));

const MOVES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

// Every key, for the list you see while holding ctrl
const KEYS =
  '↑ ↓ ← →   move (right of the habits is sleep)\n' +
  'x         done\n' +
  '\\         skip\n' +
  'space     clear\n' +
  '- =       sleep: half an hour less / more\n' +
  '4 to 9    sleep: that many hours\n' +
  '[ ]       month before / after\n' +
  't         today\n' +
  'n         new habit\n' +
  'enter     rename the habit you are on';

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;   // leave cmd+r and the like alone
  const inSleep = picked.col === data.habits.length;   // on the sleep line
  const slept = data.sleep[date(picked.day)];
  if (MOVES[event.key]) {
    const [down, across] = MOVES[event.key];
    picked.day = Math.max(1, Math.min(daysInMonth(), picked.day + down));
    picked.col = Math.max(0, Math.min(data.habits.length, picked.col + across));
    event.preventDefault();   // don't scroll the page
    draw();
  }
  else if (event.key === ' ' || event.key === 'Backspace') {
    event.preventDefault();
    if (inSleep) setSleep(null);
    else mark('');
  }
  else if (inSleep && event.key === '-') setSleep((slept ?? 7.5) - 0.5);   // ?? : when nothing is set yet
  else if (inSleep && (event.key === '=' || event.key === '+')) setSleep((slept ?? 6.5) + 0.5);
  else if (inSleep && event.key >= '4' && event.key <= '9') setSleep(Number(event.key));
  else if (event.key === 'x') mark('done');
  else if (event.key === '\\') mark('skip');
  else if (event.key === '[') changeMonth(-1);
  else if (event.key === ']') changeMonth(1);
  else if (event.key === 't') goToday();
  else if (event.key === 'n') addHabit();
  else if (event.key === 'Enter' && !inSleep && data.habits.length) renameHabit(picked.col);
});

// Hold ctrl: the list of keys shows at the bottom right
$('legend').textContent = KEYS;
document.addEventListener('keydown', (event) => { if (event.key === 'Control') $('legend').hidden = false; });
document.addEventListener('keyup', (event) => { if (event.key === 'Control') $('legend').hidden = true; });
window.addEventListener('blur', () => { $('legend').hidden = true; });

// ===== Export, import and autosave (js/backup.js): one file with habits, planner and writings =====

$('export').addEventListener('click', exportAll);
$('import').addEventListener('click', () => importAll((message) => {
  data = load();
  draw();
  $('note').textContent = message;
}));

function autosaveLabel(on) {
  $('autosave').textContent = on === 'app' ? 'autosave: on (app)' : on ? 'autosave: on' : 'autosave: click to turn on';
}
$('autosave').hidden = !canAutosave;
$('autosave').addEventListener('click', () => setUpAutosave((message) => {
  data = load();
  draw();
  $('note').textContent = message;
  autosaveLabel(inApp ? 'app' : true);
}));

// Read the autosave file when the page opens and when you come back to it,
// so what you ticked in the Mac app (or elsewhere) shows up here
async function syncFromFile() {
  if (!await readAutosave()) return;
  data = load();
  draw();
}
loadAutosave((on) => { autosaveLabel(on); syncFromFile(); });
window.addEventListener('focus', syncFromFile);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncFromFile(); });

draw();
