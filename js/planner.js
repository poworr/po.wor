// planner.js: a plain-text planner with a day view, a week view, a month view and a todo list.
//
// Each day is one page of text, saved in this browser (localStorage) as
// "planner:2026-11-27". Nothing is sent anywhere. The week view shows the
// same pages, so what you write on a day in the week is also on that day.
// The todo list is one more page, saved as "planner:todo".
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

let view = 'day';                  // day, week, month or todo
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

const TODO = 'todo';   // the todo list is saved like a day, with "todo" instead of a date
function nameOf(date) {
  return 'planner:' + (date === TODO ? TODO : keyOf(date));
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

// ===== Draw the view =====

function render() {
  shown = [];
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }
  $('day-view').hidden = view !== 'day';
  $('week-view').hidden = view !== 'week';
  $('month-view').hidden = view !== 'month';
  $('todo-view').hidden = view !== 'todo';
  $('days').hidden = view === 'todo';   // the todo list has no dates, so no < today >
  if (view === 'day') renderDay();
  if (view === 'week') renderWeek();
  if (view === 'month') renderMonth();
  if (view === 'todo') renderTodo();
}

// Day: the date on top, then blank space to write
function renderDay() {
  $('title').textContent = format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  current = null;
  at = -1;
  makeDoc($('doc'), day, '• start writing…');
}

// Week: Monday to Sunday side by side. Every line shows, one line each (long ones end in …),
// with the tasks and events on top.
// Click a day (or anything in it) to open that day. Click a • or ○ to mark it done.
function renderWeek() {
  const monday = addDays(day, -((day.getDay() + 6) % 7));
  const sunday = addDays(monday, 6);
  $('title').textContent = format(monday, { day: 'numeric', month: 'short' }) + ' – ' +
    format(sunday, { day: 'numeric', month: 'short', year: 'numeric' });

  current = null;
  at = -1;
  $('week').innerHTML = '';
  for (let n = 0; n < 7; n++) {
    const date = addDays(monday, n);
    const heading = document.createElement('p');
    heading.className = 'week-date';
    heading.textContent = format(date, { weekday: 'short', day: 'numeric' });
    heading.classList.toggle('today', keyOf(date) === keyOf(new Date()));   // today is bold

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
      row.append(show(line));
      row.addEventListener('click', (event) => {
        if (!event.target.classList.contains('bullet') || reading) return;
        event.stopPropagation();   // just mark it done, stay on the week
        lines[i] = markDone(line);
        save(date, lines.join('\n'));
        render();
      });
      list.appendChild(row);
    });

    const column = document.createElement('div');   // one column per day
    column.className = 'week-day';
    column.append(heading, list);
    column.addEventListener('click', () => { day = date; view = 'day'; render(); });   // open that day
    $('week').appendChild(column);
  }
}

// Month: one box per day, Monday first, with the first lines of each day (tasks and events on top).
// Click a day to open it.
function renderMonth() {
  const first = new Date(day.getFullYear(), day.getMonth(), 1);
  $('title').textContent = format(first, { month: 'long', year: 'numeric' });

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
    box.classList.toggle('other', date.getMonth() !== first.getMonth());   // days of the month before or after
    const number = document.createElement('p');
    number.className = 'week-date';
    number.textContent = date.getDate();
    number.classList.toggle('today', keyOf(date) === keyOf(new Date()));

    const list = document.createElement('div');
    list.className = 'week-list';
    const lines = load(date).split('\n')
      .filter((line) => line.trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(line))
      .sort((a, b) => /^[•×○⊗] /.test(b.trim()) - /^[•×○⊗] /.test(a.trim()));
    lines.forEach((line) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.append(show(line));
      list.appendChild(row);
    });

    box.append(number, list);
    box.addEventListener('click', () => { day = date; view = 'day'; render(); });   // open that day
    $('month').appendChild(box);
  }
}

