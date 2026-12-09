// Moving ASCII figure: 3D capsules/spheres, lit and drawn as characters on a canvas.
// createFigure(canvas, {onFrame, mini}) -> (mini: small, slower, no controls, stops off screen)
// {setPose(poseSet|null), setSpeed, setPaused, isPaused, seek(0..1), resetView, destroy}
// poseSet = {view:{yaw, pitch, box:{x0,x1,y0,y1}}, cycle, frame(t) -> {p, label, color, act}, build(p) -> prims}
// prim = {a:[x,y,z], b:[x,y,z], ra, rb, m: material, mus?: muscle tag}
(function () {
// ---- vector helpers (shared with poses.js) ----
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
const mix = (a, b, t) => add(a, mul(sub(b, a), t)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c + p[2] * s, p[2] * c - p[1] * s]; };
// two-bone IK: shoulder S, wrist target W, bone lengths, pole hint -> [elbow, wrist]
function ik(S, W, l1, l2, pole) {
  const dir = nrm(sub(W, S)), dist = Math.min(len(sub(W, S)), l1 + l2 - 0.01);
  W = add(S, mul(dir, dist));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = nrm(sub(pole, mul(dir, dot(pole, dir))));
  return [add(add(S, mul(dir, a)), mul(pp, h)), W];
}
const V = { add, sub, mul, dot, len, nrm, mix, clamp, ease, rotX, ik };

const MAT = {
  // black, white and greys; only the worked muscles turn orange (HOT)
  skin: { c: [205, 205, 205], sh: .45 }, shorts: { c: [78, 78, 78], sh: .1 }, hair: { c: [45, 45, 45], sh: .1 },
  shoe: { c: [225, 225, 225], sh: .2 }, steel: { c: [125, 125, 125], sh: .7 }, pad: { c: [92, 92, 92], sh: .15 },
  cable: { c: [205, 205, 205], sh: .6 }, bar: { c: [210, 210, 210], sh: 1 }, plate: { c: [110, 110, 110], sh: .5 },
  grip: { c: [40, 40, 40], sh: .1 }, floor: { c: [50, 50, 50], sh: 0 }, foam: { c: [160, 160, 160], sh: .2 },
};
const HOT = [255, 106, 61];
const RAMP = ' .:-=+*#%@';
const LIGHT = nrm([-0.45, 0.65, 0.62]), HALF = nrm(add(LIGHT, [0, 0, 1]));

function createFigure(canvas, { onFrame = () => {}, mini = false, solid = false } = {}) {
  const ctx = canvas.getContext('2d');
  const blocks = mini || solid;       // shaded square blocks instead of letters
  const off = blocks && typeof document !== 'undefined' ? document.createElement('canvas') : null; let img = null;
  const D = 420;                      // camera distance: perspective strength
  let pose = null, floor = [], yaw = 0, pitch = 0, box = null, pivot = [0, 0, 0];
  let zoom = 1, panX = 0, panY = 0;   // pan in world units
  let speed = 1, paused = false, dirty = true;
  let cols = 120, rows = 0, W = 0, H = 0, dpr = 1, font = 8, cw = 1, chh = 2, ratio = 2;
  let zb, nx, ny, nz, id;
  let clock = 0, last = 0, lastDraw = 0, raf = 0, rep = 0, lastCycle = 0, onScreen = true;
  const colors = new Map();
  const css = (r, g, b) => {
    r = r >> 2 << 2; g = g >> 2 << 2; b = b >> 2 << 2;
    const k = (r << 16) | (g << 8) | b; let s = colors.get(k);
    if (!s) { s = `rgb(${r},${g},${b})`; colors.set(k, s); }
    return s;
  };

  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = devicePixelRatio || 1;
    W = r.width; H = r.height; canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr);
    cols = Math.round(mini ? clamp(W / 1.5, 24, 64) : solid ? clamp(W / 4, 90, 260) : clamp(W / 5, 90, 170));
    const charW = W / cols; font = charW / 0.6; const lineH = blocks ? charW : font * 1.15; ratio = lineH / charW; // blocks are square
    rows = Math.max(1, Math.floor(H / lineH));
    if (box) cw = Math.max((box.x1 - box.x0) / cols, (box.y1 - box.y0) / (rows * ratio)) * 1.08;
    chh = cw * ratio; dirty = true;
  }

  // world -> [x, y, depth, scale] in view units centred on the pivot, with perspective
  function project(v) {
    const p = sub(v, pivot);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy, y = p[1];
    const y2 = y * cp - z0 * sp, z = z0 * cp + y * sp;
    const s = D / Math.max(60, D - z);
    return [x * s + panX, y2 * s + panY, z, s];
  }

  function draw(prims, act) {
    const N = cols * rows, cwz = cw / zoom, chz = chh / zoom;
    if (!zb || zb.length !== N) { zb = new Float32Array(N); nx = new Float32Array(N); ny = new Float32Array(N); nz = new Float32Array(N); id = new Int16Array(N); }
    zb.fill(-1e9); id.fill(-1);
    const colOf = x => x / cwz + cols / 2, rowOf = y => rows / 2 - y / chz;
    prims.forEach((pr, k) => {
      const A = project(pr.a), B = project(pr.b), ra = pr.ra * A[3], rb = pr.rb * B[3], r = Math.max(ra, rb);
      const c0 = Math.max(0, Math.floor(colOf(Math.min(A[0], B[0]) - r))), c1 = Math.min(cols - 1, Math.ceil(colOf(Math.max(A[0], B[0]) + r)));
      const r0 = Math.max(0, Math.floor(rowOf(Math.max(A[1], B[1]) + r))), r1 = Math.min(rows - 1, Math.ceil(rowOf(Math.min(A[1], B[1]) - r)));
      const abx = B[0] - A[0], aby = B[1] - A[1], ab2 = abx * abx + aby * aby;
      for (let row = r0; row <= r1; row++) {
        const py = (rows / 2 - row - .5) * chz;
        for (let col = c0; col <= c1; col++) {
          const px = (col + .5 - cols / 2) * cwz;
          const t = ab2 > 1e-6 ? clamp(((px - A[0]) * abx + (py - A[1]) * aby) / ab2, 0, 1) : 0;
          const rr = ra + (rb - ra) * t, dx = px - (A[0] + abx * t), dy = py - (A[1] + aby * t), d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          const n3 = Math.sqrt(1 - d2 / (rr * rr)), z = A[2] + (B[2] - A[2]) * t + n3 * rr, i = row * cols + col;
          if (z > zb[i]) { zb[i] = z; nx[i] = dx / rr; ny[i] = dy / rr; nz[i] = n3; id[i] = k; }
        }
      }
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.font = `${font}px ui-monospace, Menlo, monospace`; ctx.textBaseline = 'top';
    const charW = W / cols, lineH = blocks ? charW : font * 1.15, fc = project([pivot[0], box.y0 + 4, 8]);
    if (!(cols > 0 && rows > 0)) return; // the canvas is hidden or has no size yet: nothing to draw
    // blocks: one pixel per cell in a small image, then scaled up sharp
    if (blocks && (!img || img.width !== cols || img.height !== rows)) { off.width = cols; off.height = rows; img = new ImageData(cols, rows); }
    if (blocks) img.data.fill(0);
    const put = (i, r, g, b) => { const o = i * 4; img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255; };
    const frx = 80 * fc[3], fry = (80 * Math.abs(Math.sin(pitch)) + 4) * fc[3];
    for (let row = 0; row < rows; row++) {
      const py = (rows / 2 - row - .5) * chz;
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        if (id[i] < 0) { // soft floor shadow
          if (mini) continue;
          const px = (col + .5 - cols / 2) * cwz, ex = (px - fc[0]) / frx, ey = (py - fc[1]) / fry, e = ex * ex + ey * ey;
          if (e < 1 && blocks) { const v = e < .45 ? 30 : 22; put(i, v, v, v); }
          else if (e < 1 && ((row + col) & 1)) { ctx.fillStyle = css(46, 50, 56); ctx.fillText(e < .45 ? ':' : '.', col * charW, row * lineH); }
          continue;
        }
        const pr = prims[id[i]], m = MAT[pr.m], n = [nx[i], ny[i], nz[i]];
        if (pr.m === 'floor' && blocks) { put(i, 44, 44, 44); continue; }
        if (pr.m === 'floor') { ctx.fillStyle = css(48, 54, 62); ctx.fillText(Math.abs(n[0]) > Math.abs(n[1]) ? '|' : '-', col * charW, row * lineH); continue; }
        const body = pr.m !== 'steel' && pr.m !== 'plate';
        const b = clamp((body ? .3 : .12) + (body ? .7 : .45) * Math.max(0, dot(n, LIGHT)) + m.sh * .55 * Math.pow(Math.max(0, dot(n, HALF)), 22), 0, 1);
        let edge = 1;  // outline where the neighbour is far behind, contact shade where something is in front
        for (const j of [i - 1, i + 1, i - cols, i + cols]) {
          if (j < 0 || j >= N) continue;
          if (id[j] < 0 || prims[id[j]].m === 'floor' || zb[j] < zb[i] - 6) edge = Math.min(edge, .6);
          else if (zb[j] > zb[i] + 6) edge = Math.min(edge, .72);
        }
        let c = m.c;
        const a = pr.mus ? (act[pr.mus] || 0) : 0;
        if (a > 0) c = [c[0] + (HOT[0] - c[0]) * a, c[1] + (HOT[1] - c[1]) * a, c[2] + (HOT[2] - c[2]) * a];
        const k = (.25 + .85 * b) * edge;
        if (blocks) { put(i, Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)); continue; }
        ctx.fillStyle = css(Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k));
        ctx.fillText(RAMP[Math.max(1, Math.round(b * (RAMP.length - 1)))], col * charW, row * lineH);
      }
    }
    if (blocks) { off.getContext('2d').putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, cols * charW, rows * lineH); }
  }

  // a floor grid under the scene gives depth when you turn it
  function makeFloor() {
    const y = box.y0 + 4, out = [], x0 = box.x0 - 10, x1 = box.x1 + 10, z0 = -70, z1 = 90;
    for (let x = Math.ceil(x0 / 20) * 20; x <= x1; x += 20) out.push({ a: [x, y, z0], b: [x, y, z1], ra: .7, rb: .7, m: 'floor' });
    for (let z = z0; z <= z1; z += 20) out.push({ a: [x0, y, z], b: [x1, y, z], ra: .7, rb: .7, m: 'floor' });
    return out;
  }

  function tick(now) {
    raf = 0;
    if (!pose || document.hidden || !onScreen) return;
    raf = requestAnimationFrame(tick);
    if (now - lastDraw < (mini ? 83 : 33)) return; // ~30 fps is plenty (12 for small ones) and saves battery
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (paused && !dirty) return;    // nothing moves: don't redraw
    lastDraw = now; dirty = false;
    if (!paused) clock += dt * speed;
    const cyc = Math.floor(clock / pose.cycle);
    if (cyc !== lastCycle) { rep++; lastCycle = cyc; }
    const t = clock % pose.cycle, f = pose.frame(t);
    draw(floor.concat(pose.build(f.p)), f.act);
    globalThis.__frames = (globalThis.__frames || 0) + 1;
    onFrame({ label: f.label, color: f.color, rep: rep + 1, at: t / pose.cycle, paused });
  }
  function start() { if (!raf && pose && !document.hidden && onScreen) { last = lastDraw = performance.now(); raf = requestAnimationFrame(tick); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resetView() { if (!pose) return; yaw = pose.view.yaw; pitch = pose.view.pitch; zoom = 1; panX = panY = 0; dirty = true; }

  // ---- pointer: drag = turn, shift/right/two-finger drag = move, wheel/pinch = zoom, double-tap = reset ----
  const pts = new Map();
  let g = null, lastTap = 0;
  const unitsPerPx = () => (cw / zoom) * cols / Math.max(1, W);
  function gesture() {
    const ps = [...pts.values()];
    if (ps.length >= 2) {
      const [a, b] = ps, mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      return { kind: 'pinch', mid, dist, zoom, panX, panY };
    }
    const p = ps[0];
    return { kind: p.move ? 'pan' : 'turn', x: p.x, y: p.y, yaw, pitch, panX, panY };
  }
  if (!mini) {
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, move: e.shiftKey || e.button === 2 });
    g = gesture();
    if (pts.size === 1) { const now = performance.now(); if (now - lastTap < 300) resetView(); lastTap = now; }
  });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !g) return;
    pts.get(e.pointerId).x = e.clientX; pts.get(e.pointerId).y = e.clientY;
    const ps = [...pts.values()], u = unitsPerPx();
    if (g.kind === 'pinch' && ps.length >= 2) {
      const [a, b] = ps, mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      zoom = clamp(g.zoom * dist / g.dist, 0.6, 4);
      panX = g.panX + (mid[0] - g.mid[0]) * u; panY = g.panY - (mid[1] - g.mid[1]) * u;
    } else if (g.kind === 'pan') {
      panX = g.panX + (e.clientX - g.x) * u; panY = g.panY - (e.clientY - g.y) * u;
    } else if (g.kind === 'turn') {
      yaw = g.yaw + (e.clientX - g.x) * 0.01; pitch = clamp(g.pitch + (e.clientY - g.y) * 0.006, -0.35, 1.2);
    }
    dirty = true;
  });
  const lift = e => { pts.delete(e.pointerId); g = pts.size ? gesture() : null; };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-clamp(e.deltaY, -60, 60) * 0.004), 0.6, 4); dirty = true; }, { passive: false });
  canvas.style.touchAction = 'none';
  }

  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  // small figures only run while they can be seen
  const io = mini && typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) start(); else stop(); }) : null;
  if (io) io.observe(canvas);

  return {
    setPose(p) {
      pose = p; clock = 0; rep = 0; lastCycle = 0; dirty = true;
      if (!p) { stop(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      box = p.view.box; pivot = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 0];
      floor = mini ? [] : makeFloor(); resetView(); resize(); start();
    },
    setSpeed(x) { speed = x; },
    setPaused(b) { paused = b; dirty = true; },
    isPaused: () => paused,
    seek(at) { if (!pose) return; paused = true; clock = (lastCycle + clamp(at, 0, 0.999)) * pose.cycle; dirty = true; },
    resetView,
    destroy() { stop(); pose = null; ro.disconnect(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', onVis); },
  };
}

globalThis.Fig = { createFigure, V, MAT };
})();
if (typeof module !== 'undefined') module.exports = globalThis.Fig;
