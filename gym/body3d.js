// The man and the machines in real 3D (WebGL2). One hidden canvas draws every figure; figure.js copies the picture.
// Body3D.draw({w, h, prims, act, pose, p (0 to 1 in the movement), floorY, box, yaw, pitch, zoom, panX, panY}) -> {canvas, upp} (upp: world units per pixel)
// 'wait' while the skin is still loading, or null when this browser can't (figure.js then draws its simple figure).
(function () {
'use strict';
// ---------- small vector / quaternion helpers ----------
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qRot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
function qArc(u, v) { // shortest rotation taking unit u to unit v
  const d = dot(u, v);
  if (d < -0.9999) { const p = Math.abs(u[0]) < .9 ? nrm(cross(u, [1, 0, 0])) : nrm(cross(u, [0, 1, 0])); return [p[0], p[1], p[2], 0]; }
  const c = cross(u, v), q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(...q); return q.map(x => x / l);
}
function qFromMat(m) { // m: rows
  const tr = m[0][0] + m[1][1] + m[2][2]; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [s / 4, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s, (m[2][1] - m[1][2]) / s]; }
  else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s, (m[0][2] - m[2][0]) / s]; }
  else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, s / 4, (m[1][0] - m[0][1]) / s]; }
  const l = Math.hypot(...q); return q.map(x => x / l);
}

// ---------- the man: a real human mesh (human.js) moved by the joints of poses.js ----------
const BODY = { skin: 1, shorts: 1, hair: 1, shoe: 1 };
const un64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
let MAN = null; const unpack = (() => { const H = HUMAN, dup = un64(H.dup, Uint16Array), tri = un64(H.tri, Uint16Array), src = i => (i < H.n ? i : dup[i - H.n]), M = H.n + dup.length;
  const all = (a, k, f) => Float32Array.from({ length: M * k }, (_, i) => f(a[src(i / k | 0) * k + i % k])); // points on an edge of the skin picture are there twice
  const norm = P => { const n = new Float32Array(H.n * 3); for (let i = 0; i < tri.length; i += 3) { const id = [0, 1, 2].map(k => src(tri[i + k]) * 3), at = k => [P[k], P[k + 1], P[k + 2]], f = cross(sub(at(id[1]), at(id[0])), sub(at(id[2]), at(id[0]))); for (const k of id) for (let d = 0; d < 3; d++) n[k + d] += f[d]; }
    for (let i = 0; i < n.length; i += 3) { const u = nrm([n[i], n[i + 1], n[i + 2]]), k = clamp((P[i + 1] / 100 - 147) / 5, 0, 1), r = nrm([P[i] / 100, (P[i + 1] / 100 - 153) * .6, P[i + 2] / 100 + .5]); // the head: smooth all round, whatever lies folded under its skin
      n.set(nrm(add(mul(u, 1 - k), mul(r, k))), i); } return all(n, 3, v => v); };
  const pos = un64(H.pos, Int16Array), fist = un64(H.fist, Int16Array), hook = fist.slice(), to = un64(H.hook, Int16Array); un64(H.hookAt, Uint16Array).forEach((v, i) => hook.set(to.subarray(i * 3, i * 3 + 3), v * 3)); // the thumbless grip: only the thumbs differ
  return { pos: all(pos, 3, v => v / 100), fist: all(fist, 3, v => v / 100), nPos: norm(pos), nFist: norm(fist), hook: all(hook, 3, v => v / 100), nHook: norm(hook), tri, bone: all(un64(H.bone, Uint8Array), 4, v => v), weight: all(un64(H.weight, Uint8Array), 4, v => v / 255), look: all(un64(H.look, Uint8Array), 1, v => v / 127.5 - 1), uv: Float32Array.from(un64(H.uv, Uint16Array), v => v / 65535) }; });
// axes of a limb: y along it, x to a known side
const axes = (y, side) => { const x = nrm(sub(side, mul(y, dot(side, y)))); return [x, y, cross(x, y)]; };
const turn = (b0, b1) => { const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // rotation from one set of axes to another
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) R[r][c] += b1[k][r] * b0[k][c];
  return qFromMat(R); };
// what a hand can hold: the bars and handles, always in the same order
const bars = gear => gear.filter(p => p.m === 'grip' || p.m === 'bar');
const alongBar = (point, bar) => {
  const axis = sub(bar.b, bar.a);
  return clamp(dot(sub(point, bar.a), axis) / (dot(axis, axis) || 1), 0, 1);
};
// the one nearest to the hand (-1: nothing)
function nearest(h, list) { let best = -1, bd = 7;
  list.forEach((p, n) => { const ab = sub(p.b, p.a), l = len(ab); if (l < 3) return; const d = len(sub(h, add(p.a, mul(ab, clamp(dot(sub(h, p.a), ab) / (l * l), 0, 1))))); if (d < bd) { bd = d; best = n; } });
  return best; }
