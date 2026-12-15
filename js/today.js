// today.js: the Today station, a box on top of today's page (js/planner.js renderDay) that suggests what to do.
// You keep your goals in a note named "Goals", one a line. Pick how much time you have; it shares that time
// out over your goals (one thing each, up to 5) and turns each goal into a small task. Tick some, add them to today.
// Coding goals get the next lesson you haven't solved (study/data/lessons.json), CS goals the next OSSU course
// you haven't ticked (study/data/ossu.json). "ask AI" rewrites the list with the notebook's AI (js/ai.js askAI).
// Design: docs/superpowers/specs/2026-12-15-today-station-design.md. Self-check: node js/today.test.js

// The goals in the Goals note: every line after its name, without bullets or blank lines
function goalsFrom(text) {
  return text.split('\n').slice(1).map((l) => l.replace(/^\s*(#{1,6}|[•×○⊗–=›*-])\s*/, '').trim()).filter(Boolean);
}

// The next step of a course (js/course.js: a global on the page, required in node)
const courseNext = (...args) => (typeof nextStep === 'function' ? nextStep : require('./course.js').nextStep)(...args);

// What kind of goal a line is
function kindOf(goal) {
  if (/\bc\b|python|code|program/i.test(goal)) return 'code';
  if (/ossu|\bcs\b|computer science|lecture|problem set|finger exercise/i.test(goal)) return 'cs';   // also the course's steps (js/course.js)
  if (/music|beat|song|melody|loop|track/i.test(goal)) return 'music';   // also this file's own music tasks
  if (/journal|diary|about today|write a page/i.test(goal)) return 'journal';   // also this file's own journal tasks
  if (/read|book/i.test(goal)) return 'reading';
  return 'other';
}

// One small task for a goal, in n minutes
function taskFor(goal, n, data) {
  const kind = kindOf(goal);
  const pick = (text, link) => ({ text, minutes: n, kind, link: link || '' });
  if (kind === 'code') {
    const lang = /python/i.test(goal) ? 'python' : 'c';
    const lesson = data.lessons.find((l) => l.lang === lang && !data.solved.includes(l.id));
    const link = 'study.html#programming/' + lang;
    return lesson ? pick((lang === 'c' ? 'C' : 'Python') + ' lesson: ' + lesson.title, link)
      : pick('practice ' + (lang === 'c' ? 'C' : 'Python') + ' for ' + n + ' min', link);
  }
  if (kind === 'cs') {
    const step = data.course && courseNext(data.course, data.courseProgress, n);   // the course you're on (js/course.js)
    if (step) return { text: step.text, minutes: step.minutes, kind, link: 'study.html#courses' };
    const course = data.ossu.find((c) => !data.mastered.includes(c.id));
    return course ? pick('study ' + course.what + ' for ' + n + ' min', course.syntax) : pick('practice ' + goal + ' for ' + n + ' min');
  }
  if (kind === 'music') return pick(n < 5 ? 'hum a melody idea' : n < 30 ? 'make a 4-bar loop' : 'work on a track');
  if (kind === 'journal') return pick(n < 5 ? 'one line about today' : 'write a page');
  if (kind === 'reading') return pick('read ' + n + (n === 1 ? ' page' : ' pages'));   // about a page a minute
  return pick('work on ' + goal + ' for ' + n + ' min');
}

// Today's suggestions: the time shared out over up to 5 goals (1 minute: one goal), starting at goal `start`
// (the day of the year, so a short day isn't always the same goal). data: { lessons, ossu, solved, mastered }
function suggestTasks(goals, minutes, data, start = 0) {
  const n = Math.min(goals.length, 5, minutes);
  if (!n) return [];
  const each = Math.max(1, Math.floor(minutes / n));
  return Array.from({ length: n }, (_, i) => taskFor(goals[(start + i) % goals.length], each, data));
}

// The AI's answer, checked: tasks with text, minutes 1 to cap, a known kind (else 'other'), at most max of them.
// Used by Today's "ask AI" (below) and "Make tasks" on the selection bar (js/ideas.js).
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

if (typeof module !== 'undefined') module.exports = { suggestTasks, goalsFrom, cleanPicks, kindOf };   // node js/today.test.js

// ===== The box (only in the browser) =====
// Inside (() => { ... })() so its names (draw …) stay apart from js/planner.js's: a function declared in a plain
// if block would become a global and replace planner.js's draw.
if (typeof document !== 'undefined') (() => {
  const TIMES = [1, 10, 30, 60];
  const box = document.getElementById('today-box');
  const read = (name, fallback) => { try { return JSON.parse(localStorage.getItem(name)) ?? fallback; } catch (e) { return fallback; } };
  const keep = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)); } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // The lessons and courses, read once per visit
  let study = null;
  const getJSON = (url) => fetch(url).then((r) => r.json()).catch(() => []);
  async function studyData() {
    study ??= Promise.all([getJSON('study/data/lessons.json'), getJSON('study/data/ossu.json'), getJSON('study/data/courses/intro-cs.json')]);
    const [lessons, ossu, course] = await study;
    const saved = read('study-saved-cards', {}).ossu || [];   // the study app's ticks, on top of ossu.json
    const mastered = ossu.map((c) => saved.find((s) => s.id === c.id) || c).filter((c) => c.mastered).map((c) => c.id);
    return { lessons, ossu, solved: read('study-solved', []), mastered,
      course: course && course.lectures ? course : null, courseProgress: read('planner:course:intro-cs', null) };
  }

  let picks = [];   // the list on screen
  let note = '';    // a line under the buttons (the AI's error)

  window.drawToday = async function drawToday() {
    const key = keyOf(day);
    box.hidden = key !== keyOf(new Date());
    if (box.hidden) return;
    const folded = read('today:hide:' + key, false);
    box.classList.toggle('folded', folded);
    if (folded) {   // "hide" leaves one small line, to bring it back
      const show = el('button', 'btn', 'show recommendations');
      show.type = 'button';
      show.addEventListener('click', () => { keep('today:hide:' + key, false); drawToday(); });
      box.replaceChildren(show);
      return;
    }
    const id = findNote('Goals');
    const goals = id ? goalsFrom(localStorage.getItem('planner:note:' + id) || '') : [];
    const minutes = read('today:minutes', 10);
    const start = Math.floor((day - new Date(day.getFullYear(), 0, 1)) / 864e5);   // the day of the year turns which goal comes first
    picks = suggestTasks(goals, minutes, await studyData(), start);
    note = '';
    draw(goals, minutes);
  };

  function draw(goals, minutes) {
    const key = keyOf(day);
    box.innerHTML = '';
    const top = el('div', 'today-top');
    top.append(el('span', 'today-name', 'today · I have'));
    for (const m of TIMES) {
      const b = el('button', 'btn today-time', m === 60 ? '60+' : String(m));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(m === minutes));
      b.title = m + ' minutes';
      b.addEventListener('click', () => { keep('today:minutes', m); drawToday(); });
      top.append(b);
    }
    top.append(el('span', 'today-unit', 'min'));
    box.append(top);

    if (!goals.length) {
      box.append(el('p', 'today-empty', 'write your goals first, one a line'));
    } else {
      const steer = el('input', 'today-steer');
      steer.placeholder = 'steer today (optional): tired, music today…';
      steer.setAttribute('aria-label', 'steer today');
      steer.value = read('today:steer:' + key, '');
      steer.addEventListener('input', () => keep('today:steer:' + key, steer.value));
      box.append(steer);
      const list = el('ul', 'today-list');
      picks.forEach((p, i) => {
        const row = el('li', 'today-pick');
        const label = el('label');
        const tick = el('input');
        tick.type = 'checkbox';
        tick.dataset.i = i;
        label.append(tick, el('span', 'today-text', p.text));
        const meta = el('span', 'today-meta');
        meta.append(el('span', 'today-min', p.minutes + 'm'), el('span', 'today-kind', p.kind));
        row.append(label, meta);
        if (p.link) {
          const a = el('a', 'today-link', 'open');
          a.href = p.link;
          if (/^https?:/.test(p.link)) { a.target = '_blank'; a.rel = 'noopener'; }
          meta.append(a);
        }
        list.append(row);
      });
      box.append(list);
    }

    const buttons = el('div', 'today-buttons');
    const button = (text, onClick) => { const b = el('button', 'btn', text); b.type = 'button'; b.addEventListener('click', onClick); buttons.append(b); return b; };
    if (goals.length) button('add to today', addTicked);
    if (goals.length) {
      const ask = button('ask AI', (event) => askForPicks(event.target, goals, minutes));
      ask.hidden = true;
      aiHere().then((yes) => { ask.hidden = !yes; });   // only when an AI can run on this device
    }
    button('goals', () => openLink('Goals'));   // js/links.js: opens the note, or makes it
    button('hide', () => { keep('today:hide:' + key, true); drawToday(); });
    box.append(buttons);
    if (note) box.append(el('p', 'today-note', note));
  }

  // The ticked picks into today's page, as • tasks (a line that's already there is left out)
  function addTicked() {
    const ticked = [...box.querySelectorAll('.today-pick input:checked')].map((t) => picks[t.dataset.i]);
    if (!ticked.length) return;
    const text = load(day);
    const have = new Set(text.split('\n').map((l) => l.trim()));
    const lines = ticked.map((p) => '• ' + p.text + ' (' + p.minutes + 'm)').filter((l) => !have.has(l));
    if (lines.length) save(day, (text.trim() ? text.replace(/\n*$/, '\n') : '') + lines.join('\n'));
    render();
  }

  // "ask AI": the notebook's AI (js/ai.js askAI: Chrome's AI, Ollama, or Claude with your key) rewrites the list
  const SYSTEM = 'You help someone build daily habits: coding, computer science, music, journaling and reading.\n' +
    'Suggest 3 to 5 small, concrete tasks for today that together fit in the minutes given. Even 1 minute counts.\n' +
    'Follow their note for today if there is one. Use the lesson and course names given when a task is about them.\n' +
    'Each task: short text (no time in it), its minutes, and its kind.';
  // Can any AI that answers in JSON run here? (asked once per visit)
  let aiCheck = null;
  const aiHere = window.aiHere = () => aiCheck ??= (async () => {   // also js/ideas.js (Make tasks)
    for (const id of ideaAI.order) {
      const p = ideaAI.providers[id];
      try { if (p.ask && await p.available()) return true; } catch (e) {}
    }
    return false;
  })();
  async function askForPicks(button, goals, minutes) {
    const key = keyOf(day);
    const data = await studyData();
    const lessons = ['c', 'python'].map((lang) => data.lessons.find((l) => l.lang === lang && !data.solved.includes(l.id))).filter(Boolean);
    const course = data.ossu.find((c) => !data.mastered.includes(c.id));
    const user = JSON.stringify({
      goals, minutes, today: read('today:steer:' + key, ''),
      nextLessons: lessons.map((l) => l.lang + ': ' + l.title), nextCourse: course ? course.what : '',
      builtInIdeas: picks.map((p) => p.text),
    });
    button.disabled = true;
    button.textContent = 'asking…';
    try {
      const answer = JSON.parse(await askAI(SYSTEM, user, PICKS_SCHEMA, (message) => { button.textContent = message; }));
      const fresh = cleanPicks(answer, minutes).map((p) => {
        const same = picks.find((b) => b.kind === p.kind && b.link);   // keep the lesson or course link
        return { ...p, link: same ? same.link : '' };
      });
      if (!fresh.length) throw new Error('it sent no tasks');
      picks = fresh;
      note = '';
    } catch (e) {
      note = "AI couldn't answer: " + e.message;   // the list stays
    }
    draw(goals, minutes);
  }
})();
