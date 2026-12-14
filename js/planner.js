// planner.js: a plain-text planner with a day view, a week view and a month view.
//
// Each day is one page of text, saved in this browser (localStorage) as
// "planner:2026-11-27". Nothing is sent anywhere. The week view shows the
// same pages, so what you write on a day in the week is also on that day.
//
// The bullets: what you type for each one, and its ctrl key.
// (The symbols • × ○ ⊗ are also used in markDone and show, so change them there too.)
const BULLETS = [
  { symbol: '•', name: 'task',  ctrl: '1', type: '.' },
  { symbol: '×', name: 'done',  ctrl: '2', type: 'x' },
  { symbol: '○', name: 'event', ctrl: '3', type: 'o' },
  { symbol: '–', name: 'note',  ctrl: '4', type: '-' },
  { symbol: '=', name: 'mood',  ctrl: '5', type: '=' }
];

const $ = (id) => document.getElementById(id);

// The view with its own top line and keys, in its own file (js/note.js).
// The address says when it's open (#note/id), so a reload, a bookmark
// and write.html (it goes to note) open on it.
const OWN = ['note', 'ideas'];   // ideas: js/scan.js

// day, week, month, or one of OWN
let view = OWN.find((name) => location.hash.startsWith('#' + name)) || 'day';
let day = new Date();              // the day you are looking at
day.setHours(0, 0, 0, 0);

// ===== Dates =====

// 2026-11-27 (used as the save name)
function keyOf(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
function addDays(date, n) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + n);
  return copy;
}
function format(date, options) {
  return date.toLocaleDateString('en-GB', options).toLowerCase();
}

// ===== Saving =====

const TODO = 'todo';   // the old todo list, saved like a day with "todo" instead of a date (moved to today below)
// A page is a day (a Date) or a note ('note:mx44g8bx', js/note.js)
function nameOf(date) {
  return 'planner:' + (typeof date === 'string' ? date : keyOf(date));
}
function load(date) {
  try { return localStorage.getItem(nameOf(date)) || ''; } catch (e) { return ''; }
}
function save(date, text) {
  try {
    const before = localStorage.getItem(nameOf(date)) || '';
    if (text.trim()) localStorage.setItem(nameOf(date), text);
    else localStorage.removeItem(nameOf(date));
    const after = localStorage.getItem(nameOf(date)) || '';
    if (after !== before) stamp(nameOf(date));   // when it changed, so the newest wins when syncing (js/backup.js)
    autosave();   // and into the autosave file, if you picked one (js/backup.js)
  } catch (e) {
    showNote('not saved: this browser blocked saving');   // like a private window
  }
}

// The todo view is gone: what was left on the todo list goes to the end of today's page, once
{
  const left = load(TODO);
  if (left.trim()) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const mine = load(today).replace(/\n+$/, '');
    // today keeps the time it had: a newer today from another device must still win over this one
    localStorage.setItem(nameOf(today), mine ? mine + '\n' + left : left);
    save(TODO, '');   // emptied, with a time, so the other devices empty it too (this also autosaves)
  }
}

// ===== Draw the view =====

function render() {
  window.leaveNote?.();   // a page you renamed: its [[links]] follow first (js/note.js)
  shown = [];
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }
  $('day-view').hidden = view !== 'day';
  $('week-view').hidden = view !== 'week';
  $('month-view').hidden = view !== 'month';
  $('note-view').hidden = view !== 'note';
  $('ideas-view').hidden = view !== 'ideas';
  const own = OWN.includes(view);
  $('days').hidden = own;
  $('title').hidden = own;
  if (view === 'day') renderDay();
  if (view === 'week') renderWeek();
  else weekShown = false;
  if (view === 'month') renderMonth();
  if (view === 'note') window.showNotes?.();     // js/note.js
  if (view === 'ideas') window.showIdeas?.();    // js/scan.js
}

// Day: the date on top, then blank space to write
function renderDay() {
  $('title').textContent = format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  current = null;
  at = -1;
  makeDoc($('doc'), day, '• start writing…');
}

// Week: a long row of days to scroll through sideways (a trackpad swipe, or shift + scroll). It stops on a date:
// the first column always starts on a day. 7 fit on screen; more load as you near either end.
// The first day on screen is `day`, so < > and the arrow keys move one day, and t goes back to today.
// Opening the week starts on the Monday. Narrow screens (phones): the 7 days from Monday in a list, as before.
// Every line shows, one line each (long ones end in …), with the tasks and events on top.
// Click a day (or anything in it) to open that day. Click a • or ○ to mark it done.
const AROUND = 56;        // days drawn before and after the first one on screen
let weekShown = false;    // the week was already on screen (so don't jump back to Monday)
const narrow = () => matchMedia('(max-width: 700px)').matches;
const dayWidth = () => $('week').firstChild.getBoundingClientRect().width;   // exact: a column can be 140.43px

function renderWeek() {
  if (!weekShown || narrow()) day = addDays(day, -((day.getDay() + 6) % 7));   // start on the Monday
  weekShown = true;
  current = null;
  at = -1;
  const week = $('week');
  week.innerHTML = '';
  const first = narrow() ? day : addDays(day, -AROUND);
  const count = narrow() ? 7 : AROUND * 2 + 7;
  for (let n = 0; n < count; n++) week.appendChild(weekColumn(addDays(first, n)));
  weekTarget = null;
  if (!narrow()) week.scrollLeft = AROUND * dayWidth();   // the first day on screen: day
  weekTitle();
}

// The title: the days on screen
function weekTitle() {
  $('title').textContent = format(day, { day: 'numeric', month: 'short' }) + ' – ' +
    format(addDays(day, 6), { day: 'numeric', month: 'short', year: 'numeric' });
}

// Scrolling: the first day on screen becomes `day`. When it stops near an end, draw more days around it.
let weekStop;
let weekTarget = null;   // where < > is sliding to (a column number), until the scrolling stops
$('week').addEventListener('scroll', () => {
  const week = $('week');
  if (narrow() || !week.firstChild) return;
  const width = dayWidth();
  const first = new Date(week.firstChild.dataset.date + 'T00:00');
  day = addDays(first, Math.round(week.scrollLeft / width));
  weekTitle();
  clearTimeout(weekStop);
  weekStop = setTimeout(() => {   // stopped scrolling
    weekTarget = null;
    const n = Math.round(week.scrollLeft / width);
    if (n < 14 || n > week.children.length - 21) renderWeek();
  }, 200);
});

// < > and the arrow keys on the week: slide one day (or more)
function slideWeek(n) {
  const week = $('week');
  weekTarget = (weekTarget ?? Math.round(week.scrollLeft / dayWidth())) + n;   // presses in a row add up
  const target = week.children[weekTarget];
  if (target) week.scrollTo({ left: target.offsetLeft - week.firstChild.offsetLeft, behavior: 'smooth' });
}

function weekColumn(date) {
  const heading = document.createElement('p');
  heading.className = 'week-date';
  heading.textContent = format(date, { weekday: 'short', day: 'numeric' });
  heading.classList.toggle('today', keyOf(date) === keyOf(new Date()));   // today is bold
  if (date.getDate() === 1) heading.textContent += ' ' + format(date, { month: 'short' });   // a new month: say which

  const list = document.createElement('div');
  list.className = 'week-list';
  const lines = load(date).split('\n');
  const isTask = (i) => /^[•×○⊗] /.test(lines[i].trim());   // a task or an event
  const order = lines.map((line, i) => i)
    .filter((i) => lines[i].trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(lines[i]))   // no empty lines or dividers
    .sort((a, b) => isTask(b) - isTask(a));                                     // tasks and events first
  order.forEach((i) => {
    const line = lines[i];
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.page = keyOf(date);   // which day and line: select text here for Sum to idea (js/ideas.js)
    row.dataset.i = i;
    row.append(show(line));
    row.addEventListener('click', (event) => {
      if (!event.target.classList.contains('bullet') || reading) return;
      event.stopPropagation();   // just mark it done, stay on the week
      lines[i] = markDone(line);
      save(date, lines.join('\n'));
      list.replaceWith(weekColumn(date).lastChild);   // redraw this day only, so the row doesn't move
    });
    list.appendChild(row);
  });

  const column = document.createElement('div');   // one column per day
  column.className = 'week-day';
  column.dataset.date = keyOf(date);
  column.append(heading, list);
  column.addEventListener('click', () => {   // open that day (not when you just selected some text)
    if (String(getSelection())) return;
    day = date; view = 'day'; render();
  });
  return column;
}