// each hand picks its bar, and which way its thumb points along it, once for the whole movement: picked again every frame, hands flip over mid-rep
const HOLDS = new WeakMap();
function holdOf(pose) { let h = HOLDS.get(pose); if (h) return h; h = [null, null];
  bars(pose.build(0).filter(p => !p.bx)).forEach((bar, n) => {
    if (bar.hand != null) h[bar.hand] = { n, way: bar.hand === 0 ? -1 : 1, along: .5 };
  });
  if (h.every(Boolean)) { HOLDS.set(pose, h); return h; }
  const runs = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(p => { const all = pose.build(p), o = { fist: [0, 0], q: new Float32Array(60), t: new Float32Array(60), ask: [0, 0] }; bones(all.filter(p => BODY[p.m]), all.filter(p => !BODY[p.m] && p.m !== 'floor' && !p.bx), pose.under, o); return o.ask; });
  for (const i of [0, 1]) {
    if (h[i]) continue;
    const votes = {};
    for (const r of runs) if (r[i].n >= 0) votes[r[i].n] = (votes[r[i].n] || 0) + 1;
    const [n, count] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0] || [-1, 0];
    if (count <= runs.length / 2) continue;
    const way = runs.reduce((a, r) => a + r[i].fit[n], 0) < 0 ? -1 : 1;
    const samples = runs.map(r => r[i].spots[n]).sort((a, b) => a - b);
    h[i] = { n: +n, way, along: samples[Math.floor(samples.length / 2)] };
  }
  HOLDS.set(pose, h); return h; }
// The path of every limb over the whole movement, worked out once and smoothed, so nothing can snap from one frame to the next.
// Stays in step with the machine: the smoothing reaches only a few hundredths of the movement.
const PATHS = new WeakMap(), STEPS = 48;
function pathOf(pose) { let a = PATHS.get(pose); if (a) return a; const hold = holdOf(pose), loop = pose.loop, G = HUMAN.groups, n = G.length, q = [], at = [], mem = [null, null];
  for (let k = 0; k <= STEPS; k++) { const all = pose.build(k / STEPS), o = { fist: [0, 0], q: new Float32Array(60), t: new Float32Array(60), tw: mem }; bones(all.filter(p => BODY[p.m]), all.filter(p => !BODY[p.m] && p.m !== 'floor' && !p.bx), pose.under, o, hold);
    for (let i = 0; i < n; i++) { const c = [...o.q.subarray(i * 4, i * 4 + 4)]; if (k && c.reduce((s, x, j) => s + x * q[k - 1][i * 4 + j], 0) < 0) for (let j = 0; j < 4; j++) o.q[i * 4 + j] *= -1; }
    q.push(o.q); at.push(Float32Array.from({ length: n * 3 }, (_, m) => { const i = m / 3 | 0, r = qRot([...o.q.subarray(i * 4, i * 4 + 4)], HUMAN.rest[G[i]].o); return r[m % 3] + o.t[i * 4 + m % 3]; })); }
  const pick = (A, k) => A[loop ? (k + STEPS) % STEPS : k < 0 ? -k : k > STEPS ? 2 * STEPS - k : k], soft = A => A.map((_, k) => { const o = new Float32Array(A[0].length); let t = 0; for (let d = -3; d <= 3; d++) { const g = Math.exp(-d * d / 3.4), v = pick(A, k + d); t += g; for (let i = 0; i < o.length; i++) o[i] += g * v[i]; } return o.map(x => x / t); });
  a = { q: soft(q), at: soft(at) }; if (loop) a = { q: soft(a.q), at: soft(a.at) }; /* footfalls are quick: once more */ PATHS.set(pose, a); return a; }
function follow(pose, p, out) { const a = pathOf(pose), x = clamp(p, 0, 1) * STEPS, k = Math.min(STEPS - 1, Math.floor(x)), f = x - k;
  HUMAN.groups.forEach((g, i) => {
    const c = [0, 1, 2, 3].map(j => a.q[k][i * 4 + j] * (1 - f) + a.q[k + 1][i * 4 + j] * f), l = Math.hypot(...c) || 1, u = c.map(v => v / l), r = qRot(u, HUMAN.rest[g].o);
    out.q.set(u, i * 4); for (let j = 0; j < 3; j++) out.t[i * 4 + j] = a.at[k][i * 3 + j] * (1 - f) + a.at[k + 1][i * 3 + j] * f - r[j]; }); }

