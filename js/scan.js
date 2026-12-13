// scan.js: the ideas view (• menu → ideas, ⌥i, notebook.html#ideas).
// Scan: every idea block of every note in one dense grid, only its shape and keywords,
// so you can find one by eye in a few seconds. Newest first.
//   the chips on top: one shape stands out, the others dim (nothing is hidden)
//   tap an idea: its full text opens under it, with a link back to its note
// Archived ideas are left out (they stay in the note's text). Ideas are lines of notes: js/ideas.js.

(() => {

const $ = (id) => document.getElementById(id);
const SHAPES = [['circle', '◯'], ['square', '□'], ['dotted', '◌'], ['bullet', '·']];
let only = null;     // the shape that stands out (null: all the same)
let openId = null;   // the idea showing its full text

// Every idea of every note: { ...idea, noteName }
function everyIdea() {
  const list = [];
  for (const note of allNotes()) {   // js/links.js
    for (const line of note.text.split('\n')) {
      const idea = ideaOf(line, note.id);   // js/ideas.js
      if (idea && idea.status !== 'archived') list.push({ ...idea, noteName: note.name });
    }
  }
  return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text || '' });

function drawScan() {
  const filter = $('ideas-filter');
  filter.replaceChildren(...SHAPES.map(([shape, symbol]) => {
    const chip = make('button', only === shape ? 'on' : '', symbol + ' ' + shape);
    chip.type = 'button';
    chip.dataset.shape = shape;
    chip.setAttribute('aria-pressed', only === shape);
    chip.addEventListener('click', () => { only = only === shape ? null : shape; drawScan(); });
    return chip;
  }));

  const grid = $('ideas-grid');
  const ideas = everyIdea();
  if (!ideas.length) {
    grid.replaceChildren(make('p', 'note-muted', 'no ideas yet: in a note, select some text and press Sum to idea, or write a line and press ⌘1'));
    return;
  }
  grid.replaceChildren();
  for (const idea of ideas) {
    const item = make('button', 'scan-item' + (only && idea.shape !== only ? ' dim' : '') + (idea.status === 'used' ? ' used' : ''));
    item.type = 'button';
    item.dataset.shape = idea.shape;
    item.setAttribute('aria-expanded', idea.id === openId);
    const words = make('span', 'idea-words');
    words.append(make('span', 'idea-kw', idea.keywords));
    if (idea.shape !== 'bullet') words.append(ideaMark(idea.shape, idea.id || idea.keywords));   // js/ideas.js
    item.append(words);
    item.addEventListener('click', () => { openId = openId === idea.id ? null : idea.id; drawScan(); });
    grid.append(item);
    if (idea.id === openId) {   // its full text, across the whole row under it
      const open = make('div', 'scan-open');
      if (idea.fullText) open.append(make('div', 'idea-full', idea.fullText));
      const back = make('a', '', '‹ ' + idea.noteName);
      back.href = '#note/' + idea.noteId;
      back.addEventListener('click', (event) => { event.preventDefault(); goToIdea(idea); });
      open.append(back);
      grid.append(open);
    }
  }
}

// Open the note and point at the idea in it
function goToIdea(idea) {
  history.replaceState(null, '', '#note/' + idea.noteId);
  view = 'note';   // js/planner.js
  render();
  const el = idea.id && document.querySelector('#note-doc .idea[data-id="' + idea.id + '"]');
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 2000);
}

window.showIdeas = () => {   // each time you open it: all shapes the same, nothing open
  only = null;
  openId = null;
  drawScan();
};
if (view === 'ideas') window.showIdeas();   // the page opened on the ideas view (notebook.html#ideas): it drew before this file was here

})();
