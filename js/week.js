// week.js: the week of the notebook, to plan it. Monday to Sunday, and over it the tray:
//   this week          what you want to get done: a page of lines like a day, saved as 'planner:tray'
//   left from before   tasks you didn't do on a past day. Not stored anywhere: read from those days each time, so
//                      nothing is rewritten until you plan one (a phone with yesterday's copy must not win over finished work)
// Drag a task onto a day (or back). Or click it: a row of days opens, for a phone and for the keyboard.
// Planned again, a task stays on its old day as › (moved): not a task, not done.
// hours, like a calendar: a line that starts or ends with a time sits at its hour. Click an empty hour to write there, drag a block
// to another hour or day, pull its top or bottom edge to make it start or end elsewhere. All of it is only the time in the line.
// Every move reads both pages again first (js/planner.js load) and finds the task by its words.
// Design: docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md. Self-check: node js/week.test.js

const SINCE = '2026-12-15';   // older undone tasks stay where they are: they'd flood the tray

// ===== Lines that move =====

const indentAt = (line) => line.match(/^ */)[0].length;
// A line and the lines indented under it
function taskLines(lines, i) {
  let end = i + 1;
  while (end < lines.length && lines[end].trim() && indentAt(lines[end]) > indentAt(lines[i])) end++;
  return lines.slice(i, end);
}
const isUndone = (line) => /^ *• /.test(line) && !/~~.+~~/.test(line);   // crossed out: you let it go

// What's left of the days from SINCE to yesterday, the newest day first. days: { '2026-12-15': its text }
function leftovers(days, today) {
  const out = [];
  for (const page of Object.keys(days).filter((d) => d >= SINCE && d < today).sort().reverse()) {
    const lines = days[page].split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!isUndone(lines[i])) continue;
      out.push({ page, i, line: lines[i], lines: takeOut(days[page], i, lines[i], true).lines });
      i += taskLines(lines, i).length - 1;   // its sub-tasks go with it
    }
  }
  return out;
}

// Take the task on line i out of a page. past: it stays there as › and only what isn't done goes along.
// → { text: the page after, lines: the task }, or null when that line isn't there any more
function takeOut(text, i, line, past) {
  const lines = text.split('\n');
  if (lines[i] !== line) {   // the page changed: the same words, as near as they are
    const same = lines.map((l, n) => n).filter((n) => lines[n] === line).sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    if (!same.length) return null;
    i = same[0];
  }
  const block = taskLines(lines, i), indent = indentAt(line);
  const taken = [];
  for (let n = 0; n < block.length; n++) {
    if (past && n && /^ *[×⊗›] /.test(block[n])) { n += taskLines(block, n).length - 1; continue; }   // done or moved already: it stays, with what's under it
    taken.push(block[n].slice(indent));
  }
  lines.splice(i, block.length, ...(past ? block.map((l) => l.replace(/^( *)[•○] /, '$1› ')) : []));
  return { text: lines.join('\n'), lines: taken };
}
function putIn(text, lines) {
  const kept = text.replace(/\s+$/, '');
  return (kept ? kept + '\n' : '') + lines.join('\n');
}
// Not doing it: crossed out, its stars stay at the end; and what's undone under it too. null: that line isn't there any more
const letGo = (line) => (/~~/.test(line) ? line : line.replace(/^( *[•○] )(.*?)(\s\*{1,3})?$/, (m, start, text, stars) => start + '~~' + text + '~~' + (stars || '')));
const bulleted = (line) => (/^ *[•×○⊗–=›] /.test(line) ? line : line.replace(/^ */, '$&• '));   // a tray line written without a bullet is a task
function letGoAll(text, i, line) {
  const lines = text.split('\n');
  if (lines[i] !== line) i = lines.indexOf(line);
  if (i < 0) return null;
  const block = taskLines(lines, i);
  lines.splice(i, block.length, ...[bulleted(block[0]), ...block.slice(1)].map(letGo));
  return lines.join('\n');
}

