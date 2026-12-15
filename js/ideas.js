// ideas.js: idea blocks in notes ("circle your ideas").
// An idea is one line of the note, so it saves, syncs and backs up with the note:
//   ◯ japan kyoto spring ‖ maybe next spring we could go to Japan… ⟦mxabc123 open 0 mxabc999⟧
//   shape  keywords         ‖ your full text (hidden)                ⟦id status circled lastTouched theme⟧
// The theme is last, and only on ideas from before 2026-12-15 (the ideas board is gone); spaces in it are _.
// Shapes: ◯ circle = an idea, ◎ dashed circle, □ square = one-off / to-do, ◌ dotted = something to build, · bullet = notes on active work.
// A line break in your full text is kept as \u2028 (a line separator), so the idea stays one line of the note.
// The id is the time it was made (base 36, like note ids), so it is also createdAt.
// Ideas work on every page: notes, days (and the week and month show them small).
// Select some text: a small bar by it (on a phone: above the keyboard) circles your exact words (◯ ◎ ◌ □, no AI), or Sum to idea makes short keywords (AI),
// with your words underneath. ⌘1–5 do the same as the shapes in the bar, on the selection or the line you're on.
// js/planner.js look() and js/note.js noteLook draw each idea line with ideaLook; show() draws the small one (ideaSmall).

