// apple.js: Apple Calendar and Reminders, the same as the notebook. Only in the Mac app: a web page can't reach them.
//   ○ event   = an event in Calendar            • task (done: ×)   = a reminder with that day
//   Notes, ideas and indented lines stay in po.wor. New lines from today on go to a calendar and a list named "po.wor".
// Every 20 seconds, and when you come back: read Apple (app/apple.py), compare, change what's different on either side.
// plan() decides, with only data in and out: node js/apple.test.js. Under it, the part that runs in the app.
// Design: docs/superpowers/specs/2026-12-16-idea-boards-design.md, "Apple Calendar and Reminders"
//
// What was the same last time is kept on this Mac only, as 'po.wor:apple' = { on, links: [link, …] }
//   link: { day: the page its line is on, line: that line, item: what Apple had, wrote: when the sync itself wrote the line (0: you did),
//           hidden: only in Apple from now on, ask: gone from po.wor, waiting for your answer,
//           fresh: the sync brought it in, past: how it was before the sync changed it, as [{ day, line, item }]. Both until you've
//           changed that page since: a phone that still had the old page open can send it back, and that's not you deleting it }
//   item: { key, id, list, kind: 'event' or 'task', title, day, start, end (minutes, or null), done, locked: repeats or read-only, changed (ms) }
// shortcut: a line is found again by its words, there's no id in your text. Changed beyond recognition it counts as deleted + new, and you're asked

