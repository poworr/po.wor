// ideas.js: idea blocks in notes ("circle your ideas").
// An idea is one line of the note, so it saves, syncs and backs up with the note:
//   ◯ japan kyoto spring ‖ maybe next spring we could go to Japan… ⟦mxabc123 open 0 mxabc999⟧
//   shape  keywords         ‖ your full text (hidden)                ⟦id status circled lastTouched theme⟧
// The theme (its place on the ideas board, js/scan.js) is last and only there once it has one; spaces in it are _.
// Shapes: ◯ circle = an idea, □ square = one-off / to-do, ◌ dotted = something to build, · bullet = notes on active work.
// A line break in your full text is kept as \u2028 (a line separator), so the idea stays one line of the note.
// The id is the time it was made (base 36, like note ids), so it is also createdAt.
// Ideas work on every page: notes, days (and the week and month show them small).
// Select some text (or stand on a line) and press ⌘1–4, or Sum to idea: it becomes an idea, short keywords on top, your words underneath.
// js/planner.js look() and js/note.js noteLook draw each idea line with ideaLook; show() draws the small one (ideaSmall).

(() => {

const SHAPES = ['circle', 'square', 'dotted', 'bullet'];
const SYMBOL = { circle: '◯', square: '□', dotted: '◌', bullet: '·' };
const LINE = /^([◯□◌·]) (.+?)(?: ‖ (.*?))?(?: ⟦(\w+) (open|used|archived) ([01]) (\w+)(?: ([^\s⟧]+))?⟧)?$/su;   // s: . also matches the kept line breaks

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

// ===== The hand-drawn outline =====
// A path in a 100×100 box stretched over the keywords (the line keeps its width: non-scaling-stroke).
// The wobble comes from the idea's id, so the same idea is drawn the same way every time.
function random(seedText) {
  let seed = 0;
  for (const c of seedText) seed = Math.imul(seed ^ c.charCodeAt(0), 2654435761);
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ring(rnd, overshoot) {   // a pen going round once, a little past where it started
  const a0 = rnd() * Math.PI * 2, p1 = rnd() * 6, p2 = rnd() * 6, N = 48;
  let d = '';
  for (let k = 0; k <= N; k++) {
    const t = a0 + (Math.PI * 2 + overshoot) * k / N;
    const r = (1 + 0.035 * Math.sin(2 * t + p1) + 0.02 * Math.sin(3 * t + p2)) * (1 - 0.05 * k / N);
    d += (k ? 'L' : 'M') + (50 + 49 * r * Math.cos(t)).toFixed(1) + ' ' + (50 + 47 * r * Math.sin(t)).toFixed(1);
  }
  return d;
}
function box(rnd) {   // four strokes, each a bit bent and running past the corner
  const j = () => (rnd() - 0.5) * 5;
  const c = [[2 + j(), 3 + j()], [98 + j(), 1 + j()], [99 + j(), 97 + j()], [1 + j(), 99 + j()]];
  let d = '';
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = c[k], [bx, by] = c[(k + 1) % 4];
    const ex = (bx - ax) * 0.04, ey = (by - ay) * 0.04;
    d += 'M' + (ax - ex).toFixed(1) + ' ' + (ay - ey).toFixed(1) +
      'Q' + ((ax + bx) / 2 + j()).toFixed(1) + ' ' + ((ay + by) / 2 + j()).toFixed(1) + ' ' + (bx + ex).toFixed(1) + ' ' + (by + ey).toFixed(1);
  }
  return d;
}
window.ideaMark = mark;   // the ideas view draws the same outlines (js/scan.js)
function mark(shape, seedText) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'idea-mark ' + shape);
  svg.setAttribute('aria-hidden', 'true');
  const rnd = random(seedText + shape);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', shape === 'square' ? box(rnd) : shape === 'bullet' ? 'M50 50L50 50' : ring(rnd, shape === 'circle' ? 0.45 : 0));
  svg.append(path);
  return svg;
}

// ===== One idea, drawn =====

