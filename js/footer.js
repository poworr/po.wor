// footer.js: the icons at the bottom left of every page, to move around po.wor.
// When there are more than fit, slide left and right with two fingers on the trackpad.
//
// To add a project: copy a line. name shows in the bubble, href is the page, icon is what you see.
const PROJECTS = [
  { name: 'home',     href: 'index.html',    icon: '<img class="logo" src="images/logo.png" alt="">' },
  { name: 'notebook', href: 'notebook.html', icon: '•' },
  { name: 'study',    href: 'study.html',    icon:   // an open book
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="24" height="24">' +
    '<path d="M12 6.5 C10 5 6.5 4.5 3.5 5 V18.5 C6.5 18 10 18.5 12 20 C14 18.5 17.5 18 20.5 18.5 V5 C17.5 4.5 14 5 12 6.5 Z"/><path d="M12 6.5 V20"/></svg>' },
  { name: 'gym',      href: 'gym.html',      icon:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="24" height="24">' +
    '<path d="M4 12 H20 M3 9.5 V14.5 M21 9.5 V14.5"/><rect x="5.5" y="6" width="3" height="12" rx="1"/><rect x="15.5" y="6" width="3" height="12" rx="1"/></svg>' },
  { name: 'box',      href: 'box.html',      icon:
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
    '<path d="M4 7.5 L4 16.5 L12 21 L20 16.5 L20 7.5"/><path d="M4 7.5 L12 12 L20 7.5 M12 12 L12 21"/>' +
    '<path class="lid" d="M4 7.5 L12 3 L20 7.5 L12 12 Z"/></svg>' },
  { name: 'settings', href: 'settings.html', icon:   // a gear
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="24" height="24">' +
    '<circle cx="12" cy="12" r="3"/><path d="M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.3 5.3 L7 7 M17 17 L18.7 18.7 M5.3 18.7 L7 17 M17 7 L18.7 5.3"/>' +
    '<circle cx="12" cy="12" r="7"/></svg>' }
];

// The page you're on ("" is the home page)
const here = location.pathname.split('/').pop() || 'index.html';

for (const project of PROJECTS) {
  const link = document.createElement('a');
  link.className = 'nav-' + project.name; // nav-box gets the lid that opens
  link.href = project.href;
  link.dataset.tip = project.name;        // the bubble
  link.setAttribute('aria-label', project.name);
  if (project.href === here) link.setAttribute('aria-current', 'page');   // dark: you are here
  link.innerHTML = '<span>' + project.icon + '</span>';   // the span is what bounces
  document.getElementById('footer-nav').appendChild(link);
}