// Month: one box per day, Monday first, with the first lines of each day (tasks and events on top).
// Click a day to open it.
// Phones: the grid has dots, and the picked day's lines are under it to edit (tap it again: the whole day).
// Swipe the grid sideways for the next or the previous month.
let monthPick = null;   // the day under the grid (phones)
let swiped = false;     // a swipe just ended: the click it makes doesn't count (the next touch clears it)
// The phone month: a narrow screen, or a phone turned sideways (a touch screen that's short)
const PHONE_MONTH = '(max-width: 700px), (pointer: coarse) and (max-height: 500px)';
const phoneMonth = () => matchMedia(PHONE_MONTH).matches;

function renderMonth() {
  const first = new Date(day.getFullYear(), day.getMonth(), 1);
  $('title').textContent = format(first, { month: 'long', year: 'numeric' });
  const phone = phoneMonth();
  if (!monthPick || monthPick.getMonth() !== first.getMonth() || monthPick.getFullYear() !== first.getFullYear()) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    monthPick = today.getMonth() === first.getMonth() && today.getFullYear() === first.getFullYear() ? today : first;
  }

  current = null;
  at = -1;
  $('month').innerHTML = '';
  for (const name of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']) {
    const top = document.createElement('p');
    top.className = 'month-name';
    top.textContent = name;
    $('month').appendChild(top);
  }
  const start = addDays(first, -((first.getDay() + 6) % 7));   // the monday on or before the 1st
  for (let n = 0; n < 42; n++) {                                // 6 weeks always fit a month
    const date = addDays(start, n);
    if (n % 7 === 0 && n > 0 && date.getMonth() !== first.getMonth()) break;   // no week that's all next month

    const box = document.createElement('div');
    box.className = 'month-day';
    box.dataset.date = keyOf(date);
    box.classList.toggle('picked', phone && keyOf(date) === keyOf(monthPick));
    box.classList.toggle('other', date.getMonth() !== first.getMonth());   // days of the month before or after
    const number = document.createElement('p');
    number.className = 'week-date';
    number.textContent = date.getDate();
    number.classList.toggle('today', keyOf(date) === keyOf(new Date()));

    const list = document.createElement('div');
    list.className = 'week-list';
    const all = load(date).split('\n');
    const order = all.map((line, i) => i)
      .filter((i) => all[i].trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(all[i]))
      .sort((a, b) => /^[•×○⊗] /.test(all[b].trim()) - /^[•×○⊗] /.test(all[a].trim()));
    const lines = order.map((i) => all[i]);
    order.forEach((i) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.dataset.page = keyOf(date);   // which day and line: select text here for Sum to idea (js/ideas.js)
      row.dataset.i = i;
      row.append(show(all[i]));
      list.appendChild(row);
    });

    box.append(number, monthDots(lines), list);
    box.addEventListener('click', () => {
      if (swiped) { swiped = false; return; }   // that was a swipe
      if (String(getSelection())) return;       // you selected some text (for Sum to idea)
      if (phoneMonth() && keyOf(date) !== keyOf(monthPick)) {   // phones: the first tap shows its lines below
        monthPick = date;
        day = date;   // a grey day of the month before or after: go to that month
        render();
        return;
      }
      day = date; view = 'day'; render();   // open that day
    });
    $('month').appendChild(box);
  }
  $('month-pick').hidden = !phone;
  if (phone) {
    $('month-pick-date').textContent = format(monthPick, { weekday: 'short', day: 'numeric', month: 'short' });
    makeDoc($('month-doc'), monthPick, '• start writing…');
  }
}
// Up to 3 dots: one a line. Solid when there's something still to do (• ○), faint when it's done or notes
function monthDots(lines) {
  const dots = document.createElement('p');
  dots.className = 'month-dots';
  dots.classList.toggle('open', lines.some((line) => /^\s*[•○] /.test(line)));
  dots.textContent = '•'.repeat(Math.min(3, lines.length));
  return dots;
}

// Boxes get taller as you write
function grow(box) {
  box.style.height = 'auto';
  box.style.height = box.scrollHeight + 'px';
}

// ===== Buttons =====

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => { goTo(button.dataset.view); });
}
$('today').addEventListener('click', () => { day = new Date(); day.setHours(0, 0, 0, 0); monthPick = null; render(); });
$('prev').addEventListener('click', () => { step(-1); });
$('next').addEventListener('click', () => { step(1); });

// < and >: a day, a week or a month back or forward
function step(n) {
  if (view === 'month') day = new Date(day.getFullYear(), day.getMonth() + n, 1);
  else if (view === 'week' && !narrow()) { slideWeek(n); return; }
  else day = addDays(day, view === 'week' ? 7 * n : n);
  render();
}

// ===== The dot: day, week, month, note =====
// Point at it (or click it) to see the list. Or use the keys: option + d w m n,
// and option + ← → to go through them in order.

const VIEWS = ['day', 'week', 'month', 'note', 'ideas'];
function goTo(name) {
  page.blur();   // stop writing first
  if (name === 'month') monthPick = null;   // the month opens on today (phones)
  view = name;
  // the address: #note for note, nothing for the rest (replaceState: no new back-button step)
  history.replaceState(null, '', OWN.includes(name) ? '#' + name : location.pathname);
  openViews(false);
  render();
}
function openViews(on) {
  $('views').classList.toggle('open', on);
  $('views-dot').setAttribute('aria-expanded', on);
}
$('views-dot').addEventListener('click', (event) => {
  event.stopPropagation();
  openViews(!$('views').classList.contains('open'));
});
document.addEventListener('click', (event) => { if (!$('views').contains(event.target)) openViews(false); });

// event.code, not event.key: on a Mac, option + d types ∂, so event.key is '∂'
document.addEventListener('keydown', (event) => {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const keys = { KeyD: 'day', KeyW: 'week', KeyM: 'month', KeyN: 'note', KeyI: 'ideas' };
  let name = keys[event.code];
  // option + ← → while writing still jumps a word, so it only changes the view when you're not writing
  if (!name && (event.code === 'ArrowLeft' || event.code === 'ArrowRight') && !event.target.matches('input, textarea')) {
    const n = event.code === 'ArrowLeft' ? -1 : 1;
    name = VIEWS[(VIEWS.indexOf(view) + n + VIEWS.length) % VIEWS.length];
  }
  if (!name) return;
  event.preventDefault();
  goTo(name);
});
$('read').addEventListener('click', () => setReading(!reading));

// ===== View mode: read your notes without starting to type =====

let reading = false;
function setReading(on) {
  reading = on;
  $('read').setAttribute('aria-pressed', on);
  document.querySelector('.planner').classList.toggle('reading', on);
  if (on) page.blur();
}

// ===== Keys (when you're not typing) =====
//   v  view mode    t  today    ← →  back / forward   (day, week, month, note: option keys, above)
//   enter  start writing (today's page)    esc  stop writing, close the ⋯ settings
document.addEventListener('keydown', (event) => {
  if (event.target === page || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.matches('input, textarea, select')) return;
  if (OWN.includes(view) && event.key !== 'Escape') return;   // they have their own keys; esc still closes the settings
  if (event.key === 'Enter' && event.target.closest('button, a')) return;   // Enter on a button presses it
  const keys = {
    v: () => setReading(!reading),
    t: () => $('today').click(),
    ArrowLeft: () => $('prev').click(),
    ArrowRight: () => $('next').click(),
    Enter: () => startWriting(),
    Escape: () => openSettings(false)
  };
  if (!keys[event.key]) return;
  event.preventDefault();
  keys[event.key]();
});

