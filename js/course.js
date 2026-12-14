// course.js: the courses part of the study page (study.html#courses): a free course cut into small steps,
// so even a 1-minute day counts. Now: MIT 6.100L, Intro to CS with Python (study/data/courses/intro-cs.json).
// Each lecture: watch it in 3 parts, its finger exercises, a 1-minute check question. Each problem set sits
// right before the lecture it's due at: read it, then work on it in 25-minute sessions until it's finished.
// Your progress: localStorage 'planner:course:intro-cs' = { done: [step ids], sessions: { P1: 2 } }.
// A planner: name, so backups and sync carry it (js/backup.js). The Today station suggests the next step (js/today.js).
// Design: docs/superpowers/specs/2026-12-15-intro-cs-course-design.md. Self-check: node js/course.test.js

const WATCH = ['0:00–25:00', '25:00–50:00', '50:00–end'];

// Every step of a course, in the order to do them
function stepsOf(course) {
  const steps = [];
  const page = (slug) => course.source + 'pages/' + slug + '/';
  for (const l of course.lectures) {
    for (const p of course.psets.filter((p) => p.before === l.n)) {
      steps.push({ id: 'P' + p.n + '-read', lecture: l.n, kind: 'pset-read', text: 'read problem set ' + p.n, minutes: 10, link: course.psetList });
      steps.push({ id: 'P' + p.n + '-work', lecture: l.n, kind: 'pset-work', text: 'work on problem set ' + p.n, minutes: 25, link: course.psetList, pset: p.n });
    }
    WATCH.forEach((time, i) => steps.push({ id: 'L' + l.n + '-watch' + (i + 1), lecture: l.n, kind: 'watch', text: 'watch lecture ' + l.n + ' part ' + (i + 1) + ' (' + time + ')', minutes: 25, link: page(l.slug) }));
    steps.push({ id: 'L' + l.n + '-finger', lecture: l.n, kind: 'finger', text: 'lecture ' + l.n + ' finger exercises', minutes: 15, link: page(l.slug) });
    steps.push({ id: 'L' + l.n + '-check', lecture: l.n, kind: 'check', text: '1-min check: ' + l.check.q, minutes: 1, link: '', check: l.check });
  }
  return steps;
}

// The first step not done yet that fits in maxMinutes (null: nothing left that fits)
function nextStep(course, progress, maxMinutes = Infinity) {
  const done = new Set((progress && progress.done) || []);
  return stepsOf(course).find((s) => !done.has(s.id) && s.minutes <= maxMinutes) || null;
}

if (typeof module !== 'undefined') module.exports = { stepsOf, nextStep };   // node js/course.test.js

