// backup.js: export and import, so your writing can move to another computer.
// Export saves a backup file (it goes to Downloads); import reads one back in.
// Nothing goes online. Used by the planner and the write page.

// Save data as a file named like po.wor-write-2026-11-28.json
function exportFile(name, data) {
  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'po.wor-' + name + '-' + new Date().toLocaleDateString('en-CA') + '.json';   // en-CA writes 2026-11-28
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);   // let the download start, then free the file
}

// Ask for a backup file, then hand what's in it to done(data).
// If the file can't be read, done(null).
function importFile(done) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.addEventListener('change', async () => {
    try { done(JSON.parse(await input.files[0].text())); }
    catch (e) { done(null); }
  });
  input.click();
}
