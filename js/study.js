// study.js: the study page (study.html).
//   #programming/javascript     Focus: one step at a time. First how the language works, then every card, topic by topic
//   #dictionary/css/css-12      Dictionary: the words on the left, the one you picked on the right
//   #dictionary/all             every language at once, "What do you want to make?" and "Same job, every language"
//   #flashcards                 review the cards from your notes (every /cards, /term and /vocab line of every note)
//   #japanese                   a writing question (js/japanese.js); 答えを書く opens a box for your answer under it
//   #courses                    a free course in small steps (js/course.js)
// Where you are in Focus is saved under 'study-place' (this browser only). How well you know each card is saved
// under 'cards', your japanese answers under 'japanese-answers'. Those two have a time (js/backup.js stamp),
// so autosave, the sync file and auto sync carry them to your other devices.

(() => {

const $ = (id) => document.getElementById(id);
const div = (className, ...children) => {
  const el = document.createElement('div');
  el.className = className;
  el.append(...children);
  return el;
};

// ===== The cards in your notes =====
// The block names (js/blocks.js): a line that is just /cards (or /cards 40 120 320 200) starts a block.
const NAMES = BLOCKS.map((b) => b.name);
function labelOf(line) {
  const m = line.match(/^\/([a-z]+)(?:\s+\d+){0,4}\s*$/);
  return m && NAMES.includes(m[1]) ? m[1] : null;
}
function blockAt(lines, i) {
  for (let j = i; j >= 0; j--) {
    const name = labelOf(lines[j]);
    if (name) return { name, start: j };
  }
  return { name: 'plain', start: -1 };
}
const keyValue = (line) => line.match(/^\s*([^\s:•×○⊗–=#>][^:]{0,40}):\s+(.+)$/);   // key: value (not http://)
const noteIds = () => Object.keys(localStorage).filter((n) => n.startsWith('planner:note:')).map((n) => n.slice('planner:note:'.length));
const textOf = (id) => localStorage.getItem('planner:note:' + id) || '';

// ===== Which part is on screen =====
let reviewing = null;   // the cards being reviewed: { queue, showing }
const VIEWS = { focus: 'focus-view', dictionary: 'dict-view', flashcards: 'note-card', japanese: 'japanese-view', courses: 'courses-view' };
function showPart(part) {
  if (part !== 'flashcards') reviewing = null;
  for (const name in VIEWS) $(VIEWS[name]).hidden = name !== part;
  for (const button of document.querySelectorAll('[data-part]')) {
    if (button.dataset.part === part) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  }
  $(part === 'dictionary' ? 'dict-side' : 'focus-view').prepend($('st-picks'));
  $('st-topic').hidden = part !== 'focus';
  document.body.classList.toggle('st-fixed', part === 'dictionary');   // the dictionary fits the window; only its two sides scroll
}
for (const button of document.querySelectorAll('[data-part]')) {
  button.addEventListener('click', () => { open(button.dataset.part); scrollTo(0, 0); });
}
// a new part or language is a step in the browser's history, so the back button returns to the one before
const go = (hash) => { if (location.hash !== hash) history.pushState(null, '', hash); };
function open(part, lang, id) {
  if (part === 'flashcards') return startReview();
  if (part === 'japanese') { showPart('japanese'); go('#japanese'); drawAnswer(); return; }
  if (part === 'courses') { showPart('courses'); go('#courses'); window.drawCourse(); return; }   // js/course.js
  if (part === 'dictionary') return openDictionary(lang || place.lang, id);
  openFocus(lang || place.lang);
}

// ===== Cards =====
// Every 'front :: back' (cards), 'word: meaning' (term) and 'word | reading | meaning' (vocab) line of every note.
// Each card waits a few days after you know it: again (today, once more), hard, good, easy (longer and longer).

function today() {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}
function loadCards() {
  try { return JSON.parse(localStorage.getItem('cards')) || {}; } catch (e) { return {}; }
}

function allCards() {
  const cards = [];
  for (const id of noteIds()) {
    const lines = textOf(id).split('\n');
    lines.forEach((line, i) => {
      const { name } = blockAt(lines, i);
      let m;
      if (name === 'cards' && (m = line.match(/^\s*(.+?)\s+::\s+(.*)$/))) cards.push({ front: m[1], back: m[2] });
      if (name === 'term' && (m = keyValue(line))) cards.push({ front: m[1], back: m[2] });
      if (name === 'vocab' && line.includes(' | ')) {
        const [front, ...rest] = line.split(' | ').map((c) => c.trim());
        cards.push({ front, back: rest.join('  ·  ') });
      }
    });
  }
  return cards;
}
function dueCards() {
  const saved = loadCards();
  return allCards().filter((c) => !saved[c.front] || saved[c.front].due <= today());
}

function startReview() {
  reviewing = { queue: dueCards(), showing: false };
  showPart('flashcards');
  go('#flashcards');
  drawCard();
}
// esc: stop, and show how many are due with a button to start again
function stopReview() {
  reviewing = null;
  const due = dueCards().length;
  $('note-card').replaceChildren(div('st-entry', cell('h1', '', 'Stopped'), cell('p', '', due ? due + ' to review' : 'Nothing to review right now')),
    div('st-nav', action('Review', startReview, true)));
}

function drawCard() {
  const card = reviewing.queue[0];
  const box = $('note-card');
  if (!card) {
    box.replaceChildren(div('st-entry', cell('h1', '', 'Nothing to review right now'),
      cell('p', '', 'Add a card in the notebook: in any note, write a /cards, /term or /vocab block.')));
    return;
  }
  const entry = div('st-entry', cell('h1', '', card.front));
  if (reviewing.showing) entry.append(cell('p', '', card.back));
  box.replaceChildren(div('st-count', cell('span', 'st-small', reviewing.queue.length + ' left')), entry,
    reviewing.showing
      ? div('st-nav st-four', ...['Again', 'Hard', 'Good', 'Easy'].map((name, i) => action(name, () => rate(card, i + 1), i === 2)))
      : div('st-nav', action('Stop', stopReview), action('Show the answer', showAnswer, true)));
}
function showAnswer() { reviewing.showing = true; drawCard(); }
function action(text, onClick, main) {
  const button = cell('button', 'btn' + (main ? ' st-main' : ''), text);
  button.addEventListener('click', onClick);
  return button;
}

function reviewKeys(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const card = reviewing.queue[0];
  if (event.key === 'Escape') stopReview();
  else if (event.key === ' ' && card && !reviewing.showing) showAnswer();
  else if (/^[1-4]$/.test(event.key) && card && reviewing.showing) rate(card, Number(event.key));
  else return;
  event.preventDefault();
  event.stopPropagation();
}

function rate(card, how) {
  const saved = loadCards();
  const gap = saved[card.front]?.gap || 0;
  const next = [0, Math.max(1, Math.round(gap * 1.2)), gap ? Math.round(gap * 2.5) : 1, gap ? Math.round(gap * 4) : 4][how - 1];
  const due = new Date();
  due.setDate(due.getDate() + next);
  saved[card.front] = { gap: next, due: due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0') };
  localStorage.setItem('cards', JSON.stringify(saved));
  stamp('cards');   // when it changed, so the newest wins when syncing (js/backup.js)
  autosave();
  reviewing.queue.shift();
  if (how === 1) reviewing.queue.push(card);   // again: once more at the end
  reviewing.showing = false;
  drawCard();
}

// ===== The lessons and words (study/data/*.json) =====

const STUDY = [
  ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['node', 'Node.js'], ['python', 'Python'],
  ['c', 'C'], ['cpp', 'C++'], ['swift', 'Swift'], ['terminal', 'Mac Terminal'], ['homebrew', 'Homebrew'],
  ['git', 'Git'], ['hardware', 'Hardware'], ['arduino', 'Arduino'], ['shortcuts', 'Shortcuts']
];
const START = ['programming', 'web', 'map', 'clean'];   // learn.json pages about programming itself
const nameOf = (lang) => (STUDY.find(([id]) => id === lang) || [])[1];
const known = (lang) => (nameOf(lang) ? lang : 'all');   // 'all': start here (Focus), every language (Dictionary)

const loaded = {};   // a file of study/data, once loaded
const getData = (name) => loaded[name] || (loaded[name] = fetch('study/data/' + name + '.json')
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch((e) => { delete loaded[name]; throw e; }));   // failed: try again next time
const cell = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text || '' });

// Load, then draw, unless you went somewhere else meanwhile
let asked = 0;
async function load(box, names, draw) {
  const mine = ++asked;
  let data;
  try { data = await Promise.all(names.map(getData)); }
  catch (e) {
    if (mine === asked) box.replaceChildren(cell('h1', '', 'This didn’t load'), cell('p', '', 'Check your connection, then reload the page.'));
    return;
  }
  if (mine === asked) draw(...data);
}

function fillLanguages(allName, lang) {
  $('st-lang').replaceChildren(new Option(allName, 'all'), ...STUDY.map(([id, name]) => new Option(name, id)));
  $('st-lang').value = lang;
}
$('st-lang').addEventListener('change', (event) => {
  open($('dict-view').hidden ? 'focus' : 'dictionary', event.target.value);
});

// The word: "filter: keep only some items" → filter. No name: its first pieces of syntax.
function headword(c) {
  if (c.what && c.what.includes(': ')) return c.what.slice(0, c.what.indexOf(': '));
  return c.parts && c.parts.length ? c.parts.slice(0, 3).map(([piece]) => piece).join('  ·  ') : c.syntax.split('\n')[0];
}
const meaning = (c) => (c.what && c.what.includes(': ') ? c.what.slice(c.what.indexOf(': ') + 2) : c.what || c.explain || '');

// Two columns: a piece or a label, and what it means
function pairs(list, className) {
  const el = cell('dl', 'st-pairs ' + (className || ''));
  for (const [name, text] of list) if (text) el.append(cell('dt', '', name), cell('dd', '', text));
  return el.children.length ? [el] : [];
}
const firstLook = (c) => [cell('h1', '', headword(c)), cell('p', '', meaning(c)), cell('pre', '', c.syntax), ...pairs([['You get', c.result]], 'st-facts')];
const explained = (c) => [...(c.explain && c.explain !== meaning(c) ? [cell('p', '', c.explain)] : []), ...pairs(c.parts || []), ...pairs([['Best for', c.use], ['Real project', c.example], ['Remember', c.remember]], 'st-facts')];

// ===== The same job in other languages, or done another way (study/data/same.json; check: node js/same.test.js) =====
// Under a card: the jobs it does. firstOpen: show the first one straight away.
function sameJobs(id, firstOpen) {
  const box = div('st-same');
  box.hidden = true;
  getData('same').then((jobs) => {
    const its = jobs.filter((j) => Object.values(j.cards).flat().includes(id));
    if (!its.length) return;
    box.append(cell('h2', '', 'Same job, other ways'), div('st-goals', ...its.map((j, i) => jobRow(j, id, firstOpen && !i))));
    box.hidden = false;
  }).catch(() => {});   // the card itself is there; this is an extra
  return box;
}
// One job: opens to how they differ, then the code of each card that does it (but not the card you're on)
function jobRow(job, id, open) {
  const row = cell('details', '');
  row.append(cell('summary', '', job.job));
  row.addEventListener('toggle', async () => {
    if (!row.open || row.children.length > 1) return;
    const body = div('st-ways', cell('p', '', job.tip));
    row.append(body);
    const langs = Object.keys(job.cards);
    let decks;
    try { decks = await Promise.all(langs.map(getData)); }
    catch (e) { body.remove(); row.open = false; return; }   // click again to try again
    const shown = new Set();   // a few words are in the list twice: once is enough here
    langs.forEach((lang, i) => {
      const its = job.cards[lang].map((one) => decks[i].find((c) => c.id === one)).filter(Boolean);
      const current = its.find((c) => c.id === id);
      if (current) shown.add(lang + headword(current));
      for (const c of its) {
        if (shown.has(lang + headword(c))) continue;
        shown.add(lang + headword(c));
        const name = cell('button', 'st-way', nameOf(lang) + ': ' + headword(c));
        name.addEventListener('click', () => { go('#dictionary/' + lang + '/' + c.id); openDictionary(lang, c.id); });
        body.append(div('st-code', name, cell('pre', '', c.syntax)));
      }
    });
  });
  row.open = open;
  return row;
}

// ===== Focus: one step at a time =====
// The topics of a language: how it works (a lesson: each heading is a step), then its cards by topic.
// Where you are: { lang, at: { css: { topic: 'Flexbox', i: 3 } } }
let place = { lang: 'all', at: {} };
try { place = { ...place, ...JSON.parse(localStorage.getItem('study-place')) }; } catch (e) {}
let topics = [];   // [{ name, steps }]

function topicsOf(lang, pages, cards) {
  const lessons = pages.filter((p) => (lang === 'all' ? START.includes(p.id) : p.id === lang || (lang === 'hardware' && p.id.startsWith('hw-'))));
  const list = lessons.map((p) => ({ name: p.id === lang ? 'How it works' : p.title, steps: p.sections }));
  for (const name of new Set(cards.map((c) => c.category || 'Other'))) list.push({ name, steps: cards.filter((c) => (c.category || 'Other') === name) });
  return list;
}

function openFocus(asked) {
  const lang = known(asked);
  showPart('focus');
  go('#programming/' + lang);
  fillLanguages('Start here', lang);
  load($('focus-card'), lang === 'all' ? ['learn'] : ['learn', lang], (pages, cards = []) => {
    topics = topicsOf(lang, pages, cards);
    place.lang = lang;
    if (START.includes(asked)) place.at.all = { topic: pages.find((p) => p.id === asked)?.title, i: 0 };   // an old address: #programming/clean
    $('st-topic').replaceChildren(...topics.map((t) => new Option(t.name, t.name)));
    drawStep(0);
  });
}

function here() {   // the topic and step you're on; the first when the saved one is gone
  const at = place.at[place.lang] || {};
  const t = Math.max(0, topics.findIndex((x) => x.name === at.topic));
  return { t, i: Math.min(at.i || 0, topics[t].steps.length - 1) };
}
function drawStep(from) {   // from: 1 the next one comes in from the right, -1 from the left, 0 no movement
  const { t, i } = here();
  const { name, steps } = topics[t];
  const step = steps[i];
  place.at[place.lang] = { topic: name, i };
  try { localStorage.setItem('study-place', JSON.stringify(place)); } catch (e) {}
  $('st-topic').value = name;
  $('focus-bar').max = steps.length;
  $('focus-bar').value = i + 1;
  $('focus-count').textContent = (i + 1) + ' of ' + steps.length;
  $('focus-back').disabled = !t && !i;
  $('focus-next').textContent = i + 1 < steps.length ? 'Next' : t + 1 < topics.length ? 'Next topic' : 'Start again';

  const card = $('focus-card');
  if (step.h) card.replaceChildren(...lessonStep(step));
  else {
    const more = action('Explain it', () => more.replaceWith(...explained(step), sameJobs(step.id)));
    card.replaceChildren(...firstLook(step), ...(explained(step).length ? [more] : []));
  }
  card.getAnimations().forEach((a) => a.cancel());
  if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.animate([{ opacity: 0, transform: `translateX(${from * 16}px)` }, {}], { duration: 220, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
}
function move(by, quiet) {
  let { t, i } = here();
  i += by;
  if (i < 0) { if (!t) return; t--; i = topics[t].steps.length - 1; }
  if (i >= topics[t].steps.length) { t = (t + 1) % topics.length; i = 0; }
  place.at[place.lang] = { topic: topics[t].name, i };
  drawStep(quiet ? 0 : by);
  scrollTo(0, 0);
}
$('focus-back').addEventListener('click', () => move(-1));
$('focus-next').addEventListener('click', () => move(1));
$('st-topic').addEventListener('change', (event) => {
  place.at[place.lang] = { topic: event.target.value, i: 0 };
  drawStep(0);
});

// One heading of a lesson: its text, code, and messy against clean
function lessonStep(s) {
  const el = [cell('h1', '', s.h), ...(s.p || []).map((p) => cell('p', '', p))];
  if (s.code) el.push(cell('pre', '', s.code));
  if (s.bad) el.push(div('st-code', cell('span', 'st-small', 'Messy'), cell('pre', '', s.bad)));
  if (s.good) el.push(div('st-code', cell('span', 'st-small', 'Clean'), cell('pre', '', s.good)));
  if (s.why) el.push(cell('p', '', s.why));
  if (s.img) el.push(Object.assign(document.createElement('img'), { src: 'study/public/' + s.img, alt: s.alt || '' }));
  return el;
}

// ===== Dictionary: the words on the left, one page on the right =====
let dict = { lang: '', words: [], about: null, az: false };   // words: [{ c, lang }]
const narrow = matchMedia('(max-width: 800px)');   // the same width as css/style.css: the list, then the page
let listTop = 0;   // narrow: how far down the list you were

function openDictionary(asked, id) {
  const lang = known(asked);
  showPart('dictionary');
  const address = '#dictionary/' + lang;
  if (id === undefined) go(address);
  fillLanguages('Every language', lang);
  if (dict.lang === lang) { showWord(id); return; }
  dict.lang = '';   // until it has loaded
  $('dict-list').replaceChildren();
  $('dict-find').value = '';
  $('dict-find').placeholder = lang === 'all' ? 'Find in every language' : 'Find in ' + nameOf(lang);
  const langs = lang === 'all' ? STUDY.map(([l]) => l) : [lang];
  load($('dict-entry'), ['guide', 'langs', 'same', ...langs], (goals, abouts, jobs, ...decks) => {
    dict = { ...dict, lang, words: decks.flatMap((deck, i) => deck.map((c) => ({ c, lang: langs[i] }))),
      about: lang === 'all' ? (page) => (page === 'jobs' ? jobsPage(jobs) : goalsPage(goals)) : () => aboutPage(lang, abouts.find((l) => l.id === lang) || {}) };
    drawList();
    showWord(id);
  });
}

function drawList() {
  const words = $('dict-find').value.trim().toLowerCase();
  const list = dict.words.filter(({ c }) => !words || [c.what, c.syntax, c.explain, c.use, c.example, c.category].join(' ').toLowerCase().includes(words));
  const groupOf = ({ c, lang }) => (dict.lang === 'all' ? nameOf(lang) : c.category || 'Other');
  const names = {};   // a word that's there twice also shows a piece of its code
  for (const { c } of list) names[headword(c)] = (names[headword(c)] || 0) + 1;
  const row = ({ c }) => {
    const name = headword(c);
    const button = cell('button', 'st-word', name);
    if (names[name] > 1 && c.parts?.[0]) button.append(cell('span', 'st-small', '  ' + c.parts[0][0]));
    button.title = button.textContent;
    button.dataset.id = c.id;
    return button;
  };
  const rows = [];
  if (!words) {
    const first = cell('button', 'st-word', dict.lang === 'all' ? 'What do you want to make?' : 'About ' + nameOf(dict.lang));
    first.dataset.id = '';
    rows.push(first);
    if (dict.lang === 'all') {
      const jobs = cell('button', 'st-word', 'Same job, every language');
      jobs.dataset.id = 'jobs';
      rows.push(jobs);
    }
  }
  if (dict.az) {
    const key = (w) => headword(w.c).toLowerCase();
    rows.push(...list.slice().sort((a, b) => key(a).localeCompare(key(b))).map(row));
  } else {
    const groups = new Map();   // by name: a topic whose cards are apart in the file still gets one heading
    for (const w of list) groups.set(groupOf(w), [...(groups.get(groupOf(w)) || []), w]);
    for (const [name, its] of groups) rows.push(cell('h2', '', name), ...its.map(row));
  }
  if (!rows.length) rows.push(cell('p', 'st-none', 'Nothing found. Try a shorter word.'));
  $('dict-list').replaceChildren(...rows);
  $('dict-list').scrollTop = 0;
  $('dict-topics').setAttribute('aria-pressed', !dict.az);
  $('dict-az').setAttribute('aria-pressed', dict.az);
  markWord();
}
const shownId = () => location.hash.split('/')[2] || '';
function markWord() {
  for (const b of $('dict-list').querySelectorAll('.st-word')) {
    if (b.dataset.id === shownId()) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
}

// id: a card's id; '' the first page; nothing (an address with no word): the first page, or on a phone the list
function showWord(id) {
  const word = id && dict.words.find(({ c }) => c.id === id);
  const reading = id !== undefined;
  $('dict-view').classList.toggle('reading', reading);
  $('dict-entry').replaceChildren(...(word ? [...firstLook(word.c), ...explained(word.c), sameJobs(word.c.id, true)] : dict.about(id)));
  $('dict-page').scrollTop = 0;
  markWord();
  const row = $('dict-list').querySelector('[aria-current]');
  if (narrow.matches) scrollTo(0, reading ? 0 : listTop);
  else if (row) row.scrollIntoView({ block: 'nearest' });
}
function pickWord(id) {
  const address = '#dictionary/' + dict.lang + '/' + id;
  if (narrow.matches) { listTop = scrollY; go(address); }   // the phone's back button returns to the list
  else history.replaceState(null, '', address);
  showWord(id);
}
$('dict-list').addEventListener('click', (event) => {
  const row = event.target.closest('.st-word');
  if (row) pickWord(row.dataset.id);
});
$('dict-view').addEventListener('keydown', (event) => {   // ↑ ↓ through the words
  if (!['ArrowUp', 'ArrowDown'].includes(event.key) || !event.target.closest('.st-side')) return;
  const rows = [...$('dict-list').querySelectorAll('.st-word')];
  const at = rows.indexOf(document.activeElement);
  const row = at < 0 ? rows[0] : rows[at + (event.key === 'ArrowDown' ? 1 : -1)];
  event.preventDefault();
  if (!row) return;
  row.focus();
  if (!narrow.matches) pickWord(row.dataset.id);
});
$('dict-back').addEventListener('click', () => { go('#dictionary/' + dict.lang); showWord(); });
$('dict-find').addEventListener('input', drawList);
$('dict-topics').addEventListener('click', () => { dict.az = false; drawList(); });
$('dict-az').addEventListener('click', () => { dict.az = true; drawList(); });

// The first page of a language: what it's for, and a way into Focus
function aboutPage(lang, about) {
  const bare = (label, text) => (text || '').replace(new RegExp('^' + label + '\\s*', 'i'), '');
  return [cell('h1', '', nameOf(lang)),
    ...pairs([['Best for', bare('best for', about.best)], ['Pick it when', bare('pick it when', about.pick)], ['Not for', bare('not for', about.not)]], 'st-facts'),
    action('Study it step by step', () => { open('focus', lang); scrollTo(0, 0); }, true)];
}
// Every job, by group: open one to see it in each language
function jobsPage(jobs) {
  return [cell('h1', '', 'Same job, every language'), ...[...new Set(jobs.map((j) => j.group))].flatMap((name) =>
    [cell('h2', '', name), div('st-goals', ...jobs.filter((j) => j.group === name).map((j) => jobRow(j)))])];
}
// The first page of every language: a goal, then which language and why
function goalsPage(goals) {
  return [cell('h1', '', 'What do you want to make?'), div('st-goals', ...goals.map((g) => {
    const goal = cell('details', '');
    goal.append(cell('summary', '', g.goal), ...pairs([['Why', g.why], ['Best for', g.best]], 'st-facts'),
      div('st-langs', ...g.langs.map((id) => action(nameOf(id) || id, () => open('dictionary', id)))));
    return goal;
  }))];
}

// ===== Japanese practice: your answer, right under the question =====
// One answer per question, saved as you type: { "<question>": "your answer" }
function answers() {
  try { return JSON.parse(localStorage.getItem('japanese-answers')) || {}; } catch (e) { return {}; }
}
function drawAnswer() {
  const s = window.japaneseNow();
  const mine = s ? answers()[s.question_ja] || '' : '';
  $('jp-mine').value = mine;
  $('jp-mine').hidden = !mine;   // an answer you wrote shows; otherwise 答えを書く opens the box
}
$('jp-answer').addEventListener('click', () => {
  $('jp-mine').hidden = false;
  $('jp-mine').focus();
});
$('jp-next').addEventListener('click', () => setTimeout(drawAnswer));   // after js/japanese.js shows the next question
$('jp-mine').addEventListener('input', () => {
  const s = window.japaneseNow();
  if (!s) return;
  const all = answers();
  if ($('jp-mine').value.trim()) all[s.question_ja] = $('jp-mine').value;
  else delete all[s.question_ja];
  localStorage.setItem('japanese-answers', JSON.stringify(all));
  stamp('japanese-answers');   // the newest wins when syncing (js/backup.js)
  autosave();
});

// ===== Keys =====
document.addEventListener('keydown', (event) => {
  if (reviewing) { reviewKeys(event); return; }
  if ($('focus-view').hidden || !topics.length || event.metaKey || event.ctrlKey || event.altKey || event.target.matches('select')) return;
  if (event.key === 'ArrowRight') move(1, true);   // ← → step, with no movement: you may press them many times
  else if (event.key === 'ArrowLeft') move(-1, true);
  else return;
  event.preventDefault();
});

// ===== Start: the part the address names (Focus when it names none) =====
// autosave in Chrome and the Mac app works on this page too, and reads the file first (js/backup.js),
// so what another device wrote comes in before you study
loadAutosave(() => readAutosave());
addEventListener('focus', () => readAutosave());
function route() {
  const [part, lang, id] = location.hash.slice(1).split('/');
  open(VIEWS[part] ? part : 'focus', lang, id);
}
route();
addEventListener('popstate', route);   // back, forward, or a link to another part of this page (only the # changes)

})();
