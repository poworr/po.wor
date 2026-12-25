// box-page.js: the idea box (ideas.html), every idea board. Every board is a picture with its name and date; open ones are tabs.
// Swipe from one to the next (past the last one is a new board), or drag a tab, a picture or a board by its top to a side
// of the screen: it snaps there, beside or under what's open. Up and out of the screen: back into the box.
// The board itself and its pointers are js/idea-board.js, what's saved is js/board.js. The open tabs are remembered on this device.

// The few things js/planner.js has that the board and the saving need. This page has no notebook to draw
function load(name) { try { return localStorage.getItem('planner:' + name) || ''; } catch (e) { return ''; } }
function save(name, text) {
  try {
    const before = load(name);
    if (text) localStorage.setItem('planner:' + name, text); else localStorage.removeItem('planner:' + name);
    if (text !== before) stamp('planner:' + name);   // js/backup.js: the newest wins when syncing
    autosave();
  } catch (e) { showNote('not saved: this browser blocked saving'); }
}
function showNote(text) {
  const note = document.getElementById('note');
  note.textContent = text;
  note.hidden = false;
  clearTimeout(showNote.timer);
  showNote.timer = setTimeout(() => { note.hidden = true; }, 4000);
}
const busyHands = () => Boolean(window.boardBusy?.());

(() => {
const idea = ideaBoard, { on, make, put, go, home, REST, SNAP, DROP, HOP, calm, narrow, panel, root, boxIcon } = idea;
const $ = (id) => document.getElementById(id);
const strip = $('strip'), [homePage] = strip.children;
let newPage = strip.children[1];
const shut = $('board-close');
let groups = [], cur = 0;   // the tabs: { cols: [[board, …], …] }. cur: 0 the box, then the tabs
strip.append(panel);
panel.classList.add('full');
idea.toolsIn(panel.querySelector('.tools'), true);

const empty = (b) => b.pick || idea.isEmpty(b);
const has = (g, b) => g.cols.some((c) => c.includes(b));
const without = (cols, drop) => cols.map((c) => c.filter((b) => !drop(b))).filter((c) => c.length);
const openBoards = () => groups.flatMap((g) => g.cols.flat()).filter((b) => !b.pick);
const boardOf = (key) => openBoards().find((b) => b.key === key) || idea.loadBoard(key);   // an open one is always the same one

// ===== The pictures =====
const fits = new ResizeObserver((all) => { for (const { target, contentRect } of all) { const mini = target.firstChild, [w, h] = mini.dataset.fit.split(' '); mini.style.transform = `scale(${Math.min(0.36, (contentRect.width - 16) / w, (contentRect.height - 12) / h)})`; } });
const dateOf = (b) => { const t = idea.changedAt(b); return t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }).toLowerCase() : ''; };
function cardFor(b, pick) {
  const card = make('div', 'card'), el = make('button', 'card-open', { type: 'button' });
  const pic = make('span', 'pic'), mini = make('span', 'mini');
  mini.dataset.look = b.look;
  const [w, h] = idea.drawInto(mini, b, 570);
  mini.dataset.fit = Math.max(520, w) + ' ' + Math.max(380, h);
  pic.append(mini);
  fits.observe(pic);
  const n = b.pieces.length;
  el.append(pic, make('b', 'card-name', { textContent: idea.title(b) }), make('small', '', { textContent: [dateOf(b), n + (n === 1 ? ' idea' : ' ideas')].filter(Boolean).join(' · ') }));
  el.addEventListener('click', () => { if (!idea.moved) (pick || openTab)(b, pic.getBoundingClientRect()); });
  card.append(el);
  card.board = b;
  if (!pick) {
    const x = make('button', 'card-drop', { type: 'button', textContent: '×' });
    x.setAttribute('aria-label', 'delete ' + idea.title(b));
    x.addEventListener('click', () => ask(card, x));
    card.append(x);
  }
  return card;
}
function ask(card, x) {   // asked here, not with a pop-up: the Mac app cancels those on its own
  const box = make('div', 'card-ask', { textContent: 'delete this board?' }), row = make('span', ''), yes = make('button', '', { type: 'button', textContent: 'yes' }), no = make('button', '', { type: 'button', textContent: 'no' });
  row.append(yes, no);
  box.append(row);
  card.append(box);
  no.focus();
  no.addEventListener('click', () => { box.remove(); x.focus(); });
  yes.addEventListener('click', () => {
    const { key } = card.board, before = load(key);
    save(key, '');
    idea.undos.push([[key, before, '']]);   // ⌘Z brings it back
    render();
    showNote('deleted · ⌘Z brings it back');
  });
}
function drawCards() {
  const all = idea.allKeys().map(boardOf).sort((a, b) => idea.changedAt(b) - idea.changedAt(a) || (a.key < b.key ? 1 : -1));
  const hint = make('p', 'box-hint', { textContent: narrow.matches ? 'no boards yet. On today, tap the black arrow, select some text and tap add. Or swipe left for an empty board.' : 'no boards yet. On today, hold ⌥⌘ and select some text: a board opens and you drag it in. Or click + for an empty one.' });
  $('cards').replaceChildren(...(all.length ? all.map((b) => cardFor(b)) : [hint]));
}

