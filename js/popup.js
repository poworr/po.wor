// popup.js: the small notebook for the Chrome extension (popup.html, shown inside extension/popup.html).
// It reads and writes the same saved data as notebook (notebook.html) in Chrome:
//   today's page  'planner:2026-12-03'  (one line per note, like the day view)
// Type a line and press enter: it goes at the end of today's page.
// Start it with . o - x = for a bullet: ". call mum" becomes "• call mum", like in notebook.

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
  { name: 'moved',  symbols: ['›'] },   // planned on another day (js/week.js)
  { name: 'other',  symbols: [] }
];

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
  return text.replace(/[◯◎◌□][\d.]*⟦([^⟦⟧]+)⟧/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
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

// ===== Start =====

const now = new Date();
$('date').textContent = DAYS[now.getDay()] + ' ' + now.getDate() + ' ' + MONTHS[now.getMonth()];
drawToday();
$('add').focus();
// notebook open in a tab changed something: show it here too
window.addEventListener('storage', () => { drawToday(); });
