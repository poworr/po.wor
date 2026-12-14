// graph.js: the dot graph on the notes home (notebook.html#note, js/note.js calls drawGraph).
// One dot per page. A solid line: one page has [[the other]]. A faint line: they share a #tag.
// The dots push each other apart, the lines pull them together, and it slows down until it's still.
// Bigger dot = more links. Drag a dot, drag the empty space to move around, scroll or pinch to zoom,
// tap a dot to open the page. Our own small code on a canvas, no library.

(() => {

let canvas, ctx, holder, open;
let nodes = [], edges = [];
let cam = { x: 0, y: 0, k: 1, auto: true };   // auto: keep every dot on screen until you move or zoom
let heat = 0;                                  // how much it still moves (1 at the start, stopped under 0.02)
let frame = 0;
let lastPages = '';   // what it drew last time

window.drawGraph = (box, pages, onOpen) => {
  holder = box;
  open = onOpen;
  holder.hidden = pages.length === 0;
  const same = JSON.stringify(pages);
  if (same === lastPages && canvas) return;   // nothing changed (a letter typed in the search): let it rest
  lastPages = same;
  if (!canvas) {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');
    holder.append(canvas);
    listen();
    new ResizeObserver(() => { size(); paint(); }).observe(holder);
  }

  // the dots: a page keeps where it was, a new one starts near the middle
  const before = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const spread = 30 * Math.sqrt(pages.length);
  nodes = pages.map((p, i) => {
    const old = before[p.id];
    const a = i * 2.4;   // a spiral, so no two start on top of each other
    return { id: p.id, name: p.name, links: 0,
      x: old ? old.x : Math.cos(a) * spread * Math.sqrt(i / pages.length), vx: 0,
      y: old ? old.y : Math.sin(a) * spread * Math.sqrt(i / pages.length), vy: 0 };
  });
  const at = Object.fromEntries(nodes.map((n, i) => [n.id, i]));

  // the lines: a link once per pair, then a faint one for pages that share a tag (not already linked)
  edges = [];
  const seen = new Set();
  const join = (a, b, kind) => {
    if (a === b) return;
    const key = Math.min(a, b) + ' ' + Math.max(a, b);
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ a, b, kind });
    if (kind === 'link') { nodes[a].links++; nodes[b].links++; }
  };
  pages.forEach((p, i) => p.links.forEach((id) => { if (id in at) join(i, at[id], 'link'); }));
  const byTag = {};
  pages.forEach((p, i) => p.tags.forEach((t) => (byTag[t] = byTag[t] || []).push(i)));
  for (const group of Object.values(byTag)) {
    if (group.length <= 12) group.forEach((a, n) => group.slice(n + 1).forEach((b) => join(a, b, 'tag')));
    else group.forEach((a, n) => join(a, group[(n + 1) % group.length], 'tag'));   // a big tag: a ring, not every pair
  }
  for (const n of nodes) n.r = 4 + 2 * Math.sqrt(n.links);

  window.drawGraph.last = { nodes, edges };
  size();
  start(Object.keys(before).length ? 0.5 : 1);
};

// ===== Moving =====

function step(frames = 1) {   // frames: how many 60ths of a second went by (it calms down by time, not by screen speed)
  for (let i = 0; i < nodes.length; i++) {          // every two dots push apart
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      let dx = a.x - b.x, dy = a.y - b.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
      if (d2 > 90000) continue;                      // far apart: nothing
      const f = 900 / d2, d = Math.sqrt(d2);
      a.vx += dx / d * f; a.vy += dy / d * f;
      b.vx -= dx / d * f; b.vy -= dy / d * f;
    }
  }
  for (const e of edges) {                           // lines pull (a link much more than a tag)
    const a = nodes[e.a], b = nodes[e.b];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const f = (d - (e.kind === 'link' ? 60 : 90)) * (e.kind === 'link' ? 0.05 : 0.01);
    a.vx += dx / d * f; a.vy += dy / d * f;
    b.vx -= dx / d * f; b.vy -= dy / d * f;
  }
  for (const n of nodes) {
    n.vx -= n.x * 0.01; n.vy -= n.y * 0.01;          // a light pull to the middle
    if (n === held) { n.vx = n.vy = 0; continue; }
    n.vx *= 0.6; n.vy *= 0.6;                        // slowing down
    n.x += n.vx * heat; n.y += n.vy * heat;
  }
  heat *= Math.pow(0.975, frames);
}