// ===== Tabs: every open board, side by side in a strip you swipe =====
// A tab is one board, or several sharing the screen: columns, each with boards under each other.
// Only the board under the pointer is the real one (#board). The others are pictures of themselves until you get there
function cells(cols) {   // where each board of a tab goes
  const pad = narrow.matches ? 8 : 20, gap = 10, w = (strip.clientWidth - pad * 2 - gap * (cols.length - 1)) / cols.length;
  return cols.flatMap((c, col) => c.map((b, row) => { const h = (strip.clientHeight - 2 - pad - gap * (c.length - 1)) / c.length; return { b, col, row, left: pad + col * (w + gap), top: 2 + row * (h + gap), width: w, height: h }; }));
}
const sit = (el, c, x = 0) => Object.assign(el.style, { left: c.left + x + 'px', top: c.top + 'px', width: c.width + 'px', height: c.height + 'px' });
function picture(c, g) {
  const { b } = c, el = b.still ||= make('div', 'pane still');
  el.board = b;
  if (b.pick) {   // the free side: choose what goes there
    const bar = make('div', 'pane-bar'), picks = make('div', 'picks'), no = make('button', '', { type: 'button', textContent: '×' });
    if (el.firstChild) return el;
    no.setAttribute('aria-label', 'no board here');
    const choose = (o) => {
      for (const x of groups) if (x !== g) x.cols = without(x.cols, (n) => n === o);
      g.cols = g.cols.map((col) => col.map((n) => (n === b ? o : n)));
      groups = groups.filter((x) => x.cols.length); cur = groups.indexOf(g) + 1;
      activate(o); jump(cur);
    };
    no.addEventListener('click', () => { g.cols = without(g.cols, (n) => n === b); draw(true); });
    bar.append(make('b', 'pane-name', { textContent: 'what goes here?' }), no);
    const fresh = make('div', 'card new'), btn = make('button', 'card-open', { type: 'button' });
    btn.append(make('span', 'pic', { textContent: '+' }), make('b', 'card-name', { textContent: 'new board' }));
    btn.addEventListener('click', () => choose(idea.newBoard()));
    fresh.append(btn);
    picks.append(fresh, ...idea.allKeys().map(boardOf).filter((o) => !has(g, o)).map((o) => cardFor(o, choose)));
    el.append(bar, picks);
    return el;
  }
  const bar = panel.querySelector('.pane-bar').cloneNode(true), tools = panel.querySelector('.tools').cloneNode(true), page = make('div', 'plane');
  bar.querySelector('input').replaceWith(make('span', 'pane-name', { textContent: idea.title(b) }));
  bar.querySelectorAll('[id]').forEach((n) => n.id === 'board-others' ? n.remove() : n.removeAttribute('id'));
  bar.querySelector('.as-list').setAttribute('aria-pressed', b.look === 'list');
  for (const n of [...bar.children, ...tools.children]) n.tabIndex = -1;   // the real ones come when you get there
  page.dataset.look = b.look;
  idea.drawInto(page, b, c.width - 22);
  if (empty(b)) page.append(make('p', 'plane-hint', { textContent: 'click and write' }));
  el.replaceChildren(bar, tools, page);
  return el;
}
function draw(glide, held) {   // glide: boards slide to their new size. held: the real one comes from under your hand
  for (const g of groups) g.page ||= make('section', 'sheet');
  const pages = [homePage, ...groups.map((g) => g.page), newPage];
  for (const el of [...strip.children]) if (el !== panel && !pages.includes(el)) el.remove();
  pages.forEach((el, n) => { if (strip.children[n] !== el) strip.insertBefore(el, strip.children[n] || null); });
  groups.forEach((g, n) => {
    const all = cells(g.cols);
    for (const el of [...g.page.children]) if (!all.some((c) => c.b.still === el)) el.remove();
    for (const c of all) {
      const el = picture(c, g), was = el.parentElement === g.page;
      el.classList.toggle('glide', Boolean(glide && was));
      sit(el, c);
      if (!was) g.page.append(el);
      el.style.visibility = c.b === idea.board ? 'hidden' : '';
      if (c.b === idea.board) { panel.classList.toggle('glide', Boolean(glide && !held)); sit(panel, c, (n + 1) * strip.clientWidth); }
    }
  });
  drawTabs();
  if (glide && idea.board) { idea.settle(); setTimeout(() => { if (idea.board && !idea.drag) idea.settle(); }, 260); }   // the ideas find their place in the new size
}
let tabsKey = '';
function drawTabs() {
  const nav = $('tabs'), open = groups.map((g) => g.cols.flat().filter((b) => !b.pick));
  const key = open.map((g) => g.map((b) => b.key).join('-')).join('|');
  if (key !== tabsKey || !nav.firstChild) {   // only names changed: keep the buttons, one may be under a click
    tabsKey = key;
    const btn = (text, click, b) => { const el = make('button', '', { type: 'button', textContent: text }); el.board = b; el.addEventListener('click', () => { if (!idea.moved) click(); }); return el; };
    const plus = btn('+', () => goTo(groups.length + 1));
    plus.setAttribute('aria-label', 'new board');
    nav.replaceChildren(btn('the box', () => goTo(0)), ...open.map((g) => { const el = make('span', 'g' + (g.length > 1 ? ' many' : '')); el.append(...g.map((b) => btn(idea.title(b), () => openTab(b), b))); return el; }), plus);
  }
  nav.querySelectorAll('.g button').forEach((el) => { el.textContent = idea.title(el.board); });
  [...nav.children].forEach((el, n) => {
    const here = n === cur && n <= groups.length;
    if (here && !el.classList.contains('on')) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    el.classList.toggle('on', here);
  });
  localStorage.setItem('po.wor:box-tabs', JSON.stringify(open.length ? groups.map((g) => without(g.cols, empty).map((c) => c.map((b) => b.key))).filter((c) => c.length) : []));
}
on.names = () => { if (idea.board && groups.length) drawTabs(); };
const jump = (n) => strip.scrollTo({ left: n * strip.clientWidth, behavior: 'instant' });
let gliding = 0;
function goTo(n) {   // a click on a tab: there in a quarter of a second (the browser's own smooth scroll takes four times that)
  const from = strip.scrollLeft, to = n * strip.clientWidth, t0 = performance.now(), me = ++gliding;
  if (calm.matches) { jump(n); arrive(); return; }
  strip.style.scrollSnapType = 'none';
  (function step(now) {
    if (me !== gliding) return;   // a swipe or another click took over
    const t = Math.min(1, Math.max(0, now - t0) / 260);
    strip.scrollLeft = from + (to - from) * (1 - (1 - t) ** 4);
    if (t < 1) requestAnimationFrame(step); else { strip.style.scrollSnapType = ''; arrive(); }
  })(t0);
}
for (const type of ['wheel', 'touchstart']) strip.addEventListener(type, () => { gliding++; strip.style.scrollSnapType = ''; }, { passive: true });
function tidy() {   // what you swiped away from: empty boards and unused sides go
  const here = groups[cur - 1];
  for (const g of groups) if (g !== here) g.cols = without(g.cols, empty);
  groups = groups.filter((g) => g.cols.length);
  cur = here ? groups.indexOf(here) + 1 : 0;
}
function activate(b, glide) {   // this one becomes the real board
  if (idea.board === b && b) return draw(glide);
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  if (idea.board) idea.keepBoard();
  idea.board = b;
  put(panel, REST);
  panel.style.display = b ? 'flex' : 'none';
  if (b) idea.readIn(b);
  draw(glide);
  if (!b) return;
  groups.find((g) => has(g, b)).last = b;
  idea.showBoard(b);
}
function openTab(b, from) {
  const n = groups.findIndex((g) => has(g, b));
  if (n >= 0) { groups[n].last = b; return cur === n + 1 ? activate(b) : goTo(n + 1); }
  groups.push({ cols: [[b]] });
  cur = groups.length;
  activate(b); jump(cur);
  if (from) { const p = home(panel); put(panel, { x: from.left - p.left, y: from.top - p.top, s: from.width / p.width, o: 0.4 }); go(panel, REST, { k: 480, c: 40 }); }
}
function dropTab(b) {   // closed: the others take its room
  idea.board = null;
  panel.style.display = 'none';
  put(panel, REST);
  const g = groups.find((o) => has(o, b));
  g.cols = without(g.cols, (o) => o === b);
  if (g.cols.flat().every((o) => o.pick)) groups = groups.filter((o) => o !== g);
  cur = Math.min(cur, groups.length);
  draw(true); jump(cur); arrive();
}
on.closed = (vel) => {
  const b = idea.board;
  if (!idea.isEmpty(b)) idea.toss(vel);
  dropTab(b);
  return true;
};
let stopTimer;
const later = () => { clearTimeout(stopTimer); stopTimer = setTimeout(arrive, 90); };
strip.addEventListener('scroll', later);
function arrive() {   // the swiping is done: this is the tab you're on
  const w = strip.clientWidth, n = Math.round(strip.scrollLeft / w);
  if (idea.drag || idea.tow || carry || Math.abs(strip.scrollLeft - n * w) > 2) return later();
  if (n > groups.length) {   // past the last one: that page becomes a new board, with a fresh page after it. (A page put in before it would make the browser follow the old one, for ever)
    groups.push({ cols: [[idea.newBoard()]], page: newPage });
    newPage.className = 'sheet'; newPage.textContent = '';
    newPage = make('section', 'sheet new-sheet', { textContent: 'new board' });
  }
  if (n !== cur && idea.board) idea.keepBoard();
  cur = n;
  tidy();
  const g = groups[cur - 1], all = g ? g.cols.flat().filter((b) => !b.pick) : [];
  activate(all.includes(idea.board) ? idea.board : all.includes(g?.last) ? g.last : all[0] || null);
  jump(cur);
  if (!cur) drawCards();
}
const writing = () => document.querySelector('.writing') || document.activeElement === $('board-name');
strip.addEventListener('pointerover', (e) => {   // the board under the mouse is the one you work on
  const el = e.target.closest('.still');
  if (el && !el.board.pick && e.pointerType === 'mouse' && !e.buttons && !idea.drag && !idea.tow && !carry && !writing()) activate(el.board);
});
strip.addEventListener('pointerdown', (e) => { const el = e.target.closest('.still'); if (el && !el.board.pick) activate(el.board); });

