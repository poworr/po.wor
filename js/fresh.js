// fresh.js: the newest .life, every time you open it.
// GitHub Pages lets a browser keep each file for 10 minutes, so right after an update a phone can mix
// a new page with old code (a new button that the old code never turns on).
// So when the page opens, and when you come back to it: ask the site for each file again
// (cache 'reload' also saves the new copy in the browser), compare with the copy this page is using
// (cache 'force-cache'), and if anything changed, reload once. Never while you're typing.

(() => {

const files = () => [
  location.href.split('#')[0],
  ...[...document.scripts].map((s) => s.src).filter(Boolean),
  ...[...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href),
];
const text = (url, cache) => fetch(url, { cache }).then((r) => (r.ok ? r.text() : ''));

async function check() {
  if (document.hidden) return;
  try {
    const changed = await Promise.all(files().map(async (url) =>
      (await text(url, 'force-cache')) !== (await text(url, 'reload'))));
    if (!changed.includes(true)) return;
    // at most once a minute, so a file that never matches can't keep reloading the page
    if (Date.now() - Number(sessionStorage.getItem('fresh-reload')) < 60000) return;
    if (document.activeElement && document.activeElement.matches('textarea, input, [contenteditable]')) return;   // next time
    sessionStorage.setItem('fresh-reload', Date.now());
    location.reload();
  } catch (e) {}   // offline: keep what you have
}

addEventListener('load', check);
document.addEventListener('visibilitychange', check);

})();