(() => {

const SHAPES = ['circle', 'dashed', 'dotted', 'square', 'bullet'];
const SYMBOL = { circle: '◯', dashed: '◎', square: '□', dotted: '◌', bullet: '·' };
const KEYS = { 1: 'circle', 2: 'square', 3: 'dotted', 4: 'bullet', 5: 'dashed' };   // ⌘1–5
const LINE = /^([◯◎□◌·]) (.+?)(?: ‖ (.*?))?(?: ⟦(\w+) (open|used|archived) ([01]) (\w+)(?: ([^\s⟧]+))?⟧)?$/su;   // s: . also matches the kept line breaks

// A line → an idea (null: not an idea)
window.ideaOf = (line, noteId = null) => {
  const m = line.match(LINE);
  if (!m) return null;
  return {
    id: m[4] || '',
    noteId,
    keywords: m[2],
    fullText: (m[3] || '').replace(/\u2028/g, '\n'),
    shape: SHAPES.find((s) => SYMBOL[s] === m[1]),
    circled: m[6] === '1',
    status: m[5] || 'open',
    createdAt: m[4] && parseInt(m[4], 36) > 1e12 ? parseInt(m[4], 36) : null,   // an id that isn't a time (typed by hand): no date
    lastTouchedAt: m[7] ? parseInt(m[7], 36) : null,
    theme: m[8] ? m[8].replace(/_/g, ' ') : ''
  };
};

// An idea → its line
window.ideaLine = (idea) => {
  const keywords = idea.keywords.replace(/[‖⟦⟧\n\u2028]/g, ' ');
  return SYMBOL[idea.shape] + ' ' + keywords +
    (idea.fullText ? ' ‖ ' + idea.fullText.replace(/\n/g, '\u2028') : '') +   // your words exactly, only the line breaks kept another way
    (idea.id ? ' ⟦' + idea.id + ' ' + idea.status + ' ' + (idea.circled ? 1 : 0) + ' ' + (idea.lastTouchedAt || idea.createdAt).toString(36) +
      (idea.theme && idea.theme.trim() ? ' ' + idea.theme.trim().replace(/[\s⟦⟧‖]+/g, '_') : '') + '⟧' : '');
};

// Stand-in keywords until the AI does it: the first few words that aren't small words
const SMALL = new Set('i me my we our you a an the to of in on at for and or but so that this it is was be really should could would maybe just think about some very want need have has had will can do make'.split(' '));
window.fakeKeywords = (text) => {
  const words = text.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}#]+|[^\p{L}\p{N}]+$/gu, '')).filter((w) => w && !SMALL.has(w.toLowerCase()));
  return (words.slice(0, 4).join(' ') || text.slice(0, 30)).toLowerCase();
};

// ===== The outline =====
// A border around the words (css/style.css .idea-mark): its corners stay the same however long the words are.
window.ideaMark = mark;   // the board draws the same outlines (js/board.js)
function mark(shape) {
  const el = Object.assign(document.createElement('span'), { className: 'idea-mark ' + shape });
  el.setAttribute('aria-hidden', 'true');
  return el;
}

// ===== One idea, drawn =====

const open = new Set();   // ideas showing their full text (until the page reloads)
const button = (className, text) => Object.assign(document.createElement('button'), { type: 'button', className, textContent: text });

// Change line i's idea, save the note and draw it again
function change(doc, i, how) {
  const idea = ideaOf(doc.lines[i].trim());
  if (!idea) return;
  how(idea);
  const now = Date.now();
  if (!idea.id) idea.id = now.toString(36);
  idea.lastTouchedAt = now;
  doc.lines[i] = doc.lines[i].match(/^ */)[0] + ideaLine(idea);
  saveDoc(doc);
  draw(doc);
}

window.ideaLook = (doc, i) => {
  const idea = ideaOf(doc.lines[i].trim(), String(doc.date).startsWith('note:') ? doc.date.slice(5) : null);
  if (!idea) return null;
  const key = doc.date + ':' + (idea.id || i);
  const el = document.createElement('div');
  el.className = 'idea';
  el.style.marginLeft = doc.lines[i].match(/^ */)[0].length + 'ch';
  el.dataset.shape = idea.shape;

  // the keywords, with the outline around them: click to change them (the row's click: js/planner.js edit → editIdea)
  const words = document.createElement('span');
  words.className = 'idea-words';
  const kw = Object.assign(document.createElement('span'), { className: 'idea-kw', textContent: idea.keywords });
  words.append(kw);
  if (idea.shape !== 'bullet') words.append(mark(idea.shape));

  el.append(Object.assign(document.createElement('div'), { className: 'idea-top' }));
  el.firstChild.append(words);

  // ↻ other keywords from the same full text
  if (idea.fullText) {
    const again = button('idea-regen', '↻');
    again.title = 'other keywords';
    again.setAttribute('aria-label', 'other keywords');
    again.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (again.disabled) return;
      again.disabled = true;
      el.classList.add('busy');
      try {
        const keywords = await summarizeToIdea(idea.fullText, null, idea.keywords);   // js/ai.js
        const j = doc.lines.findIndex((l) => ideaOf(l.trim())?.id === idea.id);   // where it is now
        if (j >= 0) change(doc, j, (it) => { it.keywords = keywords; });
      } catch (e) {
        showNote('other keywords: ' + e.message + ' (the idea is unchanged)');
      } finally {
        again.disabled = false;
        el.classList.remove('busy');
      }
    });
    el.firstChild.append(again);
  }

  // (full text): hidden until you tap it
  if (idea.fullText) {
    const toggle = button('idea-toggle', '(full text)');
    const full = Object.assign(document.createElement('div'), { className: 'idea-full', textContent: idea.fullText, hidden: !open.has(key) });
    toggle.setAttribute('aria-expanded', open.has(key));
    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      full.hidden = !full.hidden;
      toggle.setAttribute('aria-expanded', !full.hidden);
      if (full.hidden) open.delete(key); else open.add(key);
    });
    el.append(toggle, full);
  }
  return el;
};

// Small, for the week and the month: the shape and the keywords, nothing to click
window.ideaSmall = (idea) => {
  const el = document.createElement('div');
  el.className = 'idea idea-small';
  el.dataset.shape = idea.shape;
  const words = Object.assign(document.createElement('span'), { className: 'idea-words' });
  words.append(Object.assign(document.createElement('span'), { className: 'idea-kw', textContent: idea.keywords }));
  if (idea.shape !== 'bullet') words.append(mark(idea.shape));
  el.append(words);
  return el;
};

// Typing on an idea (a click, or ↑ ↓ onto it): only its words, never its saved line. false: line i isn't an idea.
window.editIdea = (doc, i) => {
  if (!ideaOf(doc.lines[i].trim())) return false;
  const before = current;
  current = null;   // leave the line you were on (js/planner.js)
  at = -1;
  span = 1;
  draw(doc);
  if (before && before !== doc) draw(before);
  const el = doc.el.querySelector('.row[data-i="' + i + '"] .idea');
  if (!el) return false;   // in a /code block it's just text
  editKeywords(doc, i, el);
  return true;
};

