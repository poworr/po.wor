// learn.js: the Read tab. Plain-language pages about what each language is for,
// how they connect, and what clean code looks like.
//
// The pages come from data/learn.json. One page looks like this:
//   { "id": "python", "group": "Languages", "title": "Python: readable and everywhere",
//     "sections": [ { "h": "Its job", "p": ["..."], "img": "images/x.png", "alt": "what it shows",
//                     "code": "...", "bad": "...", "good": "...", "why": "..." } ],
//     "check": [ { "q": "a question", "a": "its answer" } ],
//     "sources": [ { "title": "PEP 8", "url": "https://..." } ],
//     "practise": "hardware" }   // optional: which lessons the Practise button opens (else the page id)
// Every part of a section except "h" is optional.

let pages = [];
let pageId = null;   // the page that is open

const pagesReady = fetch('/api/learn').then((r) => r.json()).then((data) => { pages = data; });   // app.js waits for it

// Make an element with some text in it. textContent, so the text is never run as HTML.
function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

// The pages for the language you're learning (its own, and ones that send you to its lessons),
// then the "Start here" pages, which are for everyone
function readPages() {
  const own = pages.filter((p) => p.id === current || p.practise === current);
  return own.concat(pages.filter((p) => p.group === 'Start here'));
}

function renderLearn() {
  const list = readPages();
  if (!list.some((p) => p.id === pageId)) pageId = list[0].id;   // start on the language's own page
  renderPagePick(list);
  renderPage(pages.find((p) => p.id === pageId));
}

// The page menu above the page, in its groups
function renderPagePick(list) {
  $('page-pick').innerHTML = '';
  for (const group of new Set(list.map((p) => p.group))) {
    const optgroup = el('optgroup');
    optgroup.label = group;
    for (const page of list.filter((p) => p.group === group)) {
      const option = el('option', page.title.split(':')[0]);   // "Python: readable…" → "Python"
      option.value = page.id;
      optgroup.appendChild(option);
    }
    $('page-pick').appendChild(optgroup);
  }
  $('page-pick').value = pageId;
}
$('page-pick').addEventListener('change', () => {
  pageId = $('page-pick').value;
  render();
  $('read').scrollIntoView();
});

function renderPage(page) {
  const learn = $('learn');
  learn.innerHTML = '';
  learn.appendChild(el('h1', page.title, 'page-title'));

  for (const section of page.sections) {
    learn.appendChild(el('h2', section.h, 'section-title'));
    for (const text of section.p) learn.appendChild(el('p', text));
    if (section.img) {                          // a picture, from public/images
      const img = el('img', '', 'learn-img');
      img.src = section.img;
      img.alt = section.alt || '';
      learn.appendChild(img);
    }
    if (section.code) learn.appendChild(el('pre', section.code, 'code-block'));
    if (section.bad) {
      learn.appendChild(el('p', '✗ messy', 'label bad'));
      learn.appendChild(el('pre', section.bad, 'code-block'));
      learn.appendChild(el('p', '✓ clean', 'label good'));
      learn.appendChild(el('pre', section.good, 'code-block'));
    }
    if (section.why) learn.appendChild(el('p', 'Why: ' + section.why, 'why'));
  }

  // Feynman check: answer in your own words first, then open the answer
  learn.appendChild(el('h2', 'Explain it back', 'section-title'));
  learn.appendChild(el('p', 'Say your answer out loud, in plain words, before you open it.', 'muted'));
  for (const item of page.check) {
    const details = el('details');
    details.appendChild(el('summary', item.q));
    details.appendChild(el('p', item.a));
    learn.appendChild(details);
  }

  // A language page leads to its lessons. Other pages can name theirs: "practise": "hardware"
  const lessonLang = page.practise || page.id;
  const lang = langs.find((l) => l.id === lessonLang);
  if (lang && lang.id === current) {   // only the language you're learning
    const practice = el('button', '→ Practise it: open the ' + lang.name + ' lessons', 'btn');
    practice.addEventListener('click', () => setMode('lessons'));   // in app.js
    learn.appendChild(practice);
  }

  learn.appendChild(el('h2', 'Sources', 'section-title'));
  const list = el('ul', '', 'sources');
  for (const source of page.sources) {
    const link = el('a', source.title);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener';
    const li = el('li');
    li.appendChild(link);
    list.appendChild(li);
  }
  learn.appendChild(list);
}
