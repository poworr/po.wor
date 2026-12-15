// The man and the machines in real 3D (WebGL2). One hidden canvas draws every figure; figure.js copies the picture.
// Body3D.draw({w, h, prims, act, under, floorY, box, yaw, pitch, zoom, panX, panY}) -> {canvas, upp} (upp: world units per pixel)
// or null when this browser can't (figure.js then draws its simple figure).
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
let MAN = null; const unpack = (() => { const H = HUMAN, tri = un64(H.tri, Uint16Array), cm = s => Float32Array.from(un64(s, Int16Array), v => v / 100);
  const norm = P => { const n = new Float32Array(P.length); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], at = k => [P[k], P[k + 1], P[k + 2]], f = cross(sub(at(b), at(a)), sub(at(c), at(a))); for (const k of [a, b, c]) for (let d = 0; d < 3; d++) n[k + d] += f[d]; }
    for (let i = 0; i < n.length; i += 3) n.set(nrm([n[i], n[i + 1], n[i + 2]]), i); return n; };
  const pos = cm(H.pos), fist = cm(H.fist);
  return { pos, fist, nPos: norm(pos), nFist: norm(fist), tri, bone: Float32Array.from(un64(H.bone, Uint8Array)), weight: Float32Array.from(un64(H.weight, Uint8Array), v => v / 255),
    mus: Float32Array.from(un64(H.mus, Uint8Array), (v, i) => (i % 4 < 2 ? v : v / 255)), look: Float32Array.from(un64(H.look, Uint8Array), (v, i) => (i % 4 === 2 ? v / 255 : v / 127.5 - 1)) }; });
// axes of a limb: y along it, x to a known side
const axes = (y, side) => { const x = nrm(sub(side, mul(y, dot(side, y)))); return [x, y, cross(x, y)]; };
const turn = (b0, b1) => { const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // rotation from one set of axes to another
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) R[r][c] += b1[k][r] * b0[k][c];
  return qFromMat(R); };
const half = (a, b) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((x, i) => x + s * b[i]), l = Math.hypot(...q); return q.map(x => x / l); };
// what a hand holds: the line of the nearest bar or handle, or nothing
function held(h, gear) { let best = null, bd = 5.5;
  for (const p of gear) { if (p.m !== 'grip' && p.m !== 'bar') continue; const ab = sub(p.b, p.a), l = len(ab); if (l < 3) continue;
    const t = clamp(dot(sub(h, p.a), ab) / (l * l), 0, 1), d = len(sub(h, add(p.a, mul(ab, t)))); if (d < bd) { bd = d; best = mul(ab, 1 / l); } }
  return best; }