// Enter, ↑ ↓ or clicking away keeps the words, Esc doesn't. ⌘1–5 changes the shape.
// Backspace with no words left: no more idea, its full text comes back as plain lines.
function editKeywords(doc, i, el) {
  const idea = ideaOf(doc.lines[i].trim());
  const words = el.querySelector('.idea-words');
  const input = Object.assign(document.createElement('textarea'), { className: 'idea-kw-edit', value: idea.keywords, rows: 1, spellcheck: false });
  input.setAttribute('aria-label', 'keywords');
  const fit = () => {   // as big as its words; css field-sizing does it where the browser can
    if (CSS.supports('field-sizing', 'content')) return;
    input.style.width = Math.max(input.value.length + 2, 8) + 'ch';
    grow(input);   // js/planner.js
  };
  const was = doc.lines[i];
  let shape = idea.shape;
  const put = () => {   // saved as you type, like any line
    const now = Date.now();
    doc.lines[i] = was.match(/^ */)[0] + ideaLine({ ...idea, id: idea.id || now.toString(36), keywords: input.value.trim() || idea.keywords, shape, lastTouchedAt: now });
    saveDoc(doc);
  };
  const setShape = (to) => {
    shape = to;
    put();
    el.dataset.shape = shape;
    words.querySelector('.idea-mark')?.remove();
    if (shape !== 'bullet') words.append(mark(shape));
  };
  let done = false;
  const finish = (keep) => {
    if (done) return;
    done = true;
    if (!keep && doc.lines[i] !== was) { doc.lines[i] = was; saveDoc(doc); }
    draw(doc);
  };
  input.addEventListener('click', (event) => event.stopPropagation());
  input.addEventListener('input', () => { fit(); put(); });
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;   // Enter and the arrows pick a word in the Japanese keyboard
    const n = shapeKey(event);
    const plain = !event.shiftKey && !event.metaKey && !event.altKey && !event.ctrlKey;
    if (n) {
      event.preventDefault();
      setShape(n);
    } else if (event.key === 'Enter') { event.preventDefault(); finish(true); }
    else if (event.key === 'Escape') { event.preventDefault(); finish(false); }
    else if (event.key === 'ArrowUp' && plain && i > 0) { event.preventDefault(); finish(true); edit(doc, i - 1, doc.lines[i - 1].length); }
    else if (event.key === 'ArrowDown' && plain) {
      event.preventDefault();
      finish(true);
      if (i + 1 < doc.lines.length) edit(doc, i + 1, 0); else writeAtEnd(doc);   // under the last idea: a new line
    } else if (event.key === 'Backspace' && !input.value) {
      event.preventDefault();
      done = true;
      doc.lines.splice(i, 1, ...idea.fullText.split('\n'));
      saveDoc(doc);
      edit(doc, i, doc.lines[i].length);
    }
  });
  input.addEventListener('blur', () => finish(true));
  el.querySelector('.idea-kw').replaceWith(input);
  fit();
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

// ===== Where a page's lines are =====
// A page is a day ('2026-12-14') or a note ('note:mx44g8bx'). When it's on screen, its lines are in its doc
// (js/planner.js shown); the week and the month only show lines, so then they're read from storage.
const pageOf = (doc) => (typeof doc.date === 'string' ? doc.date : keyOf(doc.date));
const docOf = (name) => shown.find((d) => pageOf(d) === name);
const linesOf = (name) => (docOf(name) ? docOf(name).lines : load(name).split('\n'));
function writeLines(name, lines) {
  const doc = docOf(name);
  if (doc) { doc.lines = lines; saveDoc(doc); draw(doc); }
  else { save(name, lines.join('\n')); render(); }   // the week or the month: draw it again
}

