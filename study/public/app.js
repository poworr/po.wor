// app.js: everything the study page does in the browser.
//
// The data comes from the server (server.js), which reads the JSON files in /data:
//   GET  /api/syntax          all languages and their items
//   POST /api/syntax/<lang>   save one item (new or edited)
//   POST /api/run             run code on the Mac, get the output back (and ok: false after an error)
//
// The Lessons and Test tabs live in practice.js, the Read pages in learn.js,
// and the practice terminal in terminal.js.

const $ = (id) => document.getElementById(id);   // a short way to find an element by id

let langs = [];            // [{ id, name, runs, items: [...] }, ...]
let current = null;        // the language you're learning (remembered in this browser)
let mode = 'lessons';      // which tab is open: lessons, syntax (Cards), learn (Read) or test
let scratchOpen = false;   // is the Scratch box open on the Cards tab?

// The language you picked last time. If storage is blocked (a private window), it just asks again.
try { current = localStorage.getItem('study-lang'); } catch (e) {}

// ===== Start: load the data, then draw the page =====
async function start() {
  const response = await fetch('/api/syntax');
  langs = await response.json();
  await Promise.all([lessonsReady, pagesReady]);   // in practice.js and learn.js
  if (!langs.some((l) => l.id === current)) current = null;   // a language that's gone: ask again
  render();
}

// Pick the language to learn, and remember it
function setLanguage(id) {
  current = id;
  try { localStorage.setItem('study-lang', id); } catch (e) {}
  $('search').value = '';
  render();
}

// ===== Draw everything =====
function render() {
  // No language yet: only the question "What are you learning?". The Progress tab shows the same list.
  $('welcome').hidden = !!current && mode !== 'progress';
  document.querySelector('.topbar').hidden = !current;
  if (!current) {
    $('read').hidden = $('syntax').hidden = $('lessons').hidden = $('test').hidden = $('panel').hidden = true;
    renderWelcome();
    return;
  }

  renderLanguagePick();
  $('read').hidden = mode !== 'learn';
  $('syntax').hidden = mode !== 'syntax';
  $('lessons').hidden = mode !== 'lessons';
  $('test').hidden = mode !== 'test';
  const lang = langs.find((l) => l.id === current);
  $('term-line').hidden = lang.runs !== 'terminal';   // you type commands in it only for Terminal, Homebrew, Git

  if (mode === 'learn') renderLearn();       // in learn.js
  if (mode === 'syntax') { renderCards(); updateScratch(); }
  if (mode === 'lessons') renderLessons();   // in practice.js
  if (mode === 'test') startTest();          // in practice.js
  if (mode === 'progress') renderWelcome();
}