// joints of this frame (from the shapes body() made) -> one turn + offset per limb
function bones(cur, gear, under, out) {
  const g = {}; for (const p of cur) (g[p.g] = g[p.g] || []).push(p);
  const R = HUMAN.rest, Q = {}, at = {}, mid = p => mul(add(p.a, p.b), .5), ribs = g.T.filter(p => p.ra === 11.5 && p.rb === 13.5).sort((a, b) => 0);
  const [l, r] = ribs, upv = nrm(add(sub(l.b, l.a), sub(r.b, r.a))); let side = sub(mid(r), mid(l)); side = nrm(sub(side, mul(upv, dot(side, upv))));
  Q.T = turn([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [side, upv, cross(side, upv)]);
  const hips = g.T.find(p => p.m === 'shorts' && p.ra === 13); at.T = sub(mid(hips), qRot(Q.T, R.T.o));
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
    const wr = add(F.a, mul(fd, 22.8)), hy = nrm(sub(H.b, H.a)), grip = held(add(wr, mul(hy, R['H' + i].grip)), gear), ry = grip ? R['H' + i].yg : R['H' + i].y;
    const flat = qMul(qArc(nrm(qRot(Q['F' + i], ry)), hy), Q['F' + i]); let q = flat;
    const k0 = qRot(flat, R['H' + i].x);
    if (grip) { let k = nrm(sub(grip, mul(hy, dot(grip, hy)))); const want = under ? mul(k0, -1) : k0; if (dot(k, want) < 0) k = mul(k, -1);
      if (len(sub(grip, mul(hy, dot(grip, hy)))) > .3) q = turn(axes(ry, R['H' + i].x), axes(hy, k)); }
    else if (H.palm || dot(hy, fd) < .9) q = turn(axes(ry, R['H' + i].x), axes(hy, mul(cross(H.palm ? mul(H.palm, -1) : [0, 1, 0], hy), i ? 1 : -1))); // palm on a wall or the body, or down on the floor
    set('H' + i, q, wr); set('W' + i, half(Q['F' + i], qMul(qArc(nrm(qRot(q, ry)), fd), q)), F.a);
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
    float dif = max(dot(n, L1), 0.0), fil = max(dot(n, L2), 0.0), amb = 0.46 + 0.10 * n.y, spec = pow(max(dot(n, H), 0.0), 28.0);
    float edge = 1.0 - 0.35 * uRim * pow(1.0 - max(dot(n, v), 0.0), 3.0); // a darker outline, like a drawn figure
    return (base * (amb + 0.62 * dif + 0.20 * fil) + 0.10 * spec) * edge;
  }`;
const VS_BODY = `#version 300 es
  in vec3 aP; in vec3 aN; in vec3 aP2; in vec3 aN2; in vec4 aB; in vec4 aW; in vec4 aM; in vec4 aL;
  uniform mat4 uPV; uniform mat3 uV; uniform vec4 uQ[15]; uniform vec4 uT[15]; uniform float uAct[32]; uniform vec2 uFist; uniform vec4 uHead;
  out vec3 vN; out float vH; out float vCav; out vec3 vK; out vec3 vR; out vec3 vP;
  vec3 rot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
  void main() {
    float f = aP.x < 0.0 ? uFist.x : uFist.y; vec3 p0 = mix(aP, aP2, f), n0 = mix(aN, aN2, f), p = vec3(0), n = vec3(0);
    vec4 hq = normalize(mix(vec4(0, 0, 0, 1), uHead, smoothstep(140.0, 152.0, p0.y))); vec3 neck = vec3(0, 142, -1); p0 = rot(hq, p0 - neck) + neck; n0 = rot(hq, n0); // nod and tilt
    for (int i = 0; i < 4; i++) { int b = int(aB[i]); float w = aW[i]; p += w * (rot(uQ[b], p0) + uT[b].xyz); n += w * rot(uQ[b], n0); }
    vN = uV * normalize(n); vH = uAct[int(aM.x)] * aM.z + uAct[int(aM.y)] * aM.w; vCav = aL.w;
    vK = aL.xyz; vR = vec3(abs(aP.x), aP.yz); vP = uV * p; gl_Position = uPV * vec4(p, 1.0);
  }`;
const FS_BODY = `#version 300 es
  precision highp float; in vec3 vN; in float vH; in float vCav; in vec3 vK; in vec3 vR; in vec3 vP; out vec4 o; ${LIGHTS}
  // shortcut: every pixel looks at every muscle line, bake them into a texture if a phone gets slow
  const int NL = ${HUMAN.lines.length / 8}; uniform vec4 uLine[NL * 2]; uniform vec3 uIris; uniform vec3 uBrow[3];
  float line(vec3 p, vec4 a, vec4 b) { vec3 d = b.xyz - a.xyz; float t = clamp(dot(p - a.xyz, d) / dot(d, d), 0.0, 1.0), f = 1.0 - mix(a.w, b.w, t); vec3 e = p - a.xyz - d * t; return dot(e, e) + 5.0 * f * f * f * f; }
  float seg(vec3 p, vec3 a, vec3 b) { vec3 d = b - a, e = p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return dot(e, e); }
  void main() { vec3 n = normalize(vN); float h = clamp(vH, 0.0, 1.0), sum = 0.0, d = 1e3;
    if (vK.x < 0.04 && vK.y < 0.5) for (int i = 0; i < NL; i++) { float l = line(vR, uLine[i * 2], uLine[i * 2 + 1]); d = min(d, l); sum += exp(-l * 1.25); }
    float skin = 1.0 - smoothstep(-0.04, 0.04, vK.x), wide = pow(sum + 1e-9, 0.25) * skin /* soft maximum: no creases where lines meet */, thin = exp(-d / 0.30) * skin, z = -0.42 * wide - 0.07 * thin;
    vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); // tilt the light along the groove
    n = normalize(abs(det) * n - sign(det) * (dFdx(z) * r1 + dFdy(z) * r2));
    vec3 c = mix(vec3(0.90, 0.90, 0.91), vec3(0.93, 0.36, 0.16), h * 0.92); // light grey skin, orange where it works
    c *= (1.0 + 0.16 * min(vCav, 0.0)) * (1.0 - 0.16 * wide - 0.20 * thin);
    float br = min(seg(vR, uBrow[0], uBrow[1]), seg(vR, uBrow[1], uBrow[2])); c = mix(c, vec3(0.2), 0.85 * (1.0 - smoothstep(0.05, 0.16, br)));
    c = mix(c, vec3(0.15, 0.15, 0.16), smoothstep(-0.04, 0.04, vK.x)); c = mix(c, vec3(0.13, 0.12, 0.12), smoothstep(-0.08, 0.08, vK.y)); c = mix(c, mix(vec3(0.95), vec3(0.12), 1.0 - smoothstep(0.48, 0.6, length(vR - uIris))), vK.z);
    o = vec4(shade(c, n, vec3(0, 0, 1)), 1.0); }`;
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
  void main() { o = vec4(shade(vC, normalize(vN), vec3(0, 0, 1)), 1.0); }`;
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
const GEARC = { steel: [.52, .53, .55], pad: [.10, .10, .11], plate: [.12, .12, .13], cable: [.35, .35, .36], bar: [.62, .63, .65], grip: [.10, .10, .10], foam: [.16, .16, .17], floor: [.9, .9, .9], mat: [.55, .57, .60] };