// ===== What's selected =====
// In the text box (a day or a note): what you selected, or the line you're on when nothing is (whole: true).
// In the week or the month: text you selected inside one line.
// → { name, a, b, value, s, e, text }: lines a to b of page name are value, and the idea is value[s..e]
function selected({ whole = false } = {}) {
  if (document.activeElement === page && current) {
    if (page.value.split('\n').some((l) => ideaOf(l.trim()))) return null;   // already an idea: circling part of it would cut it up
    let [s, e] = selection();   // without the spaces at its ends (js/planner.js)
    if (s === e) {
      if (!whole || span !== 1) return null;
      const p = parts(page.value);   // the whole line, without its bullet (js/planner.js)
      s = (p.indent + p.block + p.bullet).length;
      e = page.value.length - p.stars.length;
    }
    const text = page.value.slice(s, e);
    if (!text.trim()) return null;
    return { name: pageOf(current), a: at, b: at + span - 1, value: page.value, s, e, text };
  }
  const sel = getSelection();
  if (sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  const rowOf = (node) => (node.nodeType === 1 ? node : node.parentElement)?.closest('.row[data-page]');
  const row = rowOf(range.startContainer);
  if (!row || row !== rowOf(range.endContainer)) return null;   // one line at a time here
  const i = Number(row.dataset.i);
  const line = linesOf(row.dataset.page)[i] || '';
  if (ideaOf(line.trim())) return null;
  const picked = sel.toString().trim();
  let s = line.indexOf(picked), e = s + picked.length;
  if (!picked || s < 0) {   // marks like **bold** changed what you see: the whole line, without its bullet
    const p = parts(line);
    s = (p.indent + p.block + p.bullet).length;
    e = line.length - p.stars.length;
  }
  const text = line.slice(s, e);
  if (!text.trim()) return null;
  return { name: row.dataset.page, a: i, b: i, value: line, s, e, text, row };
}

// ⌘1 circle, ⌘2 square, ⌘3 dotted, ⌘4 bullet, ⌘5 dashed (null: not one of them)
function shapeKey(event) {
  if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return null;
  return KEYS[event.key] || null;
}
window.ideaShapeKey = shapeKey;   // js/board.js

// ⌘1–5: the selected text (or the line you're on) becomes an idea of that shape, your exact words, or an idea changes shape.
document.addEventListener('keydown', (event) => {
  const shape = shapeKey(event);
  if (!shape || event.target.closest?.('.idea-kw-edit')) return;   // the keywords box has its own ⌘1–5
  if (document.activeElement === page && current && span === 1 && page.selectionStart === page.selectionEnd && ideaOf(page.value.trim())) {
    event.preventDefault();   // already an idea: just its shape
    const idea = ideaOf(page.value.trim());
    idea.shape = shape;
    idea.lastTouchedAt = Date.now();
    page.value = page.value.match(/^ */)[0] + ideaLine(idea);
    page.dispatchEvent(new Event('input'));
    page.blur();
    return;
  }
  const sel = selected({ whole: true });
  if (!sel) return;
  event.preventDefault();
  makeIdea(sel, shape, true);
});

// ===== The bar over the selected text: circle your exact words (◯ ◎ ◌ □), or Sum to idea (AI, or ⌘⇧I) =====

const bar = Object.assign(document.createElement('div'), { className: 'idea-bar', hidden: true });
bar.setAttribute('role', 'toolbar');
bar.setAttribute('aria-label', 'make the selected text an idea');
for (const [shape, name, key] of [['circle', 'circle', 1], ['dashed', 'dashed circle', 5], ['dotted', 'dotted circle', 3], ['square', 'square', 2]]) {
  const b = button('idea-bar-shape', '');
  b.title = name + ' your words (⌘' + key + ')';
  b.setAttribute('aria-label', name + ' your words');
  b.dataset.shape = shape;
  b.append(mark(shape));
  b.addEventListener('click', () => {
    if (window.boardChosen?.()) { boardShape(shape); return; }   // a piece of the board (js/board.js)
    const sel = selected();
    if (sel) makeIdea(sel, shape, true);
  });
  bar.append(b);
}
const sumButton = button('sum-button', 'Sum to idea');
sumButton.title = 'short keywords from the AI, your words underneath (⌘⇧I)';
bar.append(sumButton);
const tasksButton = button('sum-button', 'Make tasks');
tasksButton.title = 'small, doable tasks from what you wrote (AI), to pick and add below it';
tasksButton.hidden = true;
window.aiHere?.().then((yes) => { tasksButton.hidden = !yes; });   // only when an AI can run here (js/today.js)
bar.append(tasksButton);
const deleteButton = button('sum-button board-delete', 'delete');
deleteButton.title = 'take this piece off the board (backspace)';
deleteButton.addEventListener('click', () => boardDelete());   // js/board.js
bar.append(deleteButton);
document.body.append(bar);
let lastUp = null;   // where the mouse let go, to put the bar there
// Phones: the bar takes the bullet row's place above the keyboard while text is selected, so it never covers your words
// or iOS's own Cut / Copy menu, and it stays put. Computers: by the text, and it scrolls with it.
const dock = () => { bar.style.top = (visualViewport.offsetTop + visualViewport.height - bar.offsetHeight) + 'px'; };
// Your text is under the bar: move the page up just enough to show it (its first line stays on screen).
// Only when the bar appears or the keyboard opens, never while you scroll.
function showText() {
  const sel = !bar.hidden && !window.boardChosen?.() && selected();   // the board scrolls its own pieces
  if (!sel) return;
  const box = (sel.row || page).getBoundingClientRect();
  const under = Math.min(box.bottom + 12 - bar.getBoundingClientRect().top, box.top - visualViewport.offsetTop - 12);
  if (under > 0) scrollBy(0, under);
}
if (phone) {   // js/planner.js, like its placeBar
  bar.classList.add('docked');
  visualViewport.addEventListener('resize', () => { dock(); showText(); });
  visualViewport.addEventListener('scroll', dock);
}

function placeButton() {
  if (sumButton.disabled) return;   // busy: it stays where it is
  const piece = window.boardChosen?.();
  const sel = piece || selected();
  if (!sel) { bar.hidden = true; return; }
  bar.classList.toggle('shapes-only', Boolean(piece));   // the board has its own sum up
  for (const b of bar.querySelectorAll('.idea-bar-shape')) b.setAttribute('aria-pressed', Boolean(piece) && piece.shape === b.dataset.shape);
  if (phone) {
    const appears = bar.hidden;
    bar.hidden = false;
    dock();
    if (appears) showText();
    return;
  }
  const box = (sel.row || page).getBoundingClientRect();
  const near = !piece && lastUp && Date.now() - lastUp.t < 1500 && lastUp.y >= box.top - 10 && lastUp.y <= box.bottom + 10;
  const x = near ? lastUp.x : box.left, y = near ? lastUp.y - 48 : box.top - (piece ? 52 : 44);   // a piece's circle sticks out a little
  bar.hidden = false;
  bar.style.left = Math.max(8, Math.min(x, innerWidth - bar.offsetWidth - 8)) + 'px';
  const under = piece && y < 8;   // no room over a piece at the top: under it
  bar.style.top = (under ? box.bottom + 12 : Math.max(8, y)) + scrollY + 'px';
}
document.addEventListener('selectionchange', placeButton);
window.placeIdeaBar = placeButton;   // js/board.js
page.addEventListener('select', placeButton);
page.addEventListener('keyup', placeButton);
page.addEventListener('blur', () => setTimeout(placeButton));
document.addEventListener('mouseup', (event) => { lastUp = { x: event.clientX, y: event.clientY, t: Date.now() }; setTimeout(placeButton, 30); });

bar.addEventListener('mousedown', (event) => event.preventDefault());   // the text stays selected
sumButton.addEventListener('click', () => window.sumToIdea());
tasksButton.addEventListener('click', () => { const sel = selected({ whole: true }); if (sel) makeTasks(sel); });
document.addEventListener('keydown', (event) => {
  if (event.metaKey && event.shiftKey && !event.altKey && !event.ctrlKey && event.key.toLowerCase() === 'i' && selected()) {
    event.preventDefault();
    window.sumToIdea();
  }
});

const tick = () => new Promise((r) => setTimeout(r));

// The selected text → an idea block in its place (a bullet, to circle later). Your text is only changed when the AI answered.
window.sumToIdea = async () => {
  const sel = selected();
  if (sel) await makeIdea(sel, 'bullet', false);
};

// sel → an idea of that shape. exact: your words, as they are, inside the shape (no AI, nothing hidden underneath).
// Otherwise the AI makes short keywords and your words go underneath; with no AI it stops and nothing changes.
async function makeIdea(sel, shape, exact) {
  if (sumButton.disabled) return;
  let keywords = sel.text.replace(/\s+/g, ' ').trim();
  if (!exact) {
    sumButton.disabled = true;
    sumButton.textContent = 'summing…';
    sumButton.classList.add('busy');
    if (bar.hidden) placeBusy(sel);
    try {
      keywords = await summarizeToIdea(sel.text, (message) => { sumButton.textContent = message; });   // js/ai.js
    } catch (e) {
      showNote('sum to idea: ' + e.message + ' (your text is unchanged)');
      return;
    } finally {
      sumButton.disabled = false;
      sumButton.textContent = 'Sum to idea';
      sumButton.classList.remove('busy');
      bar.hidden = true;
    }
  }
  bar.hidden = true;
  // still the same text? (what's in the text box now counts)
  const doc = docOf(sel.name);
  if (doc && current === doc && document.activeElement === page && span === sel.b - sel.a + 1) doc.lines.splice(sel.a, span, ...page.value.split('\n'));
  if (linesOf(sel.name).slice(sel.a, sel.b + 1).join('\n') !== sel.value) {
    showNote('sum to idea: the text changed while it was working, try again');
    return;
  }
  if (document.activeElement === page) { page.blur(); await tick(); await tick(); }   // leave the text box first (js/planner.js blur)
  if (current && pageOf(current) === sel.name) { current = null; at = -1; span = 1; }   // left it, even if the window wasn't in front
  getSelection().removeAllRanges();

  // what was before and after the selection on its lines stays, each on its own line (a bullet left alone goes)
  const before = sel.value.slice(0, sel.s), after = sel.value.slice(sel.e);
  const head = before === '' ? [] : (before.endsWith('\n') ? before.slice(0, -1) : before).split('\n');
  if (!before.endsWith('\n') && head.length && /^\s*([•×○⊗–=]\s*)?$/.test(head[head.length - 1])) head.pop();
  const tail = after === '' ? [] : (after.startsWith('\n') ? after.slice(1) : after).split('\n');
  if (!after.startsWith('\n') && tail.length && !tail[0].trim()) tail.shift();
  const now = Date.now();
  const idea = { id: now.toString(36), keywords, fullText: exact ? '' : sel.text, shape, circled: false, status: 'open', createdAt: now, lastTouchedAt: now };
  const lines = linesOf(sel.name).slice();
  const was = lines.slice(sel.a, sel.b + 1);
  lines.splice(sel.a, sel.b - sel.a + 1, ...head, ideaLine(idea), ...tail);
  undos.push({ name: sel.name, id: idea.id, head, tail, was });
  if (undos.length > 20) undos.shift();
  writeLines(sel.name, lines);
}
// ===== Make tasks: the selected text → 4 to 6 small tasks to pick, added below it as • lines =====
// The AI reads your words and your Goals note (js/today.js goalsFrom, js/links.js findNote); its answer is checked
// by cleanPicks (js/today.js). Design: docs/superpowers/specs/2026-12-15-make-tasks-design.md
const TASKS_SYSTEM = 'Someone wrote what they want to do. Turn it into 4 to 6 real, doable tasks.\n' +
  'Each task is one concrete action they could start right now, 25 minutes or less. The first one takes 5 minutes or less.\n' +
  'Use what they wrote: their time, their level, their words. A big goal becomes its next few steps, not the whole plan.\n' +
  'Their longer-term goals are given for background only. Each task: short text (no time in it), its minutes, its kind.';
const taskBox = Object.assign(document.createElement('div'), { className: 'tasks-box', hidden: true });
taskBox.setAttribute('role', 'dialog');
taskBox.setAttribute('aria-label', 'tasks from your text');
document.body.append(taskBox);
async function makeTasks(sel) {
  if (tasksButton.disabled) return;
  tasksButton.disabled = true;
  tasksButton.textContent = 'thinking…';
  const goalsId = findNote('Goals');
  const goals = goalsId ? goalsFrom(load('note:' + goalsId)) : [];
  let picks;
  try {
    const user = JSON.stringify({ wrote: sel.text, goals });
    picks = cleanPicks(JSON.parse(await askAI(TASKS_SYSTEM, user, PICKS_SCHEMA, (m) => { tasksButton.textContent = m; })), 25, 6);
    if (!picks.length) throw new Error('it sent no tasks');
  } catch (e) {
    showNote('make tasks: ' + e.message);
    return;
  } finally {
    tasksButton.disabled = false;
    tasksButton.textContent = 'Make tasks';
  }
  bar.hidden = true;
  showTasks(sel, picks);
}
function showTasks(sel, picks) {
  taskBox.innerHTML = '';
  taskBox.append(Object.assign(document.createElement('p'), { className: 'tasks-title', textContent: 'tasks from your text' }));
  const list = document.createElement('ul');
  for (const p of picks) {
    const li = document.createElement('li');
    const label = document.createElement('label');
    const tick = Object.assign(document.createElement('input'), { type: 'checkbox' });
    tick.task = '• ' + p.text + ' (' + p.minutes + 'm)';
    label.append(tick, ' ' + p.text);
    li.append(label, Object.assign(document.createElement('span'), { className: 'tasks-min', textContent: p.minutes + 'm' }));
    list.append(li);
  }
  const add = button('btn', 'add below');
  const again = button('btn', 'again');
  const close = button('btn', 'close');
  const row = document.createElement('div');
  row.className = 'tasks-buttons';
  row.append(add, again, close);
  taskBox.append(list, row);
  close.addEventListener('click', () => { taskBox.hidden = true; });
  again.addEventListener('click', () => { taskBox.hidden = true; makeTasks(sel); });
  add.addEventListener('click', () => {
    const want = [...list.querySelectorAll('input:checked')].map((t) => t.task);
    if (!want.length) return;
    const lines = linesOf(sel.name).slice();
    const have = new Set(lines.map((l) => l.trim()));
    const same = lines.slice(sel.a, sel.b + 1).join('\n') === sel.value;   // your text moved meanwhile: at the end instead
    lines.splice(same ? sel.b + 1 : lines.length, 0, ...want.filter((l) => !have.has(l)));   // right under the text it came from
    taskBox.hidden = true;
    if (document.activeElement === page) page.blur();
    writeLines(sel.name, lines);
  });
  // under the text it came from (the line on screen, or the text box)
  const box = (sel.row || docOf(sel.name)?.el.querySelector('.row[data-i="' + sel.b + '"]') || page).getBoundingClientRect();
  taskBox.hidden = false;
  taskBox.style.left = Math.max(8, Math.min(box.left, innerWidth - taskBox.offsetWidth - 8)) + 'px';
  taskBox.style.top = Math.max(8, Math.min(box.bottom + 6, innerHeight - taskBox.offsetHeight - 8)) + 'px';
  list.querySelector('input')?.focus();
}
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !taskBox.hidden) taskBox.hidden = true; });