function start(h) {
  heat = Math.max(heat, h);
  if (frame) return;
  window.drawGraph.running = true;
  let last = performance.now();
  const tick = (now) => {
    if (!holder.isConnected || holder.closest('[hidden]')) return stop();   // not on screen: rest
    step(Math.min(6, Math.max(0.5, (now - last) / 16.7)));
    last = now;
    paint();
    if (heat < 0.02 && !held) return stop();
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  window.drawGraph.running = false;
}
window.stopGraph = stop;

// ===== Drawing =====

function size() {
  const dpr = devicePixelRatio || 1;
  canvas.width = holder.clientWidth * dpr;
  canvas.height = holder.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const W = () => holder.clientWidth;
const H = () => holder.clientHeight;
const toScreen = (n) => ({ x: (n.x - cam.x) * cam.k + W() / 2, y: (n.y - cam.y) * cam.k + H() / 2 });
const toWorld = (x, y) => ({ x: (x - W() / 2) / cam.k + cam.x, y: (y - H() / 2) / cam.k + cam.y });
window.drawGraph.toScreen = toScreen;
window.drawGraph.step = step;   // these three are for the checks
window.drawGraph.paint = () => paint();
window.drawGraph.calm = () => heat < 0.02;

function fit() {
  if (!nodes.length) return;
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  cam.k = Math.min(2, (W() - 130) / (x1 - x0 || 1), (H() - 60) / (y1 - y0 || 1));
  cam.x = (x0 + x1) / 2 + 55 / cam.k;   // dots from 20 px to 110 px before the right edge: room for the names
  cam.y = (y0 + y1) / 2;
}

function paint() {
  if (cam.auto) fit();
  const style = getComputedStyle(holder);
  const ink = style.getPropertyValue('--text').trim() || '#fff';
  const grey = style.getPropertyValue('--muted').trim() || '#888';
  ctx.clearRect(0, 0, W(), H());
  for (const e of edges) {
    const a = toScreen(nodes[e.a]), b = toScreen(nodes[e.b]);
    ctx.strokeStyle = e.kind === 'link' ? ink : grey;
    ctx.globalAlpha = e.kind === 'link' ? 0.55 : 0.2;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '11px Menlo, monospace';
  ctx.textBaseline = 'middle';
  for (const n of nodes) {
    const p = toScreen(n);
    const r = n.r * Math.min(1.6, Math.max(0.7, cam.k));
    ctx.fillStyle = n === over || n === held ? ink : grey;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (n.links >= 2 || cam.k > 1.4 || n === over || nodes.length < 15) {   // names: busy dots, zoomed in, or few dots
      ctx.fillStyle = n === over ? ink : grey;
      ctx.fillText(n.name, p.x + r + 4, p.y);
    }
  }
}

// ===== Touch, mouse and pinch =====

let held = null, over = null;
const down = new Map();   // pointers on the canvas: id → { x, y }
let moved = 0, startAt = null, pinch = 0;

function dotAt(x, y) {
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    const p = toScreen(n);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < n.r + 10 && d < bestD) { best = n; bestD = d; }   // a finger is bigger than a dot
  }
  return best;
}
const spot = (event) => {
  const box = canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
};

function listen() {
  canvas.addEventListener('pointerdown', (event) => {
    try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* a pretend pointer (the checks) */ }
    const p = spot(event);
    down.set(event.pointerId, p);
    moved = 0;
    startAt = p;
    if (down.size === 2) {                       // two fingers: pinch
      held = null;
      const [a, b] = [...down.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    } else {
      held = dotAt(p.x, p.y);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = spot(event);
    if (!down.has(event.pointerId)) {            // a mouse just pointing: show the name
      const was = over;
      over = dotAt(p.x, p.y);
      canvas.style.cursor = over ? 'pointer' : 'grab';
      if (over !== was && !frame) paint();
      return;
    }
    const last = down.get(event.pointerId);
    down.set(event.pointerId, p);
    moved += Math.hypot(p.x - last.x, p.y - last.y);
    if (moved < 5) return;
    cam.auto = false;
    if (down.size === 2) {
      const [a, b] = [...down.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoom(d / (pinch || d), (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    } else if (held) {
      Object.assign(held, toWorld(p.x, p.y));
      start(0.3);
    } else {
      cam.x -= (p.x - last.x) / cam.k;
      cam.y -= (p.y - last.y) / cam.k;
      if (!frame) paint();
    }
  });
  const up = (event) => {
    const tap = down.size === 1 && moved < 5 && held;
    const n = held;
    down.delete(event.pointerId);
    held = null;
    if (tap) open(n.id);
    else start(0.1);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', (event) => {   // the browser took the touch (a scroll): never a tap
    down.delete(event.pointerId);
    held = null;
  });
  canvas.addEventListener('pointerleave', () => { if (over) { over = null; if (!frame) paint(); } });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    cam.auto = false;
    const p = spot(event);
    zoom(Math.exp(-event.deltaY * 0.002), p.x, p.y);
  }, { passive: false });
  canvas.addEventListener('dblclick', () => { cam.auto = true; paint(); });   // double click: everything on screen again
}

function zoom(by, x, y) {
  const before = toWorld(x, y);
  cam.k = Math.min(6, Math.max(0.15, cam.k * by));
  const after = toWorld(x, y);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  if (!frame) paint();
}

})();
