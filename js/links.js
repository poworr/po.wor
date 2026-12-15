// links.js: [[links]] and #tags in notebook (notebook.html), on any line: day, week, month and notes.
// [[trip]] opens the note called "trip" (its first line), and makes it when there isn't one yet.
// #travel is a tag: tap it to see every note with it (js/note.js).
// js/planner.js draws them (element) and suggests names after [[ (suggest).

const LINK = /\[\[([^[\]\n]+?)\]\]/g;
const TAG = /(^|\s)#((?=[\p{N}_-]*\p{L})[\p{L}\p{N}_-]+)/gu;   // a tag has a letter: #12 isn't one

function linksIn(text) {
  return [...text.matchAll(LINK)].map((m) => m[1].trim()).filter(Boolean);
}
// Tags in code don't count: not in a /code block, not in `code`
function tagsIn(text) {
  let code = false;
  const kept = text.split('\n').filter((line) => {
    const block = line.match(/^\/([a-z]+)(?:\s+\d+){0,4}\s*$/);
    if (block && BLOCKS.some((b) => b.name === block[1])) { code = block[1] === 'code'; return false; }
    return !code;
  }).join('\n').replace(/`[^`\n]*`/g, ' ');
  return [...new Set([...kept.matchAll(TAG)].map((m) => m[2].toLowerCase()))];
}

// A note's name: its first line that isn't a /block line, without # > or a bullet
function noteName(text) {
  const line = text.split('\n').find((l) => l.trim() && !/^\/[a-z]+(\s+\d+){0,4}\s*$/.test(l));
  return line ? line.trim().replace(/^(#{1,6}|>|[•×○⊗–=›])\s+/, '') : 'untitled';
}
// Every note, newest changed first: { id, name, text }
function allNotes() {
  const times = stamps();
  return Object.keys(localStorage).filter((n) => n.startsWith('planner:note:'))
    .sort((a, b) => (times[b] || 0) - (times[a] || 0))
    .map((n) => {
      const text = localStorage.getItem(n) || '';
      return { id: n.slice('planner:note:'.length), name: noteName(text), text };
    });
}
// The note with this name (any case); two with the same name: the newest
function findNote(name, but) {   // but: leave this note out
  const want = name.trim().toLowerCase();
  const note = allNotes().find((n) => n.name.toLowerCase() === want && n.id !== but);
  return note ? note.id : '';
}

// Open a note by name, and make it first when it isn't there yet (a blank page with only its name)
function openLink(name) {
  let id = findNote(name);
  if (!id) {
    id = Date.now().toString(36);
    save('note:' + id, '# ' + name.trim());
  }
  page.blur();
  view = 'note';
  remember('#note/' + id);   // js/planner.js
  openViews(false);
  render();
}
// A #tag: the notes home with every note that has it (js/note.js)
function openTag(tag) {
  page.blur();
  view = 'note';
  remember('#note');
  openViews(false);
  render();
  window.showHome?.('#' + tag);
}

// One tap on a link or a tag, anywhere: open it (capture: before the line starts typing or the day opens)
document.addEventListener('click', (event) => {
  const a = event.target.closest?.('.wikilink, .hashtag, .weblink');
  if (!a) return;
  if (a.classList.contains('weblink')) { event.stopPropagation(); return; }   // the browser opens it; the line stays shut
  event.preventDefault();
  event.stopPropagation();
  if (a.dataset.link) openLink(a.dataset.link);
  else openTag(a.dataset.tag);
}, true);