// The Lessons / Cards / Read / Test buttons
function setMode(name) {
  mode = name;
  for (const b of document.querySelectorAll('#modes [data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === name);
  render();
}
for (const button of document.querySelectorAll('#modes [data-mode]')) {
  button.addEventListener('click', () => setMode(button.dataset.mode));
}

// How many lessons a language has (lessons is in practice.js)
const lessonCount = (id) => lessons.filter((l) => l.lang === id).length;

// The language menu at the top left
function renderLanguagePick() {
  $('lang-pick').innerHTML = '';
  for (const lang of langs) {
    const option = document.createElement('option');
    option.value = lang.id;
    option.textContent = lang.name;
    $('lang-pick').appendChild(option);
  }
  $('lang-pick').value = current;
}
$('lang-pick').addEventListener('change', () => setLanguage($('lang-pick').value));

// The first visit and the Progress tab: one row per language, with a bar for the lessons you've done
// (solved is in practice.js) and how many of its cards you ticked Mastered
function renderWelcome() {
  const progress = !!current;   // a language is picked: this is the Progress tab
  $('welcome-title').textContent = progress ? 'Your progress' : 'What are you learning?';
  $('welcome-note').textContent = progress ? 'The bar is the lessons you have done. ✓ = every lesson done. Click a language to go on with it.'
                                           : 'Pick one. You can switch any time at the top left.';
  $('welcome-langs').innerHTML = '';
  for (const lang of langs) {
    const total = lessonCount(lang.id);
    const done = lessons.filter((l) => l.lang === lang.id && solved.includes(l.id)).length;
    const mastered = lang.items.filter((i) => i.mastered).length;

    const button = document.createElement('button');
    button.className = 'btn';
    button.textContent = lang.name + (total && done === total ? ' ✓' : '');
    button.addEventListener('click', () => { setLanguage(lang.id); setMode('lessons'); });
    const track = document.createElement('span');
    track.className = 'progress-track';
    const fill = document.createElement('span');
    fill.className = 'progress-fill';
    fill.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
    track.appendChild(fill);
    const count = document.createElement('span');
    count.className = 'muted';
    count.textContent = (total ? done + ' of ' + total + ' lessons' : 'no lessons yet') + ' · ' + mastered + ' of ' + lang.items.length + ' cards mastered';
    const li = document.createElement('li');
    li.append(button, track, count);
    $('welcome-langs').appendChild(li);
  }
}

// Cards: the language you're learning, filtered by the search box and the menu next to it
function renderCards() {
  const search = $('search').value.trim().toLowerCase();
  const filter = $('filter').value;
  const lang = langs.find((l) => l.id === current);
  $('cards').innerHTML = '';

  const items = lang.items.filter((item) => {
    if (filter === 'mastered' && !item.mastered) return false;
    if (filter === 'learning' && item.mastered) return false;
    const text = (item.category + ' ' + item.syntax + ' ' + item.explain + ' ' + item.example + ' ' + (item.remember || '') + ' ' + (item.builtFrom || '') + ' ' + (item.what || '') + ' ' + (item.use || '')).toLowerCase();
    return text.includes(search);
  });
  for (const item of items) {
    $('cards').appendChild(makeCard(lang, item));
  }

  if (items.length === 0) {
    $('cards').innerHTML = '<p class="muted">Nothing found.</p>';
  }
}

// Make one card from the <template> in index.html
// Each piece of a card's syntax with what it means: [["n % 2 === 0", "is n even?"], ...]
function partsList(item) {
  const list = document.createElement('ul');
  list.className = 'parts';
  for (const [piece, meaning] of item.parts || []) {
    const li = document.createElement('li');
    const code = document.createElement('code');
    code.textContent = piece;
    li.append(code, ' = ' + meaning);
    list.append(li);
  }
  list.hidden = !list.children.length;
  return list;
}

function makeCard(lang, item) {
  const card = $('card-template').content.firstElementChild.cloneNode(true);
  const plain = Boolean(item.what);   // a card in plain words: what, result, parts, use (older cards: explain, example)
  card.querySelector('.category').textContent = item.category;
  card.querySelector('.what').textContent = item.what || '';
  card.querySelector('.what').hidden = !plain;
  card.querySelector('.syntax').textContent = item.syntax;
  card.querySelector('.result').textContent = item.result ? '→ ' + item.result : '';
  card.querySelector('.result').hidden = !item.result;
  card.querySelector('.parts').replaceWith(partsList(item));
  card.querySelector('.use').textContent = item.use ? 'Used for: ' + item.use : '';
  card.querySelector('.use').hidden = !item.use;
  card.querySelector('.explain').textContent = item.explain;
  card.querySelector('.explain').hidden = plain;
  card.querySelector('.example').textContent = item.example ? 'Used for: ' + item.example : '';
  card.querySelector('.example').hidden = plain || !item.example;
  card.querySelector('.remember').textContent = item.remember ? 'Remember: ' + item.remember : '';
  card.querySelector('.remember').hidden = !item.remember;
  card.querySelector('.built').textContent = item.builtFrom ? 'Built from: ' + item.builtFrom : '';
  card.querySelector('.built').hidden = plain || !item.builtFrom;
  card.querySelector('.mastered').checked = item.mastered;
  card.classList.toggle('done', item.mastered);

  // Copy the syntax to the clipboard
  card.querySelector('.copy').addEventListener('click', async (event) => {
    await navigator.clipboard.writeText(item.syntax);
    event.target.textContent = 'Copied';
    setTimeout(() => { event.target.textContent = 'Copy'; }, 1500);
  });

  // Mark as mastered (saved to the JSON file)
  card.querySelector('.mastered').addEventListener('change', async (event) => {
    item.mastered = event.target.checked;
    await save(lang.id, item);
    render();
  });

  // Put the syntax in Scratch (for Terminal, Homebrew and Git: the first line, in the terminal)
  card.querySelector('.try').addEventListener('click', () => {
    if (lang.runs === 'terminal') {
      showPanel(true);
      $('term-input').value = item.syntax.split('\n')[0];
      $('term-input').focus();
      return;
    }
    scratchOpen = true;
    render();
    $('code').value = item.syntax;
    $('scratch').scrollIntoView({ behavior: 'smooth' });
    $('code').focus();
  });

  card.querySelector('.try').hidden = lang.runs === 'none';   // nothing to try for shortcuts

  // Practise this: the first lesson that teaches this card (lessons list it under "learn")
  const lesson = lessons.find((l) => l.lang === lang.id && (l.learn || []).includes(item.id));
  card.querySelector('.practise').hidden = !lesson;
  card.querySelector('.practise').addEventListener('click', () => {
    resetLessonFilters();   // in practice.js: so no filter hides the lesson
    lessonId = lesson.id;
    setMode('lessons');
  });
  card.querySelector('.edit').addEventListener('click', () => openForm(lang.id, item));
  return card;
}

// Send one item to the server, which writes it into data/<lang>.json
async function save(langId, item) {
  const response = await fetch('/api/syntax/' + langId, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  });
  return response.json();
}

// ===== Search and filter: redraw on every keystroke =====
$('search').addEventListener('input', renderCards);
$('filter').addEventListener('change', renderCards);

// ===== Add / edit form =====
function openForm(langId, item) {
  const form = $('form');
  form.reset();
  $('form-lang').innerHTML = langs.map((l) => `<option value="${l.id}">${l.name}</option>`).join('');
  form.lang.value = langId;
  $('form-title').textContent = item ? 'Edit syntax' : 'Add syntax';
  if (item) {
    form.id.value = item.id;
    form.category.value = item.category;
    form.syntax.value = item.syntax;
    form.explain.value = item.explain;
    form.example.value = item.example;
    form.remember.value = item.remember || '';
    form.builtFrom.value = item.builtFrom || '';
  }
  $('form-dialog').showModal();
}

$('add').addEventListener('click', () => openForm(current, null));
$('toggle-scratch').addEventListener('click', () => { scratchOpen = !scratchOpen; render(); });
$('cancel').addEventListener('click', () => $('form-dialog').close());

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();                       // don't reload the page
  const form = $('form');
  const lang = langs.find((l) => l.id === form.lang.value);
  const old = lang.items.find((i) => i.id === form.id.value);

  const saved = await save(lang.id, {
    id: form.id.value,                          // empty for a new item; the server makes one
    category: form.category.value,
    syntax: form.syntax.value,
    explain: form.explain.value,
    example: form.example.value,
    remember: form.remember.value,
    builtFrom: form.builtFrom.value,
    mastered: old ? old.mastered : false
  });

  // Update our copy of the data, then redraw
  if (old) Object.assign(old, saved);
  else lang.items.push(saved);
  $('form-dialog').close();
  if (lang.id === current) render();
  else setLanguage(lang.id);   // added to another language: go there to see it
});