// ===== Snap: drag a tab, a picture or a board by its top to the left, right, top or bottom =====
function where(b, x, y, reach = 0.3) {   // what the screen would become. x, y inside the strip
  const W = strip.clientWidth, H = strip.clientHeight, g = groups[cur - 1], others = g ? without(g.cols, (o) => o === b || o.pick) : [];
  const side = (r) => Object.entries({ left: (x - r.left) / r.width, right: (r.left + r.width - x) / r.width, top: (y - r.top) / r.height, bottom: (r.top + r.height - y) / r.height }).sort((m, n) => m[1] - n[1])[0];
  let out;
  if (!others.length) {   // alone: it takes half, the other half asks what goes there
    const [to, far] = side({ left: 0, top: 0, width: W, height: H }), free = { pick: true };
    if (far > reach) return null;
    out = { left: [[b], [free]], right: [[free], [b]], top: [[b, free]], bottom: [[free, b]] }[to];
  } else {
    const off = (c) => Math.hypot(Math.max(c.left - x, 0, x - c.left - c.width), Math.max(c.top - y, 0, y - c.top - c.height));
    const c = cells(others).sort((m, n) => off(m) - off(n))[0], [to] = side(c);
    out = others.map((col) => [...col]);
    if (to === 'left' || to === 'right') out.splice(c.col + (to === 'right'), 0, [b]); else out[c.col].splice(c.row + (to === 'bottom'), 0, b);
  }
  const all = cells(out);
  return all.some((c) => c.width < 280 || c.height < 170) ? null : { cols: out, cell: all.find((c) => c.b === b) };
}
const shape = (cols) => JSON.stringify(cols.map((c) => c.map((b) => (b.pick ? 0 : b.key))));
function towZone(e, t) {   // you hold it by its top, so count from its middle
  const g = groups[cur - 1], c = cells(g.cols).find((o) => o.b === idea.board), dx = e.clientX - t.sx, dy = e.clientY - t.sy;
  const alone = g.cols.flat().filter((b) => !b.pick).length < 2, r = strip.getBoundingClientRect();
  const z = where(idea.board, alone ? strip.clientWidth / 2 + dx * 1.6 : e.clientX - r.left, (alone ? strip.clientHeight / 2 : c.top + c.height / 2) + dy * 1.6);
  return z && shape(z.cols) !== shape(g.cols) ? z : null;
}
const zone = make('div', '', { id: 'zone', hidden: true });
root.append(zone);
function showZone(z) { zone.hidden = !z; if (z) { const r = strip.getBoundingClientRect(); sit(zone, { ...z.cell, left: z.cell.left + r.left, top: z.cell.top + r.top }); } }
on.towed = (e, t) => {   // a side to snap to, or up to the box to put it away
  t.away = e.clientY < strip.getBoundingClientRect().top - 20;
  t.zone = !t.away && idea.gone() > 60 ? towZone(e, t) : null;
  showZone(t.zone);
  boxIcon?.classList.toggle('open', t.away);   // the idea box page has no header: nothing to open
  return true;
};
on.untowed = (t, vel, cancel) => {
  showZone(null);
  if (!cancel && t.away) idea.closeBoard(vel);
  else if (!cancel && t.zone) dropInto(idea.board, t.zone, vel);
  else go(panel, { x: 0, y: 0 }, { ...DROP, vel });
  return true;
};
function dropInto(b, z, vel) {   // vel: it was the board itself, let go at that speed
  const from = vel && panel.getBoundingClientRect();
  let g = groups[cur - 1];
  for (const o of groups) if (o !== g) o.cols = without(o.cols, (n) => n === b);
  if (g) g.cols = z.cols; else groups.push(g = { cols: z.cols });
  groups = groups.filter((o) => o.cols.length);
  cur = groups.indexOf(g) + 1;
  if (vel) draw(true, true); else activate(b, true);
  jump(cur);
  if (vel) { const p = home(panel); put(panel, { x: from.left - p.left, y: from.top - p.top }); go(panel, { x: 0, y: 0 }, { ...DROP, vel }); }
  else { put(panel, { s: 0.97, o: 0.5 }); go(panel, REST, SNAP); }
}
let carry = null;   // a tab or a picture under the hand
addEventListener('pointerdown', (e) => {
  const el = e.target.closest('#tabs .g button, #cards .card');
  if (e.button || !el || e.target.closest('.card-drop, .card-ask') || (el.matches('.card') && e.pointerType !== 'mouse')) return;   // a finger on the pictures scrolls them
  carry = { b: el.board, id: e.pointerId, sx: e.clientX, sy: e.clientY };
});
addEventListener('pointermove', (e) => {
  if (!carry || e.pointerId !== carry.id) return;
  if (!carry.chip) {
    if (Math.hypot(e.clientX - carry.sx, e.clientY - carry.sy) < 6) return;
    idea.moved = true;
    idea.noSelecting(true);
    carry.chip = make('div', 'chip', { textContent: idea.title(carry.b) });
    root.append(carry.chip);
  }
  put(carry.chip, { x: e.clientX - 24, y: e.clientY - 18 });
  const r = strip.getBoundingClientRect(), g = groups[cur - 1];
  const z = e.clientY > r.top && Math.hypot(e.clientX - carry.sx, e.clientY - carry.sy) > 40 ? where(carry.b, e.clientX - r.left, e.clientY - r.top, cur ? 0.3 : 0.16) : null;
  carry.zone = z && !(g && shape(z.cols) === shape(g.cols)) ? z : null;
  showZone(carry.zone);
});
function setDown(e, cancel) {
  if (!carry || e.pointerId !== carry.id) return;
  const c = carry;
  carry = null;
  if (!c.chip) return;
  idea.noSelecting(false);
  showZone(null);
  if (c.zone && !cancel) { c.chip.remove(); dropInto(c.b, c.zone); }
  else go(c.chip, { x: c.sx - 24, y: c.sy - 18, o: 0 }, { ...SNAP, done: () => c.chip.remove() });
}
addEventListener('pointerup', (e) => setDown(e));
addEventListener('pointercancel', (e) => setDown(e, true));

