// goals.js: the goals page (notebook.html#goals) and the next steps on Today.
// The goals are a page of lines like a day, saved as 'planner:goals': a heading is a goal, the • lines under it are its path.
//   build the path   the AI (js/ai.js askAI) adds small steps under a goal. It only adds; undo takes out what it added
//   next steps       one line on Today: up to 3 steps that fit your time. Tap one and it's on today's list. Nothing is added by itself
//   done             a step done on a list is done on the path too, and the other way round: js/planner.js save and js/apple.js call sameTick
// Design: docs/superpowers/specs/2026-12-15-notebook-rebuild-design.md, Part 3. Self-check: node js/goals.test.js

// ===== The rules: plain functions on text =====

const timeOff = (line) => (typeof withTime === 'function' ? withTime : require('./week.js').withTime)(line, null);   // js/week.js: a global on the page, required in node
const MINUTES = /\s*\((\d{1,3})m\)\s*$/;
// A step's own words: no bullet, time, (10m) or stars
const stepWords = (line) => timeOff(timeOff(line.replace(/\s\*{1,3}\s*$/, '')).replace(MINUTES, '')).replace(/^ *[•×○⊗–=›] /, '').trim();
const minutesIn = (line) => Number(timeOff(line.replace(/\s\*{1,3}\s*$/, '')).match(MINUTES)?.[1]) || 10;

// Every goal: { i, line, words, detail, end: the line after its last one, steps: [{ i, words, minutes, done }] }
// Under a heading everything up to the next heading belongs to it. Without headings each plain line is a goal
function goalsOf(text) {
  const goals = [];
  let goal = null;
  text.split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    const heading = line.match(/^#{1,6}(?: +(.*))?$/), step = /^[•×] /.test(line);
    const plain = !/^(\s|[○⊗–=›>]|---|<hr)/.test(line);
    if (heading || (plain && !goal?.head && !(step && goal))) {
      const words = heading ? (heading[1] || '').trim() : line.replace(/^[•×] /, '').trim();
      goal = { i, line, words, detail: '', end: i + 1, steps: [], head: Boolean(heading) };
      if (words) goals.push(goal);
      return;
    }
    if (!goal) return;
    goal.end = i + 1;
    if (step) { if (!/~~.+~~/.test(line)) goal.steps.push({ i, words: stepWords(line), minutes: minutesIn(line), done: line[0] === '×' }); }
    else if (plain) goal.detail += (goal.detail ? ' ' : '') + line.trim();
  });
  return goals;
}

// What to offer today: the first open step of each goal, then the second ones, as long as they fit. Never past a step that doesn't.
// planned: words already on a list · used, count: the minutes and the number of steps on today · start: which goal comes first
function nextSteps(goals, minutes, { planned, used, count }, start = 0) {
  const queues = goals.map((_, n) => goals[(start + n) % goals.length].steps.filter((s) => !s.done && s.words && !planned.has(s.words)));
  const out = [];
  let left = minutes - used;
  for (let round = 0; queues.some((q) => q.length > round); round++) {
    for (const q of queues) {
      const s = q[round];
      if (!s || out.some((o) => o.words === s.words)) continue;
      if (count + out.length >= 3) return out;
      if (s.minutes > left) { q.length = 0; continue; }
      out.push({ words: s.words, minutes: s.minutes });
      left -= s.minutes;
    }
  }
  if (out.length || count) return out;
  // nothing fits, and nothing is on today yet: the shortest first step
  const first = goals.map((_, n) => goals[(start + n) % goals.length].steps.find((s) => !s.done && s.words && !planned.has(s.words))).filter(Boolean).sort((a, b) => a.minutes - b.minutes)[0];
  return first ? [{ words: first.words, minutes: first.minutes }] : [];
}

