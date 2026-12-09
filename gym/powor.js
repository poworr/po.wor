// po.wor: the gym saves into the same backup file as the planner (js/backup.js, loaded before this).
// Every save is stamped and autosaved; coming back to the page reads what another device saved.
window.onGymSaved = (name) => { stamp('gym:' + name); autosave(); };
async function gymFromFile() { if (await readAutosave() && window.gymReload) window.gymReload(); }
loadAutosave(() => gymFromFile());
window.addEventListener('focus', gymFromFile);
document.addEventListener('visibilitychange', () => { if (!document.hidden) gymFromFile(); });