const apple = (() => {

const node = typeof module !== 'undefined';
const { findTime: timeIn, timeText: clockText } = node ? require('./week.js') : { findTime, timeText };
const bareMarks = node ? require('./board.js').plainMarks : plainMarks;

const BACK = 7, AHEAD = 60;   // days of Apple that show in po.wor

// ===== A line ↔ what Apple needs of it =====
const LINE = /^([•×○⊗]) (.*?)(\s\*{1,3})?\s*$/;   // not indented: a sub-task has no place in Apple
function readLine(line) {   // null: not a task or event (or crossed out: you let it go)
  const m = line.match(LINE);
  if (!m || /~~.+~~|̶/.test(m[2])) return null;
  const bare = m[1] + ' ' + m[2], t = timeIn(bare);
  const words = t ? bare.slice(2, Math.max(2, t.at)) + ' ' + bare.slice(t.at + t.length) : m[2];
  const title = bareMarks(words).replace(/\*\*|==|`|\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
  return title ? { kind: '•×'.includes(m[1]) ? 'task' : 'event', title, start: t ? t.start : null, end: t ? t.end : null, done: '×⊗'.includes(m[1]) } : null;
}
const timeOfItem = (start, end) => (start === null ? '' : clockText(start) + (end === null ? '' : '-' + clockText(end)) + ' ');
const oneLine = (title) => title.replace(/~~|\u0336/g, '').replace(/\s+/g, ' ').trim() || 'no name';
function lineOf(item) {
  const start = (item.kind === 'task' ? (item.done ? '× ' : '• ') : '○ ') + timeOfItem(item.start, item.kind === 'task' ? null : item.end);
  return readLine(start + oneLine(item.title)) ? start + oneLine(item.title) : start + 'no name';   // a name of only signs, or only a time
}
// Only what Apple changed is written anew: your circles and stars stay
function rewrite(line, item, what) {
  const [, sign, words, stars = ''] = line.match(LINE);
  const bare = sign + ' ' + words, t = timeIn(bare), mine = readLine(line);
  const text = what.title ? (readLine('• ' + oneLine(item.title)) ? oneLine(item.title) : 'no name') : t ? (bare.slice(2, Math.max(2, t.at)).trimEnd() + ' ' + bare.slice(t.at + t.length).trimStart()).trim() : words;
  let time = t ? bare.slice(t.at, t.at + t.length) + ' ' : '';
  if (what.when) time = timeOfItem(item.start, item.kind === 'task' ? (mine.end !== null && item.start !== null && item.start + mine.end - mine.start < 1440 ? item.start + mine.end - mine.start : null) : what.noEnd ? null : item.end);
  const mark = item.kind === 'event' ? sign : what.done ? (item.done ? '×' : '•') : sign;
  if (t && !what.when && !what.title) return mark + line.slice(1);   // only ticked: the rest as you wrote it
  return mark + ' ' + time + text + stars;
}

// How alike two titles are, 0 to 1: the letter pairs they share
function alike(a, b) {
  const pairs = (s) => { const t = s.toLowerCase(); return [...t].slice(0, -1).map((c, i) => t.slice(i, i + 2)); };
  const one = pairs(a), two = pairs(b), all = one.length + two.length;
  let same = 0;
  for (const p of one) { const n = two.indexOf(p); if (n >= 0) { same++; two.splice(n, 1); } }
  return all ? 2 * same / all : 0;
}
const when = (o) => [o.day, o.start, o.kind === 'task' ? null : o.end].join();
const sameTitle = (a, b) => oneLine(a).toLowerCase() === oneLine(b).toLowerCase();

// ===== What to change =====
// links: from last time · pages: { day or 'tray': text } · stamps: { day: when it changed } · got: { items, lists } from Apple
// → { links, pages: only those that changed, writes: for Apple, notes: to say }
function plan({ links, pages, stamps, got, today, now }) {
  const from = dayPlus(today, -BACK), to = dayPlus(today, AHEAD);
  const out = { links: [], pages: {}, writes: [], notes: [] };
  const sheets = {};   // the pages as lists of { line }, so a line can be moved while others are looked at
  const sheet = (day) => (sheets[day] ??= (pages[day] || '').split('\n').map((line) => ({ line })));
  const stampOf = (day) => stamps[day] || 0;
  const blockOf = (day, row) => {   // the line and what's indented under it
    const rows = sheet(day), i = rows.indexOf(row);
    let end = i + 1;
    while (end < rows.length && /^ +\S/.test(rows[end].line)) end++;
    return rows.slice(i, end);
  };
  const takeRows = (day, rows) => { sheets[day] = sheet(day).filter((r) => !rows.includes(r)); };
  const addRows = (day, rows) => {
    const all = sheet(day);
    while (all.length && !all[all.length - 1].line.trim()) all.pop();
    all.push(...rows);
  };

  // older ones are history and stay as they are, but a task you still have to do can be planned again
  const old = links.filter((l) => l.day === 'tray' || l.day >= from || (l.item.kind === 'task' && !l.item.done && !l.hidden)).map((l) => ({ ...l }));
  const oldDays = new Set(old.map((l) => l.day));
  const lines = [];
  for (const day of Object.keys(pages)) {
    if (day !== 'tray' && day < from && !oldDays.has(day)) continue;
    for (const row of sheet(day)) { const f = readLine(row.line); if (f) lines.push(Object.assign(row, { day, f, link: null })); }
  }

  // ----- Find each link's line again, the surest way first -----
  const ways = [
    (l, r) => r.day === l.day && r.line === l.line,
    (l, r) => r.day === l.day && sameTitle(r.f.title, l.was.title),                                             // ticked, or another time
    (l, r) => (!l.item.locked || l.item.kind === 'task') && (r.day === 'tray' || r.day >= today) && r.day !== l.day && sameTitle(r.f.title, l.was.title),   // moved
    (l, r) => r.day === l.day && alike(r.f.title, l.was.title) >= 0.5,                                          // other words
  ];
  const based = (b) => ({ ...b, was: readLine(b.line) || { ...b.item } });
  for (const l of old) l.bases = [based(l), ...(l.past || []).map(based)];   // as it is now, then as it was
  for (const way of ways) for (const l of old) {
    if (l.row || (l.hidden && way !== ways[0])) continue;   // a hidden one only if you wrote that very line again
    for (const base of l.bases) {
      const row = lines.find((r) => !r.link && r.f.kind === l.item.kind && way(base, r));
      if (row) { l.row = row; row.link = l; break; }
    }
  }
  for (const l of old) {
    if (!l.row) continue;
    const seen = l.row.line === l.line && l.row.day === l.day;
    if (seen) {   // moved by the sync, and a stale page still has it on its old day too: only once
      for (const b of l.bases) for (const r of lines) if (b.day !== l.day && !r.link && r.day === b.day && r.line === b.line) { r.link = l; takeRows(r.day, blockOf(r.day, r)); }
      if (stampOf(l.day) > l.wrote) { delete l.fresh; delete l.past; }   // you changed this page with the line on it: everyone has it
    } else if (l.past) {   // an old page: compare with the version it's closest to
      const r = { ...l.row.f, day: l.row.day };
      const far = (b) => (b.was.title !== r.title) + (when({ ...b.was, day: b.day }) !== when(r)) + (b.was.done !== r.done);
      const b = l.bases.slice(stampOf(l.row.day) <= l.wrote ? 1 : 0).sort((one, two) => far(one) - far(two))[0];
      Object.assign(l, { day: b.day, line: b.line, item: { ...b.item, key: l.item.key } });
    }
    l.was = readLine(l.line) || { ...l.item };
  }

  const items = new Map(got.items.map((i) => [i.key, { ...i, day: i.day || 'tray' }]));
  const taken = new Set(old.map((l) => l.item.key));
  const keep = (l) => { const { row, was, bases, ...link } = l; out.links.push(link); return link; };
  const bring = (item, changes = {}) => {   // Apple's, into po.wor
    const line = lineOf(item);
    addRows(item.day, [{ line }]);
    out.links.push({ day: item.day, line, item, wrote: now, fresh: true, ...changes });
  };

  for (const l of old) {
    let item = items.get(l.item.key);
    const row = l.row;
    if (!item) {   // not in Apple any more
      if (!got.lists.includes(l.item.list)) { keep(l); continue; }   // its whole calendar is gone or not loaded: touch nothing
      const again = [...items.values()].find((i) => !taken.has(i.key) && i.kind === l.item.kind && i.day === l.item.day && i.start === l.item.start && sameTitle(i.title, l.item.title));
      const later = [...items.values()].find((i) => !taken.has(i.key) && l.item.kind === 'task' && i.id === l.item.id);
      const ticked = later && (got.ticked || []).some((t) => t.day === l.item.day && sameTitle(t.title, l.item.title));
      if (again) { taken.add(again.key); item = again; }             // the same one, Apple gave it another id
      else if (later && !ticked) { taken.add(later.key); item = later; }   // it repeats, and you moved it to another day in Apple
      else {
        if (ticked && row && !row.f.done) { row.line = '×' + row.line.slice(1); continue; }   // it repeats and you ticked it in Apple: there it's the next one now
        if (!row || row.f.done || (row.day !== 'tray' && row.day < today)) continue;   // done or past: it stays written
        if (row.line !== l.line && stampOf(row.day) > l.wrote) continue;               // you changed it since: yours stays, as a new one
        const block = blockOf(row.day, row);
        if (block.length > 1) row.line = row.line.replace(LINE, (m, sign, text, stars) => sign + ' ~~' + text + '~~' + (stars || ''));   // what you wrote under it stays
        else takeRows(row.day, block);
        continue;
      }
    }
    if (!row) {   // not in po.wor any more
      if (l.hidden) { if (item.day === 'tray' || item.day >= from) keep({ ...l, item }); continue; }
      if (l.wrote && (l.fresh || stampOf(l.day) <= l.wrote) && item.day !== 'tray') { bring(item, { fresh: false }); continue; }   // this page came from a device that never had the line. Once: gone again, it's you
      if (item.locked) {
        keep({ ...l, item, hidden: true });
        out.notes.push('“' + item.title + '” is left out of Notebook. It stays in Apple');
      } else keep(item.done ? { ...l, item, hidden: true } : { ...l, ask: true });
      continue;
    }
    delete l.hidden; delete l.ask;

    const mine = { ...row.f, day: row.day }, base = { ...l.was, day: l.day };
    if (item.kind === 'event' && row.day === 'tray') { keep({ ...l, day: 'tray' }); continue; }   // an event without a day can't be in Calendar: it waits
    const clockMoved = (a, b) => a.start !== b.start || (item.kind === 'event' && a.end !== b.end);
    // shortcut: "newest" is the page's time, not the line's: both sides of one line changed within seconds of each other is rare
    const newest = stampOf(row.day) > item.changed;
    const side = (here, there) => (here && there ? (newest ? 'mine' : 'apple') : here ? 'mine' : there ? 'apple' : '');
    let title = side(mine.title !== base.title, item.title !== l.item.title);
    let time = side(when(mine) !== when(base), when(item) !== when(l.item));
    const done = item.kind === 'event' ? '' : side(mine.done !== base.done, item.done !== l.item.done);
    if (item.locked && item.kind === 'task' && time === 'mine' && !clockMoved(mine, base)) time = '';   // planned on another day: only here, Apple keeps its own
    if (item.locked && (title === 'mine' || time === 'mine')) {   // a repeating or read-only one: Apple's words and time come back
      out.notes.push('change “' + item.title + '” in Apple ' + (item.kind === 'event' ? 'Calendar' : 'Reminders') + ': Notebook can’t');
      if (title === 'mine') title = 'apple';
      if (time === 'mine') time = 'apple';
    }

    const set = {};
    if (title === 'mine' && mine.title !== item.title) set.title = mine.title;
    // a time that's part of Apple's name (“call bank 3pm”) isn't lost: with a new name the time goes along
    if ((time === 'mine' || (set.title && time !== 'apple' && !item.locked)) && when(mine) !== when(item)) Object.assign(set, { day: mine.day === 'tray' ? null : mine.day, start: mine.start, end: item.kind === 'task' ? null : mine.end });
    if (done === 'mine' && mine.done !== item.done) set.done = mine.done;

    const before = row.line;
    if (title === 'apple' || time === 'apple' || done === 'apple') {
      const noEnd = mine.end === null && base.end === null && mine.start !== null && item.start !== null && item.end - item.start === l.item.end - l.item.start;   // you wrote no end, and it's as long as it was
      row.line = rewrite(row.line, item, { title: title === 'apple', when: time === 'apple' && (clockMoved(mine, base) || clockMoved(item, l.item)), done: done === 'apple', noEnd });
      if (time === 'apple' && item.day !== row.day) { const block = blockOf(row.day, row); takeRows(row.day, block); row.day = item.day; addRows(item.day, block); }
    }
    const bySync = row.line !== before || row.day !== mine.day;
    const next = { day: row.day, line: row.line, wrote: bySync ? now : l.wrote, past: bySync ? [{ day: mine.day, line: before, item: l.item }, ...(l.past || [])].slice(0, 5) : l.past, fresh: l.fresh };
    if (Object.keys(set).length) out.writes.push({ do: 'change', key: item.key, id: item.id, kind: item.kind, set, link: keep(l), next });   // the link changes when Apple has it
    else keep({ ...l, ...next, item });
  }

  // ----- What only one side has -----
  const free = [...items.values()].filter((i) => !taken.has(i.key) && !i.done && i.day >= from && i.day <= to)
    .sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
  for (const item of free) {
    const same = lines.filter((r) => !r.link && r.day === item.day && r.f.kind === item.kind && ((r.f.start === item.start && sameTitle(r.f.title, item.title)) || r.line === lineOf(item)));
    const row = same.find((r) => !r.f.done) || same[0];
    // written on both sides already. Done here and not there: the next look ticks it there
    if (row) { row.link = true; out.links.push({ day: row.day, line: item.kind === 'task' ? '•' + row.line.slice(1) : row.line, item, wrote: 0 }); }
    else bring(item);
  }
  for (const r of lines) {
    if (r.link || r.f.done || r.day === 'tray' || r.day < today) continue;
    out.writes.push({ do: 'add', kind: r.f.kind, set: { title: r.f.title, day: r.day, start: r.f.start, end: r.f.kind === 'task' ? null : r.f.end }, next: { day: r.day, line: r.line, wrote: 0 } });
  }

  for (const [day, rows] of Object.entries(sheets)) {
    const text = rows.map((r) => r.line).join('\n');
    if (text !== (pages[day] || '')) out.pages[day] = text;
  }
  return out;
}
function dayPlus(day, n) {
  const d = new Date(day + 'T12:00');
  d.setDate(d.getDate() + n);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

return { plan, readLine, lineOf, dayPlus, BACK, AHEAD };
})();

if (typeof module !== 'undefined') module.exports = apple;   // node js/apple.test.js

// ===== In the Mac app =====
if (typeof document !== 'undefined') (() => {
  if (!inApp) return;   // js/backup.js
  const KEY = 'po.wor:apple';
  const state = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { links: [] }; } catch (e) { return { links: [] }; } };
  const keepState = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  const say = (text) => { $('apple-status').textContent = text; };
  const call = async (name, ...args) => {
    const answer = JSON.parse(await window.pywebview.api[name](...args));
    if (answer.error) throw new Error(answer.error);
    return answer;
  };
  // Not while you're writing, or dragging something (js/planner.js)
  const handsOn = () => document.activeElement?.matches('textarea, input:not([type=checkbox], #month-day-new:placeholder-shown)') || busyHands();   // the month's day box, still empty: you're only reading
  let busy = false, told = '';

  async function sync() {
    if (busy || !state().on) return;
    if (away && Date.now() - away > 60000 && [page, document.getElementById('month-day-new')].includes(document.activeElement)) { document.activeElement.blur(); await new Promise((r) => setTimeout(r, 50)); }   // another app in front for a minute: you're not writing
    if (handsOn()) return;
    busy = true;
    try {
      if (await readAutosave() && !handsOn()) render();   // what the website or the phone changed comes first (js/backup.js)
      const today = keyOf(new Date());
      const got = await call('apple_read', apple.dayPlus(today, -apple.BACK), apple.dayPlus(today, apple.AHEAD), state().links.map((l) => [l.item.kind, l.item.id]));
      if (handsOn() || !state().on) return;   // you began while it was reading: the next time round
      const pages = {}, times = stamps(), stampsOf = {};
      for (const name of Object.keys(localStorage)) {
        const day = name.match(/^planner:(\d{4}-\d\d-\d\d|tray)$/)?.[1];
        if (day) { pages[day] = localStorage.getItem(name); stampsOf[day] = times[name]; }
      }
      const todo = apple.plan({ links: state().links, pages, stamps: stampsOf, got, today, now: Date.now() });
      for (const [day, text] of Object.entries(todo.pages)) {
        if (text.trim()) localStorage.setItem('planner:' + day, text); else localStorage.removeItem('planner:' + day);
        stamp('planner:' + day, (stampsOf[day] || 0) + 1);   // only just newer: what you wrote on the phone meanwhile still wins
      }
      for (const [day, text] of Object.entries(todo.pages)) window.sameTick?.(day, pages[day] || '', text);   // ticked in Reminders: ticked on its goal's path too (js/goals.js). After every page is written
      keepState({ on: true, links: todo.links });
      if (Object.keys(todo.pages).length) { autosave(); render(); }
      let problem = '';
      for (const w of todo.writes) {
        try {
          const { item } = await call('apple_write', JSON.stringify({ do: w.do, kind: w.kind, id: w.id, key: w.key, set: w.set }));
          const s = state(), link = { ...w.next, item: { ...item, day: item.day || 'tray' } };
          const i = w.link ? s.links.findIndex((l) => l.item.key === w.key) : -1;
          if (i < 0) s.links.push(link);
          else if (item.key === w.key) s.links[i] = link;
          else s.links.splice(i, 1);   // a repeating reminder you ticked: Apple made it the next one, which comes in on its own day
          keepState(s);
        } catch (e) { problem = e.message; }
      }
      if (todo.notes.length) showNote(todo.notes[0]);
      if (problem) throw new Error(problem);
      told = '';
      say('on · the same as Apple at ' + clock());
    } catch (e) {
      say('problem: ' + e.message);
      if (told !== e.message) showNote('Apple: ' + e.message);   // once, not every 20 seconds
      told = e.message;
    } finally {
      busy = false;
      showAsk();
    }
  }

  // You changed a page here, in the app: it had the sync's lines on it, so one that's gone now is gone because of you (js/planner.js save)
  window.madeHere = (day) => {
    const s = state();
    if (!s.links.some((l) => l.day === day && (l.fresh || l.past))) return;
    for (const l of s.links) if (l.day === day) { delete l.fresh; delete l.past; }
    keepState(s);
  };

  // ----- Gone from po.wor: also delete it in Apple? -----
  const ask = $('apple-ask');
  function showAsk() {
    const gone = state().links.filter((l) => l.ask);
    ask.hidden = !gone.length;
    if (!gone.length) return;
    const names = gone.slice(0, 3).map((l) => '“' + l.item.title + '”').join(', ') + (gone.length > 3 ? ' and ' + (gone.length - 3) + ' more' : '');
    ask.querySelector('p').textContent = names + (gone.length > 1 ? ' are' : ' is') + ' gone from Notebook. Delete in Apple too?';
    ask.dataset.keys = JSON.stringify(gone.map((l) => l.item.key));
  }
  ask.addEventListener('click', async (event) => {
    const answer = event.target.closest('button')?.dataset.answer;
    if (!answer) return;
    const keys = JSON.parse(ask.dataset.keys);   // only the ones it named
    ask.hidden = true;
    while (busy) await new Promise((r) => setTimeout(r, 100));
    busy = true;
    try {
      for (const l of state().links.filter((l) => l.ask && keys.includes(l.item.key))) {
        if (answer === 'delete') await call('apple_write', JSON.stringify({ do: 'remove', kind: l.item.kind, id: l.item.id, key: l.item.key }));
        const s = state(), i = s.links.findIndex((o) => o.item.key === l.item.key);
        if (answer === 'delete') s.links.splice(i, 1);
        else delete s.links[i].ask;
        if (answer === 'keep') s.links[i].hidden = true;
        if (answer === 'back') save(l.day, (load(l.day).replace(/\s+$/, '') + '\n' + l.line).trimStart());   // js/planner.js
        keepState(s);
      }
    } catch (e) { showNote('Apple: ' + e.message); }
    busy = false;
    if (answer === 'back') render();
    showAsk();
    sync();
  });

  // ----- Settings: on and off -----
  const button = $('apple-sync');
  const label = () => { button.textContent = state().on ? 'turn off' : 'turn on'; if (!state().on) say(''); };
  $('apple-section').hidden = false;
  button.addEventListener('click', async () => {
    if (state().on) { keepState({ ...state(), on: false }); ask.hidden = true; return label(); }
    say('macOS asks you to allow it…');
    try { await call('apple_allow'); } catch (e) { return say(e.message); }
    keepState({ ...state(), on: true });
    label();
    say('on');
    sync();
  });
  label();

  let away = document.hasFocus() ? 0 : Date.now();
  addEventListener('blur', () => { away = Date.now(); });
  addEventListener('focus', () => { away = 0; setTimeout(sync, 300); });
  page.addEventListener('blur', () => setTimeout(sync, 1500));   // a line is finished
  setInterval(sync, 20000);
  appReady().then(sync);
})();