// Sum to idea with the bar not on screen (⌘⇧I): show it while it works, by the text
function placeBusy(sel) {
  const box = (sel.row || page).getBoundingClientRect();
  bar.hidden = false;
  bar.style.left = Math.max(8, box.left) + 'px';
  bar.style.top = Math.max(8, box.top - 44) + scrollY + 'px';
}

// ⌘Z (when you're not typing): the last idea you made goes back to your plain text, as it was.
// While typing, ⌘Z is the browser's own undo in the text box.
const undos = [];
document.addEventListener('keydown', (event) => {
  if (!event.metaKey || event.shiftKey || event.altKey || event.ctrlKey || event.key.toLowerCase() !== 'z') return;
  if (event.target.closest?.('input, textarea, select') || !undos.length) return;
  const { name, id, head, tail, was } = undos[undos.length - 1];
  const lines = linesOf(name).slice();
  const j = lines.findIndex((l) => ideaOf(l)?.id === id);
  const around = j >= 0 && lines.slice(j - head.length, j).join('\n') === head.join('\n') &&
    lines.slice(j + 1, j + 1 + tail.length).join('\n') === tail.join('\n');
  undos.pop();
  if (!around) { showNote("can't undo: the lines around that idea changed"); return; }
  event.preventDefault();
  lines.splice(j - head.length, head.length + 1 + tail.length, ...was);
  writeLines(name, lines);
});

// The page was drawn before this file loaded: draw it again, with its ideas
if (['day', 'week', 'month'].includes(view)) render();

})();