// A list you're typing on was changed somewhere else meanwhile. What they added comes at the end, what they took away goes,
// but never the line you're on. at: that line (-1: none) → { lines, at }
// inPlace: what they added comes after the line it follows there, not at the end (the goals page)
function mergeLines(mine, base, theirs, at, inPlace) {
  const minus = (a, b) => { const left = b.slice(); return a.filter((l) => { const n = left.indexOf(l); if (n < 0) return true; left.splice(n, 1); return false; }); };
  const gone = minus(base, theirs), added = minus(theirs, base).filter((l) => l.trim());
  const lines = [];
  let now = at;
  mine.forEach((l, i) => {
    const n = i === at ? -1 : gone.indexOf(l);
    if (n < 0) { if (i === at) now = lines.length; lines.push(l); } else gone.splice(n, 1);
  });
  if (!inPlace) return { lines: [...lines, ...added], at: now };
  const old = base.slice();
  let to = 0;
  for (const l of theirs) {
    const n = old.indexOf(l);
    if (n < 0) {
      lines.splice(to, 0, l);
      if (to <= now) now++;
      to++;
      continue;
    }
    old.splice(n, 1);
    const here = l.trim() ? lines.indexOf(l, to) : lines[to] === l ? to : -1;
    if (here >= 0) to = here + 1;
    else if (l.trim() && !lines.includes(l) && now >= to && !base.includes(lines[now])) to = now + 1;   // the line you're changing
  }
  return { lines, at: now };
}

// ===== A line's time: 18:00, 6pm, 9.30am, 18時, 9時半, or from-to: 14:00-15:30, 6-8pm =====
// Only on its own, right after the bullet or at the very end. Anywhere else it's just words (a link, a title).

const CLOCK = '\\d{1,2}:\\d\\d(?:\\s*[ap]m)?|\\d{1,2}(?:\\.\\d\\d)?\\s*[ap]m|\\d{1,2}時(?:\\d{1,2}分|半)?';
const SPAN = '(?:(' + CLOCK + '|\\d{1,2}(?=\\s*[-–~]\\s*\\d{1,2}(?::\\d\\d)?\\s*[ap]m))(?:\\s*[-–~]\\s*(' + CLOCK + '))?)';
const AT_START = new RegExp('^( *(?:[•×○⊗–=›] )?)' + SPAN + '(?=\\s|$)', 'i');
const AT_END = new RegExp('^(.*\\S\\s+)' + SPAN + '(?=(?:\\s\\*{1,3})?\\s*$)', 'i');
function minutesOf(text, half) {   // half: am or pm from the other end (6-8pm)
  const m = text.match(/^(\d{1,2})(?:[:.時](\d\d?)?)?(半)?.*?([ap]m)?$/i);
  let hour = Number(m[1]);
  const minute = m[3] ? 30 : Number(m[2] || 0), part = (m[4] || half || '').toLowerCase();
  if (part) { if (hour < 1 || hour > 12) return null; hour = (hour % 12) + (part === 'pm' ? 12 : 0); }
  return hour > 23 || minute > 59 ? null : hour * 60 + minute;
}
function findTime(line) {
  const m = line.match(AT_START) || line.match(AT_END);
  if (!m) return null;
  const bare = /^\d{1,2}$/.test(m[2]), end = m[3] ? minutesOf(m[3]) : null;
  let start = minutesOf(m[2], bare ? m[3].match(/[ap]m/i)[0] : '');
  if (start === null) return null;
  if (bare && end !== null && start >= end && start >= 720) start -= 720;   // 10-2pm starts in the morning
  return { start, end: end > start ? end : null, at: m[1].length, length: m[0].length - m[1].length };
}
const timeOf = (line) => findTime(line)?.start ?? null;
const timeText = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
// Write the time right after the bullet. It stays as long as it was, unless you say until when; null takes it out
function withTime(line, minutes, end) {
  const t = findTime(line);
  const bare = t ? line.slice(0, t.at).replace(/(\S)\s+$/, '$1 ') + line.slice(t.at + t.length).replace(/^\s+/, '') : line;
  const [, start, text] = bare.match(/^( *(?:[•×○⊗–=›] )?)(.*?)\s*$/);
  if (minutes === null) return start + text;
  const until = end ?? (t?.end ? minutes + t.end - t.start : null);
  return start + timeText(minutes) + (until ? '-' + timeText(Math.min(1439, until)) : '') + (text ? ' ' + text : '');
}

if (typeof module !== 'undefined') module.exports = { taskLines, leftovers, takeOut, putIn, letGo, letGoAll, mergeLines, timeOf, withTime, findTime, timeText };   // node js/week.test.js