// ===== The page (only in the browser) =====
// Inside (() => { ... })() so its names stay apart from js/study.js's (a function declared in a plain block
// would become a global).
if (typeof document !== 'undefined') (() => {
  const SAVE = 'planner:course:intro-cs';
  const view = document.getElementById('courses-view');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const read = () => {   // missing or broken: start empty
    try { const p = JSON.parse(localStorage.getItem(SAVE)); return { done: (p && p.done) || [], sessions: (p && p.sessions) || {} }; }
    catch (e) { return { done: [], sessions: {} }; }
  };
  function keep(progress) {
    try { localStorage.setItem(SAVE, JSON.stringify(progress)); } catch (e) {}
    stamp(SAVE);   // the newest wins when syncing (js/backup.js)
    autosave();
  }

  let course = null;
  let answered = {};   // check id → the choice you picked this visit (to show right or wrong)

  window.drawCourse = async function drawCourse() {
    if (!course) {
      try { course = await fetch('study/data/courses/intro-cs.json').then((r) => r.json()); }
      catch (e) { view.textContent = "couldn't load the course: " + e.message; return; }
    }
    draw();
  };

  // Tick or untick a step
  function setDone(id, yes) {
    const progress = read();
    progress.done = progress.done.filter((d) => d !== id);
    if (yes) progress.done.push(id);
    keep(progress);
    draw();
  }

  function draw() {
    const progress = read();
    const done = new Set(progress.done);
    const steps = stepsOf(course);
    const next = nextStep(course, progress);
    const openAt = document.activeElement && view.contains(document.activeElement) ? null : next && next.lecture;
    const wasOpen = new Set([...view.querySelectorAll('details[open]')].map((d) => Number(d.dataset.n)));
    view.innerHTML = '';

    const head = el('div', 'course-head');
    head.append(el('h2', 'course-title', course.title), el('span', 'course-count', steps.filter((s) => done.has(s.id)).length + ' of ' + steps.length + ' steps'));
    view.append(head);

    const bar = el('div', 'course-next');
    if (next) {
      bar.append(el('span', 'course-next-label', 'next'), el('span', 'course-next-text', next.text + ' · ' + next.minutes + 'm'));
      if (next.link) bar.append(link(next.link));
      if (next.kind !== 'check' && next.kind !== 'pset-work') bar.append(button('done ✓', () => setDone(next.id, true)));
      if (next.kind === 'check') bar.append(button('answer it ↓', () => { const box = view.querySelector('[data-id="' + next.id + '"]'); box?.closest('details')?.setAttribute('open', ''); box?.querySelector('button')?.focus(); }));
      if (next.kind === 'pset-work') bar.append(button('+1 session', () => addSession(next.pset)), button('finished', () => setDone(next.id, true)));
    } else {
      bar.append(el('span', 'course-next-text', 'course finished. well done.'));
    }
    view.append(bar);

    const list = el('div', 'course-list');
    for (const l of course.lectures) {
      const mine = steps.filter((s) => s.lecture === l.n);
      const box = el('details', 'course-lecture');
      box.dataset.n = l.n;
      if (wasOpen.has(l.n) || l.n === openAt) box.open = true;
      const all = mine.every((s) => done.has(s.id));
      box.append(el('summary', all ? 'done' : '', 'lecture ' + l.n + ': ' + l.title + '  ' + mine.filter((s) => done.has(s.id)).length + '/' + mine.length));
      for (const s of mine) box.append(stepRow(s, done.has(s.id), progress));
      list.append(box);
    }
    view.append(list);
  }

  function stepRow(s, isDone, progress) {
    const row = el('div', 'course-step' + (isDone ? ' done' : ''));
    row.dataset.id = s.id;
    if (s.kind === 'check') {
      row.append(el('span', 'course-step-text', s.text));
      const choices = el('div', 'course-choices');
      s.check.choices.forEach((c, i) => choices.append(button(c, () => {
        answered[s.id] = i;
        if (i === s.check.answer) setDone(s.id, true); else draw();
      }, answered[s.id] === i ? 'picked' : '')));
      row.append(choices);
      if (s.id in answered || isDone) {
        const right = isDone || answered[s.id] === s.check.answer;
        row.append(el('p', 'course-why', (right ? 'right. ' : 'not quite. ') + s.check.why));
      }
      return row;
    }
    const label = el('label');
    const tick = el('input');
    tick.type = 'checkbox';
    tick.checked = isDone;
    tick.addEventListener('change', () => setDone(s.id, tick.checked));
    label.append(tick, el('span', 'course-step-text', s.text));
    row.append(label, el('span', 'course-min', s.minutes + 'm'));
    if (s.link) row.append(link(s.link));
    if (s.kind === 'pset-work' && !isDone) {
      const n = progress.sessions['P' + s.pset] || 0;
      row.append(button('+1 session (' + n + ' so far)', () => addSession(s.pset)));
    }
    return row;
  }

  function addSession(n) {
    const progress = read();
    progress.sessions['P' + n] = (progress.sessions['P' + n] || 0) + 1;
    keep(progress);
    draw();
  }

  function button(text, onClick, cls) {
    const b = el('button', 'btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function link(href) {
    const a = el('a', 'course-link', 'open');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
})();