// Enter: write at the end of today's page (or the first page on screen)
function startWriting() {
  if (reading) return;
  if (!shown.length) { view = 'day'; render(); }   // the week and month have nothing to type on: go to the day
  const doc = shown.find((d) => typeof d.date !== 'string' && keyOf(d.date) === keyOf(new Date())) || shown[0];
  edit(doc, doc.lines.length - 1, doc.lines[doc.lines.length - 1].length);
}

// ===== Writing =====

// Put a bullet at the start of the line the cursor is on (replacing any bullet already there)
function setBullet(symbol) {
  const box = page;
  const caret = box.selectionStart;
  const start = box.value.lastIndexOf('\n', caret - 1) + 1;
  const hasBullet = BULLETS.some((b) => box.value.startsWith(b.symbol + ' ', start)) || box.value.startsWith('⊗ ', start);
  const end = hasBullet ? start + 2 : start;
  box.value = box.value.slice(0, start) + symbol + ' ' + box.value.slice(end);
  box.selectionStart = box.selectionEnd = caret + (hasBullet ? 0 : 2);
  box.dispatchEvent(new Event('input'));   // save it
}

// Bullets, shortcuts and saving for the line you're typing on (page).
// Called at the end of the file, once page and the phone bar exist.
function setUpTyping() {
  const box = page;

  box.addEventListener('input', () => {
    // A line starting with ". " "x " "o " "- " or "= " turns into that bullet
    const caret = box.selectionStart;
    let start = box.value.lastIndexOf('\n', caret - 1) + 1;
    start += box.value.slice(start).match(/^ */)[0].length;   // a sub-task: after its spaces
    const bullet = BULLETS.find((b) => box.value.startsWith(b.type + ' ', start));
    if (bullet) {
      box.value = box.value.slice(0, start) + bullet.symbol + box.value.slice(start + 1);
      box.selectionStart = box.selectionEnd = caret;   // the bullet is one character, like the letter it replaced
    }
    const lines = box.value.split('\n');   // save it (one line, or every line in the box)
    current.lines.splice(at, span, ...lines);
    span = lines.length;
    saveDoc(current);
    grow(box);
  });

  box.addEventListener('keydown', (event) => {
    // Ctrl+1 to 5 puts that bullet on the line
    const bullet = BULLETS.find((b) => b.ctrl === event.key);
    if (event.ctrlKey && !event.metaKey && bullet) {
      event.preventDefault();
      setBullet(bullet.symbol);
    }
    // Ctrl+; today's date, Ctrl+shift+; the time (like in Excel and Google Sheets)
    if (event.ctrlKey && !event.metaKey && !event.altKey && event.code === 'Semicolon') {
      event.preventDefault();
      document.execCommand('insertText', false, event.shiftKey ? timeNow() : dateNow());   // cmd+z still works
    }
  });

  // Click a • or ○ to mark it done (see markDone)
  box.addEventListener('click', () => {
    const caret = box.selectionStart;
    if (caret !== box.selectionEnd) return;
    const start = box.value.lastIndexOf('\n', caret - 1) + 1;
    let end = box.value.indexOf('\n', start);
    if (end === -1) end = box.value.length;
    const changed = caret - start <= 1 && markDone(box.value.slice(start, end));
    if (!changed) return;
    box.value = box.value.slice(0, start) + changed + box.value.slice(end);
    box.selectionStart = box.selectionEnd = caret;
    box.dispatchEvent(new Event('input'));   // save it
  });

  if (phone) {   // the phone bullet bar shows while you type
    box.addEventListener('focus', () => { bar.hidden = false; placeBar(); });
    box.addEventListener('blur', () => { bar.hidden = true; });
  }
}

// Click a • and the task is done (×). Click a ○ once: done (⊗). Twice: cancelled (crossed out).
// Clicking again goes back to the start. Gives back the changed line, or null.
function markDone(line) {
  const indent = line.match(/^ */)[0];   // a sub-task keeps its spaces
  const done = markLine(line.slice(indent.length));
  return done && indent + done;
}
function markLine(line) {
  const symbol = line[0];
  let text = line.slice(2);
  if (line[1] !== ' ') return null;
  if (symbol === '•') return '× ' + text;
  if (symbol === '×') return '• ' + text;
  if (symbol === '○' && text.includes('\u0336')) return '○ ' + text.replace(/\u0336/g, '');
  if (symbol === '○') return '⊗ ' + text;
  if (symbol === '⊗') return '○ ' + text.replace(/[^\u0336]/g, '$&\u0336');   // cross out every letter
  return null;
}

// ===== Pages: one row per line (the day page and each day in the week) =====
// The line you're on is a text box and shows what you type.
// Every other line shows the result:
//   # to ######   or  <h1> to <h6>   heading
//   ---           or  <hr>           divider
//   > quote       or  <blockquote>   quote
//   <p> <div>                         plain line
//   **bold**  *italic*  ***both***  ~~crossed~~  ==highlight==  `code`
//   * ** or *** at the end of a line   priority (highlighted, *** is the most)

// A page is { el, date, lines, placeholder }: lines is its text, one line each.
let current = null;   // the page you're typing on
let at = -1;          // the line you're typing on (-1: none)
let span = 1;         // how many lines are in the text box: more than 1 when you select across lines
let keepBlock = false;   // true while the menu or tab changes the selected lines (they stay selected)

const page = document.createElement('textarea');
page.id = 'page';
page.rows = 1;
page.spellcheck = false;
page.placeholder = '• start writing…';

// Show one day's text in el
let shown = [];   // the pages on screen right now
function makeDoc(el, date, placeholder) {
  const doc = { el, date, lines: load(date).split('\n'), placeholder };
  shown.push(doc);
  draw(doc);
}

function draw(doc) {
  doc.el.innerHTML = '';
  const home = window.noteHome && window.noteHome(doc);   // a note with blocks: each block's lines go in its own box (js/note.js)
  doc.lines.forEach((line, i) => {
    const typing = () => doc === current && i === at;
    if (doc === current && i > at && i < at + span) return;   // already in the text box
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.i = i;   // which line it is
    row.append(typing() ? page : look(doc, i));
    row.addEventListener('click', (event) => {
      if (typing() || reading) return;
      if (String(getSelection())) return;   // you selected text (to copy it): don't start typing
      if (event.target.classList.contains('bullet')) {   // click a • or ○: done
        doc.lines[i] = markDone(doc.lines[i]);
        saveDoc(doc);
        draw(doc);
      } else {
        edit(doc, i, doc.lines[i].length);
      }
    });
    (home ? home.box(i) : doc.el).appendChild(row);
  });
  if (home) home.done();
  if (doc !== current && doc.lines.join('') === '' && doc.placeholder) {
    doc.el.firstChild.firstChild.replaceWith(Object.assign(document.createElement('p'), { className: 'placeholder', textContent: doc.placeholder }));
  }

  // Click under the last line: keep writing at the end
  doc.el.onmousedown = (event) => { if (event.target === doc.el) event.preventDefault(); };
  doc.el.onclick = (event) => {
    const last = doc.lines.length - 1;
    if (event.target === doc.el && !String(getSelection()) && !reading) edit(doc, last, doc.lines[last].length);
  };
}

// Start typing on line i of a page, with the cursor at caret
function edit(doc, i, caret) {
  const before = current;
  current = doc;
  at = i;
  span = 1;
  page.value = doc.lines[i];
  page.setAttribute('aria-label', typeof doc.date === 'string' ? doc.date.replace(/:.*/, '') : format(doc.date, { weekday: 'long', day: 'numeric', month: 'long' }));
  draw(doc);
  if (before && before !== doc) draw(before);   // the page you left shows its results again
  grow(page);
  page.focus();
  page.setSelectionRange(caret, caret);
}