// Put the smoothed arm back on the equipment at the exact position of this frame.
function pinHands(out, gear, cur, hold) {
  const list = bars(gear), rest = HUMAN.rest, groups = HUMAN.groups;
  const read = g => {
    const i = groups.indexOf(g) * 4, q = out.q.slice(i, i + 4);
    return { q, o: add(qRot(q, rest[g].o), out.t.slice(i, i + 3)) };
  };
  const write = (g, q, o) => {
    const i = groups.indexOf(g) * 4;
    out.q.set(q, i); out.t.set(sub(o, qRot(q, rest[g].o)), i);
  };
  for (const i of [0, 1]) {
    const bar = hold[i] && list[hold[i].n], surface = cur.find(b => b.g === 'H' + i)?.support;
    if (!bar && !surface) continue;
    const h = 'H' + i, a = 'A' + i, f = 'F' + i, w = 'W' + i;
    const hand = read(h), shoulder = read(a), fore = read(f), twist = read(w);
    let q, wrist;
    if (bar) {
      const axis = sub(bar.b, bar.a), grip = mul(nrm(axis), hold[i].way);
      q = qMul(qArc(qRot(hand.q, rest[h].k), grip), hand.q);
      wrist = sub(add(bar.a, mul(axis, hold[i].along)), qRot(q, rest[h].c));
    } else {
      const { point, normal, fingers, weight = 1 } = surface;
      q = turn(axes(rest[h].y, rest[h].x), axes(fingers, mul(cross(normal, fingers), i ? 1 : -1)));
      if (weight < 1) {
        const sign = q.reduce((sum, x, j) => sum + x * hand.q[j], 0) < 0 ? -1 : 1;
        q = q.map((v, j) => hand.q[j] * (1 - weight) + sign * v * weight);
        const l = Math.hypot(...q); q = q.map(v => v / l);
      }
      wrist = add(mul(hand.o, 1 - weight), mul(add(point, mul(normal, 1.6)), weight));
      out.fist[i] = surface.curl || 0;
    }
    const pole = sub(fore.o, shoulder.o), dir = nrm(sub(wrist, shoulder.o));
    const side = sub(pole, mul(dir, dot(pole, dir)));
    const hint = len(side) > .001 ? side : mul(qRot(shoulder.q, rest[a].x), -1);
    const [elbow] = Fig.V.ik(shoulder.o, wrist, 27, 22.8, hint);
    const align = (g, rot, d) => qMul(qArc(qRot(rot, rest[g].y), nrm(d)), rot);
    write(a, align(a, shoulder.q, sub(elbow, shoulder.o)), shoulder.o);
    write(f, align(f, fore.q, sub(wrist, elbow)), elbow);
    write(w, align(f, twist.q, sub(wrist, elbow)), elbow);
    write(h, q, wrist);
  }
}
// joints of this frame (from the shapes body() made) -> one turn + offset per limb
function bones(cur, gear, under, out, hold = [null, null]) {
  const list = bars(gear);
  const g = {}; for (const p of cur) (g[p.g] = g[p.g] || []).push(p);
  const R = HUMAN.rest, Q = {}, at = {}, mid = p => mul(add(p.a, p.b), .5), hips = g.T.find(p => p.axes), [side, upv] = hips.axes;
  Q.T = turn([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [side, upv, cross(side, upv)]); out.bend = hips.bend || [0, 0, 0];
  at.T = sub(mid(hips), qRot(Q.T, R.T.o));
  const set = (k, q, o) => { Q[k] = q; at[k] = sub(o, qRot(q, R[k].o)); };
  const hinge = (up, rk, dir) => qMul(qArc(nrm(qRot(Q[up], R[rk].y)), dir), Q[up]);
  for (const i of [0, 1]) {
    const A = g['A' + i], F = g['F' + i][0], H = g['H' + i][0], U = g['U' + i], L = g['L' + i][0], K = g['K' + i][0];
    const off = (p, q) => sub(mid(q), p.a);
    // which way a thigh or upper arm faces: a bent knee or elbow settles it (they only fold one way), a straight one follows the drawn muscle
    const face = (p, q, next, way) => { const y = nrm(sub(p.b, p.a)), flat = v => sub(v, mul(y, dot(v, y))), f = mul(flat(nrm(sub(next.b, next.a))), way), w = clamp((len(f) - .1) / .3, 0, 1);
      const m = nrm(flat(off(p, q))); return axes(y, add(mul(m, (1 - w) * (dot(m, f) < 0 ? -1 : 1)), mul(nrm(f), w))); };
    set('A' + i, turn(axes(R['A' + i].y, R['A' + i].x), face(A[0], A[1], F, 1)), A[0].a);
    const fd = nrm(sub(F.b, F.a)); set('F' + i, hinge('A' + i, 'F' + i, fd), F.a);
    // hand: along the forearm (or flat on the floor), turned so the fist lies along what it holds
    const wr = add(F.a, mul(fd, 22.8)), hy = nrm(sub(H.b, H.a)), bar = hold[i] && list[hold[i].n], grip = bar && mul(nrm(sub(bar.b, bar.a)), hold[i].way), ry = grip ? R['H' + i].yg : R['H' + i].y;
    const flat = qMul(qArc(nrm(qRot(Q['F' + i], ry)), hy), Q['F' + i]); let q = flat;
    if (out.ask) {
      const k0 = mul(qRot(flat, R['H' + i].x), under ? -1 : 1), point = add(wr, mul(hy, R['H' + i].grip));
      out.ask[i] = { n: H.support ? -1 : nearest(point, list), fit: list.map(p => dot(nrm(sub(p.b, p.a)), k0)), spots: list.map(p => alongBar(point, p)) };
    }
    if (grip) q = turn(axes(R['H' + i].k, ry), axes(grip, hy)); // the fist lies along the bar; the wrist gives a little
    else if (H.palm || dot(hy, fd) < .9) q = turn(axes(ry, R['H' + i].x), axes(hy, mul(cross(H.palm ? mul(H.palm, -1) : [0, 1, 0], hy), i ? 1 : -1))); // palm on a wall or the body, or down on the floor
    let wrist = wr, fore = Q['F' + i];
    if (grip) { // the bar goes through the middle of the closed hand: move the wrist there, and fold the arm again to reach it
      const in3 = qRot(q, R['H' + i].c), c = add(wr, in3), ab = sub(bar.b, bar.a);
      const t = hold[i].along ?? alongBar(c, bar);
      const at0 = add(bar.a, mul(ab, t)); wrist = sub(at0, in3);
      for (const b of gear) if (b.m === 'grip' || b.m === 'bar') { const bd = sub(b.b, b.a), bl = len(bd); if (bl < 3) continue; const q0 = sub(at0, add(b.a, mul(bd, clamp(dot(sub(at0, b.a), bd) / (bl * bl), 0, 1)))); if (len(q0) < 6 && Math.abs(dot(bd, grip)) / bl > .8) { b.ra = Math.min(b.ra, 1.25); b.rb = Math.min(b.rb, 1.25); } } // as thick as a hand can close on
      const s0 = A[0].a, v = sub(wrist, s0), l = clamp(len(v), 5, 49.6), d = mul(v, 1 / (len(v) || 1)), x = (27 * 27 - 22.8 * 22.8 + l * l) / (2 * l), pole = sub(sub(F.a, s0), mul(nrm(off(A[0], A[1])), 3)) /* a straight arm still knows where its elbow points */, side = nrm(sub(pole, mul(d, dot(pole, d)))), el = add(s0, add(mul(d, x), mul(side, Math.sqrt(Math.max(0, 27 * 27 - x * x)))));
      const ua = nrm(sub(el, s0)), fa = nrm(sub(wrist, el)); set('A' + i, qMul(qArc(nrm(qRot(Q['A' + i], R['A' + i].y)), ua), Q['A' + i]), s0); fore = qMul(qArc(nrm(qRot(fore, R['F' + i].y)), fa), fore); set('F' + i, fore, el);
    }
    const el2 = add(at['F' + i], qRot(Q['F' + i], R['F' + i].o)), fd2 = nrm(qRot(fore, R['F' + i].y)); set('H' + i, q, wrist); const b0 = qMul(qArc(nrm(qRot(q, ry)), fd2), q), x0 = qRot(fore, R['F' + i].x), x1 = qRot(b0, R['F' + i].x); // the lower forearm takes half of the hand's turn
    let tw = Math.atan2(dot(cross(x0, x1), fd2), dot(x0, x1)); if (out.tw) { const was = out.tw[i]; if (was != null) tw += 2 * Math.PI * Math.round((was - tw) / (2 * Math.PI)); out.tw[i] = tw; } // never jump from a half turn left to a half turn right
    set('W' + i, qMul([...mul(fd2, Math.sin(tw / 4)), Math.cos(tw / 4)], fore), el2);
    out.fist[i] = grip ? 1 : 0;
    set('U' + i, turn(axes(R['U' + i].y, R['U' + i].x), face(U[0], U[1], L, -1)), U[0].a);
    set('L' + i, hinge('U' + i, 'L' + i, nrm(sub(L.b, L.a))), L.a); 
    // foot: follows the shin (toes never bend back past pointed), but stays level on the ground when the shin stands over it
    const ld = nrm(sub(L.b, L.a)), kf = qRot(Q['L' + i], R['L' + i].x), toe = nrm(sub(K.b, K.a)), kd = nrm(add(toe, mul(kf, Math.max(0, .25 - dot(toe, kf))))), loose = hinge('L' + i, 'K' + i, kd), w = clamp((-ld[1] - .4) / .3, 0, 1) * clamp((.8 - Math.abs(kd[1])) / .3, 0, 1);
    const level = turn(axes(R['K' + i].y, [0, 1, 0]), axes(kd, [0, 1, 0])), sg = level.reduce((a, x, n) => a + x * loose[n], 0) < 0 ? -1 : 1, kq = loose.map((x, n) => x * (1 - w) + sg * level[n] * w), kl = Math.hypot(...kq);
    set('K' + i, kq.map(x => x / kl), L.b);
  }
  HUMAN.groups.forEach((k, i) => { out.q.set(Q[k], i * 4); out.t.set([...at[k], 0], i * 4); });
}


// ---------- WebGL ----------
function engine() {
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
if (!gl) return null;
MAN = MAN || unpack();
const LIGHTS = `
  uniform float uRim;
  vec3 shade(vec3 base, vec3 n, vec3 v) {
    vec3 L1 = normalize(vec3(-0.45, 0.80, 0.50)), L2 = normalize(vec3(0.8, 0.15, 0.35)), H = normalize(L1 + v);
    float dif = max(dot(n, L1), 0.0), fil = max(dot(n, L2), 0.0), amb = 0.36 + 0.12 * n.y, spec = pow(max(dot(n, H), 0.0), 28.0);
    float edge = 1.0 - 0.35 * uRim * pow(1.0 - max(dot(n, v), 0.0), 3.0); // a darker outline, like a drawn figure
    return (base * (amb + 0.78 * dif + 0.26 * fil) + 0.10 * spec) * edge;
  }`;
const VS_BODY = `#version 300 es
  in vec3 aP; in vec3 aN; in vec3 aP2; in vec3 aN2; in vec4 aB; in vec4 aW; in float aL; in vec2 aU;
  uniform mat4 uPV; uniform mat3 uV; uniform vec4 uQ[15]; uniform vec4 uT[15]; uniform vec2 uFist; uniform vec4 uHead; uniform vec3 uBend;
  out vec3 vN; out vec2 vU; out float vK;
  vec3 rot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
  // the bending spine, same formula as curve() in poses.js
  void spine(inout vec3 p, inout vec3 n) {
    float b = length(uBend.xy), y = p.y - 86.0, t = clamp(y / 51.0, 0.0, 1.0), a = b * t, w = uBend.z * t, past = max(0.0, y - 51.0);
    if (y <= 0.0 || b + abs(uBend.z) < 1e-4) return;
    vec3 u = b > 1e-4 ? vec3(-uBend.y, 0.0, uBend.x) / b : vec3(0, 0, 1), q = vec3(p.x * cos(w) + p.z * sin(w), 0.0, p.z * cos(w) - p.x * sin(w)), m = vec3(n.x * cos(w) + n.z * sin(w), n.y, n.z * cos(w) - n.x * sin(w));
    float r = 51.0 / max(b, 1e-4), k = dot(q, u), mu = dot(m, u), ca = cos(a) - 1.0, sa = sin(a);
    vec3 c = b > 1e-4 ? vec3(0, r * sa + past * cos(a), 0) - u * (r * ca - past * sa) : vec3(0, y, 0);
    p = vec3(0, 86, 0) + c + q + u * k * ca - vec3(0, k * sa, 0); n = m + u * (mu * ca + m.y * sa) + vec3(0, m.y * ca - mu * sa, 0);
  }
  void main() {
    float f = aP.x < 0.0 ? uFist.x : uFist.y; vec3 p0 = mix(aP, aP2, f), n0 = mix(aN, aN2, f), p = vec3(0), n = vec3(0);
    vec4 hq = normalize(mix(vec4(0, 0, 0, 1), uHead, smoothstep(140.0, 152.0, p0.y))); vec3 neck = vec3(0, 142, -1); p0 = rot(hq, p0 - neck) + neck; n0 = rot(hq, n0); // nod and tilt
    for (int i = 0; i < 4; i++) { int b = int(aB[i]); float w = aW[i]; vec3 q = p0, m = n0; if (b == 0) spine(q, m); p += w * (rot(uQ[b], q) + uT[b].xyz); n += w * rot(uQ[b], m); }
    vN = uV * normalize(n); vU = aU; vK = aL; gl_Position = uPV * vec4(p, 1.0);
  }`;
// Neutral skin under soft studio lights. uGroup identifies each working muscle (tools/muscles.mjs),
// and looking at a ring of spots around it gives the colour a soft edge.
const FS_BODY = `#version 300 es
  precision highp float; in vec3 vN; in vec2 vU; in float vK; out vec4 o;
  uniform sampler2D uGroup; uniform float uAct[32];
  float act(vec2 u) { int k = int(texture(uGroup, u).r * 255.0 + 0.5) / 12; return k > 0 ? uAct[k - 1] : 0.0; }
  void main() { vec3 n = normalize(vN); float h = act(vU), w = 1.0;
    for (int i = 0; i < 18; i++) { float a = float(i) * 2.39996, r = 0.0016 * sqrt(float(i) + 1.0), g = exp(-float(i) / 14.0); h += g * act(vU + r * vec2(cos(a), sin(a))); w += g; } h /= w;
    float k = smoothstep(0.03, 0.30, h) * (0.45 + 0.55 * smoothstep(0.25, 0.85, h)); // helpers: a lighter orange
    vec3 c = mix(vec3(0.78, 0.72, 0.68), vec3(0.98, 0.36, 0.12), k);
    c = mix(c, mix(vec3(0.175, 0.175, 0.18), vec3(0.90, 0.31, 0.10), 0.85 * k), smoothstep(-0.03, 0.03, vK)); // shorts: they turn orange too when the muscle under them works
    vec3 L1 = normalize(vec3(-0.35, 0.80, 0.60)), L2 = normalize(vec3(0.85, 0.05, 0.40)); // soft studio light
    float dif = pow(max(dot(n, L1) * 0.62 + 0.38, 0.0), 1.3), fil = max(dot(n, L2), 0.0), rim = pow(1.0 - max(n.z, 0.0), 3.0);
    vec3 light = vec3(0.35, 0.37, 0.40) + vec3(0.73, 0.70, 0.67) * dif + vec3(0.12, 0.14, 0.16) * fil;
    o = vec4(c * light * (1.0 - 0.19 * rim) + 0.04 * pow(max(dot(n, normalize(L1 + vec3(0, 0, 1))), 0.0), 22.0), 1.0); }`;
// machines: one sphere mesh stretched into a tapered capsule per part
const VS_GEAR = `#version 300 es
  in vec3 aP; in vec3 iA; in vec3 iB; in vec2 iR; in vec3 iC;
  uniform mat4 uPV; uniform mat3 uV; out vec3 vN; out vec3 vC;
  void main() {
    vec3 ax = iB - iA; float l = length(ax); vec3 y = l > 1e-4 ? ax / l : vec3(0, 1, 0);
    vec3 x = normalize(abs(y.x) < 0.9 ? cross(y, vec3(1, 0, 0)) : cross(y, vec3(0, 0, 1))), z = cross(x, y);
    bool top = aP.y >= 0.0; float r = abs(top ? iR.y : iR.x); vec3 s = aP, n = aP;
    if (iR.x < 0.0) { bool face = abs(aP.y) > 0.5; vec2 u = length(aP.xz) > 1e-4 ? normalize(aP.xz) : vec2(0); // weight plates: flat discs with a soft edge
      s = face ? vec3(aP.x, 0.0, aP.z) * 1.19 : vec3(u.x, 0.0, u.y); s.y = face ? sign(aP.y) * 0.8 / r : 0.0; n = face ? vec3(0, sign(aP.y), 0) : vec3(u.x, 0.0, u.y); }
    vec3 w = (top ? iB : iA) + mat3(x, y, z) * (s * r);
    vN = uV * (mat3(x, y, z) * n); vC = iC; gl_Position = uPV * vec4(w, 1.0);
  }`;
const VS_BOX = `#version 300 es
  in vec3 aP; in vec3 iC; in vec3 iX; in vec3 iY; in vec4 iH; in vec3 iCol;
  uniform mat4 uPV; uniform mat3 uV; out vec3 vN; out vec3 vC;
  void main() {
    vec3 h = iH.xyz, P = aP * h, q = clamp(P, -(h - iH.w), h - iH.w), n = normalize(P - q);
    mat3 R = mat3(iX, iY, cross(iX, iY)); vec3 w = iC + R * (q + n * iH.w);
    vN = uV * (R * n); vC = iCol; gl_Position = uPV * vec4(w, 1.0);
  }`;
const FS_GEAR = `#version 300 es
  precision highp float; in vec3 vN; in vec3 vC; out vec4 o; ${LIGHTS}
  void main() { vec3 n = normalize(vN), c = vC; float chrome = smoothstep(0.70, 0.76, min(c.r, c.b));
    c *= mix(1.0, 0.45 + 0.75 * smoothstep(-0.35, 0.25, n.y + 0.25 * n.x) - 0.35 * smoothstep(0.55, 0.75, n.y), chrome);
    float sheen = 0.10 * pow(max(dot(n, normalize(vec3(-0.45, 0.80, 1.50))), 0.0), 6.0) + 0.07 * pow(1.0 - max(n.z, 0.0), 2.0); // satin paint: without it black parts melt together
    o = vec4(shade(c, n, vec3(0, 0, 1)) + sheen, 1.0); }`;
// floor: only a soft contact shadow on the page colour
const VS_FLOOR = `#version 300 es
  in vec2 aP; uniform mat4 uPV; uniform float uY; out vec2 vX;
  void main() { vX = aP; gl_Position = uPV * vec4(aP.x, uY, aP.y, 1.0); }`;
const FS_FLOOR = `#version 300 es
  precision highp float; in vec2 vX; uniform vec4 uS[64]; uniform int uNS; uniform vec2 uC; out vec4 o;
  void main() { float s = 0.0;
    for (int i = 0; i < 64; i++) { if (i >= uNS) break; vec2 d = vX - uS[i].xy; s += uS[i].w * exp(-dot(d, d) / (uS[i].z * uS[i].z)); }
    float sh = 1.0 - exp(-s), fade = 1.0 - smoothstep(70.0, 240.0, length(vX - uC));
    o = vec4(vec3(0.35), 0.45 * sh * fade); }`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[n] = gl.getUniformLocation(p, n); }
  return { p, u, a: n => gl.getAttribLocation(p, n) };
}
const PB = prog(VS_BODY, FS_BODY), PG = prog(VS_GEAR, FS_GEAR), PX = prog(VS_BOX, FS_GEAR), PF = prog(VS_FLOOR, FS_FLOOR);
const buf = (data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
const attr = (pr, name, b, size, div = 0) => { const l = pr.a(name); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, div); };
// unit sphere for the machine parts
const SPH = (() => { const P = [], I = [], S = 28, R = 10;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const t = Math.PI * i / R, f = 2 * Math.PI * j / S; P.push(Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)); }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  return { P: new Float32Array(P), I: new Uint16Array(I) }; })();
const CUBE = (() => { const G = [-1, -.97, -.85, -.5, 0, .5, .85, .97, 1], n = G.length, P = [], I = [];
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const b = P.length / 3;
    for (const u of G) for (const v of G) { const p = [0, 0, 0]; p[ax] = sg; p[(ax + 1) % 3] = u; p[(ax + 2) % 3] = v; P.push(...p); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const a = b + i * n + j; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
  return { P: new Float32Array(P), I: new Uint16Array(I) }; })();
const GEARC = { steel: [.21, .21, .22], frame: [.36, .37, .39], silver: [.60, .61, .63], shell: [.22, .22, .23], pad: [.13, .13, .135], padr: [.40, .07, .08], plate: [.15, .15, .155], hole: [.03, .03, .03], sign: [.55, .56, .58], cable: [.30, .30, .31],
  bar: [.78, .79, .81], grip: [.07, .07, .07], foam: [.16, .16, .17], mat: [.55, .57, .60], wood: [.80, .62, .40], pin: [.95, .66, .10], orange: [.90, .30, .08], ball: [.22, .25, .48], screen: [.10, .42, .36], floor: [.9, .9, .9] };


const SHARED = [['aP', buf(MAN.pos), 3], ['aN', buf(MAN.nPos), 3], ['aB', buf(MAN.bone), 4], ['aW', buf(MAN.weight), 4], ['aL', buf(MAN.look), 1], ['aU', buf(MAN.uv), 2]], TRI = buf(MAN.tri, gl.ELEMENT_ARRAY_BUFFER);
const SKIN = [[MAN.fist, MAN.nFist], [MAN.hook, MAN.nHook]].map(([p, n]) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [a, b, k] of [...SHARED, ['aP2', buf(p), 3], ['aN2', buf(n), 3]]) attr(PB, a, b, k); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, TRI); return v; }); // one man serves every exercise, with two grips
const SKINPIC = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, SKINPIC); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, PIC.image);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const S = { gvao: gl.createVertexArray(), xvao: gl.createVertexArray(), gb: {}, xb: {}, nBox: 0, fist: [0, 0], q: new Float32Array(15 * 4), t: new Float32Array(15 * 4), act: new Float32Array(32) };
for (const k of 'ABRC') S.gb[k] = gl.createBuffer();
for (const k of 'CXYHK') S.xb[k] = gl.createBuffer();
gl.bindVertexArray(S.gvao); attr(PG, 'aP', buf(SPH.P), 3); buf(SPH.I, gl.ELEMENT_ARRAY_BUFFER);
attr(PG, 'iA', S.gb.A, 3, 1); attr(PG, 'iB', S.gb.B, 3, 1); attr(PG, 'iR', S.gb.R, 2, 1); attr(PG, 'iC', S.gb.C, 3, 1);
gl.bindVertexArray(S.xvao); attr(PX, 'aP', buf(CUBE.P), 3); buf(CUBE.I, gl.ELEMENT_ARRAY_BUFFER);
attr(PX, 'iC', S.xb.C, 3, 1); attr(PX, 'iX', S.xb.X, 3, 1); attr(PX, 'iY', S.xb.Y, 3, 1); attr(PX, 'iH', S.xb.H, 4, 1); attr(PX, 'iCol', S.xb.K, 3, 1);
const FLOOR = gl.createVertexArray(); gl.bindVertexArray(FLOOR); attr(PF, 'aP', buf(new Float32Array([-300, -300, 300, -300, -300, 300, 300, 300])), 2); gl.bindVertexArray(null);
function persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
function look(e, c) { const z = nrm(sub(e, c)), x = nrm(cross([0, 1, 0], z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
const m4 = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };

return { gl, draw({ w, h, prims: all, act, pose, p, floorY, box, yaw, pitch, zoom, panX, panY }) {
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } // only grows: small tiles use a corner of it
  const cur = all.filter(p => BODY[p.m]);
  S.act.fill(0); HUMAN.muscles.forEach((m, i) => { S.act[i] = act[m] || 0; });
  const gearAll = all.filter(p => !BODY[p.m] && p.m !== 'floor'), boxes = gearAll.filter(p => p.bx), gear = gearAll.filter(p => !p.bx), hold = holdOf(pose);
  bones(cur, gear, pose.under, S, hold); follow(pose, p, S); pinHands(S, gear, cur, hold);
  const A = new Float32Array(gear.length * 3), B = new Float32Array(gear.length * 3), R = new Float32Array(gear.length * 2), C = new Float32Array(gear.length * 3);
  gear.forEach((p, i) => { A.set(p.a, i * 3); B.set(p.b, i * 3); R.set(p.m === 'plate' || p.m === 'shell' ? [-p.ra, -p.rb] : [p.ra, p.rb], i * 2); C.set(GEARC[p.m] || GEARC.steel, i * 3); });
  for (const [k, d] of [['A', A], ['B', B], ['R', R], ['C', C]]) { gl.bindBuffer(gl.ARRAY_BUFFER, S.gb[k]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }
  { const n = boxes.length, BC = new Float32Array(n * 3), BX = new Float32Array(n * 3), BY = new Float32Array(n * 3), BH = new Float32Array(n * 4), BK = new Float32Array(n * 3);
    boxes.forEach((p, i) => { const [x, y] = Poses.boxAxes(p), hl = len(sub(p.b, p.a)) / 2, [hw, hd] = p.bx, hy = hl < .5 ? Math.min(hw, hd) : /^pad/.test(p.m) ? hl + hd : hl; /* cushions run past their end points, like the round pads did */
      BC.set(mul(add(p.a, p.b), .5), i * 3); BX.set(x, i * 3); BY.set(y, i * 3);
      BH.set([hw, hy, hd, Math.min(hw, hy, hd) * (/^pad/.test(p.m) ? .75 : p.m === 'shell' ? .5 : .3)], i * 4); BK.set(GEARC[p.m] || GEARC.steel, i * 3); });
    for (const [k, d] of [['C', BC], ['X', BX], ['Y', BY], ['H', BH], ['K', BK]]) { gl.bindBuffer(gl.ARRAY_BUFFER, S.xb[k]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }
    S.nBox = n; }
  // camera: frame the movement's box
  const c0 = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 0], fov = 0.55, asp = w / h;
  const dist = 1.08 * Math.max((box.y1 - box.y0) / 2, (box.x1 - box.x0) / 2 / asp) / Math.tan(fov / 2) / zoom;
  const dir = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], rt = nrm(cross([0, 1, 0], dir)), up = cross(dir, rt);
  const c = sub(sub(c0, mul(rt, panX)), mul(up, panY)), eye = add(c, mul(dir, dist));
  const V = look(eye, c), PV = m4(persp(fov, asp, dist * .2, dist * 4), V), V3 = [V[0], V[1], V[2], V[4], V[5], V[6], V[8], V[9], V[10]];
  gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  gl.useProgram(PB.p); gl.uniformMatrix4fv(PB.u.uPV, false, PV); gl.uniformMatrix3fv(PB.u.uV, false, V3);
  gl.uniform4fv(PB.u.uQ, S.q); gl.uniform4fv(PB.u.uT, S.t); gl.uniform1fv(PB.u.uAct, S.act); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SKINPIC); gl.uniform1i(PB.u.uGroup, 0); gl.uniform2f(PB.u.uFist, S.fist[0], S.fist[1]);
  const [nod, tilt] = cur.find(p => p.head)?.head || [0, 0], hq = qMul([Math.sin(nod / 2), 0, 0, Math.cos(nod / 2)], [0, 0, Math.sin(tilt / 2), Math.cos(tilt / 2)]); gl.uniform4f(PB.u.uHead, ...hq);
  gl.uniform3f(PB.u.uBend, ...S.bend); gl.bindVertexArray(SKIN[pose.hook ? 1 : 0]); gl.drawElements(gl.TRIANGLES, MAN.tri.length, gl.UNSIGNED_SHORT, 0);
  if (gear.length) { gl.useProgram(PG.p); gl.uniform1f(PG.u.uRim, .35); gl.uniformMatrix4fv(PG.u.uPV, false, PV); gl.uniformMatrix3fv(PG.u.uV, false, V3);
    gl.bindVertexArray(S.gvao); gl.drawElementsInstanced(gl.TRIANGLES, SPH.I.length, gl.UNSIGNED_SHORT, 0, gear.length); }
  if (S.nBox) { gl.useProgram(PX.p); gl.uniform1f(PX.u.uRim, .12); gl.uniformMatrix4fv(PX.u.uPV, false, PV); gl.uniformMatrix3fv(PX.u.uV, false, V3);
    gl.bindVertexArray(S.xvao); gl.drawElementsInstanced(gl.TRIANGLES, CUBE.I.length, gl.UNSIGNED_SHORT, 0, S.nBox); }
  // soft contact shadow: blobs under the body and the machine's feet
  const blobs = new Float32Array(64 * 4); let nb = 0;
  for (const p of cur.concat(gearAll)) { if (nb >= 64) break; const m = mul(add(p.a, p.b), .5), y = Math.max(0, Math.min(p.a[1], p.b[1]) - Math.max(p.ra, p.rb) - floorY);
    if (y > 60) continue; blobs.set([m[0], m[2], Math.max(p.ra, p.rb) * 1.4 + y * 0.35, Math.exp(-y / 22)], nb++ * 4); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.u.uPV, false, PV); gl.uniform1f(PF.u.uY, floorY + 0.2); gl.uniform4fv(PF.u.uS, blobs); gl.uniform1i(PF.u.uNS, nb); gl.uniform2f(PF.u.uC, c[0], c[2]);
  gl.bindVertexArray(FLOOR); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
  gl.bindVertexArray(null);
  return { canvas: cv, upp: 2 * dist * Math.tan(fov / 2) / h };
} };
}