// ===== Scratch: try code on an empty page =====

// For browser JavaScript: send console.log and errors from the frame back to this page
const CATCH_CONSOLE = `<script>
  function send(text) { parent.postMessage(text, "*"); }
  console.log = (...values) => send(values.map((v) => typeof v === "object" ? JSON.stringify(v) : String(v)).join(" "));
  window.onerror = (message) => send("Error: " + message);
<\/script>`;

// The frame is its own page and can't see our CSS, so it gets the app's colours here
// (the same as --side and --text in styles.css). Your own CSS comes later, so it still wins.
const FRAME_STYLE = `<style>
  :root { color-scheme: light dark; }
  body { margin: 12px; font: 13px/1.6 Menlo, Monaco, monospace; color: #1F1F1F; background: #F8F8F8; }
  a { color: inherit; }
  @media (prefers-color-scheme: dark) { body { color: #CCCCCC; background: #252526; } }
</style>`;

// Put the frame style in front of a page, after its <!DOCTYPE html> if it has one
function framePage(html) {
  return html.replace(/^\s*(<!doctype[^>]*>)?/i, (doctype) => doctype + FRAME_STYLE);
}
$('preview').srcdoc = framePage('');   // before the first Run: empty, not white

// Some HTML for CSS to style
const CSS_SAMPLE = `<h1>Heading</h1>
<p>A paragraph with a <a href="#">link</a>.</p>
<div class="box parent">A box <span class="badge">3</span></div>
<button class="button">Button</button>
<div class="row grid"><div>1</div><div>2</div><div>3</div></div>`;

async function runCode() {
  const code = $('code').value;
  const preview = $('preview');

  // HTML, CSS and browser JavaScript run in the sealed-off frame
  if (current === 'html') {
    preview.srcdoc = framePage(code);
  } else if (current === 'css') {
    preview.srcdoc = framePage(CSS_SAMPLE) + '<style>' + code + '</style>';
  } else if (current === 'javascript') {
    showPanel(true);
    print('% (runs in the page)', 'cmd');   // print is in terminal.js
    preview.srcdoc = framePage('<body>') + CATCH_CONSOLE + '<script>' + code + '<\/script>';   // <body> first, so document.body exists
  } else {
    await runInTerminal(current, code, $('code'));   // Python, Node.js, C, C++, Swift: on the Mac
  }
}

// Printed lines coming back from the frame go to the terminal
window.addEventListener('message', (event) => {
  if (event.source !== $('preview').contentWindow) return;
  print(event.data, event.data.startsWith('Error: ') ? 'error' : '');
});