function saveDoc(doc) {
  save(doc.date, doc.lines.join('\n'));
  if (doc.el.id === 'month-doc') monthDotsOf(doc);   // the month on a phone: that day's dots follow (typing, a • done, joined lines)
}

// What line i of a page looks like: a note's lines look like their block (js/note.js), the rest like show()
// An idea line on a day draws as an idea block (js/ideas.js); a note's ideas come through its blocks (noteLook).
function look(doc, i) {
  if (String(doc.date).startsWith('note:')) return (window.noteLook && window.noteLook(doc, i)) || show(doc.lines[i]);
  return (window.ideaLook && window.ideaLook(doc, i)) || show(doc.lines[i]);
}

// What one line looks like when you're not typing on it
function show(line) {
  const indent = line.match(/^ */)[0].length;   // a sub-task: the spaces push it in
  if (indent) {
    const el = show(line.slice(indent));
    el.style.marginLeft = indent + 'ch';
    return el;
  }
  const idea = window.ideaOf && ideaOf(line);   // an idea: its shape and keywords, small (js/ideas.js)
  if (idea) return ideaSmall(idea);
  let m;
  if ((m = line.match(/^(#{1,6}) (.*)/))) return element('h' + m[1].length, m[2]);
  if (/^(---|<hr\s*\/?>)\s*$/i.test(line)) return document.createElement('hr');
  if ((m = line.match(/^<(h[1-6]|p|div|blockquote)>(.*?)(<\/\1>)?$/i))) return element(m[1].toLowerCase().replace(/^p$/, 'div'), m[2]);
  if ((m = line.match(/^> ?(.*)/))) return element('blockquote', m[1]);

  // * ** or *** at the end: priority. The stars go, the line gets highlighted.
  const stars = line.match(/\s(\*{1,3})$/);
  if (stars) line = line.slice(0, -stars[0].length);

  // a div, not a p: copied text gets no blank line between lines
  const p = element('div', line || ' ');   // an empty line keeps its height
  if (stars) p.className = 'priority-' + stars[1].length;
  if (/^[•×○⊗] /.test(line)) {           // a bullet you can click
    p.firstChild.textContent = p.firstChild.textContent.slice(1);
    p.prepend(Object.assign(document.createElement('span'), { className: 'bullet', textContent: line[0] }));
  }
  return p;
}

// An element with ***bold italic***, **bold**, *italic*, ~~crossed~~, ==highlight== and `code` inside,
// and [[links]] and #tags you can tap (js/links.js)
const INLINE = { '***': 'strong', '**': 'strong', '*': 'em', '~~': 's', '==': 'mark', '`': 'code' };
function element(tag, text) {
  const el = document.createElement(tag);
  // split keeps what the ( ) found at the odd places: only those are marks, links or tags
  // (so "**b**#x" doesn't make #x a tag: no space before it). A tag has a letter: #12 isn't one.
  const parts = text.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|~~[^~]+~~|==[^=]+==|`[^`]+`|\[\[[^[\]\n]+?\]\]|(?<=^|\s)#(?=[\p{N}_-]*\p{L})[\p{L}\p{N}_-]+)/u);
  parts.forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 0) { el.append(part); return; }   // plain text
    if ((/^\[\[.+\]\]$/.test(part) && part.slice(2, -2).trim()) || part[0] === '#') {   // [[ ]] with nothing in it stays text
      const link = part[0] === '[';
      const a = Object.assign(document.createElement('a'), { href: '#', textContent: link ? part.slice(2, -2) : part });
      a.className = link ? 'wikilink' : 'hashtag';
      if (link) a.dataset.link = part.slice(2, -2).trim();
      else a.dataset.tag = part.slice(1).toLowerCase();
      el.appendChild(a);
      return;
    }
    const mark = Object.keys(INLINE).find((k) => part.length > 2 * k.length && part.startsWith(k) && part.endsWith(k));
    if (mark) {
      const inner = document.createElement(INLINE[mark]);
      inner.textContent = part.slice(mark.length, -mark.length);
      if (mark === '***') inner.replaceChildren(Object.assign(document.createElement('em'), { textContent: inner.textContent }));
      el.appendChild(inner);
    } else {
      el.append(part);
    }
  });
  return el;
}

page.addEventListener('input', () => {
  // Typed over (or deleted) selected lines: back to one line, the one the cursor is on
  if (span > 1 && !keepBlock) {
    const parts = page.value.split('\n');
    const before = page.value.slice(0, page.selectionStart);
    current.lines.splice(at, span, ...parts);
    saveDoc(current);
    edit(current, at + before.split('\n').length - 1, before.length - before.lastIndexOf('\n') - 1);
    suggest();
    return;
  }
  // Enter (or pasting several lines) splits the line into new rows
  if (page.value.includes('\n') && !keepBlock) {
    const parts = page.value.split('\n');
    let caret = page.selectionStart - page.value.lastIndexOf('\n') - 1;
    const indent = parts[0].match(/^ */)[0];
    if (parts.length === 2 && !parts[1].startsWith(' ')) {   // Enter: the new line starts as far in, like a code editor
      parts[1] = indent + parts[1];
      caret += indent.length;
    }
    current.lines.splice(at, 1, ...parts);
    edit(current, at + parts.length - 1, Math.max(caret, 0));
  }
  suggest();
});

// Moving between lines with the keyboard
page.addEventListener('keydown', (event) => {
  if (!$('suggest').hidden) return;   // the < list is using the keys
  if (blockKeys(event)) return;       // selecting across lines, moving lines (below)
  const caret = page.selectionStart;
  const nothingSelected = caret === page.selectionEnd;
  const oneRow = page.scrollHeight < parseFloat(getComputedStyle(page).lineHeight) * 1.5;

  const lines = current.lines;
  let go = null;

  if (event.key === 'Backspace' && nothingSelected && caret === 0 && at > 0) {
    // join with the line above
    const before = lines[at - 1].length;
    lines.splice(at - 1, 2, lines[at - 1] + page.value);
    at--;
    saveDoc(current);
    go = [at, before];
  } else if (event.key === 'Delete' && nothingSelected && caret === page.value.length && at < lines.length - 1) {
    // join with the line below
    lines.splice(at, 2, page.value + lines[at + 1]);
    saveDoc(current);
    go = [at, caret];
  } else if (event.key === 'ArrowUp' && at > 0 && (oneRow || caret === 0)) {
    go = [at - 1, Math.min(caret, lines[at - 1].length)];
  } else if (event.key === 'ArrowDown' && at < lines.length - 1 && (oneRow || caret === page.value.length)) {
    go = [at + 1, Math.min(caret, lines[at + 1].length)];
  } else if (event.key === 'Escape') {
    page.blur();
  } else if (event.key === 'Tab') {
    // Tab: a sub-task (2 spaces in). Shift+Tab: back out.
    const indent = page.value.match(/^ */)[0].length;
    const change = event.shiftKey ? -Math.min(indent, 2) : 2;
    lines[at] = change < 0 ? page.value.slice(-change) : '  ' + page.value;
    saveDoc(current);
    go = [at, Math.max(caret + change, 0)];
  }
  if (go) {
    event.preventDefault();
    edit(current, go[0], go[1]);
  }
});

// Click away: every line shows its result
page.addEventListener('blur', () => {
  $('suggest').hidden = true;
  setTimeout(() => {
    if (document.activeElement !== page && current) {
      const doc = current;
      const left = at;
      const row = page.parentElement;
      const several = span > 1;
      const note = String(doc.date).startsWith('note:');   // a note: one line can change how the lines under it look
      current = null;
      at = -1;
      span = 1;
      // Only the line you left changes, so a click or a text selection on another line still works
      if (doc.lines.join('') === '' || several || note) draw(doc);   // empty page: show the placeholder
      else if (row) row.replaceChildren(look(doc, left));
    }
  });
});

// ===== Suggestions while you type, like VS Code =====
// Type a word like h1, hr, quote or bold (or < and a tag name) and a list pops up.
// Each syntax has two rows: the short Markdown way (md) and the HTML way (html).
//   Tab or Enter  use the highlighted row
//   ↑ ↓           pick another row first
//   Esc           close the list (then Enter is a new line), or just keep typing
// To add one: copy a line. | is where the cursor goes. Leave md or html empty if there isn't one.
const SNIPPETS = [
  { name: 'h1',         md: '# |',      html: '<h1>|</h1>' },
  { name: 'h2',         md: '## |',     html: '<h2>|</h2>' },
  { name: 'h3',         md: '### |',    html: '<h3>|</h3>' },
  { name: 'h4',         md: '#### |',   html: '<h4>|</h4>' },
  { name: 'h5',         md: '##### |',  html: '<h5>|</h5>' },
  { name: 'h6',         md: '###### |', html: '<h6>|</h6>' },
  { name: 'hr',         md: '---|',     html: '<hr>|' },
  { name: 'divider',    md: '---|',     html: '<hr>|' },
  { name: 'quote',      md: '> |',      html: '<blockquote>|</blockquote>' },
  { name: 'blockquote', md: '> |',      html: '<blockquote>|</blockquote>' },
  { name: 'p',          md: '',         html: '<p>|</p>' },
  { name: 'div',        md: '',         html: '<div>|</div>' },
  { name: 'bold',       md: '**|**',    html: '' },
  { name: 'italic',     md: '*|*',      html: '' },
  { name: 'crossed',    md: '~~|~~',    html: '' },
  { name: 'highlight',  md: '==|==',    html: '' },
  { name: 'code',       md: '`|`',      html: '' }
];

let picks = [];        // the rows in the list right now: { name, text, kind }
let picked = 0;        // which row is highlighted
let from = 0;          // where the word you're typing starts
let tagMode = false;   // started with <

function suggest() {
  const caret = page.selectionStart;
  const before = page.value.slice(0, caret);
  const name = before.match(/\[\[([^[\]\n]*)$/);           // "[[" "[[tr" ...: a note's name (js/links.js)
  const tag = before.match(/<([a-z0-9]*)$/i);             // "<" "<h" "<bl" ...
  const word = before.match(/(?:^|[^a-z0-9])([a-z0-9]{2,})$/i);   // "h1" "bo" "quo" ...
  const typed = tag ? tag[1] : word ? word[1] : null;
  tagMode = Boolean(tag);

  picks = [];
  if (name && caret === page.selectionEnd) {
    const want = name[1].toLowerCase();
    picks = allNotes().filter((n) => n.name.toLowerCase().includes(want) && n.name !== 'untitled' && current?.date !== 'note:' + n.id)   // not the page you're on
      .sort((a, b) => b.name.toLowerCase().startsWith(want) - a.name.toLowerCase().startsWith(want))
      .slice(0, 8).map((n) => ({ name: n.name, text: n.name + ']]|', kind: 'link' }));
  } else if (typed !== null && caret === page.selectionEnd) {
    for (const s of SNIPPETS) {
      if (!s.name.startsWith(typed.toLowerCase())) continue;
      if (s.md && !tagMode) picks.push({ name: s.name, text: s.md, kind: 'md' });
      if (s.html) picks.push({ name: s.name, text: s.html, kind: 'html' });
    }
  }
  $('suggest').hidden = picks.length === 0;
  if (!picks.length) return;

  from = caret - (name ? name[1].length : tag ? tag[0].length : typed.length);
  picked = 0;
  $('suggest').innerHTML = '';
  picks.forEach((pick) => {
    const li = document.createElement('li');
    li.textContent = pick.kind === 'link' ? '[[' + pick.name + ']]' : pick.name.padEnd(12) + pick.text.replace('|', '').padEnd(28) + pick.kind;
    li.addEventListener('mousedown', (event) => { event.preventDefault(); usePick(pick); });
    $('suggest').appendChild(li);
  });
  showPicked();

  // Put the list just under the word  (one letter of Menlo is 0.6 of the font size wide)
  const letter = parseFloat(getComputedStyle(page).fontSize) * 0.6;
  const spot = page.getBoundingClientRect();
  const where = $('suggest').parentElement.getBoundingClientRect();
  $('suggest').style.left = (spot.left - where.left + from * letter) + 'px';
  $('suggest').style.top = (spot.bottom - where.top) + 'px';
}

function showPicked() {
  [...$('suggest').children].forEach((li, i) => li.setAttribute('aria-selected', i === picked));
}

// Swap the word for the syntax and put the cursor where the | is
function usePick(pick) {
  const text = pick.text.replace('|', '');
  page.value = page.value.slice(0, from) + text + page.value.slice(page.selectionStart);
  page.selectionStart = page.selectionEnd = from + pick.text.indexOf('|');
  page.dispatchEvent(new Event('input'));   // save it, close the list
}

page.addEventListener('keydown', (event) => {
  if ($('suggest').hidden) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    picked = (picked + (event.key === 'ArrowDown' ? 1 : -1) + picks.length) % picks.length;
    showPicked();
  } else if (event.key === 'Tab' || event.key === 'Enter') {
    usePick(picks[picked]);
  } else if (event.key === 'Escape') {
    $('suggest').hidden = true;
  } else {
    return;
  }
  event.preventDefault();
});

// ===== Slash words: type /t and space, and it turns into the time =====
// To add one: copy a line. The letter after / is the word, the part after => is what it turns into.
const SLASH = {
  t: () => timeNow(),                    // the time right now, like 14:05
  d: () => dateNow(),                    // today, like thu 3 dec 2026
  n: () => dateNow() + ' ' + timeNow()   // both: thu 3 dec 2026 14:05
};
function timeNow() {
  return new Date().toTimeString().slice(0, 5);
}
function dateNow() {
  const now = new Date();
  return DAYS[now.getDay()].slice(0, 3) + ' ' + now.getDate() + ' ' + format(now, { month: 'short' }) + ' ' + now.getFullYear();
}

page.addEventListener('input', () => {
  const caret = page.selectionStart;
  const word = page.value.slice(0, caret).match(/(?:^|\s)\/(\w+) $/);
  if (!word || !SLASH[word[1]]) return;
  const start = caret - word[1].length - 2;   // where the / is
  const text = SLASH[word[1]]() + ' ';
  page.value = page.value.slice(0, start) + text + page.value.slice(caret);
  page.selectionStart = page.selectionEnd = start + text.length;
});

// ===== Brackets and quotes close themselves, like in VS Code =====
//   ( [ { " ' `   type one, get both, and the cursor goes in the middle
//   with text selected: it goes around the text
//   type the closing one when it's already next: the cursor just steps over it
//   backspace between an empty pair: both go
// ' and " after a letter stay single, so don't and it's still work.
const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
const CLOSERS = Object.values(PAIRS);

page.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const v = page.value, s = page.selectionStart, e = page.selectionEnd;
  const before = v[s - 1] || '', after = v[e] || '';

  if (event.key === 'Backspace' && s === e && PAIRS[before] && PAIRS[before] === after) {
    event.preventDefault();
    page.setSelectionRange(s - 1, s + 1);
    document.execCommand('delete');   // like insertText: cmd+z still works
    return;
  }
  if (CLOSERS.includes(event.key) && s === e && after === event.key) {
    event.preventDefault();
    page.setSelectionRange(s + 1, s + 1);
    return;
  }

  const close = PAIRS[event.key];
  if (!close) return;
  if (s !== e) {   // around the selected text
    event.preventDefault();
    replace(s, e, event.key + v.slice(s, e) + close, s + 1, e + 1);
    return;
  }
  if (close === event.key && /[\p{L}\p{N}]/u.test(before)) return;   // a quote after a letter: don't, it's
  if (after && !/[\s)\]}"'`.,;:!?*=~]/.test(after)) return;            // right before a word: just the one
  event.preventDefault();
  replace(s, s, event.key + close, s + 1, s + 1);
});

// A short message next to < today > (saved, imported …)
let noteTimer;
function showNote(text) {
  $('note').textContent = text;
  $('note').hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { $('note').hidden = true; }, 3000);
}