const SKIN = gl.createVertexArray(); gl.bindVertexArray(SKIN); // one man serves every exercise
for (const [n, d, k] of [['aP', MAN.pos, 3], ['aN', MAN.nPos, 3], ['aP2', MAN.fist, 3], ['aN2', MAN.nFist, 3], ['aB', MAN.bone, 4], ['aW', MAN.weight, 4], ['aM', MAN.mus, 4], ['aL', MAN.look, 4]]) attr(PB, n, buf(d), k);
buf(MAN.tri, gl.ELEMENT_ARRAY_BUFFER);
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

return { gl, draw({ w, h, prims: all, act, under, floorY, box, yaw, pitch, zoom, panX, panY }) {
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); } // only grows: small tiles use a corner of it
  const cur = all.filter(p => BODY[p.m]);
  S.act.fill(0); HUMAN.muscles.forEach((m, i) => { S.act[i] = act[m] || 0; });
  const gearAll = all.filter(p => !BODY[p.m] && p.m !== 'floor'), boxes = gearAll.filter(p => p.bx), gear = gearAll.filter(p => !p.bx); bones(cur, gear, under, S); const A = new Float32Array(gear.length * 3), B = new Float32Array(gear.length * 3), R = new Float32Array(gear.length * 2), C = new Float32Array(gear.length * 3);
  gear.forEach((p, i) => { A.set(p.a, i * 3); B.set(p.b, i * 3); R.set(p.m === 'plate' ? [-p.ra, -p.rb] : [p.ra, p.rb], i * 2); C.set(GEARC[p.m] || GEARC.steel, i * 3); });
  for (const [k, d] of [['A', A], ['B', B], ['R', R], ['C', C]]) { gl.bindBuffer(gl.ARRAY_BUFFER, S.gb[k]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }
  { const n = boxes.length, BC = new Float32Array(n * 3), BX = new Float32Array(n * 3), BY = new Float32Array(n * 3), BH = new Float32Array(n * 4), BK = new Float32Array(n * 3);
    boxes.forEach((p, i) => { const [x, y] = Poses.boxAxes(p), hl = len(sub(p.b, p.a)) / 2, [hw, hd] = p.bx, hy = hl < .5 ? Math.min(hw, hd) : p.m === 'pad' ? hl + hd : hl; /* cushions run past their end points, like the round pads did */
      BC.set(mul(add(p.a, p.b), .5), i * 3); BX.set(x, i * 3); BY.set(y, i * 3);
      BH.set([hw, hy, hd, Math.min(hw, hy, hd) * (p.m === 'pad' ? .75 : .3)], i * 4); BK.set(GEARC[p.m] || GEARC.steel, i * 3); });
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
  gl.useProgram(PB.p); gl.uniform1f(PB.u.uRim, 1); gl.uniformMatrix4fv(PB.u.uPV, false, PV); gl.uniformMatrix3fv(PB.u.uV, false, V3);
  gl.uniform4fv(PB.u.uQ, S.q); gl.uniform4fv(PB.u.uT, S.t); gl.uniform1fv(PB.u.uAct, S.act); gl.uniform4fv(PB.u.uLine, HUMAN.lines); gl.uniform3fv(PB.u.uIris, HUMAN.iris); gl.uniform3fv(PB.u.uBrow, HUMAN.brow); gl.uniform2f(PB.u.uFist, S.fist[0], S.fist[1]);
  const [nod, tilt] = cur.find(p => p.head)?.head || [0, 0], hq = qMul([Math.sin(nod / 2), 0, 0, Math.cos(nod / 2)], [0, 0, Math.sin(tilt / 2), Math.cos(tilt / 2)]); gl.uniform4f(PB.u.uHead, ...hq);
  gl.bindVertexArray(SKIN); gl.drawElements(gl.TRIANGLES, MAN.tri.length, gl.UNSIGNED_SHORT, 0);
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

let E; // undefined: not tried yet, null: this browser can't
globalThis.Body3D = { draw(o) {
  if (E && E.gl.isContextLost()) E = undefined; // a phone drops the 3D memory of a page left in the background: build it again
  if (E === undefined) try { E = engine(); } catch (e) { console.warn('3D figure off:', e.message); E = null; }
  return E ? E.draw(o) : null;
} };
})();