// A page went from before to after: what was ticked there is ticked in text too, and what was opened again is open again
function tickSame(text, before, after) {
  const read = (page) => { const all = new Map(); for (const l of page.split('\n')) if (/^ *[•×] /.test(l)) all.set(stepWords(l), all.get(stepWords(l)) || l.trim()[0] === '×'); return all; };
  const was = read(before), now = read(after);
  return text.split('\n').map((l) => {
    const m = l.match(/^( *)([•×]) /), words = m && stepWords(l);
    if (!words || !now.has(words) || /~~.+~~/.test(l)) return l;
    const done = now.get(words);
    if (m[2] === '•' ? !done || was.get(words) : done || !was.get(words)) return l;
    return m[1] + (done ? '×' : '•') + l.slice(m[1].length + 1);
  }).join('\n');
}

const nearest = (goals, i, line) => goals.filter((g) => g.line === line).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i))[0];
// New steps under the goal that was on line i, where it is now. null: that goal isn't there any more
function addSteps(text, i, line, steps) {
  const goal = nearest(goalsOf(text), i, line);
  if (!goal) return null;
  const lines = text.split('\n'), added = steps.map((s) => '• ' + s.text + ' (' + s.minutes + 'm)');
  lines.splice(goal.end, 0, ...added);
  return { text: lines.join('\n'), added, i: goal.i, at: goal.end };
}
// Where those steps are now, the last one first: only the ones under that goal and still as they came. What you changed or ticked stays
function stepsAt(text, i, line, added) {
  const goal = nearest(goalsOf(text), i, line), left = added.slice(), out = [];
  const lines = text.split('\n');
  for (let n = (goal?.end ?? 0) - 1; goal && n > goal.i; n--) {
    const k = left.indexOf(lines[n]);
    if (k >= 0) { left.splice(k, 1); out.push(n); }
  }
  return out;
}
function dropSteps(text, i, line, added) {
  const gone = new Set(stepsAt(text, i, line, added));
  return text.split('\n').filter((_, n) => !gone.has(n)).join('\n');
}

// The AI's answer, checked: at most 8 steps of 1 to 25 minutes, none you already have. A new path starts with 5 minutes or less
function cleanSteps(answer, have) {
  const seen = new Set(have.map((w) => w.toLowerCase())), out = [];
  for (const s of (Array.isArray(answer?.steps) ? answer.steps : [])) {
    const text = String(s?.text || '').replace(/\s+/g, ' ').trim().replace(/^(?:[•*×–-]|\d+[.)])\s+/, '')
      .replace(/\s*(?:,|\(|–|-)\s*\d+\s*(?:m|mins?|minutes?)\)?\.?$/i, '').replace(/\.$/, '').trim();
    if (!text || seen.has(text.toLowerCase()) || out.length === 8) continue;
    seen.add(text.toLowerCase());
    out.push({ text, minutes: Math.min(have.length || out.length ? 25 : 5, Math.max(1, Math.round(s.minutes) || 1)) });
  }
  return out;
}

// sum up with AI: the goals you wrote as a sentence (a plain line, no heading, more than 6 words) get a short heading above,
// and the sentence stays under it as the goal's detail
const untitled = (text) => goalsOf(text).filter((g) => !g.head && g.words.split(/\s+/).length > 6);
function withHeadings(text, titles) {   // titles: [{ i: the sentence's line, title }]
  const lines = text.split('\n'), named = new Set(titles.filter((t) => t.title.trim()).map((t) => t.i));
  // once there's a heading, a plain line is only detail: the other one-line goals become headings themselves
  if (named.size) for (const g of goalsOf(text)) if (!g.head && !named.has(g.i)) lines[g.i] = '# ' + lines[g.i].trim();
  for (const t of [...titles].sort((a, b) => b.i - a.i)) if (t.title.trim()) lines.splice(t.i, 0, '# ' + t.title.trim());
  return lines.join('\n');
}

