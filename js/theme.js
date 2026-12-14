// theme.js: the site's colours, picked in the notebook's settings box (js/settings.js): auto (follows the Mac or phone), light, dark or blueprint.
// Kept in this browser (po.wor:theme), so the Mac and the phone can each have their own.
// It runs in <head>, before the page is drawn, so a page never flashes in the wrong colours.
// css/style.css does the rest with :root[data-theme="…"].

(() => {
  const THEMES = ['auto', 'light', 'dark', 'blueprint'];
  const use = (theme) => { document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : 'auto'; };
  use(localStorage.getItem('po.wor:theme'));
  window.setTheme = (theme) => {
    localStorage.setItem('po.wor:theme', theme);
    use(theme);
  };
  // picked in another tab: this one changes too
  addEventListener('storage', (event) => { if (event.key === 'po.wor:theme') use(event.newValue); });
})();