let PIC = null; // the skin picture takes a moment to open: until then draw() answers 'wait'
function picture() {
  if (!PIC) { PIC = { image: new Image() }; PIC.image.onload = () => { PIC.ready = true; }; PIC.image.onerror = () => { PIC.bad = true; }; PIC.image.src = 'data:image/png;base64,' + HUMAN.group; }
  if (PIC.bad) throw new Error('the skin picture does not open'); return PIC.ready;
}
let E; // undefined: not tried yet, null: this browser can't
globalThis.Body3D = { holdOf, limbs(prims, under, hold, pose, p) { // where every limb is, for the tests
  const o = { fist: [0, 0], q: new Float32Array(60), t: new Float32Array(60) };
  const cur = prims.filter(p => BODY[p.m]), gear = prims.filter(p => !BODY[p.m] && p.m !== 'floor' && !p.bx);
  bones(cur, gear, under, o, hold);
  if (pose) { follow(pose, p, o); pinHands(o, gear, cur, hold || holdOf(pose)); }
  return o;
}, draw(o) {
  if (E && E.gl.isContextLost()) E = undefined; // a phone drops the 3D memory of a page left in the background: build it again
  if (E === undefined) try { if (globalThis.Image && !picture()) return 'wait'; E = engine(); } catch (e) { console.warn('3D figure off:', e.message); E = null; }
  return E ? E.draw(o) : null;
} };
})();