// The Scratch box fits the language; Terminal, Homebrew and Git use the terminal instead
function updateScratch() {
  const lang = langs.find((l) => l.id === current);
  const canRun = lang.runs === 'browser' || lang.runs === 'server';
  $('toggle-scratch').hidden = !canRun;
  $('toggle-scratch').setAttribute('aria-pressed', scratchOpen);
  $('scratch').hidden = !canRun || !scratchOpen;
  setEditorLanguage($('code'), lang.id);   // in editor.js
  $('preview').hidden = lang.id !== 'html' && lang.id !== 'css';
  $('run-note').textContent = lang.runs === 'browser' ? 'Runs in the page.' : 'Runs on your Mac. What it prints shows in the terminal below.';
}

$('run').addEventListener('click', runCode);

// ===== Running on the Mac, into the terminal =====

// Send code to server.js: { output, ok }. ok is false when it stopped with an error.
async function runOnServer(langId, code) {
  const response = await fetch('/api/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang: langId === 'javascript' ? 'node' : langId, code: code })   // JavaScript lessons print with console.log, so Node.js runs them
  });
  return response.json();
}

// What the terminal shows as the command, like you'd type it in VS Code
const RUN_COMMAND = {
  python: 'python3 main.py', node: 'node main.js', javascript: 'node main.js', hardware: 'node main.js',
  c: 'gcc main.c -o main && ./main', cpp: 'g++ main.cpp -o main && ./main', swift: 'swiftc main.swift -o main && ./main'
};

// Run code, show it in the terminal, and mark the line with the error in box (a code box).
// Gives back { output, ok, error }. error is { line, message } or null.
async function runInTerminal(langId, code, box) {
  showPanel(true);
  print('% ' + RUN_COMMAND[langId], 'cmd');
  const wait = print(langId === 'swift' ? 'Running… (Swift builds first: a few seconds)' : 'Running…', 'muted');
  const { output, ok } = await runOnServer(langId, code);
  wait.remove();
  print(output.trimEnd());
  const error = ok ? null : findError(langId, output);
  if (error) print('✗ ' + (error.line ? 'line ' + error.line + ': ' : '') + error.message, 'error');
  if (box) markError(box, error);   // in editor.js
  return { output, ok, error };
}

// Find the line and the message in an error, for each language's way of saying it
function findError(langId, text) {
  const lines = text.split('\n').map((line) => line.trim());
  // C, C++ and Swift: main.c:5:3: error: what went wrong
  const compiled = text.match(/main\.(?:c|cpp|swift):(\d+):\d+: error: (.*)/);
  if (compiled) return { line: Number(compiled[1]), message: compiled[2] };
  // Python: File "main.py", line 2 (the last one is where it stopped), then NameError: ...
  // Node.js: main.js:2 then SyntaxError: ...
  const places = [...text.matchAll(/main\.py", line (\d+)|main\.js:(\d+)/g)];
  const place = places[places.length - 1];
  const message = lines.filter((line) => /^[A-Z]\w*(Error|Exception|Interrupt)\b/.test(line)).pop();
  if (place || message) return { line: place ? Number(place[1] || place[2]) : null, message: message || 'it stopped with an error' };
  if (text.includes('(stopped: it ran longer')) return { line: null, message: 'it took too long. A loop that never ends?' };
  return { line: null, message: 'it stopped with an error' };
}

// ===== The terminal panel: ⌘J shows or hides it, like VS Code =====
function showPanel(open) {
  $('panel').hidden = !open;
}
$('panel-close').addEventListener('click', () => showPanel(false));
$('term-clear').addEventListener('click', () => { $('term-output').textContent = ''; });
// Capture: before the code editor sees the key, so ⌘J works while you type in it too
window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'j' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    event.stopPropagation();
    showPanel($('panel').hidden);
    if (!$('panel').hidden && !$('term-line').hidden) $('term-input').focus();
  }
  // ⌘K (or Ctrl+L) clears the terminal, like Mac Terminal
  const key = event.key.toLowerCase();
  if (!$('panel').hidden && ((key === 'k' && event.metaKey) || (key === 'l' && event.ctrlKey)) && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    event.stopPropagation();
    $('term-output').textContent = '';
  }
}, true);

// Keys for any code box: ⌘↵ (or Ctrl+Enter) runs, Tab types two spaces instead of leaving the box
function codeKeys(box, run) {
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      run();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const at = box.selectionStart;
      box.value = box.value.slice(0, at) + '  ' + box.value.slice(box.selectionEnd);
      box.selectionStart = box.selectionEnd = at + 2;
    }
  });
}
codeKeys($('code'), runCode);

start();