// ===== The week on the page =====
if (typeof document !== 'undefined') (() => {
  const week = $('week');   // js/planner.js $
  const phoneSize = matchMedia('(max-width: 700px)');
  const isDay = (page) => /^\d{4}-/.test(page);
  const todayKey = () => keyOf(new Date());
  const dateOf = (page) => new Date(page + 'T00:00');
  const hoursOn = () => !localStorage.getItem('po.wor:week-list');   // this device only
  const mondayOf = (date) => addDays(date, -((date.getDay() + 6) % 7));
  let monday = null;      // of the week on screen
  let allLeft = false;    // "left from before" shows all of them
  let hoursDay = '';      // a phone's hours: the day it shows
  let drag = null;        // the task under the mouse: { from, el, ghost, x, y, over }, or an edge of it: { edge, start, end }, or a new one: { fresh, slots }
  let writing = null;     // the box of a new item: no redraw under it
  let redraw = false;     // a sync came in during a drag
  let undoes = null;      // the last move: [[page, before, after], …]

  window.weekBusy = () => { const busy = Boolean(drag || writing); if (busy) redraw = true; return busy; };   // js/planner.js busyHands

  function leftNow() {
    const days = {};
    for (const name of Object.keys(localStorage)) {
      const m = name.match(/^planner:(\d{4}-\d\d-\d\d)$/);
      if (m && m[1] >= SINCE) days[m[1]] = localStorage.getItem(name);
    }
    return leftovers(days, todayKey());
  }

  // ===== Draw =====
  window.drawWeek = () => {   // js/planner.js render
    const scroll = week.classList.contains('hours') && monday && keyOf(monday) === keyOf(mondayOf(day)) ? week.scrollTop : null;
    monday = mondayOf(day);
    $('title').textContent = format(monday, { day: 'numeric', month: 'short' }) + ' – ' + format(addDays(monday, 6), { day: 'numeric', month: 'short', year: 'numeric' });
    current = null;
    at = -1;
    makeDoc($('tray'), 'tray', '• what do you want to get done?');
    drawLeft();
    const hours = hoursOn();
    $('week-hours').textContent = hours ? 'list' : 'hours';
    week.classList.toggle('hours', hours);
    const days = Array.from({ length: 7 }, (_, n) => addDays(monday, n));
    if (!days.some((d) => keyOf(d) === hoursDay)) hoursDay = days.some((d) => keyOf(d) === todayKey()) ? todayKey() : keyOf(monday);
    week.replaceChildren(...days.map((d) => column(d, hours)));
    if (hours) drawHours(scroll);
  };

  function drawLeft() {
    const left = leftNow();
    $('left').hidden = !left.length;
    const some = allLeft ? left : left.slice(0, 5);
    $('left-list').replaceChildren(...some.map(({ page, i, line, lines }) => {
      const row = taskRow(page, i, line, lines[0]);
      row.append(Object.assign(document.createElement('span'), { className: 'from', textContent: format(dateOf(page), { weekday: 'short', day: 'numeric', month: 'short' }) }));
      return row;
    }));
    $('left-all').hidden = left.length <= 5;
    $('left-all').textContent = allLeft ? 'show fewer' : 'show all ' + left.length;
  }
  $('left-all').addEventListener('click', () => { allLeft = !allLeft; drawLeft(); });

  function taskRow(page, i, line, text = line) {
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.page = page;
    row.dataset.i = i;
    row.append(show(text));   // js/planner.js: a sub-task a little in
    row.title = plainMarks(text).trim().replace(/^\S /, '');   // a long one is cut with …
    row.dataset.raw = line;   // the line as it is, to find it again
    if (/^ *[•○] /.test(line)) {   // what isn't done can be planned
      row.classList.add('task');
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.dataset.line = line;
    }
    return row;
  }

  function column(date, hours) {
    const page = keyOf(date);
    const el = document.createElement('div');
    el.className = 'week-day';
    el.dataset.date = page;
    el.classList.toggle('past', page < todayKey());
    el.classList.toggle('shown', page === hoursDay);
    const heading = Object.assign(document.createElement('button'), { type: 'button', className: 'week-date', textContent: format(date, { weekday: 'short', day: 'numeric' }) });
    if (date.getDate() === 1) heading.textContent += ' ' + format(date, { month: 'short' });   // a new month: say which
    heading.classList.toggle('today', page === todayKey());
    heading.setAttribute('aria-label', 'open ' + format(date, { weekday: 'long', day: 'numeric', month: 'long' }));
    const list = document.createElement('div');
    list.className = 'week-list';
    el.append(heading, list);
    const lines = load(date).split('\n');
    const isTask = (i) => /^[•×○⊗›] /.test(lines[i].trim());
    const blocks = [];   // tasks and events first; what's indented under a line stays with it
    for (let i = 0; i < lines.length; i += taskLines(lines, i).length) blocks.push(taskLines(lines, i).map((l, n) => i + n));
    const order = blocks.sort((a, b) => isTask(b[0]) - isTask(a[0])).flat().filter((i) => lines[i].trim() && !/^(---|<hr\s*\/?>)\s*$/i.test(lines[i]));
    const timed = hours ? order.filter((i) => isTask(i) && timeOf(lines[i]) !== null) : [];
    for (const i of order.filter((i) => !timed.includes(i))) list.append(taskRow(page, i, lines[i]));
    if (hours) {
      const slots = Object.assign(document.createElement('div'), { className: 'slots' });
      for (const i of timed) {
        const row = taskRow(page, i, lines[i]);
        const t = findTime(lines[i]);
        row.dataset.start = t.start;
        row.dataset.end = t.end ?? t.start + 30;
        if (row.dataset.line) for (const edge of ['start', 'end']) row.append(Object.assign(document.createElement('span'), { className: 'grip ' + edge }));   // pull it
        slots.append(row);
      }
      el.append(slots);
    }
    return el;
  }

  // ===== Hours =====
  const STEP = 15;        // everything lands on a quarter of an hour
  let tall = 44;          // how tall an hour is
  function drawHours(scroll) {
    const names = Object.assign(document.createElement('div'), { className: 'hour-names' });
    for (let h = 0; h < 24; h++) names.append(Object.assign(document.createElement('span'), { textContent: h ? h + ':00' : '' }));
    week.prepend(Object.assign(document.createElement('div'), { className: 'hour-corner' }), names);
    const head = Math.max(...[...week.querySelectorAll('.week-date')].map((d) => d.offsetHeight + 8));
    week.style.setProperty('--head', head + 'px');
    tall = phoneSize.matches ? 48 : 44;
    week.style.setProperty('--hour', tall + 'px');
    for (const slots of week.querySelectorAll('.slots')) place([...slots.children]);
    const now = new Date(), n = now.getHours() * 60 + now.getMinutes();
    const here = week.querySelector('.week-day[data-date="' + todayKey() + '"] .slots');
    if (here) {
      const line = Object.assign(document.createElement('div'), { className: 'now' });
      line.style.top = n / 60 * tall + 'px';
      here.append(line);
    }
    week.scrollTop = scroll ?? Math.max(0, Math.min(8, ...[...week.querySelectorAll('.slots .row')].map((r) => r.dataset.start / 60)) - 0.5) * tall;   // from 8, or the first thing
  }
  // Two at the same time share the width. Each row is at least a line tall.
  function place(rows) {
    const least = Math.ceil(22 / tall * 60);
    const items = rows.map((row) => ({ row, start: Number(row.dataset.start), end: Math.max(Number(row.dataset.end), Number(row.dataset.start) + least) })).sort((a, b) => a.start - b.start || b.end - a.end);
    let group = [], until = -1;
    const close = () => {
      const lanes = [];
      for (const it of group) { it.lane = lanes.findIndex((end) => end <= it.start); if (it.lane < 0) it.lane = lanes.length; lanes[it.lane] = it.end; }
      for (const it of group) Object.assign(it.row.style, { top: it.start / 60 * tall + 'px', height: (it.end - it.start) / 60 * tall - 2 + 'px', left: it.lane / lanes.length * 100 + '%', width: 'calc(' + 100 / lanes.length + '% - 2px)' });
      group = [];
    };
    for (const it of items) { if (it.start >= until) { close(); until = it.end; } group.push(it); until = Math.max(until, it.end); }
    close();
  }
  $('week-hours').addEventListener('click', () => {
    if (hoursOn()) localStorage.setItem('po.wor:week-list', '1'); else localStorage.removeItem('po.wor:week-list');
    smooth(render);   // js/planner.js
  });
  addEventListener('resize', () => { if (view === 'week' && hoursOn() && !drag && !writing && document.activeElement !== page) render(); });

  // ===== Move =====
  // from: { page, i, line }, to: 'tray' or a day; minutes: the hour it was dropped on (null: no time, undefined: leave it)
  function move(from, to, minutes, end) {
    if (document.activeElement === page) page.blur();
    if (isDay(to) && to !== from.page && to < todayKey()) { showNote('that day is over'); render(); return; }   // midnight came in between
    const before = load(from.page), past = isDay(from.page) && from.page < todayKey();
    const timed = (line) => (minutes === undefined ? line : withTime(line, minutes, end));
    if (from.page === to) {   // only another hour
      const i = minutes === undefined ? -1 : before.split('\n').indexOf(from.line);
      const lines = before.split('\n');
      if (i >= 0) lines[lines[from.i] === from.line ? from.i : i] = timed(from.line);
      const after = lines.join('\n');
      if (i < 0 && minutes !== undefined) gone(); else if (after !== before) commit([[to, before, after]], 'moved');
      render();
      return;
    }
    const out = takeOut(before, from.i, from.line, past);
    if (!out) { gone(); render(); return; }
    const there = load(to);
    commit([[from.page, before, out.text], [to, there, putIn(there, [timed(bulleted(out.lines[0])), ...out.lines.slice(1)])]],
      'moved to ' + (to === 'tray' ? 'the tray' : format(dateOf(to), { weekday: 'long', day: 'numeric' })));
    render();
  }
  const gone = () => showNote('that task changed meanwhile: nothing moved');
  function commit(changes, text) {
    for (const [name, , after] of changes) save(name, after);
    // save() drops a page that is only spaces: undo compares with what is really there
    undoes = changes.map(([name, before]) => [name, before, load(name)]);
    $('moved-text').textContent = text;
    $('moved').hidden = false;
    clearTimeout(commit.timer);
    commit.timer = setTimeout(() => { $('moved').hidden = true; }, 8000);
  }
  $('moved-undo').addEventListener('click', () => {
    $('moved').hidden = true;
    if (!undoes) return;
    if (undoes.some(([name, , after]) => load(name) !== after)) showNote('can’t undo: that day changed since');
    else for (const [name, before] of undoes) save(name, before);
    undoes = null;
    render();
  });

  // ===== Drag (a mouse; a phone taps and picks a day) =====
  const whereFrom = (el) => {   // a task on a day or in what's left, or a line of the tray
    if (el.dataset.line) return { page: el.dataset.page, i: Number(el.dataset.i), line: el.dataset.line };
    const doc = shown.find((d) => d.date === 'tray');
    const line = doc?.lines[el.dataset.i];
    return plannable(line || '') ? { page: 'tray', i: Number(el.dataset.i), line } : null;
  };
  const plannable = (line) => /^ *(?:[•○] \S|[^•×○⊗–=›#>\s])/.test(line) && !/~~.+~~/.test(line);
  const rowAt = (event) => { const row = event.target.closest?.('#week-view .row, #left-today .row'); return row && !row.contains(page) && (row.dataset.line || row.closest('#tray')) ? row : null; };
  const view_ = $('week-view'), leftToday = $('left-today');
  const startDrag = (event) => {
    const pull = event.target.closest?.('.row.new .grip');   // the new block you're writing in: its bottom edge, longer or shorter
    if (pull && !drag && !event.button) {
      event.preventDefault();
      const el = pull.parentElement;
      drag = { resize: el, id: event.pointerId, start: Number(el.dataset.start), end: Number(el.dataset.end) };
      return;
    }
    if (event.button || event.ctrlKey || drag || writing || event.target.closest('.bullet, button.plan, a')) return;
    const row = rowAt(event), from = row && whereFrom(row);
    const grip = event.target.closest('.grip');
    if (grip && from) {   // an edge: longer or shorter
      event.preventDefault();
      drag = { from, el: row, id: event.pointerId, edge: grip.classList.contains('start') ? 'start' : 'end', start: Number(row.dataset.start), end: Number(row.dataset.end), y0: event.clientY };
      drag.hold = event.clientY - row.parentElement.getBoundingClientRect().top - drag[drag.edge] / 60 * tall;   // you rarely grab it exactly on the line
      return;
    }
    if (event.pointerType === 'touch') return;   // a finger scrolls; it taps to plan
    const slots = !row && event.target.closest('.slots');
    if (slots) {   // an empty hour: a new one, as long as you pull
      const start = quarter(event.clientY - slots.getBoundingClientRect().top, Math.floor);
      drag = { fresh: true, slots, id: event.pointerId, start, end: start + 60, y0: event.clientY };
      return;
    }
    if (from) drag = { from, el: row, id: event.pointerId, x: event.clientX, y: event.clientY, ghost: null, over: null, hold: row.closest('.slots') ? event.clientY - row.getBoundingClientRect().top : 8 };
  };
  for (const el of [view_, leftToday]) {
    el.addEventListener('pointerdown', startDrag);
    el.addEventListener('mousedown', (event) => { if (drag) event.preventDefault(); });   // no text selection on the way
  }
  const quarter = (y, round = Math.round) => Math.max(0, Math.min(1440 - STEP, round(y / tall * 60 / STEP) * STEP));
  const shape = (el, start, end) => Object.assign(el.style, { top: start / 60 * tall + 'px', height: (end - start) / 60 * tall - 2 + 'px' });
  function atEdge(y) {   // near the top or bottom of the hours: they scroll along
    const r = week.getBoundingClientRect();
    if (phoneSize.matches || !hoursOn()) return;
    if (y > r.bottom - 24) week.scrollTop += 10; else if (y > r.top && y < r.top + 60) week.scrollTop -= 10;
  }
  addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!event.buttons && event.pointerType === 'mouse') { drop(false); return; }   // let go outside the window
    if (drag.edge) {
      const at = quarter(event.clientY - drag.hold - drag.el.parentElement.getBoundingClientRect().top);
      if (drag.edge === 'end') drag.end = Math.max(drag.start + STEP, at); else drag.start = Math.min(drag.end - STEP, at);
      drag.pulled ||= Math.abs(event.clientY - drag.y0) > 3;
      shape(drag.el, drag.start, drag.end);
      drag.el.dataset.time = timeText(drag.start) + '-' + timeText(drag.end);
      atEdge(event.clientY);
      return;
    }
    if (drag.resize) {
      const el = drag.resize;
      drag.end = Math.max(drag.start + STEP, quarter(event.clientY - el.parentElement.getBoundingClientRect().top));
      el.dataset.end = drag.end;
      shape(el, drag.start, drag.end);
      el.querySelector('.new-box').placeholder = timeText(drag.start) + '-' + timeText(Math.min(1439, drag.end));
      atEdge(event.clientY);
      return;
    }
    if (drag.fresh) {
      if (Math.abs(event.clientY - drag.y0) < 6 && !drag.el) return;
      drag.el ||= block(drag.slots, drag.start, drag.end);
      drag.end = Math.max(drag.start + STEP, quarter(event.clientY - drag.slots.getBoundingClientRect().top));
      shape(drag.el, drag.start, drag.end);
      atEdge(event.clientY);
      return;
    }
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.ghost) {
      if (Math.hypot(dx, dy) < 4) return;
      closePlan();
      const r = drag.el.getBoundingClientRect();
      drag.ghost = Object.assign(drag.el.cloneNode(true), { className: 'row ghost' });
      for (const extra of drag.ghost.querySelectorAll('.plan, .from, .grip')) extra.remove();
      Object.assign(drag.ghost.style, { left: r.left + 'px', top: r.top + 'px', width: Math.min(r.width, 280) + 'px', height: '' });
      document.querySelector('main').append(drag.ghost);
      drag.el.classList.add('lifted');
      document.body.classList.add('dragging');
    }
    drag.ghost.style.translate = dx + 'px ' + dy + 'px';
    atEdge(event.clientY);
    const spot = document.elementFromPoint(event.clientX, event.clientY);
    const over = spot?.closest('.week-day:not(.past), #tray-part, #day-view .day-lines');   // the day's lines: only Today shows what's left
    if (over !== drag.over) { drag.over?.classList.remove('over'); over?.classList.add('over'); drag.over = over; }
    const slots = spot?.closest('.week-day:not(.past) .slots');
    drag.minutes = slots ? quarter(event.clientY - drag.hold - slots.getBoundingClientRect().top) : hoursOn() && over?.matches('.week-day') ? null : undefined;   // on top: no time
    drag.ghost.dataset.time = typeof drag.minutes === 'number' ? timeText(drag.minutes) : '';
  });
  function block(slots, start, end) {
    const el = Object.assign(document.createElement('div'), { className: 'row new' });
    shape(el, start, end);
    slots.append(el);
    return el;
  }
  // Write in an empty hour: it's an event, unless you give it another bullet (". " is a task). Enter keeps it, Esc doesn't.
  function writeAt(slots, start, end, el = block(slots, start, end)) {
    const date = slots.closest('.week-day').dataset.date;
    const box = Object.assign(document.createElement('input'), { className: 'new-box', placeholder: timeText(start) + '-' + timeText(Math.min(1439, end)) });
    box.setAttribute('aria-label', 'new, from ' + timeText(start));
    Object.assign(el.dataset, { start, end });   // its bottom edge can still be pulled (startDrag)
    el.append(box, Object.assign(document.createElement('span'), { className: 'grip end' }));
    writing = box;
    const done = (keep) => {
      if (writing !== box) return;
      writing = null;
      const line = keep && bulletLine(box.value);   // js/planner.js
      el.remove();
      if (line) {
        const before = load(date);
        commit([[date, before, putIn(before, [findTime(line) ? line : withTime(line, start, Number(el.dataset.end))])]], 'added');   // a time you typed yourself wins
      }
      if (redraw || line) { redraw = false; render(); }
    };
    box.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.isComposing) return;
      if (event.key === 'Enter') done(true);
      if (event.key === 'Escape') done(false);
    });
    box.addEventListener('blur', () => { if (document.hasFocus()) done(true); });
    box.focus({ preventScroll: true });
  }
  function drop(land) {
    const { from, el, ghost, over, minutes } = drag, was = drag;
    drag = null;
    if (was.edge) {
      if (land && was.pulled) { redraw = false; move(from, from.page, was.start, was.end); } else render();
      return true;
    }
    if (was.resize) { writing?.focus({ preventScroll: true }); return true; }   // still writing in it
    if (was.fresh) {
      if (land) writeAt(was.slots, was.start, was.el ? was.end : Math.min(1440, was.start + 60), was.el); else was.el?.remove();
      return true;
    }
    document.body.classList.remove('dragging');
    over?.classList.remove('over');
    if (!ghost) return false;
    if (land && over) {
      ghost.remove();
      redraw = false;
      move(from, over.dataset.date || (over.matches('.day-lines') ? keyOf(day) : 'tray'), minutes);
    } else {   // not on a day: back to where it was
      const back = () => { ghost.remove(); el.classList.remove('lifted'); if (redraw) { redraw = false; render(); } };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) back();
      else ghost.animate([{}, { translate: '0 0' }], { duration: 250, easing: 'cubic-bezier(.22, 1, .36, 1)' }).finished.then(back, back);
    }
    return true;
  }
  let dropped = false;   // the click right after a drag isn't a click
  addEventListener('pointerup', (event) => { if (drag && event.pointerId === drag.id) { dropped = drop(true); setTimeout(() => { dropped = false; }); } });
  addEventListener('pointercancel', (event) => { if (drag && event.pointerId === drag.id) drop(false); });
  addEventListener('blur', () => { if (drag) drop(false); });
  for (const el of [view_, leftToday]) el.addEventListener('click', (event) => { if (dropped) { event.stopPropagation(); event.preventDefault(); } }, true);

  // ===== Click: a task opens the row of days, a bullet marks it done, the rest opens the day =====
  view_.addEventListener('click', (event) => {
    const row = event.target.closest('.row[data-page]');
    if (row && event.target.classList.contains('bullet')) { tick(row); return; }
    if (row?.dataset.line) { openPlan(whereFrom(row), row); return; }
    if (writing && event.target.closest('.slots')) return;
    const free = event.target.closest('.slots');
    if (free) { writeAt(free, quarter(event.clientY - free.getBoundingClientRect().top, Math.floor), quarter(event.clientY - free.getBoundingClientRect().top, Math.floor) + 60); return; }   // a finger's tap
    const el = event.target.closest('.week-day');
    if (!el) return;
    if (hoursOn() && phoneSize.matches && event.target.closest('.week-date') && el.dataset.date !== hoursDay) { hoursDay = el.dataset.date; render(); return; }
    day = dateOf(el.dataset.date);
    view = 'day';
    render();
  });
  view_.addEventListener('keydown', (event) => {
    const row = event.target;
    if (!row.matches?.('.row[data-line]') || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();
    openPlan(whereFrom(row), row, true);
  });
  function tick(row) {
    const name = row.dataset.page, lines = load(name).split('\n'), i = Number(row.dataset.i);
    const line = row.dataset.raw;
    const n = lines[i] === line ? i : lines.indexOf(line);
    const done = n >= 0 && markDone(lines[n]);   // js/planner.js
    if (!done) { gone(); render(); return; }
    lines[n] = done;
    save(name, lines.join('\n'));
    render();
  }

  // The row of days for one task
  let planned = null;   // the task it's open for
  function openPlan(from, near, byKey) {
    if (!from) return;
    planned = from;
    const box = $('plan');
    const button = (text, to, label) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
      if (label) b.setAttribute('aria-label', label);
      b.disabled = to === from.page;
      b.addEventListener('click', () => { closePlan(); if (typeof to === 'function') to(); else move(from, to); if (byKey) $('moved-undo').focus(); });
      return b;
    };
    const t = todayKey(), start = keyOf(monday) > t ? monday : mondayOf(new Date());   // a week ahead on screen: its days
    const days = Array.from({ length: 7 }, (_, n) => addDays(start, n)).filter((d) => keyOf(d) >= t);
    box.querySelector('.plan-name').textContent = from.line.trim().replace(/^\S /, '');
    box.querySelector('.plan-days').replaceChildren(
      ...days.map((d) => button(keyOf(d) === t ? 'today' : format(d, { weekday: 'short' }), keyOf(d), format(d, { weekday: 'long', day: 'numeric', month: 'long' }))),
      button('next week', keyOf(addDays(start, 7)), 'next week, monday'), button('tray', 'tray'),
      ...(from.page === 'tray' ? [] : [button('done', () => { if (near.isConnected) tick(near); })]), button('let go', () => cross(from), 'not doing it: cross it out'));
    for (const el of view_.querySelectorAll('.picked')) el.classList.remove('picked');
    near.classList.add('picked');   // a phone: now its edges can be pulled
    box.hidden = false;
    const r = near.getBoundingClientRect();
    const top = r.bottom + 6 + box.offsetHeight < innerHeight ? r.bottom + 6 : Math.max(8, r.top - box.offsetHeight - 6);
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + 'px';   // a phone: css puts it at the bottom
    box.style.top = top + 'px';
    if (byKey) box.querySelector('button:not(:disabled)').focus();
    openPlan.back = near;
  }
  function closePlan() { if (!planned) return; planned = null; $('plan').hidden = true; }
  window.closeWeekPlan = closePlan;
  function cross(from) {
    const before = load(from.page), after = letGoAll(before, from.i, from.line);
    if (after === null) gone(); else commit([[from.page, before, after]], 'let go');
    render();
  }
  document.addEventListener('pointerdown', (event) => { if (planned && !$('plan').contains(event.target) && !event.target.closest?.('.grip')) closePlan(); }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (drag) { event.stopPropagation(); drop(false); dropped = true; addEventListener('pointerup', () => setTimeout(() => { dropped = false; }), { once: true }); }   // the click that follows isn't one
    else if (planned) { event.stopPropagation(); const to = openPlan.back; closePlan(); to?.focus?.(); }
  }, true);

  // A line of the tray is typed on like a list; the arrow at its end plans it (js/planner.js draw calls this)
  window.markTray = (doc) => {
    if (doc.date !== 'tray') return;
    for (const row of doc.el.querySelectorAll('.row')) {
      if (row.contains(page) || !plannable(doc.lines[row.dataset.i] || '')) continue;
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'plan', textContent: '→' });
      b.setAttribute('aria-label', 'plan it on a day');
      b.addEventListener('click', (event) => { event.stopPropagation(); openPlan(whereFrom(row), row, event.detail === 0); openPlan.back = b; });
      row.append(b);
    }
  };

  // Today: one quiet line when something was left
  // Today: one quiet line when something was left. A click shows the list: drag one onto today, or tap it (Enter too)
  let leftOpen = false;
  window.drawLeftLine = () => {
    const left = view === 'day' && keyOf(day) === todayKey() ? leftNow() : [];
    const button = $('left-line').firstElementChild;
    $('left-line').hidden = !left.length;
    button.textContent = left.length + ' left from before' + (leftOpen ? ' · drag one into today' : '');
    button.setAttribute('aria-expanded', leftOpen && left.length > 0);
    leftToday.hidden = !leftOpen || !left.length;
    if (leftToday.hidden || drag) return;
    leftToday.replaceChildren(...left.map(({ page, i, line, lines }) => {
      const row = taskRow(page, i, line, lines[0]);
      row.append(Object.assign(document.createElement('span'), { className: 'from', textContent: format(dateOf(page), { weekday: 'short', day: 'numeric', month: 'short' }) }));
      return row;
    }));
  };
  $('left-line').firstElementChild.addEventListener('click', () => { leftOpen = !leftOpen; drawLeftLine(); });
  const toToday = (row) => { const from = whereFrom(row); if (from) move(from, todayKey()); };
  leftToday.addEventListener('click', (event) => {
    const row = event.target.closest('.row[data-line]');
    if (!row) return;
    if (event.target.classList.contains('bullet')) tick(row); else toToday(row);
  });
  leftToday.addEventListener('keydown', (event) => {
    const row = event.target.closest?.('.row[data-line]');
    if (!row || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();   // not also js/planner.js's Enter (start writing)
    toToday(row);
    $('moved-undo').focus();
  });

  // Midnight with the notebook open: yesterday's undone tasks are left from before
  let date = todayKey();
  setInterval(() => {
    if (todayKey() === date || document.activeElement === page || busyHands()) return;   // not under your hands: the next time round
    date = todayKey();
    render();
  }, 30000);
})();