const open = new Set();   // ideas showing their full text (until the page reloads)
const button = (className, text) => Object.assign(document.createElement('button'), { type: 'button', className, textContent: text });

// Change line i's idea, save the note and draw it again
function change(doc, i, how) {
  const idea = ideaOf(doc.lines[i]);
  if (!idea) return;
  how(idea);
  const now = Date.now();
  if (!idea.id) idea.id = now.toString(36);
  idea.lastTouchedAt = now;
  doc.lines[i] = ideaLine(idea);
  saveDoc(doc);
  draw(doc);
}

window.ideaLook = (doc, i) => {
  const idea = ideaOf(doc.lines[i], String(doc.date).startsWith('note:') ? doc.date.slice(5) : null);
  if (!idea) return null;
  const key = doc.date + ':' + (idea.id || i);
  const el = document.createElement('div');
  el.className = 'idea';
  el.dataset.shape = idea.shape;
  if (idea.id) el.dataset.id = idea.id;   // the ideas view points at it (js/scan.js)

  // the shape: tap to go round circle → square → dotted → bullet
  const shape = button('idea-shape', '');
  shape.title = idea.shape + ': tap to change (⌘1 circle, ⌘2 square, ⌘3 dotted, ⌘4 bullet)';
  shape.setAttribute('aria-label', 'shape: ' + idea.shape + ', tap to change');
  shape.append(mark(idea.shape, idea.id || idea.keywords));
  shape.addEventListener('click', (event) => {
    event.stopPropagation();
    change(doc, i, (it) => { it.shape = SHAPES[(SHAPES.indexOf(it.shape) + 1) % SHAPES.length]; });
  });

  // the keywords, with the outline around them: click to change them
  const words = document.createElement('span');
  words.className = 'idea-words';
  const kw = Object.assign(document.createElement('span'), { className: 'idea-kw', textContent: idea.keywords });
  words.append(kw);
  if (idea.shape !== 'bullet') words.append(mark(idea.shape, idea.id || idea.keywords));
  kw.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!reading) editKeywords(doc, i, idea, el, words, kw);
  });

  el.append(Object.assign(document.createElement('div'), { className: 'idea-top' }));
  el.firstChild.append(shape, words);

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
        const j = doc.lines.findIndex((l) => ideaOf(l)?.id === idea.id);   // where it is now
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
  if (idea.shape !== 'bullet') words.append(mark(idea.shape, idea.id || idea.keywords));
  el.append(words);
  return el;
};

