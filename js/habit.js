// habit.js: a habit tracker. One page per month: days down the side, one column per habit.
// A square is empty (not yet), filled (done) or half filled (skipped).
// Click a square to go empty → done → skip → empty, or use the keys: arrows move, x done, \ skip, space clear.
// Click a habit's name to rename it (clear the name to remove it). + adds a habit.
// Saved in this browser under 'habit', and in the backup file with the planner (js/backup.js):
//   { habits: [{ id, name }], marks: { '2026-12-03 17': 'done' or 'skip' } }   (the date, then the habit's id)

const $ = (id) => document.getElementById(id);
const grid = $('grid');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
                'july', 'august', 'september', 'october', 'november', 'december'];

let data = load();
let month = new Date();    // the month on the page (its first day)
month.setDate(1);
let picked = { day: new Date().getDate(), col: 0 };   // the square the keys work on

function load() {
  try { return JSON.parse(localStorage.getItem('habit')) || { habits: [], marks: {} }; }
  catch (e) { return { habits: [], marks: {} }; }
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

// The name a mark is saved under: '2026-12-03 17'
function key(day, habit) {
  const m = String(month.getMonth() + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return month.getFullYear() + '-' + m + '-' + d + ' ' + habit.id;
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

  // The top row: the habit names, standing up
  let html = '<tr><th></th>';
  data.habits.forEach((habit, col) => {
    html += '<th><button class="habit-name" data-col="' + col + '" title="rename">' + plain(habit.name) + '</button></th>';
  });
  html += '<th><button id="add" title="add a habit">+</button></th></tr>';

  // One row per day
  for (let day = 1; day <= daysInMonth(); day++) {
    const today = thisMonth && day === now.getDate();
    html += '<tr' + (today ? ' class="today"' : '') + '><td class="day">' + day + '</td>';
    data.habits.forEach((habit, col) => {
      const mark = data.marks[key(day, habit)] || '';   // 'done', 'skip' or '' (not yet)
      const on = day === picked.day && col === picked.col ? ' here' : '';
      html += '<td class="' + mark + on + '" data-day="' + day + '" data-col="' + col + '"></td>';
    });
    html += '</tr>';
  }
  grid.innerHTML = html;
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

function addHabit() {
  const name = prompt('new habit');
  if (!name || !name.trim()) return;
  data.habits.push({ id: Date.now(), name: name.trim() });
  save();
  draw();
}

function renameHabit(col) {
  const habit = data.habits[col];
  const name = prompt('rename (clear it to remove the habit)', habit.name);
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

// ===== Mouse and keys =====

const NEXT = { '': 'done', done: 'skip', skip: '' };   // what a click turns a square into

grid.addEventListener('click', (event) => {
  const square = event.target.closest('td[data-col]');
  const name = event.target.closest('.habit-name');
  if (square) {
    picked = { day: Number(square.dataset.day), col: Number(square.dataset.col) };
    mark(NEXT[data.marks[key(picked.day, data.habits[picked.col])] || '']);
  }
  else if (name) renameHabit(Number(name.dataset.col));
  else if (event.target.id === 'add') addHabit();
});

$('before').addEventListener('click', () => changeMonth(-1));
$('after').addEventListener('click', () => changeMonth(1));

const MOVES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;   // leave cmd+r and the like alone
  if (MOVES[event.key]) {
    const [down, across] = MOVES[event.key];
    picked.day = Math.max(1, Math.min(daysInMonth(), picked.day + down));
    picked.col = Math.max(0, Math.min(data.habits.length - 1, picked.col + across));
    event.preventDefault();   // don't scroll the page
    draw();
  }
  else if (event.key === 'x') mark('done');
  else if (event.key === '\\') mark('skip');
  else if (event.key === ' ' || event.key === 'Backspace') {
    event.preventDefault();
    mark('');
  }
});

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
