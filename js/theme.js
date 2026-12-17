// theme.js: the notebook's colours, picked in its settings box (js/settings.js): auto (follows the Mac or phone), light, dark or blueprint.
// Every page loads it (not gym.html and popup.html: without data-theme they follow the Mac or phone, like auto).
// Kept in this browser (po.wor:theme), so the Mac and the phone can each have their own.
// It runs in <head>, before the page is drawn, so a page never flashes in the wrong colours.
// css/style.css does the rest with :root[data-theme="…"].

(() => {
  const THEMES = ['auto', 'light', 'dark', 'blueprint'];
  const use = (theme) => { document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : 'auto'; };
  // blueprint comes on a blue board or a black one (a chalkboard): <html data-board="blue | black">, po.wor:board
  const board = (name) => { document.documentElement.dataset.board = name === 'black' ? 'black' : 'blue'; };
  use(localStorage.getItem('po.wor:theme'));
  board(localStorage.getItem('po.wor:board'));
  window.setTheme = (theme) => {
    localStorage.setItem('po.wor:theme', theme);
    use(theme);
  };
  window.setBoard = (name) => {
    localStorage.setItem('po.wor:board', name);
    board(name);
  };
  // picked in another tab: this one changes too
  addEventListener('storage', (event) => {
    if (event.key === 'po.wor:theme') use(event.newValue);
    if (event.key === 'po.wor:board') board(event.newValue);
  });
})();

// Also here, because every page loads this first: the keys that pick a word in the Japanese keyboard never reach the page's own keys.
// Safari's last Enter comes after the word is done, so isComposing is false: only keyCode 229 tells it apart.
// Not with option, control or command: option + n is an accent key on a Mac, and also 229.
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.isComposing || event.keyCode === 229) event.stopImmediatePropagation();
}, true);