addEventListener('keydown', (e) => {   // esc: back to the pictures, then back to today
  if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
  if (document.activeElement?.matches('input, [contenteditable]')) return;
  const asking = document.querySelector('.card-ask');
  if (asking) asking.remove(); else if (cur) goTo(0); else location.href = 'notebook.html';
});
addEventListener('resize', () => { draw(); jump(cur); });

// ===== Something changed in another tab, on another device, or with ⌘Z =====
window.render = () => {
  if (busyHands() || carry) return;
  for (const b of openBoards()) if (b !== idea.board && load(b.key) !== b.base) idea.readIn(b);
  idea.refresh();
  tidy();
  draw();
  jump(cur);
  if (!cur) drawCards();
};
async function fromFile() {
  if (busyHands()) return;
  if (await readAutosave()) window.render();
  finishSaving();
}
addEventListener('focus', fromFile);
addEventListener('storage', (e) => { if (!e.key || e.key.startsWith('planner:')) window.render(); });   // not for the tabs another window has open
document.addEventListener('visibilitychange', () => { if (!document.hidden) fromFile(); });

// ===== Open the box: the tabs from last time, and the pictures pop up out of it =====
try {
  const keys = new Set(idea.allKeys());
  const tabs = JSON.parse(localStorage.getItem('po.wor:box-tabs')) || [];
  groups = tabs.map((cols) => ({ cols: cols.map((c) => c.filter((k) => keys.delete(k)).map((k) => idea.loadBoard(k))).filter((c) => c.length) })).filter((g) => g.cols.length);
} catch (e) {}
shut.textContent = '×';
shut.setAttribute('aria-label', 'close this board');
draw(); jump(0);
drawCards();
idea.lid(700);
const from = (boxIcon || $('tabs')).getBoundingClientRect();   // they pop up from the top left
if (!calm.matches) [...$('cards').querySelectorAll('.card')].slice(0, 12).forEach((c, n) => {
  const r = home(c);
  put(c, { x: from.left + 18 - r.left, y: from.top + 18 - r.top, s: 0.05, r: 30, o: 0 });
  c.style.transformOrigin = '0 0';
  setTimeout(() => go(c, REST, { k: 420, c: 33, done: () => { c.style.transform = c.style.transformOrigin = ''; } }), Math.min(n, 6) * 25);
});
// ideas.html#trip ([[trip]] on a day, js/links.js): the board called "trip", made when there isn't one yet
const asked = (() => { try { return decodeURIComponent(location.hash.slice(1)).trim(); } catch (e) { return ''; } })();
if (asked) {
  const key = idea.allKeys().find((k) => idea.title(idea.loadBoard(k)).trim().toLowerCase() === asked.toLowerCase());
  let b = key && boardOf(key);
  if (!b) { b = idea.newBoard(); save(b.key, writeBoard({ name: asked })); }   // a new one is saved at once, with its name (js/board.js)
  openTab(b);
  history.replaceState(null, '', location.pathname);
}
loadAutosave(fromFile);
})();
