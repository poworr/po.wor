// links.js: [[links]] on any line of the notebook (notebook.html): day, week, month.
// [[trip]] opens the board called "trip" in the idea box (ideas.html), and makes it when there isn't one yet.
// #travel still shows as a tag, but it's plain text now (the notes page is gone).
// js/planner.js draws them (element) and suggests board names after [[ (suggest). The old notes become boards here once.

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
// [[name]]: the board with that name in the idea box (ideas.html makes it when there isn't one yet)
function openLink(name) {
  page.blur();
  location.href = 'ideas.html#' + encodeURIComponent(name.trim());
}

// The notes page is gone (25 Dec 2026): each note becomes a list board in the idea box, once, with the note's time.
// The note itself stays saved, unseen. A board that has a time already (js/backup.js stamps) was made before, here or on
// another device: kept, or deleted on purpose (a deleted one keeps its time), so it's never made again
function notesToBoards() {
  const times = stamps();   // js/backup.js
  let made = 0;
  for (const note of allNotes()) {
    const key = 'planner:ideas:' + note.id;
    if (!note.text.trim() || times[key] || localStorage.getItem(key) !== null) continue;
    const board = noteToBoard(note.text, note.id, note.name);   // js/board.js
    if (!board) continue;
    localStorage.setItem(key, board);
    stamp(key, times['planner:note:' + note.id] || 1);   // no time: older than anything, so a deletion elsewhere wins
    made++;
  }
  if (made) autosave();
}
try { notesToBoards(); } catch (e) { console.warn('notes to boards:', e); }

// One tap on a link: open it (capture: before the line starts typing or the day opens). A #tag is plain text now
document.addEventListener('click', (event) => {
  const a = event.target.closest?.('.wikilink, .weblink');
  if (!a) return;
  if (a.classList.contains('weblink')) { event.stopPropagation(); return; }   // the browser opens it; the line stays shut
  event.preventDefault();
  event.stopPropagation();
  openLink(a.dataset.link);
}, true);