// ===== Selecting across lines, like VS Code =====
// The text box usually holds the one line you're on. To select across lines, the lines
// around it join the box (span counts them):
//   shift + ↑ ↓     select up or down, line by line
//   cmd + a         select the whole page
//   drag            from the line you're on, or over lines you're not typing on
// Then backspace / typing replaces them, cmd+c x v copy, cut and paste,
// tab / shift+tab indent them, and right-click changes them all.
//   option + ↑ ↓    move the line (or the selected lines) up or down

// Put lines a to b of a page in the text box, and select from column s of line a to column e of line b
function selectLines(doc, a, b, s, e) {
  edit(doc, a, 0);
  span = b - a + 1;
  page.value = doc.lines.slice(a, b + 1).join('\n');
  draw(doc);
  grow(page);
  page.focus();
  const end = doc.lines.slice(a, b).reduce((sum, line) => sum + line.length + 1, 0) + e;
  page.setSelectionRange(s, end);
}

// Back to one line: the one the cursor is on
function oneLine() {
  const before = page.value.slice(0, page.selectionStart);
  edit(current, at + before.split('\n').length - 1, before.length - before.lastIndexOf('\n') - 1);
}

// Redraw the page and keep the text box as it is
function redrawKeep() {
  const s = page.selectionStart, e = page.selectionEnd, back = page.selectionDirection;
  draw(current);
  grow(page);
  page.focus();
  page.setSelectionRange(s, e, back);
}