// Click the keywords: type new ones. Enter or clicking away keeps them, Esc doesn't. ⌘1–4 changes the shape.
function editKeywords(doc, i, idea, el, words, kw) {
  const input = Object.assign(document.createElement('input'), { className: 'idea-kw-edit', value: idea.keywords, spellcheck: false });
  input.setAttribute('aria-label', 'keywords');
  input.style.width = Math.max(idea.keywords.length + 2, 8) + 'ch';
  let shape = idea.shape;
  let done = false;
  const finish = (keep) => {
    if (done) return;
    done = true;
    if (keep) change(doc, i, (it) => { it.keywords = input.value.trim() || it.keywords; it.shape = shape; });
    else draw(doc);
  };
  input.addEventListener('click', (event) => event.stopPropagation());
  input.addEventListener('input', () => { input.style.width = Math.max(input.value.length + 2, 8) + 'ch'; });
  input.addEventListener('keydown', (event) => {
    const n = shapeKey(event);
    if (n) {
      event.preventDefault();
      shape = n;
      el.dataset.shape = shape;
      words.querySelector('.idea-mark')?.remove();
      if (shape !== 'bullet') words.append(mark(shape, idea.id || idea.keywords));
    } else if (event.key === 'Enter') { event.preventDefault(); finish(true); }
    else if (event.key === 'Escape') { event.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
  kw.replaceWith(input);
  input.focus();
  input.select();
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
    let [s, e] = selection();   // without the spaces at its ends (js/planner.js)
    if (s === e) {
      if (!whole || span !== 1 || ideaOf(page.value.trim())) return null;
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

// ⌘1 circle, ⌘2 square, ⌘3 dotted, ⌘4 bullet (null: not one of them)
function shapeKey(event) {
  if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return null;
  return SHAPES[['1', '2', '3', '4'].indexOf(event.key)] || null;
}

// ⌘1–4: the selected text (or the line you're on) becomes an idea of that shape, or an idea changes shape.
// Keywords from the AI; with no AI here, your first words (click them to change).
document.addEventListener('keydown', (event) => {
  const shape = shapeKey(event);
  if (!shape || event.target.closest?.('input')) return;   // the keywords box has its own ⌘1–4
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

// ===== Sum to idea: select text, then the button (or ⌘⇧I) =====

const sumButton = button('sum-button', 'Sum to idea');
sumButton.hidden = true;
sumButton.title = 'turn the selected text into an idea (⌘⇧I, or ⌘1–4 for a shape)';
document.body.append(sumButton);
let lastUp = null;   // where the mouse let go, to put the button there

function placeButton() {
  if (sumButton.disabled) return;   // busy: it stays where it is
  const sel = selected();
  if (!sel) { sumButton.hidden = true; return; }
  const box = (sel.row || page).getBoundingClientRect();
  const near = lastUp && Date.now() - lastUp.t < 1500 && lastUp.y >= box.top - 10 && lastUp.y <= box.bottom + 10;
  const x = near ? lastUp.x : box.left, y = near ? lastUp.y - 44 : box.top - 40;
  sumButton.hidden = false;
  sumButton.style.left = Math.max(8, Math.min(x, innerWidth - sumButton.offsetWidth - 8)) + 'px';
  sumButton.style.top = Math.max(8, y) + 'px';
}
document.addEventListener('selectionchange', placeButton);
page.addEventListener('select', placeButton);
page.addEventListener('keyup', placeButton);
page.addEventListener('blur', () => setTimeout(placeButton));
document.addEventListener('mouseup', (event) => { lastUp = { x: event.clientX, y: event.clientY, t: Date.now() }; setTimeout(placeButton, 30); });

sumButton.addEventListener('mousedown', (event) => event.preventDefault());   // the text stays selected
sumButton.addEventListener('click', () => window.sumToIdea());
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

// sel → an idea of that shape. firstWords: with no AI, use your first words instead of stopping.
async function makeIdea(sel, shape, firstWords) {
  if (sumButton.disabled) return;
  sumButton.disabled = true;
  sumButton.textContent = 'summing…';
  sumButton.classList.add('busy');
  if (sumButton.hidden) placeBusy(sel);
  let keywords;
  try {
    keywords = await summarizeToIdea(sel.text, (message) => { sumButton.textContent = message; });   // js/ai.js
  } catch (e) {
    if (!firstWords) { showNote('sum to idea: ' + e.message + ' (your text is unchanged)'); return; }
    keywords = fakeKeywords(sel.text);
    showNote('no AI here, so the keywords are your first words: click them to change');
  } finally {
    sumButton.disabled = false;
    sumButton.textContent = 'Sum to idea';
    sumButton.classList.remove('busy');
    sumButton.hidden = true;
  }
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
  const idea = { id: now.toString(36), keywords, fullText: sel.text, shape, circled: false, status: 'open', createdAt: now, lastTouchedAt: now };
  const lines = linesOf(sel.name).slice();
  const was = lines.slice(sel.a, sel.b + 1);
  lines.splice(sel.a, sel.b - sel.a + 1, ...head, ideaLine(idea), ...tail);
  undos.push({ name: sel.name, id: idea.id, head, tail, was });
  if (undos.length > 20) undos.shift();
  writeLines(sel.name, lines);
}
// ⌘1–4 with no button on screen: show it while it works, by the text
function placeBusy(sel) {
  const box = (sel.row || page).getBoundingClientRect();
  sumButton.hidden = false;
  sumButton.style.left = Math.max(8, box.left) + 'px';
  sumButton.style.top = Math.max(8, box.top - 40) + 'px';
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
