// popup.js: the small .life for the Chrome extension (popup.html, shown inside extension/popup.html).
// It reads and writes the same saved data as .life (life.html) in Chrome:
//   today's page  'planner:2026-12-03'  (one line per note, like the day view)
//   the habits    'habit'               (see js/habit.js)
// Type a line and press enter: it goes at the end of today's page.
// Start it with . o - x = for a bullet: ". call mum" becomes "• call mum", like in .life.

const $ = (id) => document.getElementById(id);
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const BULLETS = { '.': '•', 'o': '○', '-': '–', 'x': '×', '=': '=' };   // what you type → the bullet
// Today's lines in groups, by the bullet they start with (a line with no bullet goes in "other")
const GROUPS = [
  { name: 'tasks',  symbols: ['•', '×'] },
  { name: 'events', symbols: ['○', '⊗'] },
  { name: 'notes',  symbols: ['–'] },
  { name: 'mood',   symbols: ['='] },
  { name: 'other',  symbols: [] }
];
const NEXT = { '': 'done', done: 'skip', skip: '' };   // what a click turns a habit square into

// Any day as '2026-12-03'
function dateOf(when) {
  return when.getFullYear() + '-' + String(when.getMonth() + 1).padStart(2, '0') + '-' + String(when.getDate()).padStart(2, '0');
}
function daysAgo(n) {
  const when = new Date();
  when.setDate(when.getDate() - n);
  return when;
}
const today = dateOf(new Date());

function plain(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

// ===== Today's page =====

function todayText() {
  return localStorage.getItem('planner:' + today) || '';
}

function drawToday() {
  const lines = todayText().split('\n').filter((line) => line.trim());
  let html = '';
  for (const group of GROUPS) {
    const mine = lines.filter((line) => {
      const symbol = line.trim()[0];
      const bulleted = line.trim()[1] === ' ' && GROUPS.some((g) => g.symbols.includes(symbol));
      return group.symbols.length ? bulleted && group.symbols.includes(symbol) : !bulleted;
    });
    if (!mine.length) continue;
    html += '<p class="popup-group">' + group.name + '</p>';
    for (const line of mine) {
      const done = /^\s*[×⊗] /.test(line) ? ' class="done"' : '';
      html += '<p' + done + '>' + plain(line) + '</p>';
    }
  }
  $('today').innerHTML = html || '<p class="popup-muted">nothing on today\'s page yet</p>';
}

// Enter: the line goes at the end of today's page
$('add').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  let line = $('add').value.trim();
  if (!line) return;
  if (BULLETS[line[0]] && line[1] === ' ') line = BULLETS[line[0]] + line.slice(1);   // ". call" → "• call"
  const text = todayText();
  localStorage.setItem('planner:' + today, text.trim() ? text.replace(/\n+$/, '') + '\n' + line : line);
  stamp('planner:' + today);   // when it changed, so the newest wins when syncing (js/backup.js)
  $('add').value = '';
  drawToday();
  $('today').scrollTop = $('today').scrollHeight;   // show the line you just added
});

// ===== Habits: the last three days =====

function loadHabits() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem('habit')); }
  catch (e) {}
  return { habits: [], marks: {}, sleep: {}, notes: {}, ...saved };
}

// Streaks: done days in a row (a skipped day doesn't break it, an empty one does; today counts once it's done)
function streaks(data, habit) {
  const dates = Object.keys(data.marks).filter((name) => name.endsWith(' ' + habit.id)).map((name) => name.split(' ')[0]).sort();
  let now = 0, best = 0, all = 0;
  if (!dates.length) return { now, best, all };
  for (let when = new Date(dates[0] + 'T00:00'); dateOf(when) <= today; when.setDate(when.getDate() + 1)) {
    const mark = data.marks[dateOf(when) + ' ' + habit.id];
    if (mark === 'done') { now++; all++; }
    else if (!mark && dateOf(when) !== today) now = 0;
    best = Math.max(best, now);
  }
  return { now, best, all };
}

function drawHabits() {
  const data = loadHabits();
  const days = [daysAgo(2), daysAgo(1), daysAgo(0)];
  let html = '<tr><th></th>';
  for (const when of days) {
    html += '<th' + (dateOf(when) === today ? ' class="now"' : '') + '>' + when.getDate() + '<br>' + DAYS[when.getDay()] + '</th>';
  }
  html += '<th class="popup-stat">now</th><th class="popup-stat">best</th><th class="popup-stat">all</th></tr>';
  for (const habit of data.habits) {
    const first = habit.name.split(' ')[0];
    const icon = /[\p{L}\p{N}]/u.test(first) ? '' : first;
    const name = icon ? habit.name.slice(first.length).trim() : habit.name;
    html += '<tr><td class="popup-habit"><span class="popup-icon">' + plain(icon) + '</span> ' + plain(name) + '</td>';
    for (const when of days) {
      const key = dateOf(when) + ' ' + habit.id;
      html += '<td class="popup-cell"><button class="popup-square ' + (data.marks[key] || '') +
              '" data-key="' + key + '" aria-label="' + plain(name) + ' ' + dateOf(when) + '"></button></td>';
    }
    const { now, best, all } = streaks(data, habit);
    html += '<td class="popup-stat">' + now + '</td><td class="popup-stat">' + best + '</td><td class="popup-stat">' + all + '</td></tr>';
  }
  $('habits').innerHTML = data.habits.length ? html : '<tr><td class="popup-muted">no habits yet: add them in .life</td></tr>';

  const slept = data.sleep[dateOf(daysAgo(1))];
  $('sleep').textContent = slept === undefined ? '' : 'sleep last night: ' + slept + ' h';
}

// Click a square (or tab to it and press space): empty → done → skip → empty
$('habits').addEventListener('click', (event) => {
  const key = event.target.dataset.key;
  if (!key) return;
  const data = loadHabits();
  const value = NEXT[data.marks[key] || ''];
  if (value) data.marks[key] = value;
  else delete data.marks[key];
  localStorage.setItem('habit', JSON.stringify(data));
  stamp('habit');
  drawHabits();
  document.querySelector('[data-key="' + key + '"]').focus();   // stay on the square
});

// ===== Start =====

const now = new Date();
$('date').textContent = DAYS[now.getDay()] + ' ' + now.getDate() + ' ' + MONTHS[now.getMonth()];
drawToday();
drawHabits();
$('add').focus();
// .life open in a tab changed something: show it here too
window.addEventListener('storage', () => { drawToday(); drawHabits(); });