// The keys for all this. true: the key was used here.
function blockKeys(event) {
  const lines = current.lines;
  const v = page.value;
  const arrow = event.key === 'ArrowUp' || event.key === 'ArrowDown';

  // shift + ↑ ↓ at the top or bottom of the box: the next line joins it, then the browser selects into it
  if (event.shiftKey && arrow && !event.altKey && !event.metaKey && !event.ctrlKey) {
    const focus = page.selectionDirection === 'backward' ? page.selectionStart : page.selectionEnd;
    if (event.key === 'ArrowDown' && v.indexOf('\n', focus) === -1 && at + span < lines.length) {
      page.setRangeText('\n' + lines[at + span], v.length, v.length, 'preserve');
      span++;
      redrawKeep();
    } else if (event.key === 'ArrowUp' && v.lastIndexOf('\n', focus - 1) === -1 && at > 0) {
      page.setRangeText(lines[at - 1] + '\n', 0, 0, 'preserve');
      at--;
      span++;
      redrawKeep();
    }
    return true;   // the browser moves the selection
  }

  // cmd + a: the whole page
  if (event.metaKey && event.key === 'a' && !event.shiftKey) {
    event.preventDefault();
    const last = lines.length - 1;
    selectLines(current, 0, last, 0, lines[last].length);
    return true;
  }

  // option + ↑ ↓: move the line(s) up or down
  if (event.altKey && arrow && !event.shiftKey && !event.metaKey) {
    event.preventDefault();
    const up = event.key === 'ArrowUp';
    if (up ? at === 0 : at + span >= lines.length) return true;
    const moving = lines.splice(at, span);
    at += up ? -1 : 1;
    lines.splice(at, 0, ...moving);
    saveDoc(current);
    redrawKeep();
    return true;
  }

  if (span === 1) return false;

  // tab / shift + tab with several lines: every line in or out by 2 spaces
  if (event.key === 'Tab') {
    event.preventDefault();
    const s = page.selectionStart, e = page.selectionEnd;
    const from = v.lastIndexOf('\n', s - 1) + 1;
    let to = v.indexOf('\n', e);
    if (to === -1) to = v.length;
    const out = v.slice(from, to).split('\n')
      .map((line) => (event.shiftKey ? line.replace(/^ {1,2}/, '') : '  ' + line)).join('\n');
    replace(from, to, out, from, from + out.length);
    return true;
  }

  // an arrow without shift: back to one line (← goes to the start of the selection, → to its end)
  if (/^Arrow/.test(event.key) && !event.shiftKey && !event.altKey && !event.metaKey) {
    const left = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    const hadSelection = page.selectionStart !== page.selectionEnd;
    const keep = left ? page.selectionStart : page.selectionEnd;
    page.setSelectionRange(keep, keep);
    oneLine();
    if (hadSelection) { event.preventDefault(); return true; }
    return false;   // the normal ↑ ↓ (next line) goes on from here
  }
  return false;
}

// The mouse: drag from the line you're on past its top or bottom, or over lines you're not on
let dragFromBox = false;
document.addEventListener('mousedown', (event) => { dragFromBox = event.target === page; });
document.addEventListener('mouseup', (event) => {
  if (reading || event.button !== 0) return;
  const x = event.clientX, y = event.clientY;
  setTimeout(() => {   // after the browser has finished its own click and selection
    if (!dragFromBox) { blockFromSelection(); return; }
    if (!current) return;
    const row = document.elementFromPoint(x, y)?.closest('.row');
    if (row && current.el.contains(row) && !row.contains(page)) {
      const j = Number(row.dataset.i);
      const s = page.selectionStart, e = page.selectionEnd;
      if (j > at) {   // dragged down: from where it started to the end of that line
        selectLines(current, at, j, 0, current.lines[j].length);
        page.setSelectionRange(s, page.value.length);
      } else {        // dragged up: from the start of that line to where it started
        const added = current.lines.slice(j, at).reduce((sum, line) => sum + line.length + 1, 0);
        selectLines(current, j, at + span - 1, 0, 0);
        page.setSelectionRange(0, e + added);
      }
    } else if (span > 1 && page.selectionStart === page.selectionEnd) {
      oneLine();   // a click inside the selected lines: back to one line there
    }
  });
});

// ===== Right-click on selected text: a menu to change it =====
// Select some text on a line (on a day) and right-click it.
// shift + right-click, or right-click with nothing selected: the browser's own menu.
// ↑ ↓ and enter pick from the menu, esc closes it.

