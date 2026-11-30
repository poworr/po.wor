// backup.js: one backup file with everything, so your writing can move to another computer.
// Export saves every planner page and every writing in one file (it goes to Downloads).
// Import reads it back in. Nothing goes online. The planner and the write page both use this.

// Every planner page and every writing:
// { kind: 'po.wor', planner: { "planner:2026-11-27": "• call mum", ... }, writings: [ { id, title, text }, ... ] }
function exportAll() {
  const planner = {};
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith('planner:')) planner[name] = localStorage.getItem(name);
  }
  const writings = JSON.parse(localStorage.getItem('write')) || [];

  const file = new Blob([JSON.stringify({ kind: 'po.wor', planner, writings }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'po.wor-backup-' + new Date().toLocaleDateString('en-CA') + '.json';   // en-CA writes 2026-11-28
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);   // let the download start, then free the file
}

// Ask for a backup file, add what's in it, then done(message) says what happened.
// Nothing is lost:
//   - a planner day you don't have comes in as it is; a day you have gets the lines it's missing added at the end
//   - writings you don't have are added at the end; if one was changed on both computers, you keep both
function importAll(done) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.addEventListener('change', async () => {
    let data;
    try { data = JSON.parse(await input.files[0].text()); }
    catch (e) { return done('could not read that file'); }

    // older files had the planner and the writings apart
    if (data.kind === 'planner') data = { kind: 'po.wor', planner: data.pages };
    if (data.kind === 'write') data = { kind: 'po.wor', writings: data.writings };
    if (data.kind !== 'po.wor') return done('that is not a po.wor backup file');

    try {
      let days = 0;
      for (const [name, text] of Object.entries(data.planner || {})) {
        const mine = localStorage.getItem(name) || '';
        const lines = mine.split('\n');
        const missing = text.split('\n').filter((line) => line.trim() && !lines.includes(line));
        if (!missing.length) continue;
        localStorage.setItem(name, mine ? mine + '\n' + missing.join('\n') : text);
        days++;
      }

      const writings = JSON.parse(localStorage.getItem('write')) || [];
      let added = 0;
      for (const w of data.writings || []) {
        if (writings.some((m) => m.title === w.title && m.text === w.text)) continue;   // already have it
        const taken = writings.some((m) => m.id === w.id);
        writings.push(taken ? { ...w, id: w.id + '-copy' } : w);
        added++;
      }
      localStorage.setItem('write', JSON.stringify(writings));

      done('imported: ' + days + ' planner ' + (days === 1 ? 'page' : 'pages') + ', ' +
           added + (added === 1 ? ' writing' : ' writings'));
    } catch (e) {
      done('not saved: this browser blocked saving');   // like a private window
    }
  });
  input.click();
}