// The old notes named Goals, one goal a line → this page
function goalsFromNotes(texts) {
  const all = texts.flatMap((t) => t.split('\n').slice(1)).map((l) => l.replace(/^\s*(#{1,6}|[•×○⊗–=›*-])\s*/, '').trim()).filter(Boolean);
  return [...new Set(all)].map((l) => '# ' + l).join('\n\n');
}

// Make tasks (js/ideas.js): the AI's answer, checked: text, minutes 1 to cap, a known kind (else 'other'), at most max of them
const KINDS = ['code', 'cs', 'music', 'journal', 'reading', 'other'];
const PICKS_SCHEMA = {
  type: 'object',
  properties: { picks: { type: 'array', items: { type: 'object', properties: {
    text: { type: 'string' }, minutes: { type: 'integer' }, kind: { type: 'string', enum: KINDS },
  }, required: ['text', 'minutes', 'kind'] } } },
  required: ['picks'],
};
function cleanPicks(answer, cap, max = 5) {
  return ((answer && answer.picks) || []).filter((p) => p && String(p.text || '').trim()).slice(0, max).map((p) => ({
    text: String(p.text).trim(),
    minutes: Math.min(cap, Math.max(1, Math.round(p.minutes) || 1)),
    kind: KINDS.includes(p.kind) ? p.kind : 'other',
  }));
}

if (typeof module !== 'undefined') module.exports = { goalsOf, stepWords, nextSteps, tickSame, addSteps, dropSteps, cleanSteps, goalsFromNotes, cleanPicks, untitled, withHeadings };   // node js/goals.test.js

// ===== On the page =====
if (typeof document !== 'undefined') (() => {
  const make = (tag, className, more) => Object.assign(document.createElement(tag), { className }, more);
  const button = (text, click, className = '') => { const b = make('button', className, { type: 'button', textContent: text }); b.addEventListener('click', (e) => { e.stopPropagation(); click(b); }); return b; };

  // The goals. The first time: copied from the notes named Goals, with the time those notes had, so a path made on another device wins
  window.goalsText = () => {
    const name = 'planner:goals', text = localStorage.getItem(name) || '', times = stamps();   // js/backup.js
    if (text || times[name]) return text;
    const notes = allNotes().filter((n) => n.name.trim().toLowerCase() === 'goals').reverse();   // js/links.js
    const copy = goalsFromNotes(notes.map((n) => n.text));
    if (!copy) return '';
    localStorage.setItem(name, copy);
    stamp(name, Math.max(1, ...notes.map((n) => times['planner:note:' + n.id] || 0)));
    return copy;
  };

  // A page changed (js/planner.js save, js/apple.js): the same step is ticked on the other one.
  // save() calls this again for that one; nothing differs then, so it ends there.
  // A line you're typing on counts once you leave it: half of it could be another step's words
  let typed = null;   // { name, doc, at, before, after }
  window.sameTick = (name, before, after) => {
    if (document.activeElement === page && current && nameOf(current.date) === 'planner:' + name) {
      if (typed?.name !== name) typed = { name, doc: current, at, before };
      typed.after = after;
      return;
    }
    if (name === 'goals') follow(new Date(), before, after);
    else if (/^(\d{4}-\d\d-\d\d|tray)$/.test(name)) follow('goals', before, after);
  };
  function follow(other, before, after) {
    const text = load(other), ticked = tickSame(text, before, after);
    if (ticked !== text) save(other, ticked, (stamps()[nameOf(other)] || 0) + 1);   // only just newer: what you wrote there on another device still wins
  }
  function lineLeft() {
    if (!typed) return;
    const { name, before, after } = typed;
    typed = null;
    follow(name === 'goals' ? new Date() : 'goals', before, after);
  }
  page.addEventListener('blur', lineLeft);
  addEventListener('pagehide', lineLeft);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lineLeft(); });   // a phone can close a page in the background without pagehide

  // For the habits (js/month.js): what kind of goal a done line is a step of
  let kinds = new Map(), kindsOf = null;
  window.stepKind = (line) => {
    const text = load('goals');
    if (text !== kindsOf) { kindsOf = text; kinds = new Map(goalsOf(text).flatMap((g) => g.steps.map((s) => [s.words, kindOf(g.words)]))); }   // js/habits.js
    return kinds.get(stepWords(line)) || 'other';
  };

  // ===== The goals page =====
  const goalsDoc = () => shown.find((d) => d.date === 'goals');
  let canAsk = false;   // an AI runs here
  let asking = null;    // { line, i, says }: the goal it is thinking about
  let last = null;      // { line, i, added, tried } or { line, i, error }: what came of it, beside that goal

  window.drawGoals = () => {
    goalsText();
    makeDoc($('goals-doc'), 'goals', '# what do you want to reach?');   // js/planner.js
    aiHere().then((yes) => {   // js/ai.js
      canAsk = yes;
      $('goals-no-ai').hidden = yes;
      $('goals-sum').hidden = !yes;
      if (goalsDoc()) markGoals(goalsDoc());
    });
  };
  $('goals-new').addEventListener('click', () => {
    const doc = goalsDoc();
    while (doc.lines.length && /^#?\s*$/.test(doc.lines[doc.lines.length - 1])) doc.lines.pop();   // also a heading you left empty
    doc.lines.push(...(doc.lines.length ? [''] : []), '# ');
    edit(doc, doc.lines.length - 1, 2);   // saved at the first letter
  });

  // sum up with AI: a short heading over each goal you wrote as a sentence (js/ai.js summarizeToIdea)
  $('goals-sum').addEventListener('click', async () => {
    const button = $('goals-sum');
    if (button.disabled) return;
    page.blur();   // what you're typing is saved first (js/planner.js)
    const before = load('goals'), todo = untitled(before);
    if (!todo.length) { tell('every goal already has a short name'); showNote('every goal already has a short name'); return; }
    button.disabled = true;
    try {
      const titles = [];
      for (const g of todo) {
        button.textContent = 'summing ' + (titles.length + 1) + ' of ' + todo.length + '…';
        titles.push({ i: g.i, title: await summarizeToIdea(g.words) });
      }
      if (load('goals') !== before) throw new Error('the goals changed meanwhile, try again');
      save('goals', withHeadings(before, titles));
      render();
      tell(titles.length + ' goals summed up');
    } catch (e) {
      showNote('sum up: ' + e.message + ' (your goals are unchanged)');
    } finally {
      button.disabled = false;
      button.textContent = 'sum up with AI';
    }
  });

  // The buttons beside each goal. js/planner.js draw calls this, also after you leave a line. A button that's still right stays: it may be under a click
  window.markGoals = (doc) => {
    if (typed && (doc !== typed.doc || doc !== current || at !== typed.at)) lineLeft();
    if (doc.date !== 'goals') return;
    const goals = new Map(goalsOf(doc.lines.join('\n')).map((g) => [g.i, g]));
    const now = (o) => o && nearest([...goals.values()], o.i, o.line);
    const busy = now(asking), told = now(last);
    for (const row of doc.el.querySelectorAll('.row')) {
      const g = goals.get(Number(row.dataset.i)), old = row.querySelector('.goal-do');
      row.classList.toggle('goal', Boolean(g));
      const state = !g || row.contains(page) || !(canAsk || g === told) ? '' : g === busy ? 'busy ' + asking.says : g === told ? 'told ' + (last.error || last.added.length) : g.steps.length ? 'more' : 'build';
      if ((old?.dataset.state || '') === state) continue;
      const focused = old?.contains(document.activeElement);
      old?.remove();
      if (!state) continue;
      const box = make('span', 'goal-do');
      box.dataset.state = state;
      const goal = () => goalsOf(doc.lines.join('\n')).find((o) => o.i === Number(row.dataset.i));
      if (g === busy) box.append(make('span', '', { textContent: asking.says }));
      else if (g === told && last.error) box.append(make('span', '', { textContent: last.error }), button('try again', () => build(goal(), last.tried, last.old)));
      else if (g === told) box.append(make('span', '', { textContent: last.added.length + (last.added.length === 1 ? ' step' : ' steps') + ' added' }),
        button('undo', () => { save('goals', dropSteps(load('goals'), last.i, last.line, last.added)); last = null; redraw(g.i); }),
        button('try again', () => build(goal(), last.tried, last.added)));
      else box.append(button(state === 'more' ? 'more steps' : 'build the path', () => build(goal())));
      row.append(box);
      box.tabIndex = -1;
      if (focused) (box.querySelector('button') || box).focus();   // the keyboard stays at this goal
    }
  };
  function redraw(i) {   // and the keyboard stays at the goal on line i
    const there = document.activeElement?.closest?.('.goal-do');
    render();
    if (there) $('goals-doc').querySelector('.row[data-i="' + i + '"] .goal-do button')?.focus();
  }
  const remark = () => { if (goalsDoc()) markGoals(goalsDoc()); };
  const tell = (text) => { $('goals-said').textContent = text; };   // for a screen reader

  const PATH_SYSTEM = 'Turn a goal into a path: 6 to 8 small steps, in the order to do them.\n' +
    'Write each step like a line on a to-do list: start with a verb, at most 12 words, one sentence, no explanation, no encouragement.\n' +
    'Each step is one concrete action with something to show at the end, 25 minutes or less. The first takes 5 minutes or less and needs nothing new.\n' +
    "Each step builds on the one before. Never write vague steps like 'learn the basics' or 'practice more'.\n" +
    'A goal with many parts: start with one part and stay with it.\n' +
    'Use their words and their level. Do not repeat the steps they already have.\n' +
    'Each step: its text (no time in it) and its minutes.';
  const PATH_SCHEMA = {
    type: 'object',
    properties: { steps: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' }, minutes: { type: 'integer' } }, required: ['text', 'minutes'] } } },
    required: ['steps'],
  };
  // tried: words from earlier tries, not to give again. old: the last try's lines, taken out once the new ones are here
  async function build(goal, tried = [], old = []) {
    if (!goal || asking) return;
    const mine = asking = { line: goal.line, i: goal.i, says: 'thinking…' };
    last = null;
    remark(); tell('thinking');
    const have = [...new Set([...goal.steps.map((s) => s.words), ...tried])];
    try {
      const answer = await askAI(PATH_SYSTEM, JSON.stringify({ goal: goal.words, detail: goal.detail, steps: have }), PATH_SCHEMA, (m) => { mine.says = m; remark(); });   // js/ai.js
      const steps = cleanSteps(JSON.parse(answer), have);
      if (!steps.length) throw new Error('it sent no new steps');
      const doc = goalsDoc(), typing = doc && doc === current && document.activeElement === page;
      const line = typing && at === goal.i ? doc.lines[at] : goal.line;   // you're changing that heading
      let text = load('goals');
      if (typing) {
        for (const n of stepsAt(doc.lines.join('\n'), goal.i, line, old)) if (n < at || n >= at + span) { doc.lines.splice(n, 1); if (n < at) at--; }
        text = doc.lines.join('\n');
      } else text = dropSteps(text, goal.i, line, old);
      const out = addSteps(text, goal.i, line, steps);   // the page as it is now: you may have changed it meanwhile
      if (!out) throw new Error('that goal changed meanwhile');
      last = { line, i: out.i, added: out.added, tried: [...tried, ...steps.map((s) => s.text)] };
      asking = null;
      if (typing) {   // under your hands: the lines come in around the one you're on
        const to = out.at > at && out.at < at + span ? at + span : out.at;
        doc.lines.splice(to, 0, ...out.added);
        if (to <= at) at += out.added.length;
        saveDoc(doc);
        redrawKeep();
      } else { save('goals', out.text); if (doc) redraw(out.i); }
      tell(steps.length + ' steps added');
    } catch (e) {
      asking = null;
      last = { line: goal.line, i: goal.i, error: "couldn't build the path: " + e.message, tried, old };
      remark(); tell(last.error);
      if (!nearest(goalsOf(goalsDoc()?.lines.join('\n') || ''), goal.i, goal.line)) showNote(last.error);   // no goal to say it beside
    }
  }

  // ===== Today's next steps: one line over the list =====
  const box = $('today-box');
  const read = (name, fallback) => { try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch (e) { return fallback; } };
  const keep = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)); } catch (e) {} };
  // The words on any list: to do on some day or in the tray, or on today, done or not
  function plannedWords(today) {
    const out = new Set();
    for (const name of Object.keys(localStorage)) {
      const page = name.match(/^planner:(\d{4}-\d\d-\d\d|tray)$/)?.[1];
      if (page) for (const l of localStorage.getItem(name).split('\n')) if ((page === today ? /^ *[•×] / : /^ *• /).test(l) && !/~~.+~~/.test(l)) out.add(stepWords(l));
    }
    return out;
  }
  window.drawToday = () => {   // js/planner.js renderDay
    const key = keyOf(day), hide = 'today:hide:' + key;
    box.hidden = key !== keyOf(new Date());
    if (box.hidden) return;
    if (read(hide, false)) { box.replaceChildren(button('show next steps', () => { keep(hide, false); drawToday(); box.querySelector('select, button').focus(); }, 'quiet')); return; }
    const goals = goalsOf(goalsText()), steps = goals.flatMap((g) => g.steps), open = steps.filter((s) => !s.done);
    const minutes = read('today:minutes', 10), planned = plannedWords(key);
    const onToday = load(day).split('\n').filter((l) => /^ *[•×] /.test(l) && steps.some((s) => s.words === stepWords(l)));
    const used = onToday.reduce((n, l) => n + minutesIn(l), 0);
    const start = Math.floor((day - new Date(day.getFullYear(), 0, 1)) / 864e5);   // the day of the year turns which goal comes first
    const offer = nextSteps(goals, minutes, { planned, used, count: onToday.length }, start);
    const toGoals = (text) => button(text, () => smooth(() => goTo('goals')));
    const time = make('select', '');
    time.setAttribute('aria-label', 'how much time you have');
    for (const m of [1, 10, 30, 60]) time.append(new Option((m === 60 ? '60+' : m) + ' min', m, false, m === minutes));
    time.addEventListener('change', () => { keep('today:minutes', Number(time.value)); drawToday(); box.querySelector('select').focus(); });
    const away = button('×', () => { keep(hide, true); drawToday(); box.querySelector('button').focus(); }, 'quiet');
    away.setAttribute('aria-label', 'hide next steps'); away.title = 'hide for today';
    box.replaceChildren(make('span', 'today-name', { textContent: 'next steps' }), ...(steps.length ? [time] : []),
      ...(offer.length ? [make('span', 'next-list')]
        : !goals.length ? [toGoals('write a goal first')]
        : !steps.length ? [toGoals('build a path for your goals')]
        : !open.length ? [toGoals('every step is done: add more')]
        : open.every((s) => planned.has(s.words)) ? [make('span', 'today-name', { textContent: 'already on your lists' })]
        : [make('span', 'today-name', { textContent: onToday.length >= 3 ? '3 are on your list: enough for today' : 'your time is full: pick more for another' })]),
      away);
    box.querySelector('.next-list')?.append(...offer.map((s) => {
      const b = button('', () => putOn(s), 'next-step');
      b.title = s.words;
      b.setAttribute('aria-label', 'add to today: ' + s.words + ', ' + s.minutes + ' minutes');
      b.append(make('span', '', { textContent: '+ ' + s.words }), make('small', '', { textContent: s.minutes + 'm' }));
      return b;
    }));
  };
  function putOn(step) {   // at the end of today's list
    const text = load(day);
    if (!text.split('\n').some((l) => /^ *[•×] /.test(l) && stepWords(l) === step.words)) save(day, (text.trim() ? text.replace(/\n*$/, '\n') : '') + '• ' + step.words + ' (' + step.minutes + 'm)');
    render();
    (box.querySelector('.next-step') || box.querySelector('select, button')).focus();
  }
})();