// A line is: spaces, # heading or > quote, a bullet, the text, * ** *** priority
function parts(line) {
  const m = line.match(/^( *)((?:#{1,6}|>) )?([•×○⊗–=] )?(.*?)(\s\*{1,3})?$/);
  return { indent: m[1], block: m[2] || '', bullet: m[3] || '', text: m[4], stars: m[5] || '' };
}

// Swap page[start..end] for text, then select selStart..selEnd.
// execCommand keeps cmd+z working; it also fires 'input', which saves.
function replace(start, end, text, selStart, selEnd) {
  page.focus();
  page.setSelectionRange(start, end);
  keepBlock = true;   // selected lines stay selected
  if (!document.execCommand('insertText', false, text)) {
    page.setRangeText(text);
    page.dispatchEvent(new Event('input'));
  }
  keepBlock = false;
  page.setSelectionRange(selStart, selEnd);
  $('suggest').hidden = true;
}

// The selection without spaces at its ends (double-click can take the space after a word)
function selection() {
  let s = page.selectionStart, e = page.selectionEnd;
  while (s < e && page.value[s] === ' ') s++;
  while (e > s && page.value[e - 1] === ' ') e--;
  return [s, e];
}

// **bold** *italic* ~~crossed~~ ==highlight== `code`: on, or off if it's already on
function toggleMark(mark) {
  const [s, e] = selection();
  const v = page.value, n = mark.length, picked = v.slice(s, e);
  if (picked.includes('\n')) return markLines(mark, s, e);
  let around = v.slice(s - n, s) === mark && v.slice(e, e + n) === mark;
  if (mark[0] === '*') {   // stars: * italic, ** bold, *** both
    const stars = Math.min(v.slice(0, s).match(/\**$/)[0].length, v.slice(e).match(/^\**/)[0].length);
    around = n === 1 ? stars % 2 === 1 : stars >= 2;
  }
  if (around) replace(s - n, e + n, picked, s - n, e - n);
  else if (picked.length > 2 * n && picked.startsWith(mark) && picked.endsWith(mark)) replace(s, e, picked.slice(n, -n), s, e - 2 * n);
  else replace(s, e, mark + picked + mark, s + n, e + n);
}

// Several lines selected: the mark goes on each line's text (not on its bullet, heading or priority).
// Off if every line has it already.
function markLines(mark, s, e) {
  const n = mark.length;
  const pieces = page.value.slice(s, e).split('\n').map((piece) => {
    const m = piece.match(/^( *(?:(?:#{1,6}|>) )?(?:[•×○⊗–=] )?)(.*?)(\s\*{1,3})?$/);
    return { lead: m[1], text: m[2], end: m[3] || '' };
  });
  const has = (t) => t.length > 2 * n && t.startsWith(mark) && t.endsWith(mark);
  const off = pieces.every((p) => !p.text.trim() || has(p.text));
  const out = pieces.map((p) => p.lead + (!p.text.trim() ? p.text : off ? p.text.slice(n, -n) : mark + p.text + mark) + p.end).join('\n');
  replace(s, e, out, s, s + out.length);
}

// Take every mark off the selection (and the marks just around it)
function clearMarks() {
  let [s, e] = selection();
  const v = page.value;
  let found = true;
  while (found) {   // marks can sit inside marks, like ==**this**==
    found = false;
    for (const mark of ['**', '~~', '==', '`', '*']) {
      if (v.slice(s - mark.length, s) === mark && v.slice(e, e + mark.length) === mark) { s -= mark.length; e += mark.length; found = true; }
    }
  }
  const text = v.slice(s, e).replace(/\*\*|~~|==|`|\*/g, '');
  replace(s, e, text, s, s + text.length);
}

// Change the start or the end of every selected line: key is 'block', 'bullet' or 'stars'.
// It goes on, or off if every line already has it ('' takes it off: plain).
// One line: the same text stays selected. Several lines: they all stay selected.
function changeLine(key, want) {
  const v = page.value, s = page.selectionStart, e = page.selectionEnd;
  const from = v.lastIndexOf('\n', s - 1) + 1;
  let to = v.indexOf('\n', e);
  if (to === -1) to = v.length;
  const lines = v.slice(from, to).split('\n').map(parts);
  const value = lines.every((p) => p[key] === want) ? '' : want;
  const out = lines.map((p) => p.indent + (key === 'block' ? value : p.block) + (key === 'bullet' ? value : p.bullet) +
    p.text + (key === 'stars' ? value : p.stars)).join('\n');
  if (lines.length > 1) return replace(from, to, out, from, from + out.length);
  const shift = key === 'stars' ? 0 : value.length - lines[0][key].length;
  replace(from, to, out, s + shift, e + shift);
}

function changeCase(upper) {
  const s = page.selectionStart, e = page.selectionEnd, text = page.value.slice(s, e);
  replace(s, e, upper ? text.toUpperCase() : text.toLowerCase(), s, e);
}

// The menu. null is a line between groups. The tag shows what it looks like.
const FORMATS = [
  { name: 'bold',      hint: '**', tag: 'strong', run: () => toggleMark('**') },
  { name: 'italic',    hint: '*',  tag: 'em',     run: () => toggleMark('*') },
  { name: 'crossed',   hint: '~~', tag: 's',      run: () => toggleMark('~~') },
  { name: 'highlight', hint: '==', tag: 'mark',   run: () => toggleMark('==') },
  { name: 'code',      hint: '`',  tag: 'code',   run: () => toggleMark('`') },
  { name: 'no marks',  hint: '',   run: clearMarks },
  null,
  { name: 'heading 1', hint: '#',   run: () => changeLine('block', '# ') },
  { name: 'heading 2', hint: '##',  run: () => changeLine('block', '## ') },
  { name: 'heading 3', hint: '###', run: () => changeLine('block', '### ') },
  { name: 'quote',     hint: '>',   run: () => changeLine('block', '> ') },
  { name: 'plain',     hint: '',    run: () => changeLine('block', '') },
  null,
  ...BULLETS.map((b) => ({ name: b.name, hint: b.symbol, run: () => changeLine('bullet', b.symbol + ' ') })),
  null,
  { name: 'priority',     hint: '*',   run: () => changeLine('stars', ' *') },
  { name: 'priority 2',   hint: '**',  run: () => changeLine('stars', ' **') },
  { name: 'priority 3',   hint: '***', run: () => changeLine('stars', ' ***') },
  null,
  { name: 'UPPERCASE', hint: '', run: () => changeCase(true) },
  { name: 'lowercase', hint: '', run: () => changeCase(false) }
];

const menu = $('format-menu');
let menuItems = [];   // the rows you can pick, in order
let menuPicked = 0;

function openMenu(x, y) {
  menu.innerHTML = '';
  menuItems = [];
  for (const f of FORMATS) {
    const li = document.createElement('li');
    if (!f) { li.className = 'sep'; menu.appendChild(li); continue; }
    const name = document.createElement(f.tag || 'span');
    name.textContent = f.name;
    const hint = Object.assign(document.createElement('span'), { className: 'hint', textContent: f.hint });
    li.append(name, hint);
    li.addEventListener('mousedown', (event) => { event.preventDefault(); useFormat(f); });   // keep the text selected
    li.addEventListener('mousemove', () => { menuPicked = menuItems.indexOf(f); showMenuPicked(); });
    menu.appendChild(li);
    menuItems.push(f);
  }
  menuPicked = 0;
  showMenuPicked();
  menu.hidden = false;
  // keep it on the screen
  menu.style.left = Math.min(x, innerWidth - menu.offsetWidth - 8) + 'px';
  menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
}
function showMenuPicked() {
  [...menu.querySelectorAll('li:not(.sep)')].forEach((li, i) => li.setAttribute('aria-selected', i === menuPicked));
}
function useFormat(f) {
  menu.hidden = true;
  f.run();
}

// Text selected on lines you're not typing on (by dragging over them):
// those lines go into the text box with the same text selected.
// The marks like ** are hidden on screen, so the start and end are found by searching the line;
// when that fails, it takes the line from its start (or to its end).
function blockFromSelection() {
  const sel = getSelection();
  if (sel.isCollapsed || !sel.rangeCount) return false;
  const range = sel.getRangeAt(0);
  const rowOf = (node) => (node.nodeType === 1 ? node : node.parentElement)?.closest('.row');
  const rowA = rowOf(range.startContainer), rowB = rowOf(range.endContainer);
  if (!rowA || !rowB || rowA.contains(page) || rowB.contains(page)) return false;
  const doc = shown.find((d) => d.el.contains(rowA) && d.el.contains(rowB));
  if (!doc) return false;   // the week and month only show lines
  const a = Number(rowA.dataset.i), b = Number(rowB.dataset.i);

  const head = document.createRange();   // row A, up to where the selection starts
  head.selectNodeContents(rowA);
  head.setEnd(range.startContainer, range.startOffset);
  const restA = rowA.textContent.slice(head.toString().length);
  const tail = document.createRange();   // row B, from where the selection ends
  tail.selectNodeContents(rowB);
  tail.setStart(range.endContainer, range.endOffset);
  const startB = rowB.textContent.slice(0, rowB.textContent.length - tail.toString().length);

  const lineA = doc.lines[a], lineB = doc.lines[b];
  let s, e;
  if (a === b) {
    s = lineA.indexOf(sel.toString());
    e = s + sel.toString().length;
    if (s < 0) { const p = parts(lineA); s = (p.indent + p.block + p.bullet).length; e = s + p.text.length; }
  } else {
    // the longest start of what's selected on line A that's in the line (the marks may cut it short)
    s = 0;
    for (let n = restA.length; n > 0; n--) if (lineA.includes(restA.slice(0, n))) { s = lineA.indexOf(restA.slice(0, n)); break; }
    // the same for the end on line B
    e = lineB.length;
    for (let n = startB.length; n > 0; n--) if (lineB.includes(startB.slice(-n))) { e = lineB.indexOf(startB.slice(-n)) + n; break; }
  }
  sel.removeAllRanges();
  selectLines(doc, a, b, s, e);
  return true;
}

document.addEventListener('contextmenu', (event) => {
  if (event.shiftKey || reading) return;
  const inPage = event.target === page && page.selectionStart !== page.selectionEnd;
  if (!inPage && !blockFromSelection()) return;
  event.preventDefault();
  openMenu(event.clientX, event.clientY);
});

// The keys go to the menu while it's open (capture: before the line's own ↑ ↓ enter)
document.addEventListener('keydown', (event) => {
  if (menu.hidden) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    menuPicked = (menuPicked + (event.key === 'ArrowDown' ? 1 : -1) + menuItems.length) % menuItems.length;
    showMenuPicked();
  } else if (event.key === 'Enter') {
    useFormat(menuItems[menuPicked]);
  } else if (event.key === 'Escape') {
    menu.hidden = true;
  } else {
    menu.hidden = true;   // any other key: close it and let the key do its thing
    return;
  }
  event.preventDefault();
  event.stopPropagation();
}, true);
document.addEventListener('mousedown', (event) => { if (!menu.contains(event.target)) menu.hidden = true; });
window.addEventListener('scroll', () => { menu.hidden = true; });
window.addEventListener('blur', () => { menu.hidden = true; });

// ===== ⋯ settings: view mode, export, import, autosave and sync in a small box =====

function openSettings(on) {
  $('settings').classList.toggle('open', on);
  $('settings-list').hidden = !on;   // hidden by the page itself too, so an old stylesheet in the browser's cache can't show it
  $('settings-dot').setAttribute('aria-expanded', on);
}
$('settings-dot').addEventListener('click', (event) => {
  event.stopPropagation();
  openSettings(!$('settings').classList.contains('open'));
});
document.addEventListener('click', (event) => { if (!$('settings').contains(event.target)) openSettings(false); });

// Autosave: every change also goes into a file on your computer (Chrome and Edge, js/backup.js).
// It's turned on in settings.html; this page does the saving. After Chrome restarts it may need one click
// on this page to go on: then ⋯ shows a dot and "autosave paused: turn on", nothing otherwise.
function autosavePaused(paused) {
  $('autosave').hidden = !paused;
  $('settings-dot').classList.toggle('attention', paused);
}
$('autosave').addEventListener('click', () => setUpAutosave((message) => {
  openSettings(false);
  render();
  showNote(message);
  autosavePaused(false);
}));
loadAutosave((on) => { autosavePaused(on === false); syncFromFile(); });

// Read the autosave file when the page opens, when you come back to it, and when you stop
// typing a line, so what you wrote in the Mac app (or elsewhere) shows up here.
// Never while you're typing a line: that waits until you stop.
async function syncFromFile() {
  if (document.activeElement === page) return;
  if (await readAutosave() && document.activeElement !== page) render();
}
window.addEventListener('focus', syncFromFile);
// Another tab or the Chrome extension's popup changed what's saved: show it (not while you're typing a line)
window.addEventListener('storage', () => { if (document.activeElement !== page) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncFromFile(); });
page.addEventListener('blur', () => setTimeout(syncFromFile, 100));   // after the line shows its result

// ===== Hold control to see the bullets and keys =====

$('legend').textContent = BULLETS.map((b) =>
  b.symbol + '  ' + b.name.padEnd(6) + '  ctrl+' + b.ctrl + '   or type ' + b.type + ' and space').join('\n') +
  '\n\nclick •  done\nclick ○  done, click again  cancelled' +
  '\n\n# to ######  heading     ---  divider     >  quote\n**bold**  *italic*  ~~crossed~~  ==highlight==  `code`\n* ** *** at the end of a line  priority\n\ntype h1, hr, quote, bold, code ...  a list pops up\ntab or enter uses it     ↑ ↓ picks another     esc closes (then enter is a new line)' +
  '\n\n( [ { " \' `  close themselves, like in VS Code' +
  '\n\n/t and space  the time   /d  the date   /n  both     ctrl+;  the date   ctrl+shift+;  the time' +
  '\n\ntab  sub-task   shift+tab  back out' +
  '\nshift+↑ ↓  select across lines   cmd+a  the whole page   option+↑ ↓  move lines' +
  '\n\nselect text, right-click  a menu: bold, italic, heading, bullet, priority, case …   shift+right-click  the normal menu' +
  '\n\nanytime\n⌥d  day   ⌥w  week   ⌥m  month   ⌥n  note' +
  '\n\nkeys when you are not typing\n⌥← ⌥→  previous / next of day week month note\nv  view mode   t  today   ← →  back / forward\nenter  start writing   esc  stop writing   ⋯  settings: view mode, export, import, autosave';

const LEGEND = $('legend').textContent;
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Control') return;
  $('legend').textContent = view === 'note' ? (window.NOTE_KEYS || '') + '\n\n' + LEGEND : LEGEND;   // note: its own keys on top (js/note.js)
  $('legend').hidden = false;
});
document.addEventListener('keyup', (event) => { if (event.key === 'Control') $('legend').hidden = true; });
window.addEventListener('blur', () => { $('legend').hidden = true; });

// ===== Phone: a bullet bar just above the keyboard =====

const bar = $('bullet-bar');
const phone = matchMedia('(hover: none)').matches && window.visualViewport;
for (const b of BULLETS) {
  const button = document.createElement('button');
  button.textContent = b.symbol;
  button.setAttribute('aria-label', b.name);
  // pointerdown + preventDefault keeps the keyboard open
  button.addEventListener('pointerdown', (e) => { e.preventDefault(); setBullet(b.symbol); });
  bar.appendChild(button);
}

// Keep the bar on top of the keyboard (the keyboard shrinks the "visual viewport")
function placeBar() {
  bar.style.top = (visualViewport.offsetTop + visualViewport.height - bar.offsetHeight) + 'px';
}
if (phone) {
  visualViewport.addEventListener('resize', placeBar);
  visualViewport.addEventListener('scroll', placeBar);
}

setUpTyping();

render();

// ===== The month on a phone (renderMonth above): dots follow typing, swipe for another month =====
// The day under the grid changed: its dots follow (saveDoc calls this)
function monthDotsOf(doc) {
  const box = document.querySelector('.month-day[data-date="' + keyOf(doc.date) + '"]');
  const lines = doc.lines.filter((line) => line.trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(line));
  box?.querySelector('.month-dots').replaceWith(monthDots(lines));
}
// Swipe the grid: the next or the previous month (phones)
let swipeFrom = null;
// Swiping while you type below the grid: the swipe wins (the keyboard closes, what you typed is saved)
$('month').addEventListener('pointerdown', (event) => { swipeFrom = { x: event.clientX, y: event.clientY }; swiped = false; });
$('month').addEventListener('pointerup', (event) => {
  if (!swipeFrom || !phoneMonth()) return;
  const dx = event.clientX - swipeFrom.x, dy = event.clientY - swipeFrom.y;
  swipeFrom = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    swiped = true;
    step(dx < 0 ? 1 : -1);
  }
});
// A phone turned, or a window made narrow or wide: the other month layout
matchMedia(PHONE_MONTH).addEventListener('change', () => { if (view === 'month') render(); });