// Todo: one list of everything you want to do
function renderTodo() {
  $('title').textContent = 'todo';
  current = null;
  at = -1;
  makeDoc($('todo'), TODO, '• list what you want to do…');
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
$('today').addEventListener('click', () => { day = new Date(); day.setHours(0, 0, 0, 0); render(); });
$('prev').addEventListener('click', () => { step(-1); });
$('next').addEventListener('click', () => { step(1); });

// < and >: a day, a week or a month back or forward
function step(n) {
  if (view === 'month') day = new Date(day.getFullYear(), day.getMonth() + n, 1);
  else day = addDays(day, view === 'week' ? 7 * n : n);
  render();
}

// ===== The dot: day, week, month, todo =====
// Point at it (or click it) to see the list. Or use the keys: option + d w m /,
// and option + ← → to go through them in order.

const VIEWS = ['day', 'week', 'month', 'todo'];
function goTo(name) {
  page.blur();   // stop writing first
  view = name;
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
  const keys = { KeyD: 'day', KeyW: 'week', KeyM: 'month', Slash: 'todo' };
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
//   v  view mode    t  today    ← →  back / forward   (day, week, month, todo: option keys, above)
//   enter  start writing (today's page)    esc  stop writing, and show view / export / import
document.addEventListener('keydown', (event) => {
  if (event.target === page || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.matches('input, textarea, select')) return;
  if (event.key === 'Enter' && event.target.closest('button, a')) return;   // Enter on a button presses it
  const keys = {
    v: () => setReading(!reading),
    t: () => $('today').click(),
    ArrowLeft: () => $('prev').click(),
    ArrowRight: () => $('next').click(),
    Enter: () => startWriting(),
    Escape: () => showTools(true)
  };
  if (!keys[event.key]) return;
  event.preventDefault();
  keys[event.key]();
});

// Enter: write at the end of today's page (or the first page on screen)
function startWriting() {
  if (reading) return;
  if (!shown.length) { view = 'day'; render(); }   // the week and month have nothing to type on: go to the day
  const doc = shown.find((d) => d.date !== TODO && keyOf(d.date) === keyOf(new Date())) || shown[0];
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
    current.lines[at] = box.value;   // save it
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
  doc.lines.forEach((line, i) => {
    const typing = () => doc === current && i === at;
    const row = document.createElement('div');
    row.className = 'row';
    row.append(typing() ? page : show(line));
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
    doc.el.appendChild(row);
  });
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
  page.value = doc.lines[i];
  page.setAttribute('aria-label', doc.date === TODO ? 'todo' : format(doc.date, { weekday: 'long', day: 'numeric', month: 'long' }));
  draw(doc);
  if (before && before !== doc) draw(before);   // the page you left shows its results again
  grow(page);
  page.focus();
  page.setSelectionRange(caret, caret);
}

function saveDoc(doc) {
  save(doc.date, doc.lines.join('\n'));
}

// What one line looks like when you're not typing on it
function show(line) {
  const indent = line.match(/^ */)[0].length;   // a sub-task: the spaces push it in
  if (indent) {
    const el = show(line.slice(indent));
    el.style.marginLeft = indent + 'ch';
    return el;
  }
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

// An element with ***bold italic***, **bold**, *italic*, ~~crossed~~, ==highlight== and `code` inside
const INLINE = { '***': 'strong', '**': 'strong', '*': 'em', '~~': 's', '==': 'mark', '`': 'code' };
function element(tag, text) {
  const el = document.createElement(tag);
  for (const part of text.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|~~[^~]+~~|==[^=]+==|`[^`]+`)/)) {
    if (!part) continue;
    const mark = Object.keys(INLINE).find((k) => part.length > 2 * k.length && part.startsWith(k) && part.endsWith(k));
    if (mark) {
      const inner = document.createElement(INLINE[mark]);
      inner.textContent = part.slice(mark.length, -mark.length);
      if (mark === '***') inner.replaceChildren(Object.assign(document.createElement('em'), { textContent: inner.textContent }));
      el.appendChild(inner);
    } else {
      el.append(part);
    }
  }
  return el;
}

page.addEventListener('input', () => {
  // Enter (or pasting several lines) splits the line into new rows
  if (page.value.includes('\n')) {
    const parts = page.value.split('\n');
    let caret = page.selectionStart - page.value.lastIndexOf('\n') - 1;
    const indent = parts[0].match(/^ */)[0];
    if (parts.length === 2 && !parts[1].startsWith(' ')) {   // Enter: the new line starts as far in, like a code editor
      parts[1] = indent + parts[1];
      caret += indent.length;
    }
    const date = current.date === TODO && parts.length === 2 && dateOf(parts[0]);
    if (date) {   // a todo ending in @fri: it moves to that day, and you keep typing where it was
      current.lines[at] = parts[0];
      moveTask(current, at, date);
      current.lines.splice(at, 0, parts[1]);
      edit(current, at, Math.max(caret, 0));
    } else {
      current.lines.splice(at, 1, ...parts);
      edit(current, at + parts.length - 1, Math.max(caret, 0));
    }
  }
  suggest();
});

// Moving between lines with the keyboard
page.addEventListener('keydown', (event) => {
  if (!$('suggest').hidden) return;   // the < list is using the keys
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
    showTools(true);
  } else if (event.key === 'Tab') {
    // Tab: a sub-task (2 spaces in). Shift+Tab: back out.
    const indent = page.value.match(/^ */)[0].length;
    const change = event.shiftKey ? -Math.min(indent, 2) : 2;
    lines[at] = change < 0 ? page.value.slice(-change) : '  ' + page.value;
    saveDoc(current);
    go = [at, Math.max(caret + change, 0)];
  } else if (event.key === 'm' && event.ctrlKey && current.date === TODO) {
    event.preventDefault();
    openMove();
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
      const line = doc.lines[at];
      const row = page.parentElement;
      current = null;
      at = -1;
      // Only the line you left changes, so a click or a text selection on another line still works
      if (doc.lines.join('') === '') draw(doc);   // empty page: show the placeholder
      else if (row) row.replaceChildren(show(line));
    }
  });
});

// ===== Suggestions while you type, like VS Code =====
// Type a word like h1, hr, quote or bold (or < and a tag name) and a list pops up.
// Each syntax has two rows: the short Markdown way (md) and the HTML way (html).
//   Tab           use the highlighted row
//   ↑ ↓ + Enter   pick another row and use it
//   Esc           close the list (or just keep typing)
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
let moved = false;     // did you use ↑ ↓ (then Enter picks too)
let tagMode = false;   // started with <

function suggest() {
  const caret = page.selectionStart;
  const before = page.value.slice(0, caret);
  const tag = before.match(/<([a-z0-9]*)$/i);             // "<" "<h" "<bl" ...
  const word = before.match(/(?:^|[^a-z0-9])([a-z0-9]{2,})$/i);   // "h1" "bo" "quo" ...
  const typed = tag ? tag[1] : word ? word[1] : null;
  tagMode = Boolean(tag);

  picks = [];
  if (typed !== null && caret === page.selectionEnd) {
    for (const s of SNIPPETS) {
      if (!s.name.startsWith(typed.toLowerCase())) continue;
      if (s.md && !tagMode) picks.push({ name: s.name, text: s.md, kind: 'md' });
      if (s.html) picks.push({ name: s.name, text: s.html, kind: 'html' });
    }
  }
  $('suggest').hidden = picks.length === 0;
  if (!picks.length) return;

  from = caret - (tag ? tag[0].length : typed.length);
  picked = 0;
  moved = false;
  $('suggest').innerHTML = '';
  picks.forEach((pick) => {
    const li = document.createElement('li');
    li.textContent = pick.name.padEnd(12) + pick.text.replace('|', '').padEnd(28) + pick.kind;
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
    moved = true;
    showPicked();
  } else if (event.key === 'Tab' || (event.key === 'Enter' && (moved || tagMode))) {
    usePick(picks[picked]);
  } else if (event.key === 'Escape' || event.key === 'Enter') {
    $('suggest').hidden = true;   // Enter without picking: just a new line
    if (event.key === 'Enter') return;
  } else {
    return;
  }
  event.preventDefault();
});

// ===== Slash words: type /t and space, and it turns into the time =====
// To add one: copy a line. The letter after / is the word, the part after => is what it turns into.
const SLASH = {
  t: () => new Date().toTimeString().slice(0, 5)   // the time right now, like 14:05
};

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

// ===== Todo: move a task to a day =====
// End a todo line with @fri, @11-30, @2026-11-30, @today or @tomorrow and press Enter.
// Or press ctrl+m on the line and type the day. The task and its sub-tasks leave the list
// and go to the end of that day's page.

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// The day an @word at the end of a line means (or null)
function dateOf(line) {
  const m = line.match(/(?:^|\s)@([\w-]+)\s*$/);
  if (!m) return null;
  const word = m[1].toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (word === 'today') return today;
  if (word === 'tomorrow') return addDays(today, 1);
  const n = DAYS.findIndex((name) => word.length >= 3 && name.startsWith(word));   // fri, friday
  if (n !== -1) return addDays(today, (n - today.getDay() + 7) % 7 || 7);         // the next one, not today
  const d = word.match(/^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/);                     // 11-30 or 2026-11-30
  if (!d) return null;
  const date = new Date(d[1] || today.getFullYear(), d[2] - 1, d[3]);
  if (date.getMonth() !== d[2] - 1) return null;                                  // no 2-31
  if (!d[1] && date < today) date.setFullYear(date.getFullYear() + 1);            // 1-5 in november: next january
  return date;
}

// Move line i and its sub-tasks (the lines under it that start further in) to the end of a day
function moveTask(doc, i, date) {
  const indent = doc.lines[i].match(/^ */)[0].length;
  let end = i + 1;
  while (end < doc.lines.length && doc.lines[end].match(/^ */)[0].length > indent) end++;
  const task = doc.lines.splice(i, end - i).map((line) => line.slice(indent));
  task[0] = task[0].replace(/\s*@[\w-]+\s*$/, '');   // the @fri is done with
  const lines = load(date) ? load(date).split('\n') : [];
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();   // no empty lines in between
  save(date, lines.concat(task).join('\n'));
  saveDoc(doc);
  showNote('moved to ' + format(date, { weekday: 'short', day: 'numeric', month: 'short' }));
}

let noteTimer;
function showNote(text) {
  $('note').textContent = text;
  $('note').hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { $('note').hidden = true; }, 3000);
}

// ctrl+m: a small box under the line asks which day
let moving = null;   // the todo line waiting for a day: { doc, i }
function openMove() {
  moving = { doc: current, i: at };
  const spot = page.getBoundingClientRect();
  const where = $('move').parentElement.getBoundingClientRect();
  $('move').style.left = (spot.left - where.left) + 'px';
  $('move').style.top = (spot.bottom - where.top) + 'px';
  $('move').value = '';
  $('move').hidden = false;
  $('move').focus();
}
$('move').addEventListener('keydown', (event) => {
  const { doc, i } = moving;
  if (event.key === 'Escape') {   // never mind: back to the line
    $('move').hidden = true;
    edit(doc, i, doc.lines[i].length);
  }
  if (event.key !== 'Enter') return;
  const date = dateOf('@' + $('move').value.trim());
  if (!date) return $('move').select();   // not a day: try again
  $('move').hidden = true;
  current = null;   // no line is open while it moves
  at = -1;
  moveTask(doc, i, date);
  if (!doc.lines.length) doc.lines.push('');
  draw(doc);
});
$('move').addEventListener('blur', () => { $('move').hidden = true; });

// ===== Right-click on selected text: a menu to change it =====
// Select some text on a line (on the day or the todo list) and right-click it.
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
  if (!document.execCommand('insertText', false, text)) {
    page.setRangeText(text);
    page.dispatchEvent(new Event('input'));
  }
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
  let around = v.slice(s - n, s) === mark && v.slice(e, e + n) === mark;
  if (mark[0] === '*') {   // stars: * italic, ** bold, *** both
    const stars = Math.min(v.slice(0, s).match(/\**$/)[0].length, v.slice(e).match(/^\**/)[0].length);
    around = n === 1 ? stars % 2 === 1 : stars >= 2;
  }
  if (around) replace(s - n, e + n, picked, s - n, e - n);
  else if (picked.length > 2 * n && picked.startsWith(mark) && picked.endsWith(mark)) replace(s, e, picked.slice(n, -n), s, e - 2 * n);
  else replace(s, e, mark + picked + mark, s + n, e + n);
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

// Change the start or the end of the line, and keep the same text selected
function changeLine(change) {
  const v = page.value, before = parts(v), after = { ...before };
  change(after);
  const out = after.indent + after.block + after.bullet + after.text + after.stars;
  const shift = (after.block + after.bullet).length - (before.block + before.bullet).length;
  replace(0, v.length, out, page.selectionStart + shift, page.selectionEnd + shift);
}
const toggle = (now, want) => (now === want ? '' : want);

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
  { name: 'heading 1', hint: '#',   run: () => changeLine((p) => { p.block = toggle(p.block, '# '); }) },
  { name: 'heading 2', hint: '##',  run: () => changeLine((p) => { p.block = toggle(p.block, '## '); }) },
  { name: 'heading 3', hint: '###', run: () => changeLine((p) => { p.block = toggle(p.block, '### '); }) },
  { name: 'quote',     hint: '>',   run: () => changeLine((p) => { p.block = toggle(p.block, '> '); }) },
  { name: 'plain',     hint: '',    run: () => changeLine((p) => { p.block = ''; }) },
  null,
  ...BULLETS.map((b) => ({ name: b.name, hint: b.symbol, run: () => changeLine((p) => { p.bullet = toggle(p.bullet, b.symbol + ' '); }) })),
  null,
  { name: 'priority',     hint: '*',   run: () => changeLine((p) => { p.stars = toggle(p.stars, ' *'); }) },
  { name: 'priority 2',   hint: '**',  run: () => changeLine((p) => { p.stars = toggle(p.stars, ' **'); }) },
  { name: 'priority 3',   hint: '***', run: () => changeLine((p) => { p.stars = toggle(p.stars, ' ***'); }) },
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

// Selected text on a line you're not typing on: start typing on that line with the same text selected
function selectOnRow() {
  const sel = getSelection();
  if (sel.isCollapsed || !sel.rangeCount) return false;
  const row = sel.anchorNode.parentElement?.closest('.row');
  if (!row || row !== sel.focusNode.parentElement?.closest('.row') || row.contains(page)) return false;   // one line only
  const doc = shown.find((d) => d.el.contains(row));
  if (!doc) return false;   // the week and month only show lines
  const i = [...doc.el.children].indexOf(row);
  const line = doc.lines[i];
  const text = sel.toString();
  let s = line.indexOf(text), e = s + text.length;
  if (s < 0) {   // the marks are hidden on the line (like **bold**), so the text isn't found: take the whole text
    const p = parts(line);
    s = (p.indent + p.block + p.bullet).length;
    e = s + p.text.length;
  }
  edit(doc, i, 0);
  page.setSelectionRange(s, e);
  return true;
}

document.addEventListener('contextmenu', (event) => {
  if (event.shiftKey || reading) return;
  const inPage = event.target === page && page.selectionStart !== page.selectionEnd;
  if (!inPage && !selectOnRow()) return;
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

// ===== view / export / import: hidden until esc, hidden again when you start writing =====

function showTools(on) {
  document.querySelector('.planner').classList.toggle('tools', on);
}
page.addEventListener('focus', () => showTools(false));

// ===== Export and import (js/backup.js): one file with every planner page and every writing =====

$('export').addEventListener('click', exportAll);
$('import').addEventListener('click', () => importAll((message) => { render(); showNote(message); }));

// Autosave: every change also goes into a file on your computer (Chrome and Edge)
function autosaveLabel(on) {
  $('autosave').textContent = on === 'app' ? 'autosave: on (app)' : on ? 'autosave: on' : 'autosave: click to turn on';
  if (on === 'app') $('autosave').title = 'the app saves into iCloud Drive/po.wor/po.wor-autosave.json';
  else if (on) $('autosave').title = 'saving into a file on this computer. Click to pick a different file';
}
$('autosave').hidden = !canAutosave;
$('autosave').addEventListener('click', () => setUpAutosave((message) => { render(); showNote(message); autosaveLabel(inApp ? 'app' : true); }));
loadAutosave((on) => { autosaveLabel(on); syncFromFile(); });

// Read the autosave file when the page opens, when you come back to it, and when you stop
// typing a line, so what you wrote in the Mac app (or elsewhere) shows up here.
// Never while you're typing a line: that waits until you stop.
async function syncFromFile() {
  if (document.activeElement === page) return;
  if (await readAutosave() && document.activeElement !== page) render();
}
window.addEventListener('focus', syncFromFile);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncFromFile(); });
page.addEventListener('blur', () => setTimeout(syncFromFile, 100));   // after the line shows its result

// ===== Hold control to see the bullets and keys =====

$('legend').textContent = BULLETS.map((b) =>
  b.symbol + '  ' + b.name.padEnd(6) + '  ctrl+' + b.ctrl + '   or type ' + b.type + ' and space').join('\n') +
  '\n\nclick •  done\nclick ○  done, click again  cancelled' +
  '\n\n# to ######  heading     ---  divider     >  quote\n**bold**  *italic*  ~~crossed~~  ==highlight==  `code`\n* ** *** at the end of a line  priority\n\ntype h1, hr, quote, bold, code ...  a list pops up\ntab uses it     ↑ ↓ + enter picks another     esc closes' +
  '\n\n( [ { " \' `  close themselves, like in VS Code' +
  '\n\n/t and space  the time right now' +
  '\n\ntab  sub-task   shift+tab  back out' +
  '\ntodo: end a line with @fri @11-30 @today @tomorrow, then enter  moves it to that day' +
  '\ntodo: ctrl+m  type the day to move the line to' +
  '\n\nselect text, right-click  a menu: bold, italic, heading, bullet, priority, case …   shift+right-click  the normal menu' +
  '\n\nanytime\n⌥d  day   ⌥w  week   ⌥m  month   ⌥/  todo' +
  '\n\nkeys when you are not typing\n⌥← ⌥→  previous / next of day week month todo\nv  view mode   t  today   ← →  back / forward\nenter  start writing   esc  stop writing, show view / export / import';

document.addEventListener('keydown', (event) => { if (event.key === 'Control') $('legend').hidden = false; });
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
