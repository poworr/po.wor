// Exercises as moving figures: machine parts + body keyframes. Needs figure.js loaded first.
// poseFor(exerciseName) -> poseSet | null (see figure.js for the shape)
(function () {
const { add, sub, mul, dot, len, nrm, mix, clamp, ease, rotX, ik } = globalThis.Fig.V;

// ---- lat pulldown: seated, wide grip, bar to upper chest; seen from behind ----
// grips: hand spread at the top and bottom, where the bar ends (height, in front), elbow path, lean back
const GRIPS = {
  wide: { half: [40, 35], end: [53, 10], pole: s => [s, -0.7, -0.6], lean: 0.24 },          // elbows out and down, bar to the chin
  close: { half: [6, 6], end: [50, 21], pole: s => [s * 0.45, -1, 0.35], lean: 0.32, v: true }, // V-handle: elbows down and in, to the upper chest
  reverse: { half: [17, 17], end: [52, 13], pole: s => [s * 0.35, -1, 0.45], lean: 0.28 },  // palms toward you: elbows forward, to the upper chest
};
function pulldownBuild(p, g = GRIPS.wide, low = false) {
  const prims = [], { P, S } = pen(prims);
  const startY = g.v ? 93 : 103;
  const barY = startY - (startY - g.end[0]) * p, barZ = 5 + (g.end[1] - 5) * p + (g.v ? 7 * Math.sin(Math.PI * p) : 0), half = g.half[0] + (g.half[1] - g.half[0]) * p;
  const B = body(prims, { pel: [0, 0, 0], lean: -p * g.lean, hands: SIDES.map(s => [s * half, barY, barZ]), elbows: SIDES.map(g.pole),
    feet: [[-14, -49, 40], [14, -49, 40]], knees: [[-.2, 0, 1], [.2, 0, 1]] }), kn = mid(B.kn[0], B.kn[1]);

  // bar, cable, frame, seat, knee pad, weight stack
  const by = barY + 1, top = 150, fz = -34;
  if (g.v) for (const s of [-1, 1]) { // V-handle: two grips side by side, palms facing
    const a = .4 * p, e = k => [s * 6.5, by - k * Math.sin(a), barZ + k * Math.cos(a)]; // the handle tips with the forearms
    for (const k of [-6.5, 6.5]) P([0, by + 13, barZ], e(k), 1, 1, 'plate');
    P(e(-6.5), e(6.5), 2.3, 2.3, 'grip');
  } else {
    P([-41, by, barZ], [41, by, barZ], 2.4, 2.4, 'bar');
    for (const s of [-1, 1]) {
      P([s * 41, by, barZ], [s * 54, by - 8, barZ], 2.4, 2.4, 'bar');
      P([s * 28, by, barZ], [s * 41, by, barZ], 2.3, 2.3, 'grip');
    }
  }
  P([0, by + (g.v ? 13 : 0), barZ], [0, top, barZ], 1.1, 1.1, 'cable');
  // he faces the stack: an arch tower (photos/latpd.jpg) or the closed one with a slanted boom and a long bench (photos/latlow.jpg)
  const lift = 34 * p, kz = kn[2] - 6, ky = kn[1] + 15.9, room = []; S([0, top, barZ], 4.5, 'plate');
  const F = -55, G = (a, b, ra, rb, m) => { const o = { a: add(a, [0, F, 0]), b: add(b, [0, F, 0]), ra, rb, m }; if (m === 'steel' && len(sub(b, a)) > 10) o.bx = [ra, rb]; prims.push(o); return o; }; // floor at 0, like the other machines
  for (const s of [-1, 1]) { G([s * 5, ky - F, kz], [s * 24, ky - F, kz], 6.5, 6.5, 'pad'); G([s * 24, ky - F, kz], [s * 25, ky - F, kz], 3, 3, 'bar'); }
  if (low) {
    shell(G, 0, 92, { ax: 'x', w: 22, h: 165, lift }); path(G, [[0, 150, 78], [0, 208, barZ + 4]], 5, 5); box(G, [-4, 205, barZ], [4, 205, barZ], 6, 5, 'steel', [0, 0, 1]);
    box(G, [0, 42.8, -40], [0, 42.8, 22], 14, 4, 'pad', [1, 0, 0]); path(G, [[0, 36, -34], [0, 3, -40], [0, 3, 84]], 3.2, 3.2, 'steel', 8); tube(G, [0, 36, -34], [0, 36, 76], 3.2); foot(G, 0, -42); tube(G, [0, 34, kz + 6], [0, ky - F, kz], 3);
    for (const s of [-1, 1]) { path(G, [[s * 18, 30, 92], [s * 30, 4, 104]], 2.8, 2.8); foot(G, s * 31, 105); }
  } else {
    arch(G, 0, 84, { w: 19, h: 208, lift }); box(G, [0, 205, 66], [0, 205, barZ - 5], 4.5, 5, 'steel'); box(G, [0, 203, barZ], [0, 211, barZ], 6, 7, 'steel');
    box(G, [0, 42, -14], [0, 42, 22], 15, 4.5, 'pad', [1, 0, 0]); path(G, [[0, 37, -6], [0, 4, -12], [0, 4, 66]], 4.5, 4, 'steel', 10); tube(G, [0, ky - F, kz], [0, ky - F - 4, 66], 3); foot(G, 0, -10);
    for (const s of [-1, 1]) { path(G, [[s * 5, 42, 100], [s * 26, 4, 106]], 3, 3); foot(G, s * 28, 108); }
  }
  return prims;
}

const pulldown = (g, arms, low) => ({
  view: { yaw: Math.PI - 0.85, pitch: 0.14, box: { x0: -78, x1: 92, y0: -62, y1: 162 } },
  cycle: 3.6,
  frame(t) {
    let p, label, color;
    if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
    else if (t < 1.4) { p = ease(t - .4); label = 'PULL ↓'; color = '#ff3b30'; }
    else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ff3b30'; }
    else { p = 1 - ease((t - 1.9) / 1.7); label = 'SLOW UP ↑'; color = '#555555'; }
    return { p, label, color, act: { 'upper-back': 1, biceps: arms, deltoids: .35, forearm: .3, trapezius: .25 } }; // the working muscles stay coloured all the time
  },
  build: p => pulldownBuild(p, g, low),
});
const PULLDOWN = pulldown(GRIPS.wide, 0.6);

// =====================================================================================
// Every other exercise: one shared body + a move (keyframed joints) + its equipment.
// Coordinates: y up (floor at 0), z = the way the body faces, x = sideways.
// Torso-local: y up the spine from the pelvis, z out of the chest.
// =====================================================================================
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; };
const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
const SIDES = [-1, 1];
const tdir = (j, v) => rotY(rotX(rotZ(rotY(v, j.roll || 0), j.side || 0), -(j.lean || 0)), j.twist || 0);
// a spine that bends: j.bend = [round forward (+) or arch back (-), lean sideways, turn], all growing evenly from the hips to the shoulders.
// body3d.js bends the skin with the same formula, change both together
const SPINE = 51;
function curve(j, v) {
  if (!j.bend) return v;
  const [f, sd, tn] = j.bend, b = Math.hypot(f, sd), t = clamp(v[1] / SPINE, 0, 1), u = b > 1e-4 ? [-sd / b, 0, f / b] : [0, 0, 1], a = b * t;
  const past = Math.max(0, v[1] - SPINE), r = b > 1e-4 ? SPINE / b : 0;
  const c = v[1] <= 0 || !r ? [0, v[1], 0] : add([0, r * Math.sin(a) + past * Math.cos(a), 0], mul(u, r * (1 - Math.cos(a)) + past * Math.sin(a)));
  const q = rotY([v[0], 0, v[2]], (tn || 0) * t), k = dot(q, u); return add(c, add(q, [u[0] * k * (Math.cos(a) - 1), -k * Math.sin(a), u[2] * k * (Math.cos(a) - 1)]));
}
const tw = (j, v) => add(j.pel, tdir(j, curve(j, v)));
const perp = (v, axis, fb) => { const a = nrm(axis), q = sub(v, mul(a, dot(v, a))); return len(q) > 1e-3 ? nrm(q) : fb; };
const pen = prims => {
  const P = (a, b, ra, rb, m, mus) => { const o = { a, b, ra, rb, m, mus }; if (m === 'steel' && len(sub(b, a)) > 10) o.bx = [ra, rb]; prims.push(o); return o; }; // long steel = square tube
  return { P, S: (c, r, m, mus) => P(c, c, r, r, m, mus) };
};

// j = {pel, lean, side?, twist?, hands:[L,R], elbows:[pole,pole], feet:[L,R], knees:[pole,pole], toes?:[dir,dir], nod?}
// returns joint positions the equipment can hold on to
function body(prims, j) {
  const { P, S } = pen(prims), T = v => tw(j, v), out = { sh: [], el: [], hd: [], hip: [], kn: [], an: [], palms: [] };
  let n0 = prims.length; const tag = g => { for (; n0 < prims.length; n0++) prims[n0].g = g; }; // which limb a shape belongs to (its bone in the 3D body)
  for (const s of SIDES) {
    P(T([s * 6, 12, -1]), T([s * 7, 42, 0]), 11.5, 13.5, 'skin');                       // rib cage
    P(T([s * 3, 45, 8]), T([s * 14, 46, 6.5]), 7.5, 7.5, 'skin', 'chest');              // pecs
    P(T([s * 16, 45, -4]), T([s * 10, 20, -3]), 7.5, 4, 'skin', 'upper-back');          // lats
    P(T([s * 7, 44, -10]), T([s * 5, 31, -10]), 5.5, 4.5, 'skin', 'upper-back');        // mid back
    const up = (j.shrug || 0) * 7;
    P(T([s * 5, 58 + up * .6, -2]), T([s * 16, 54 + up, -2]), 6, 5.5, 'skin', 'trapezius'); // traps
    P(T([s * 3.5, 9, -9]), T([s * 3.5, 26, -9]), 4.6, 4, 'skin', 'lower-back');         // spinal erectors
    P(T([s * 15, 15, 2]), T([s * 15.5, 31, 1]), 5.4, 5, 'skin', 'obliques');            // obliques
    S(T([s * 21, 51 + up, -1]), 7.5, 'skin', 'deltoids');                               // shoulders
    for (const y of [14, 21, 28, 35]) S(T([s * 4.3, y, 9.8]), 3.9, 'skin', 'abs');      // abs
    for (const y of [27, 32.5, 38]) P(T([s * 15.5, y, 5]), T([s * 12.5, y - 3, 9]), 2.6, 2, 'skin'); // ribs under the chest (serratus)
    S(T([s * 19.5, 50 + (j.shrug || 0) * 7, 4]), 5.6, 'skin', 'deltoids');              // front of the shoulder
    P(T([s * 7.6, 72.5, -1]), T([s * 7.4, 70, -.4]), 1.5, 1.2, 'skin');                 // ears
    S(T([s * 7, -2, -8]), 9.5, 'shorts', 'gluteal');                                    // glutes
  }
  P(T([0, 2, 1]), T([0, 16, 1]), 12.5, 12.5, 'skin');                                   // belly
  P(T([0, 52, -1]), T([0, 63, 0]), 5.5, 5, 'skin', 'neck');                             // neck
  P(T([0, 74, -2.5]), T([0, 73, 1.6]), 8.4, 7.8, 'skin'); P(T([0, 68, 2.2]), T([0, 64.6, 4.6]), 6.2, 4.2, 'skin'); // skull, jaw
  S(T([0, 75.5, -2.8]), 8.6, 'hair').head = j.head; P(T([0, 71.6, 8.6]), T([0, 69.4, 9.8]), .9, 1.4, 'skin');                  // hair, nose
  Object.assign(P(T([-9, 0, 0]), T([9, 0, 0]), 13, 13, 'shorts'), { axes: [tdir(j, [1, 0, 0]), tdir(j, [0, 1, 0])], bend: j.bend }); // hips

  tag('T');
  SIDES.forEach((s, i) => {
    // arm: elbow from IK; biceps away from the elbow point, triceps on it
    // the shoulder blade goes with the arm: up when it reaches overhead, forward when it reaches out, back when it pulls
    const s0 = T([s * 20, 51, 0]), to = sub(j.hands[i], s0), far = Math.min(1, len(to) / 57) ** 2, ax = v => sub(T(add([0, 60, 0], v)), T([0, 60, 0])), go = v => dot(nrm(to), ax(v)) * far;
    const sh = T([s * 20, 51 + (j.shrug || 0) * 7 + 4.5 * Math.max(0, go([0, 1, 0])), 3.2 * go([0, 0, 1])]), [el, wr] = ik(sh, j.hands[i], 27, 30, j.elbows[i]);
    const back = perp(j.elbows[i], sub(el, sh), tdir(j, [0, 0, -1])), f = sub(wr, el);
    P(sh, el, 5.6, 4.4, 'skin');
    P(add(mix(sh, el, .3), mul(back, -2.4)), add(mix(sh, el, .75), mul(back, -2.2)), 5, 4.2, 'skin', 'biceps');
    P(add(mix(sh, el, .2), mul(back, 2.4)), add(mix(sh, el, .7), mul(back, 2.2)), 4.6, 4, 'skin', 'triceps');
    tag('A' + i);
    P(el, wr, 4.6, 3.1, 'skin');
    P(el, mix(el, wr, .45), 5.2, 4.4, 'skin', 'forearm');
    tag('F' + i);
    let fd = nrm(f); const dip = (3 - wr[1]) / 7.5; // hands resting on the floor bend flat instead of going through it
    const flat = j.palms && j.palms[i]; // {d: where the fingers point, n: what the palm faces}
    if (flat) fd = nrm(mix(nrm(f), nrm(flat.d), flat.k == null ? 1 : flat.k)); else if (fd[1] < dip) { const fl = tdir(j, [0, .3, 1]), h = nrm([fd[0] + fl[0] * .5, 0, fd[2] + fl[2] * .5]), y = clamp(dip, -1, 0); fd = add(mul(h, Math.sqrt(1 - y * y)), [0, y, 0]); }
    const hd = add(wr, mul(fd, 2.5)), thumb = perp(tdir(j, [0, 0, 1]), f, [0, 0, 1]);
    const palm = P(wr, add(wr, mul(fd, 5)), 3, 3.5, 'skin'); if (flat) palm.palm = nrm(flat.n); P(add(hd, mul(fd, 2)), add(hd, mul(fd, 5)), 3.2, 2.4, 'skin'); // palm, closed fingers
    if (flat?.chest) palm.support = { point: add(j.hands[i], mul(flat.n, 1.6)), normal: mul(flat.n, -1), fingers: perp(flat.d, flat.n, fd), curl: flat.curl, weight: flat.k };
    out.palms.push(palm);
    P(add(hd, mul(thumb, 2)), add(add(hd, mul(thumb, 3.2)), mul(fd, 2.5)), 1.7, 1.4, 'skin');                  // thumb
    tag('H' + i); out.sh.push(sh); out.el.push(el); out.hd.push(hd);

    // leg: quads on the knee side, hamstrings and calves behind, adductors inside
    const hip = T([s * 9.5, 0, 3]), [kn, an] = ik(hip, j.feet[i], 39, 43, j.knees[i]);
    const fr = perp(j.knees[i], sub(kn, hip), [0, 0, 1]), fr2 = perp(j.knees[i], sub(an, kn), [0, 0, 1]);
    const inner = perp([-s, 0, 0], sub(kn, hip), [-s, 0, 0]);
    P(hip, mix(hip, kn, .55), 11, 9, 'shorts');
    P(add(mix(hip, kn, .42), mul(fr, 2.2)), add(kn, mul(fr, 1)), 8.4, 6, 'skin', 'quadriceps');
    P(add(add(mix(hip, kn, .45), mul(fr, 2)), mul(inner, -3.4)), add(add(mix(hip, kn, .86), mul(fr, 1.8)), mul(inner, -2.6)), 6.4, 4.6, 'skin', 'quadriceps'); // outer thigh
    S(add(add(mix(hip, kn, .86), mul(fr, 2.2)), mul(inner, 3)), 4.6, 'skin', 'quadriceps');                                                                // teardrop above the knee
    P(add(mix(hip, kn, .5), mul(fr, -3)), add(mix(hip, kn, .92), mul(fr, -2)), 7, 5.2, 'skin', 'hamstring');
    P(add(mix(hip, kn, .45), mul(inner, 3)), add(mix(hip, kn, .8), mul(inner, 2.5)), 6, 4.4, 'skin', 'adductors');
    S(add(kn, mul(fr, .8)), 5.6, 'skin'); tag('U' + i);
    P(kn, an, 5.6, 3.6, 'skin');
    for (const k of [-1, 1]) P(add(add(mix(kn, an, .12), mul(fr2, -2.6)), mul(inner, k * 2.2)), add(add(mix(kn, an, k > 0 ? .62 : .56), mul(fr2, -1.2)), mul(inner, k)), 5, 3, 'skin', 'calves'); // two calf heads
    tag('L' + i);
    const toe = (j.toes && j.toes[i]) || [s * 1, -4, 12];
    P(sub(an, mul(nrm(toe), 3)), add(an, toe), 4.3, 3, 'shoe'); S(sub(an, mul(nrm(toe), 2)), 4.4, 'shoe'); // foot, heel
    tag('K' + i); out.hip.push(hip); out.kn.push(kn); out.an.push(an);
  });
  return out;
}

// ---- postures ----
const STAND = o => ({ pel: [0, 86, 0], lean: o.lean || 0, feet: [[-13, 6, 2], [13, 6, 2]], knees: [[-.15, 0, 1], [.15, 0, 1]] });
const SEAT = o => ({ pel: [0, 55, 0], lean: o.lean == null ? -0.08 : o.lean, feet: [[-16, 6, 40], [16, 6, 40]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
// on a bench: angle = how far the back is raised from flat (0 flat, .6 incline, <0 decline)
function LIE(o) {
  const a = o.angle || 0, lean = -(Math.PI / 2 - a);
  if (a < -0.1) return { pel: [0, 66, 0], lean, feet: [[-11, 56, 46], [11, 56, 46]], knees: [[-.1, 1, .3], [.1, 1, .3]], toes: [[-1, 4, 11], [1, 4, 11]] };
  if (a > 0.2) return { pel: [0, 55, 0], lean, head: o.head, feet: [[-19, 6, 42], [19, 6, 42]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
  return { pel: [0, 58, 0], lean, head: o.head, feet: [[-21, 6, 40], [21, 6, 40]], knees: [[-.3, 0, 1], [.3, 0, 1]] };
}
const REST = [-.3, 0]; // the head back on the cushion
const POS = { stand: STAND, seat: SEAT, lie: LIE };
const at = (j, s, v) => tw(j, [s * v[0], v[1], v[2]]);              // torso-local point, mirrored per side
const dirAt = (j, s, v) => tdir(j, [s * v[0], v[1], v[2]]);
const lerp3 = (a, b, p) => mix(a, b, p);
// hands move between two torso-local points (mirrored); one-arm moves keep the other hand still
function hands(j, o, p, from, to, pole0, pole1 = pole0) {
  j.hands = SIDES.map(s => (o.one && s < 0 ? at(j, s, o.rest || [18, 8, 10]) : at(j, s, lerp3(from, to, p))));
  j.elbows = SIDES.map(s => (o.one && s < 0 ? dirAt(j, s, [.3, 0, -1]) : dirAt(j, s, lerp3(pole0, pole1, p))));
  return j;
}
// long-arm moves: the hand swings round the shoulder, so the elbow keeps its angle instead of folding halfway
const swing = (a, b, p) => { const c = [20, 51, 0], u = sub(a, c), v = sub(b, c), la = len(u), lb = len(v), w = Math.acos(clamp(dot(u, v) / la / lb, -1, 1)), k = Math.sin(w); if (k < .01) return mix(a, b, p);
  return add(c, mul(add(mul(u, Math.sin((1 - p) * w) / k / la), mul(v, Math.sin(p * w) / k / lb)), la + (lb - la) * p)); };
// the elbow stays at E (torso-local) and the forearm swings round it: a = its angle above level, x = how far out the hand ends
const hinge = (j, o, E, a, x) => { const dx = (x - E[0]) / 30, c = Math.sqrt(1 - dx * dx); return hands(j, o, 0, add(E, mul([dx, Math.sin(a) * c, Math.cos(a) * c], 30)), [0, 0, 0], sub(E, [20, 51, 0])); };
const cup = j => { j.palms = SIDES.map(s => ({ d: [-s, .2, 0], n: [-s, .1, 0], k: .3 })); return j; }; // open hands on both sides of a plate
const hangBar = (j, z) => SIDES.map(s => { const sh = tw(j, [s * 20, 51, 0]); return [s * 26, sh[1] - Math.sqrt(56 ** 2 - 36 - (sh[2] - z) ** 2), z]; }); // straight arms down to a bar at depth z
const arc = (j, o, p, from, to, pole) => hands(j, o, 0, swing(from, to, p), [0, 0, 0], pole);
const mv = (labels, yaw, pitch, joints) => ({ labels, view: { yaw, pitch }, joints });
const w = (o, d) => (o.w == null ? d : o.w);

const PE = [17, 37.5, 26], PD = [0, -.5, .866], PN = [0, .866, .5]; // arm curl: the elbow on the cushion, the way the cushion slopes, the way it faces
const FP = { y: 146.5, z: -9, r: 43, grip: 27 }; // fixed machine pivot and grip radius
const MOVES = {
  // presses: flat / incline / decline / seated machine / standing cable (o.pos + o.angle)
  press: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.75, 0.32, (p, o) => {
    const j = POS[o.pos || 'lie'](o);
    const x = w(o, 34), x1 = o.in || x - 2;
    if (o.down) return hands(j, o, p, [x, 38, 20], [x1, 24, 47], [1, -.35, -.5]); // decline: forward and down, to the lower chest
    hands(j, o, p, [x, o.y0 || 43, o.z0 || 19], [x1, 49, Math.sqrt(56 ** 2 - (20 - x1) ** 2)], o.pole || [1, -.45, -.5]); // at the bottom the hand is right above the elbow
    if (o.bow) j.hands = SIDES.map((s, i) => add(j.hands[i], [s * o.bow * Math.sin(Math.PI * p), 0, 0])); // the dumbbells stay side by side all the way
    if (o.rails) { const a = at(j, 1, [x, o.y0, o.z0]), c = shoulderW(j, 1); j.hands = SIDES.map(s => [s * x, a[1] + (c[1] + Math.sqrt(55 ** 2 - (a[2] - c[2]) ** 2 - (x - c[0]) ** 2) - a[1]) * p, a[2]]); } // the bar can only go straight up its rods
    return j;
  }),
  overhead: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.6, 0.18, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: -0.04, ...o });
    if (o.arnold) return hands(j, o, p, [15, 52, 21], [24, 107, 4], [.2, -1, .5], [1, -.4, -.1]);
    const x = w(o, 34); if (o.face) return hands(j, o, 0, add(mix([x, 53, 8.2], [x - 2, 106, 3], p), [0, 0, o.face * Math.sin(Math.PI * p)]), [0, 0, 0], mix([.7, -1, .15], [1, -.3, -.1], p)); // the bar goes round the face
    return hands(j, o, p, [x, 60, 10], [o.in || x - 2, 106, 4], [.7, -1, .15], [1, -.3, -.1]);
  }),
  fly: mv(['SQUEEZE IN', 'SLOW OPEN'], 0.5, 0.5, (p, o) => {
    const j = POS[o.pos || 'lie'](o), f = o.from || [58, 46, 12], t = o.to || [7, 48, 50];
    return arc(j, o, p, f, t, [.4, -.7, -.7]);
  }),
  raise: mv(['RAISE ↑', 'SLOW DOWN ↓'], 0.35, 0.12, (p, o) => {
    const j = POS[o.pos || 'stand']({ lean: 0.06, ...o });
    if (o.bent) { // elbows bent at a right angle, forearms forward: the upper arm alone swings out to the side
      const a = .22 + 1.3 * p, e = [20 + 27 * Math.sin(a), 51 - 27 * Math.cos(a), 2];
      return hands(j, o, 0, add(e, [0, 0, 30]), [0, 0, 0], [Math.sin(a), -Math.cos(a), -.6]);
    }
    return arc(j, o, p, o.from || [26, -1, 8], o.to || [73, 52, 8], o.pole || [.3, .3, -1]);
  }),
  pushdown: mv(['PUSH ↓', 'SLOW UP ↑'], 1.1, 0.15, (p, o) => {
    const j = STAND({ lean: 0.18 });
    return hinge(j, o, [23, 25, 7], .55 - 1.65 * p, w(o, 14) + (o.rope ? 9 * p : 0));
  }),
  // straighten the elbows overhead (o.lean > 0 faces away from a cable)
  overext: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.2, 0.15, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: o.lean || 0 });
    if (o.both) { const a = -.6 + 2.15 * p; return cup(hands(j, o, 0, [8, 80 + 23 * Math.sin(a), 4 - 23 * Math.cos(a)], [0, 0, 0], [.45, 1, .5])); } // the elbows stay up, the forearms swing over the head
    return hands(j, o, p, [15, 64, -18], [15, 110, 8], [.25, 1, .35]);
  }),
  skull: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.25, 0.3, (p, o) => {
    const j = LIE({ angle: 0, head: REST });
    // the elbow stays at one point above the shoulder; the forearm swings from beside the head to straight up
    const E = [14.5, 55, 28.3], u = [-0.19, 0.14, 0.97], w = [0, 0.99, -0.14], a = 2.0 * (1 - p);
    const hand = add(E, mul(add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), 28));
    j.hands = SIDES.map(s => at(j, s, hand)); j.elbows = SIDES.map(() => [0, 1, -.5]);
    return j;
  }),
  kickback: mv(['EXTEND ←', 'SLOW BACK'], -1.3, 0.2, (p, o) => {
    const j = onBench(), a = -.35 + (Math.PI / 2 + .4) * p; // the upper arm stays along the body, only the forearm swings
    j.hands[1] = add(at(j, 1, [26, 24, -5]), [2, -30 * Math.cos(a), -30 * Math.sin(a)]); j.elbows[1] = dirAt(j, 1, [.1, -.3, -1]);
    return j;
  }),
  dip: mv(['PUSH UP ↑', 'SLOW DOWN ↓'], 0.7, 0.15, (p, o) => {
    if (o.bench) {
      const j = { pel: [0, 27 + 17 * p, 4], lean: -0.04, feet: [[-12, 6, 62], [12, 6, 62]], knees: [[-.2, 1, .3], [.2, 1, .3]] };
      j.hands = SIDES.map(s => [s * 19, 46, -15]); j.elbows = SIDES.map(s => [s * .1, .2, -1]);
      return j;
    }
    const y = 103 + 23 * p;
    const back = 4 - 12 * (1 - p), j = { pel: [0, y, back], lean: 0.1 + 0.32 * (1 - p), feet: [[-11, y - 42, back - 36], [11, y - 42, back - 36]], knees: [[-.1, 0, 1], [.1, 0, 1]], toes: [[0, -4, -11], [0, -4, -11]] }; // low down the chest comes forward, so the forearms stay upright
    j.hands = SIDES.map(s => [s * 25, 124, -1]); j.elbows = SIDES.map(s => [s * .2, 0, -1]);
    return j;
  }),
  pullover: mv(['PULL OVER ↑', 'SLOW BACK'], 1.3, 0.3, (p, o) => {
    const j = LIE({ angle: 0, head: REST });
    return cup(arc(j, o, p, [10, 94, 14], [10, 52, 48], [.6, 1, .2]));
  }),
};
MOVES.uprow = mv(['PULL UP ↑', 'SLOW DOWN ↓'], 0.4, 0.12, (p, o) => {
  const j = STAND({ lean: 0.04 });
  return hands(j, o, p, [25, -2, 17], [25, 37, 19], [1, .5, -.3], [1, .9, -.1]);
});


// ---- pull moves ----
const shoulderW = (j, s) => tw(j, [s * 20, 51, 0]);
// one knee and the same hand on a flat bench (GEAR.flatBench, top at 42), the other foot on the floor; the hand holds the front corner, thumb over the end
const onBench = () => { const j = { pel: [0, 86, 0], lean: 1.38, feet: [[-11, 48.5, -32], [19, 6, -4]], knees: [[-.05, -.4, 1], [.25, 0, 1]], toes: [[0, -3, -11], [3, -4, 12]] };
  j.hands = [[-15, 42, 48], null]; j.elbows = [[-.5, 0, -1], null]; j.palms = [{ d: [-.9, 0, .4], n: [0, -1, 0] }, null]; return j; };
const BENT = o => ({ pel: [0, 80, 0], lean: o.lean || 1.0, feet: [[-14, 6, 8], [14, 6, 8]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
// hands hang under the shoulders (world) and pull up to the belly (torso-local)
function hangPull(j, o, p, to, poleL = [.35, 0, -1]) {
  j.hands = SIDES.map(s => (o.one && s < 0 ? at(j, s, [18, 8, 12]) : mix(add(shoulderW(j, s), [0, -54, 6]), at(j, s, [to[0], to[1], to[2]]), p)));
  j.elbows = SIDES.map(s => dirAt(j, s, poleL));
  return j;
}
const zot = p => { const e = (a, b) => ease(clamp((p - a) / (b - a), 0, 1)); return { up: e(0, .4) - e(.5, .94), turn: 1 - e(0, .25) + Math.PI * e(.38, .54) - (Math.PI - 1.6) * e(.62, .86) - .6 * e(.92, 1) }; }; // how far up, and how far the palms are turned over
// dumbbell curl: the elbow stays at the side, the forearm swings round it
const dbCurl = (j, o, p) => { const a = .1 + 2.1 * p, h = [27 - 1.5 * p, 25 - 30 * Math.cos(a), 1 + 30 * Math.sin(a)]; return hands(j, o, p, h, h, [.15, 0, -1], [.15, -1, -.4]); };
Object.assign(MOVES, {
  row: mv(['PULL ←', 'SLOW FORWARD →'], 1.25, 0.22, (p, o) => {
    if (o.pos === 'seat') {
      const j = { pel: [0, 55, 0], lean: 0.05 + 0.12 * (1 - p), feet: [[-14, 28, 60], [14, 28, 60]], knees: [[-.2, .3, 1], [.2, .3, 1]] };
      hands(j, o, p, [w(o, 8), 42, 60], o.end || [w(o, 8) + 6, 30, 12], [.4, 0, -1]); j.toes = SIDES.map(s => [s, 11, 4]); // soles flat on the foot plates
      return j;
    }
    if (o.pos === 'stand') { // one foot forward, facing the pulley
      const j = { pel: [0, 82, -2], lean: .2, feet: [[-12, 6, 26], [13, 6, -20]], knees: [[-.15, 0, 1], [.15, 0, 1]], toes: [[-1, -4, 12], [2, -4, 12]] };
      return hands(j, o, p, [20, 42, 56], [25, 22, 7], [.35, 0, -1]);
    }
    if (o.pos === 'pad') { // chest on a pad, handles in front
      const j = { pel: [0, 55, 0], lean: 0.18, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
      return hands(j, o, p, [w(o, 16), 40, 60], o.to || [24, 33, 14], [.4, 0, -1]);
    }
    if (o.pos === 'prone') { // chest-supported on an incline bench
      const j = { pel: [0, 70, 0], lean: 0.95, feet: [[-30, 6, -32], [30, 6, -32]], knees: [[-.8, 0, 1], [.8, 0, 1]], toes: [[-4, -4, 11], [4, -4, 11]] };
      return hangPull(j, o, p, [29, 24, 2]);
    }
    if (o.one) { const j = onBench(); j.hands[1] = mix(add(shoulderW(j, 1), [4, -53, 2]), at(j, 1, [28, 16, 7]), p); j.elbows[1] = dirAt(j, 1, [.25, 0, -1]); return j; }
    const j = BENT(o);
    if (o.tbar) { // on the raised foot plates, the bar swings round the far end of the beam up to the belly
      j.feet = SIDES.map(s => [s * 22, 30, 4]); j.pel = [0, 104, -8]; j.knees = [[-.35, 0, 1], [.35, 0, 1]];
      const a = sub(add(shoulderW(j, 1), [0, -52, 5]), TB), b = sub(at(j, 1, [0, 28, 20]), TB), g = v => Math.atan2(v[1], v[2]), t = g(a) + (g(b) - g(a)) * p, R = Math.hypot(a[1], a[2]);
      j.hands = SIDES.map(s => [s * 30, TB[1] + R * Math.sin(t), TB[2] + R * Math.cos(t)]); j.elbows = SIDES.map(s => dirAt(j, s, [.5, 0, -1])); return j;
    }
    return hangPull(j, o, p, o.to || [w(o, 17), 22, 12]);
  }),
  // The bar follows the machine pivot while the lifter leans back slightly and drives the elbows down.
  frontpull: mv(['PULL ↓', 'SLOW UP ↑'], .72, .10, p => {
    const j = { pel: [0, 55, 0], lean: -.12 * p, head: [-.05 * (1 - p), 0], feet: [[-15, 6, 36], [15, 6, 36]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    const a = .22 - 1.21 * p;
    j.hands = SIDES.map(s => [s * FP.grip, FP.y + FP.r * Math.sin(a), FP.z + FP.r * Math.cos(a)]);
    j.elbows = SIDES.map(s => dirAt(j, s, lerp3([.55, -.25, -1], [.40, -1, -.65], p)));
    return j;
  }),
  pullup: mv(['PULL UP ↑', 'SLOW DOWN ↓'], 0.55, 0.12, (p, o) => {
    // the bar passes in front of the face to the upper chest: the body hangs back from it and leans back on the way up
    const y = 105 + 47 * p, lean = -.06 - .2 * p * (2 - p), z = 4 - 2 * p;
    const j = { pel: [0, y, z], lean, feet: o.knees ? [[-11, y - 41, z - 36], [11, y - 41, z - 36]] : [[-10, y - 76, z - 12], [10, y - 76, z - 12]],
      knees: [[-.1, 0, 1], [.1, 0, 1]], toes: [[0, -4, -11], [0, -4, -11]] };
    j.hands = SIDES.map(s => [s * w(o, 37), 214, 4]);
    j.elbows = SIDES.map(s => (o.chin ? [s * .25, -.3, 1] : [s, -.3, 0]));
    return j;
  }),
  reardelt: mv(['OPEN ↔', 'SLOW BACK'], 0.25, 0.45, (p, o) => {
    if (o.pos === 'bent') {
      const j = BENT({ lean: 1.25 }), a = .06 + 1.4 * p; // straight-ish arms swing round the shoulders
      j.hands = SIDES.map(s => add(shoulderW(j, s), [s * 52 * Math.sin(a), -52 * Math.cos(a), 6]));
      j.elbows = SIDES.map(s => [s * Math.cos(a), Math.sin(a), -.5]);
      return j;
    }
    const j = o.pos === 'stand' ? STAND({ lean: 0.04 }) : { pel: [0, 55, 0], lean: 0.12, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    if (o.pos === 'stand') { arc(j, o, p, o.from, [75, 50, 6], [.3, -.4, -1]); j.hands = j.hands.map((h, i) => add(h, [0, SIDES[i] * 7.5 * (1 - p) ** 2, 0])); return j; } // arms crossed, one above the other
    return arc(j, o, p, o.from || [8, 48, 52], [70, 49, 10], [.3, -.4, -1]);
  }),
  facepull: mv(['PULL TO FACE', 'SLOW FORWARD'], 1.0, 0.2, (p, o) => hands(STAND({ lean: -0.04 }), o, p, [8, 56, 58], [29, 67, 10], [1, .1, -.3], [1, -.5, -.5])),
  shrug: mv(['SHRUG ↑', 'SLOW DOWN ↓'], 0.45, 0.12, (p, o) => {
    const j = STAND({ lean: 0.02 }); j.shrug = p;
    if (o.bar) return hands(j, o, p, [w(o, 19), -3, 16], [w(o, 19), 4, 16], [.2, 0, -1]);
    const y = o.low == null ? 4 : o.low; return hands(j, o, p, [w(o, 19), y, 8], [w(o, 19), y + 7, 8], [.2, 0, -1]);
  }),
  curl: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.15, 0.15, (p, o) => {
    const j = POS[o.pos || 'stand']({ lean: 0.02 });
    if (o.turn) return dbCurl(j, o, p);
    if (o.pin) return hinge(j, o, [22.5, 25, 6], o.pin + (.95 - o.pin) * p, w(o, 18));
    return hands(j, o, p, [w(o, 18), -4, 8], [w(o, 18) - 3, 44, 19], [.1, 0, -1]);
  }),
  // palms up on the way up, turned over at the top, palms down on the way down: one loop, the way back is not the way up
  zottman: { ...mv(['CURL ↑', 'SLOW DOWN ↓'], 0.6, 0.15, (p, o) => dbCurl(STAND({ lean: 0.02 }), o, zot(p).up)), cardio: true, cycle: 5, say: p => (p < .36 ? 'CURL ↑' : p < .52 ? 'TURN PALMS DOWN' : p < .9 ? 'SLOW DOWN ↓' : 'TURN PALMS UP') },
  preacher: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.2, 0.25, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.3, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    const a = -.36 + 1.95 * p, x = w(o, 15); return hands(j, o, 0, [x, PE[1] + 30 * Math.sin(a), PE[2] + 30 * Math.cos(a)], [0, 0, 0], [.1, -1, .5]); // the elbow rests on the pad, the forearm swings round it
  }),
  inclineCurl: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.3, 0.2, (p, o) => {
    const j = LIE({ angle: 0.8, head: REST });
    const a = .12 + 2.2 * p; // the upper arm hangs still, the forearm swings round the elbow
    j.hands = SIDES.map(s => add(shoulderW(j, s), [s * 9, -26 - 29 * Math.cos(a), 2 + 29 * Math.sin(a)]));
    j.elbows = SIDES.map(s => [s * .15, -.3, -1]);
    return j;
  }),
  concentration: mv(['CURL ↑', 'SLOW DOWN ↓'], 0.6, 0.3, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.78, bend: [.5, 0, 0], head: [-.25, 0], feet: [[-29, 6, 40], [29, 6, 40]], knees: [[-.8, 0, 1], [.8, 0, 1]] };
    const a = .12 + 2 * p, E = [18, 53.5, 39]; // the elbow stays against the inside of the thigh, only the forearm swings
    j.hands = [[-35, 63.5, 24], add(E, mul(nrm([-.28 * Math.cos(a) + .05 * Math.sin(a), -Math.cos(a), Math.sin(a)]), 30))];
    j.elbows = [[-1, .3, -.8], [-.15, -1, -.05]]; j.palms = [{ d: [.85, .3, .9], n: nrm([.3, -1, -.2]), chest: true }];
    return j;
  }),
  bayesian: mv(['CURL ↑', 'SLOW BACK'], 1.25, 0.15, (p, o) => {
    const j = STAND({ lean: 0.12 }); j.feet = [[-13, 6, 22], [13, 6, -12]];
    return hinge(j, { ...o, one: true }, [24, 27.5, -12], -2 + 2.5 * p, 23); // the elbow stays behind the body
  }),
  highcurl: mv(['CURL IN', 'SLOW OUT'], 0.2, 0.15, (p, o) => { const a = .1 + 1.95 * p, E = [46.5, 49, 4]; return hands(STAND({}), o, 0, add(E, [30 * Math.cos(a), 30 * Math.sin(a), 2]), [0, 0, 0], [.1, -1, .1]); }),
  wristcurl: mv(['WRIST UP ↑', 'SLOW DOWN ↓'], 1.0, 0.3, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.5, bend: [.4, 0, 0], feet: [[-18, 6, 40], [18, 6, 40]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    const a = -.9 + 1.7 * p, d = [0, Math.sin(a), Math.cos(a)]; // only the wrist moves
    j.hands = SIDES.map(s => add([s * 18, 59.5, 48], mul(d, 7.2))); j.palms = SIDES.map(() => ({ d, n: [0, d[2], -d[1]] })); j.elbows = SIDES.map(s => [s * .2, -.2, -1]);
    return j;
  }),
  deadlift: mv(['LIFT ↑', 'SLOW DOWN ↓'], 1.15, 0.15, (p, o) => {
    const j = { pel: [0, 64 + 22 * (1 - (1 - p) ** 2.1), -27 + 26 * p ** 1.8], lean: 1.16 * (1 - p ** 1.8) + 0.02, feet: [[-12, 6, 6], [12, 6, 6]], // the knees go back first, so the bar passes them straight up
      knees: [[-.15, 0, 1], [.15, 0, 1]] };
    j.hands = hangBar(j, 17.6 - 2.6 * ease(clamp((p - .4) / .6, 0, 1))); j.elbows = SIDES.map(s => [s * .15, 0, -1]);
    return j;
  }),
  backext: mv(['RAISE ↑', 'SLOW DOWN ↓'], 1.4, 0.15, (p, o) => {
    const j = { pel: [0, 78, 0], lean: 1.88 - 1.08 * p, bend: [.2 - .25 * p, 0, 0], feet: [[-10, 20, -57], [10, 20, -57]], knees: [[-.1, -1, .6], [.1, -1, .6]], toes: [[0, -8, 9], [0, -8, 9]] };
    j.pel = sub([0, 76, 1], tdir(j, [0, 0, 3])); // the hip joints stay put, so the legs lie still on the cushions
    j.hands = SIDES.map(s => at(j, s, [15, 43 + s * 5.5, 16.3 - s * 1.5])); j.elbows = SIDES.map(s => dirAt(j, s, [1, -.45, -.1])); return crossArms(j); // arms folded, one above the other
  }),
  straightarm: mv(['PUSH DOWN ↓', 'SLOW UP ↑'], 1.15, 0.15, (p, o) => arc({ ...STAND({ lean: 0.35 }), pel: [0, 84, -6] }, o, p, [15, 90, 38], [15, 1, 25], [1, .4, -.5])),
  onepulldown: mv(['PULL ↓', 'SLOW UP ↑'], 0.4, 0.15, (p, o) => hands(STAND({ lean: 0.05 }), { ...o, one: true }, p, [25, 106, 14], [27, 44, 20], [1, -.2, -.6], [.5, -1, -.5])),
});


// ---- legs moves ----
const sideHands = (j, o, w0 = 21) => { j.hands = SIDES.map(s => at(j, s, o.out ? [o.out, -2, 5] : [w0, 0, 7])); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1])); return j; };
const crossArms = j => { j.palms = SIDES.map(s => ({ d: dirAt(j, s, [-.85, .5, -.05]), n: tdir(j, [0, 0, -1]), chest: true })); return j; }; // hands flat on the chest
const holdHands = (j, local, pole = [.2, -.5, -1]) => { j.hands = SIDES.map(s => at(j, s, local)); j.elbows = SIDES.map(s => dirAt(j, s, pole)); return j; };
// a foot flat on a plate tilted by a (0 flat, PI/2 upright); c = [height, depth] of the plate under the ankle
const toeAt = (a, s, out = 2) => [s * out, 11.5 * Math.sin(a) - 4 * Math.cos(a), 11.5 * Math.cos(a) + 4 * Math.sin(a)];
const onPlate = ([y, z], a, x = 15, out = 2, h = 6.4) => ({ feet: SIDES.map(s => [s * x, y + h * Math.cos(a), z - h * Math.sin(a)]), toes: SIDES.map(s => toeAt(a, s, out)) });
// legs set by angles: t = thigh above level, a = shin swung forward from hanging; the knee stays where the machine's pivot is
const legAt = (j, t, a, dx = 2) => { j.feet = []; j.knees = []; j.toes = SIDES.map(s => toeAt(a, s, 1)); for (const s of SIDES) { const hip = tw(j, [s * 9.5, 0, 3]), k = add(hip, mul(nrm([s * dx, 39 * Math.sin(t), 39 * Math.cos(t)]), 39)), an = add(k, [0, -43 * Math.cos(a), 43 * Math.sin(a)]); j.feet.push(an); j.knees.push(sub(k, mix(hip, an, .5))); } return j; };
Object.assign(MOVES, {
  legpress: mv(['PUSH ↗', 'SLOW BACK'], 1.3, 0.2, (p, o) => {
    const knees = SIDES.map(s => [s * .25, 1, .1]);
    if (o.stack) return holdHands({ pel: [0, 48 + 11 * p - 3 * Math.sin(Math.PI * p), 20 - 38.5 * p], lean: -.62 - .16 * p, ...onPlate([80, 68], 1.67, 14), knees }, [25, 2, 6]); // the seat rides back and up on its arc
    const c = mix([83, 42], [103.2, 70.6], p); // the sled runs on its rails, square to the plate
    return holdHands({ pel: [0, 50, 0], lean: -0.75, ...onPlate(c, 2.186, 14, 2, 6.7), knees }, [25, 2, 6]);
  }),
  squat: mv(['STAND UP ↑', 'SLOW DOWN ↓'], 1.0, 0.15, (p, o) => {
    if (o.machine) { // the shoulders stay on the pads: the torso turns with the machine's arm
      const hold = j => holdHands({ ...j, knees: SIDES.map(s => [s * .28, .4, 1]) }, [28, 55, 15], [.35, -1, .1]);
      if (o.hack) { const u = [0, Math.cos(.62), -Math.sin(.62)], foot = onPlate([22, 53], .62); return hold({ pel: add([0, foot.feet[0][1], foot.feet[0][2]], mul(u, 42 + 36 * p)), lean: -.62, ...foot }); } // the sled slides on straight rails
      const a = o.swing ? .48 - .51 * p : -.22 + .42 * p;
      return hold(o.swing ? { pel: [0, 96 - 76 * Math.sin(a), 80 - 76 * Math.cos(a)], lean: -.15 - a, ...onPlate([22, 44], .35) } // pendulum: pivot in front, down and back
        : { pel: [0, 92 + 95 * Math.sin(a), -95 + 95 * Math.cos(a)], lean: -a, ...onPlate([30, 32], .25) }); // V squat: pivot behind
    }
    const wide = o.sumo ? 34 : 16, deep = o.sumo ? .3 : 0.55;
    const j = { pel: mix([0, 48, -20], [0, o.sumo ? 81 : 86, 0], p), lean: (o.hold === 'front' ? .4 : deep) * (1 - p) + 0.03 * p, feet: SIDES.map(s => [s * wide, 6, 8]),
      knees: SIDES.map(s => [s * (o.sumo ? .8 : .3), 0, 1]), toes: SIDES.map(s => [s * (o.sumo ? 7 : 2), -4, o.sumo ? 9.5 : 11]) };
    if (o.barZ != null) j.pel[2] += o.barZ - 1.2 * (1 - p) - at(j, 1, [30, 52, -9])[2]; // the bar stays on one straight line over the feet, the hips move instead
    if (o.hold === 'front') return holdHands(j, [26, 50, 13], [.15, -.8, 1.2]);
    if (o.hold === 'goblet') return holdHands(j, [9.5, 43, 24.5], [.35, -1, -.1]); // forearms upright under the top head
    if (o.hold === 'hang') { j.hands = SIDES.map(s => add(tw(j, [s * 10, 51, 0]), [0, -46, 24 - 4 * (1 - p)])); j.elbows = SIDES.map(s => [s, 0, -.6]); return j; }
    return holdHands(j, [30, 52, -9], [.3, -1, -.3]);   // bar on the upper back
  }),
  lunge: mv(['STAND UP ↑', 'SLOW DOWN ↓'], 1.25, 0.15, (p, o) => {
    if (o.walk) { // one long step after the other, seen by a camera that moves along with him
      const L = 39, a = p * 2 % 1, back = p < .5 ? 0 : 1, e = ease(a), c = Math.cos(2 * Math.PI * a), hip = -33 + 2 * L * e; // he steps over the planted foot; `back` is the foot that swings through
      const t = clamp((a - .12) / .68, 0, 1), sw = ease(t), heel = clamp((a - .55) / .45, 0, 1), up = ease(clamp(1 - a / .2, 0, 1)), roll = k => [17 * k, -4 - 8 * k];
      const j = { pel: [0, 66.5 - 15.5 * c, 0], lean: .08, feet: [], knees: [], toes: [] };
      const put = (i, y, z, k) => { j.feet[i] = [SIDES[i] * 11, y, z - hip]; j.knees[i] = [SIDES[i] * .12, 0, 1]; j.toes[i] = [SIDES[i], -4 - 7.8 * k, 12 - 7.4 * k]; };
      put(1 - back, 6 + 12.4 * ease(heel), 0, ease(heel)); put(back, 6 + 12.4 * up + 13 * Math.sin(Math.PI * t), -2 * L + 4 * L * sw, up);
      return sideHands(j, o); }
    if (o.reverse) { // up: feet together. down: one foot steps back, the knee just off the floor
      const q = 1 - p, j = { pel: [0, 86 - 35 * q, 30 - 32 * q], lean: .08, feet: [[-11, 6 + 11 * ease(q) + 9 * Math.sin(Math.PI * p), 30 - 74 * q], [11, 6, 34]], knees: [[-.12, 0, 1], [.12, 0, 1]], toes: [[-1, -4 - 7.8 * ease(q), 12 - 7.4 * ease(q)], [1, -4, 12]] };
      return sideHands(j, o); }
    if (o.bulgarian) return sideHands({ pel: mix([0, 53, -2], [0, 81, 0], p), lean: .12, feet: [[-11, 49, -47], [11, 6, 28]], knees: [[-.1, -.4, 1], [.12, 0, 1]], toes: [[0, -1, -12], [1, -4, 12]] }, o);
    if (o.step) { // up onto a flat bench: the working foot stays on it, the other one comes up behind and beside it
      const q = ease(clamp(p / .7, 0, 1)), z = ease(clamp((p - .35) / .65, 0, 1));
      return sideHands({ pel: [0, 85 + 43 * p, -2 + 26 * ease(clamp(p / .8, 0, 1))], lean: .22 - .18 * p, feet: [[-11, 6 + 54 * q - 12 * z, -10 + 33 * z], [11, 48, 25]], knees: [[-.12, 0, 1], [.12, 0, 1]], toes: [[-1, -4 - 5 * Math.sin(Math.PI * p), 12], [1, -4, 12]] }, o); }
    const j = { pel: mix([0, 46, -4], [0, 80, -4], p), lean: 0.1,
      feet: [[-12, 6, -40], [12, 6, 34]], knees: [[-.1, -.2, 1], [.15, 0, 1]], toes: [[-1, -6, 11], [1, -4, 12]] };
    if (o.bar) j.feet[0][1] = 14, j.toes[0] = [-1, -9, 8]; // up on the ball of the back foot
    if (o.bar) return holdHands(j, [30, 52, -9], [.3, -1, -.3]);
    return sideHands(j, o);
  }),
  hinge: mv(['HIPS FORWARD ↑', 'SLOW DOWN ↓'], 1.2, 0.15, (p, o) => {
    const j = { pel: o.single ? mix([0, 80, -16], [0, 86, 0], p) : mix([0, 83, -26], [0, 87, 0], p), lean: 1.25 * (1 - p) + 0.03, feet: [[-13, 6, 4], [13, 6, 4]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    if (o.single) { // the free leg swings back in line with the body
      const a = 1.3 * (1 - p); j.pel[0] = 5; j.feet = [[-7, j.pel[1] - (78 + 1.6 * p - 13 * p * (1 - p)) * Math.cos(a), j.pel[2] - 78 * Math.sin(a)], [9, 6, 4]]; j.knees[0] = [-.1, -Math.sin(a), Math.cos(a)]; j.toes = [[0, -4 * Math.cos(a) - 12 * Math.sin(a), 12 * Math.cos(a) - 4 * Math.sin(a)], [1, -4, 12]]; }
    if (o.db) { // dumbbells slide down close in front of the legs
      j.hands = SIDES.map(s => { if (o.single && s < 0) return at(j, s, [30, -1, 0]);
        const c = shoulderW(j, s), z = 22 + 2 * Math.log(1 + Math.exp((c[2] - 22) / 5)); return [c[0], c[1] - Math.sqrt(55 ** 2 - (z - c[2]) ** 2), z]; }); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1])); return j; }
    if (o.through) { // facing away from a low cable, rope between the legs
      j.pel = mix([0, 81.5, -27], [0, 86, 0], p); j.lean = 1.3 * (1 - p); j.feet = SIDES.map(s => [s * 25, 6, 4]); j.knees = SIDES.map(s => [s * .9, 0, 1]); j.toes = SIDES.map(s => [s * 4, -4, 11]);
      const c = mid(shoulderW(j, -1), shoulderW(j, 1)), a = .5 * (1 - p) ** 2 - .43 * p * p; // straight arms swing like a pendulum, back between the knees and out in front of the hips
      j.hands = SIDES.map(s => add(c, [s * 5, -54 * Math.cos(a), -54 * Math.sin(a)])); j.elbows = SIDES.map(s => [s, 0, -.4]);
      return j;
    }
    if (o.slide) { j.hands = hangBar(j, 13.3 + 9 * p - 6.6 * p * p); j.elbows = SIDES.map(s => [s * .2, 0, -1]); return j; } // the bar slides down the thighs to just under the knees
    j.hands = SIDES.map(s => mix(add(shoulderW(j, s), [0, -54, 8]), at(j, s, [w(o, 19), -2, 12]), p));
    if (o.close) { j.hands = SIDES.map(s => add(mix(add(shoulderW(j, s), [s * -1, -55, -6]), at(j, s, [w(o, 19), -2, 20]), p), [0, 0, 9 * Math.sin(Math.PI * p)])); } // the bar slides down close to the legs, hips go back
    j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1]));
    return j;
  }),
  legcurl: mv(['CURL ↓', 'SLOW UP ↑'], 1.3, 0.2, (p, o) => {
    if (o.lying) {
      const j = legAt({ pel: [0, 62, 0], lean: Math.PI / 2 + .06 }, Math.PI + .1, -1.5 - 1.75 * p, 1);
      return holdHands(j, [21, 65, 20], [1, -.2, .2]);
    }
    const j = legAt({ pel: [0, 55, 0], lean: -0.3 }, .06, 1.3 - 1.5 * p, 1);
    j.hands = SIDES.map(s => [s * 11, 86.5, 27]); j.elbows = SIDES.map(s => [s * .5, -.6, -1]); return j; // on the grips above the thigh pad
  }),
  legext: mv(['KICK UP ↑', 'SLOW DOWN ↓'], 1.3, 0.2, (p, o) => holdHands(legAt({ pel: [0, 55, 0], lean: -0.2 }, .06, -.12 + 1.55 * p, 1), [25, 0, 6])),
  calf: mv(['UP ON TOES ↑', 'SLOW DOWN ↓'], 1.1, 0.12, (p, o) => {
    const a = o.machine ? .22 - .72 * p : -.5 * p, base = o.machine ? 12 : 0, k = 12 + 4 * clamp((p - .2) / .5, 0, 1), y = base + 5.9 * Math.cos(a) - k * Math.sin(a) + .15 + .6 * p, z = 5 - 12 + (12 - k) + k - k * Math.cos(a) - 5.9 * Math.sin(a) + (k - 12); // the ball of the foot stays on the block, the heel drops and rises
    const j = { pel: [0, y + 81, z], lean: 0.02, feet: SIDES.map(s => [s * 13, y, z]), knees: [[-.15, 0, 1], [.15, 0, 1]], toes: SIDES.map(s => toeAt(a, s, 1)) };
    if (o.machine) return holdHands(j, [27, 58, 16], [.35, -1, .1]);
    return sideHands(j, o, 24);
  }),
  abduct: mv(['KNEES OUT ↔', 'SLOW BACK'], 1.0, 0.5, (p, o) => {
    const q = o.inward ? 1 - p : p, f = .07 + .68 * q, j = { pel: [0, 55, 0], lean: -0.18, feet: [], knees: [], toes: [] }; // thighs and footrests swing round the hips together
    for (const s of SIDES) { const turn = v => rotY(v, s * f), hip = tw(j, [s * 9.5, 0, 3]), k = turn([0, 1, 38.9]), an = add(k, turn([0, -42, 9])); j.feet.push(add(hip, an)); j.knees.push(sub(k, mul(an, .5))); j.toes.push(turn([s, -4, 11.5])); }
    return holdHands(j, [25, -1, -5]);
  }),
  sideLeg: mv(['LEG OUT ↗', 'SLOW BACK'], 0.1, 0.12, (p, o) => {
    const j = STAND({ lean: 0.03 }); j.feet = [[-13, 6, 2], mix([13, 8, 12], [46, 22, 8], p)]; j.knees = [[-.15, 0, 1], [.2, 0, 1]];
    j.hands = [[-40, 112, 12], [21, 97, 1]]; j.elbows = [[-.3, -1, -.2], [1, 0, -1]]; return j;
  }),
  gluteKick: mv(['KICK BACK ↖', 'SLOW FORWARD'], 1.3, 0.15, (p, o) => {
    const j = STAND({ lean: 0.4 }); j.pel = [0, 84, 0];
    j.feet = [[-12, 6, 6], mix([12, 12.5, 6], [12, 27, -47], p)]; j.knees = [[-.15, 0, 1], [.1, -.3, 1]]; j.toes = [[-1, -4, 12], [1, -6, 6]];
    j.hands = [[0, 108, 53], [0, 94, 53]]; j.elbows = [[-1, -.6, -.3], [1, -.6, -.3]]; return j; // both hands on the post, one above the other
  }),
  thrust: mv(['HIPS UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const u = 1 - p, top = o.machine ? 50 : 39.5, lean = -.95 - .57 * p, j = { lean, head: [.35 + .2 * p, 0], feet: [[-16, 6, 33], [16, 6, 33]], toes: SIDES.map(s => toeAt(0, s)), knees: [[-.2, 1, .3], [.2, 1, .3]] };
    j.pel = sub([0, top, -45], rotX([0, 36, -10.5], -lean)); // the body turns over the edge of the bench, under the shoulder blades
    if (o.machine) Object.assign(j, onPlate([25, 34], .45));
    return holdHands(j, o.db ? [17, 9 + 7 * u, 25 + 2 * u] : [w(o, 27), 4 + (o.machine ? 10.5 : 7) * u, (o.machine ? 17.5 : 18.2) + (o.machine ? .6 : 1.5) * u], [.6, 1, .2]);
  }),
});

MOVES.lungeWalk = { ...MOVES.lunge, cardio: true, cycle: 5, say: p => (p * 2 % 1 < .5 ? 'DRIVE UP ↑' : 'STEP, LOWER ↓') };

// ---- core moves ----
// the ab machine's back bar, cushion arm and handles are one piece turning about c = [height, depth]; turn() takes a point of it from the start to where it is now
const CRUNCH = { c: [0, 64, 3], bar: j => at(j, 1, [0, 46, -22]), turn(j, v) { const d = sub(CRUNCH.bar(j), CRUNCH.c), a = Math.atan2(d[2], d[1]) + .766, r = sub(v, CRUNCH.c); return add(CRUNCH.c, [r[0], r[1] * Math.cos(a) - r[2] * Math.sin(a), r[2] * Math.cos(a) + r[1] * Math.sin(a)]); } };
const SEATED = (lean) => ({ pel: [0, 55, 0], lean, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
Object.assign(MOVES, {
  crunchMachine: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => { const j = { ...SEATED(-0.12 + 0.3 * p), bend: [.85 * p, 0, 0] };
    j.hands = SIDES.map(s => CRUNCH.turn(j, [s * 19, 130, -6])); j.elbows = SIDES.map(s => dirAt(j, s, [.45, -.1, 1])); return j; }),
  situp: mv(['SIT UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => { // head low on the slope, knees over the first roller, ankles under the second
    const j = legAt({ pel: [0, 64, 0], lean: -1.78 + 1.5 * p, bend: [.02 + .5 * Math.sin(Math.PI * Math.min(1, p * .75)), 0, 0] }, .5, 1, 0);
    holdHands(j, [0, 0, 0], [1, -.45, -.1]); j.hands = SIDES.map(s => at(j, s, [15, 43 + s * 5.5, 16.3 + s * -1.5 - 2.2 * Math.sin(Math.min(1, 2 * p) * 1.57)])); j.palms = crossArms({ ...j, lean: j.lean + .85 * j.bend[0] }).palms; return j; // one forearm above the other, palms on the rounded chest
  }),
  legraise: mv(['LEGS UP ↑', 'SLOW DOWN ↓'], 1.25, 0.15, (p, o) => {
    const j = legAt({ pel: [0, 112, 0], lean: -0.06 - 0.2 * p, bend: [.4 * p, 0, 0] }, -1.42 + 1.46 * p, .1 + 1.4 * p, 0); // the lower back rounds, the shoulders stay
    j.hands = SIDES.map(s => [s * 23, 140, 27]); j.elbows = SIDES.map(s => [s * .15, -1, -.6]); return j;
  }),
  sidebend: mv(['BEND OVER', 'SIT TALL'], 0.15, 0.1, (p, o) => {
    const j = STAND({}); j.side = -0.08 * p; j.bend = [0, .06 - .5 * p, 0];
    j.hands = [at(j, -1, [33, 2, 4]), add(tw(j, [20, 51, 0]), [8, -53, 4])]; j.elbows = SIDES.map(s => [s * .2, 0, -1]);
    return j;
  }),
  twist: mv(['TWIST ↔', 'TWIST ↔'], 0.4, 0.4, (p, o) => {
    const k = 2 * p - 1, j = { pel: [0, 6.4, 0], lean: -0.6, bend: [.25, 0, .8 * k], feet: [[-10, 8.5, 66], [10, 8.5, 66]], knees: [[-.2, 1, .2], [.2, 1, .2]], toes: [[-1, 3, 12], [1, 3, 12]] };
    j.hands = SIDES.map(s => tw(j, [s * 14.5 + 8 * k, 34 - 10 * k * k, 34])); j.elbows = SIDES.map(s => dirAt(j, s, [1, -.5, -.2])); return j;
  }),
  cableCrunch: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 52, 0], lean: 0.2 + 0.45 * p, bend: [1.0 * p, 0, 0], feet: [[-10, 8.2, -36], [10, 8.2, -36]], knees: [[-.1, -1, .3], [.1, -1, .3]], toes: [[0, -1, -11], [0, -1, -11]] };
    return holdHands(j, [12, 80 + 3 * p, 18], [.5, 0, 1]);
  }),
  chop: mv(['CHOP ↘', 'SLOW BACK ↖'], 0.25, 0.15, (p, o) => {
    const j = STAND({ lean: 0.06 }); j.twist = -0.35 + 0.7 * p; j.bend = [0, 0, -0.35 + 0.7 * p]; j.feet = [[-20, 6, 2], [20, 6, 2]];
    const a = .5 - 1.4 * p, r = 50, x = -8 + 16 * p; // nearly straight arms, the handle swings on a big arc in front of him
    j.hands = SIDES.map(s => tw(j, [x, 51 + r * Math.sin(a) + s * 4.7 * Math.cos(a), r * Math.cos(a) - s * 4.7 * Math.sin(a)]));
    j.elbows = SIDES.map(s => [s, -.6, -.3]);
    return j;
  }),
  pallof: mv(['PRESS OUT →', 'SLOW IN'], 0.2, 0.2, (p, o) => {
    const j = STAND({}); j.feet = [[-20, 6, 2], [20, 6, 2]];
    j.hands = SIDES.map(s => tw(j, [0, 44 + s * 4.7, 24 + 30 * p])); j.elbows = SIDES.map(s => [s * .6, -1, 0]); return j;
  }),
  // kneeling, chest against the pads: the chest stays, the hips and legs swing round with the seat (Life Fitness manual SS-TR)
  torso: mv(['TURN HIPS ↔', 'SLOW BACK'], 2.15, 0.28, (p, o) => {
    const turn = -.65 + 1.3 * p, j = { pel: [0, 94, 0], lean: 0, twist: turn, bend: [0, 0, -turn] }, hip = { pel: j.pel, lean: 0, twist: turn }, X = tdir(hip, [1, 0, 0]), Z = tdir(hip, [0, 0, 1]);
    j.feet = SIDES.map(s => add(add(j.pel, mul(X, s * 10)), add([0, -35, 0], mul(Z, -39)))); j.knees = SIDES.map(() => add(Z, [0, -.5, 0])); j.toes = SIDES.map(() => add(mul(Z, -11), [0, -2, 0]));
    j.hands = SIDES.map(s => [s * 17, 118, 33]); j.elbows = SIDES.map(s => [s * .5, -1, -.4]); return j; }),
});

// ---- cardio moves: p loops 0..1 once per stride / pedal turn ----
const TAU = Math.PI * 2;
const STEP = { at: .6, pos: n => [44 + 20 * n, 8 + 22 * n] }; // stair climber: where step n is (top height, depth)
const cmv = (yaw, pitch, cycle, joints) => ({ cardio: true, cycle, labels: ['STEADY', 'STEADY'], view: { yaw, pitch }, joints });
Object.assign(MOVES, {
  walk: cmv(1.15, 0.28, 1.1, p => {
    const a = TAU * p, j = { pel: [0, 90.5 + 1.5 * Math.sin(a) ** 2, 0], lean: 0.05 };
    // the planted foot rides back with the belt (top at 6), then lifts off the toes and swings forward
    const u = i => clamp((((p + i * .5) % 1) - .4) / .6, 0, 1);
    j.feet = SIDES.map((s, i) => [s * 10, 12 + 11 * Math.sin(Math.PI * u(i) ** .8), 23 * Math.cos(a + i * Math.PI)]);
    j.toes = SIDES.map((s, i) => [s, -4 - 7 * Math.sin(Math.PI * Math.min(1, u(i) * 1.5)), 12]);
    j.knees = [[-.1, 0, 1], [.1, 0, 1]];
    j.hands = SIDES.map((s, i) => { const c = Math.cos(a + i * Math.PI); return at(j, s, [20, 26 - 8 * c, 13 - 14 * c]); }); j.elbows = SIDES.map(s => dirAt(j, s, [.1, -.3, -1]));
    return j;
  }),
  bike: cmv(1.25, 0.15, 1.0, p => {
    const a = TAU * p, c = [0, 34, 16];
    const j = { pel: [0, 93, -12], lean: 0.3, head: [-.15, 0], knees: [[-.15, .2, 1], [.15, .2, 1]] };
    j.feet = SIDES.map((s, i) => add(c, [s * 14.5, 15 * Math.cos(a + i * Math.PI), 15 * Math.sin(a + i * Math.PI)]));
    j.hands = SIDES.map(s => [s * 15, 119, 43]); j.elbows = SIDES.map(s => [s * .4, -.6, -.5]);
    return j;
  }),
  recumbent: cmv(1.3, 0.2, 1.0, p => {
    const a = TAU * p, c = [0, 46, 67];
    const j = { pel: [0, 50, 0], lean: -0.45, knees: [[-.15, 1, .2], [.15, 1, .2]] };
    j.feet = SIDES.map((s, i) => add(c, [s * 15.2, 14 * Math.cos(a + i * Math.PI), 14 * Math.sin(a + i * Math.PI)])); j.toes = SIDES.map(s => [s, 10.5, 6]);
    return holdHands(j, [26, 4, 8]);
  }),
  elliptical: cmv(1.15, 0.15, 1.3, p => {
    const a = TAU * p, j = { pel: [0, 102 + Math.cos(2 * a), 0], lean: 0.06, knees: [[-.15, 0, 1], [.15, 0, 1]] };
    j.feet = SIDES.map((s, i) => { const q = a + i * Math.PI; return [s * 14, 24 - 6 * Math.sin(q), 18 * Math.cos(q)]; });
    j.hands = SIDES.map((s, i) => [s * 22, 122, 30 - 16 * Math.cos(a + i * Math.PI)]); j.elbows = SIDES.map(s => [s * .5, -.5, -.6]);
    return j;
  }),
  climb: cmv(1.15, 0.15, 1.2, p => {
    const a = TAU * p, j = { pel: [0, 118 + 4 * Math.sin(2 * a), 0], lean: 0.18, knees: [[-.15, 0, 1], [.15, 0, 1]] };
    // each foot rides its step down, then lifts two steps up
    j.feet = SIDES.map((s, i) => { const u = (p + i * .5) % 1, f = clamp((u - .6) / .4, 0, 1), n = u < .6 ? STEP.at - 2 * u : STEP.at - 1.2 * (1 - ease(f)), [y, z] = STEP.pos(n); return [s * 12, y + 7.5 + 12 * Math.sin(Math.PI * f), z - 4 - 5 * Math.sin(Math.PI * f)]; });
    j.hands = SIDES.map(s => [s * 26, 126, 26]); j.elbows = SIDES.map(s => [s * .5, -.6, -.4]);
    return j;
  }),
});

// ---- equipment ----
// Machines are matte black bent tubes, chrome pegs and thick black cushions, like the gym photos in photos/.
// box: a rounded block from a to b; hw = half width along `side` (default world X), hd = half depth across both.
// The part still carries a radius, so a renderer that only knows round parts draws it with caps().
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const box = (P, a, b, hw, hd, m, side) => Object.assign(P(a, b, Math.min(hw, hd), Math.min(hw, hd), m), { bx: [hw, hd], sx: side });
function boxAxes(pr) {
  const y = len(sub(pr.b, pr.a)) > 1e-3 ? nrm(sub(pr.b, pr.a)) : [0, 1, 0];
  const x = perp(pr.sx || (Math.abs(y[0]) > .9 ? [0, 0, 1] : [1, 0, 0]), y, Math.abs(y[2]) > .9 ? [1, 0, 0] : [0, 0, 1]);
  return [x, y, cross(x, y)];
}
// round parts standing in for boxes: a row of capsules across the wider side
function caps(prims) {
  const out = [];
  for (const pr of prims) {
    if (!pr.bx) { out.push(pr); continue; }
    const [hw, hd] = pr.bx, [x, , z] = boxAxes(pr), r = Math.min(hw, hd), ax = hw >= hd ? x : z, n = Math.max(1, Math.round(Math.max(hw, hd) / r));
    for (let i = 0; i < n; i++) { const o = mul(ax, (n === 1 ? 0 : (i / (n - 1) - .5) * 2) * (Math.max(hw, hd) - r)); out.push({ ...pr, a: add(pr.a, o), b: add(pr.b, o), ra: r, rb: r, bx: undefined }); }
  }
  return out;
}
// a cushion across the old row of round pads: same footprint, one block
const pads = (P, a, b, r = 5.5, n = [-8, 0, 8], axis = [1, 0, 0]) => {
  const lo = Math.min(...n), hi = Math.max(...n), c = mul(axis, (lo + hi) / 2);
  box(P, add(a, c), add(b, c), (hi - lo) / 2 + r, r * .8, 'pad', axis);
};
const post = (P, top, r = 2.4) => box(P, top, [top[0], 0, top[2]], r * 1.5, r * 1.5, 'steel');
// ---- parts seen on the real machines (photos/) ----
// a bent tube through pts with rounded corners; hw = half width across the bend, hd = half thickness in it
function path(P, pts, hw = 2.8, hd = hw, m = 'steel', r = 12) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const a = sub(pts[i - 1], pts[i]), c = sub(pts[i + 1], pts[i]), k = Math.min(r, len(a) / 2.05, len(c) / 2.05), p = add(pts[i], mul(nrm(a), k)), q = add(pts[i], mul(nrm(c), k));
    for (let t = 0; t <= 5; t++) out.push(mix(mix(p, pts[i], t / 5), mix(pts[i], q, t / 5), t / 5)); }
  out.push(pts[pts.length - 1]);
  let side = [1, 0, 0]; for (let i = 1; i < pts.length - 1; i++) { const s = cross(sub(pts[i], pts[i - 1]), sub(pts[i + 1], pts[i])); if (len(s) > 1) { side = nrm(s); break; } }
  for (let i = 1; i < out.length; i++) { const d = sub(out[i], out[i - 1]); if (len(d) < .05) continue; const e = mul(nrm(d), hd * .35); box(P, sub(out[i - 1], e), add(out[i], e), hw, hd, m, side); }
}
const foot = (P, x, z, along = [0, 0, 1]) => box(P, [x, 0, z], [x, 2.4, z], 5, 7, 'plate', cross([0, 1, 0], along)); // rubber foot
// Hammer Strength stack tower: one tube bent into a tall arch, picture plate on top, chrome rods and a black stack you can see through.
// ax: 'z' shows its wide face to the side, 'x' to the front. The top `lift` plates rise with p
function arch(P, x, z, { ax = 'z', h = 176, w = 23, lift = 0, n = 13, y0 = 0, round = 1 } = {}) {
  const at3 = (u, y, d = 0) => (ax === 'z' ? [x + d, y0 + y, z + u] : [x + u, y0 + y, z + d]), wide = ax === 'z' ? [0, 0, 1] : [1, 0, 0], B2 = (u, a, b, hw, hd, m, d = 0) => box(P, at3(u, a, d), at3(u, b, d), hw, hd, m, wide);
  const a = -round * w, b = round * w;
  path(P, [at3(a, 0), at3(a, h), at3(b, h), at3(b, 0)], 5, 3, 'steel', 15); B2(0, 4, 8, w, 4.5, 'steel');
  for (const u of [a, b]) box(P, at3(u, 0), at3(u, 2.4), 5.5, 8, 'plate', wide);
  B2(0, h - 25, h - 5, w - 4, 2, 'plate'); for (const u of [-.5, 0, .5]) for (const d of [-2.1, 2.1]) B2(u * (w - 4), h - 19, h - 10, 3.6, .3, 'sign', d); // picture plate with the three steps
  for (const u of [-5.5, 5.5]) P(at3(u, 6), at3(u, h - 24), 1, 1, 'bar');
  const top = 10 + n * 4.5 + lift; P(at3(0, top), at3(0, h - 26), .6, .6, 'cable'); B2(0, h - 35, h - 26, 5, 3, 'plate');
  for (let i = 0; i < n; i++) { const y = 9 + i * 4.5 + (i >= n - 6 ? lift : 0); B2(0, y, y + 4, w * .52, 6, 'plate'); for (const d of [-6.1, 6.1]) B2(0, y + 1.3, y + 2.7, 1.1, .25, 'sign', d); }
}
// Life Fitness stack tower: a closed, rounded shell with a slot down the middle
function shell(P, x, z, { ax = 'z', h = 158, w = 27, lift = 0, m = 'shell' } = {}) {
  const wide = ax === 'z' ? [0, 0, 1] : [1, 0, 0], at3 = (u, y, d = 0) => (ax === 'z' ? [x + d, y, z + u] : [x + u, y, z + d]), B2 = (u, a, b, hw, hd, q, d = 0) => box(P, at3(u, a, d), at3(u, b, d), hw, hd, q, wide);
  B2(0, 3, h, w, 11, m); B2(0, 0, 5, w + 2, 13, 'plate'); B2(0, h - 4, h + 2, w - 5, 10, m);
  for (const d of [-11.2, 11.2]) { B2(0, h - 19, h - 8, w - 5, .4, 'plate', d); for (const u of [-.45, .45]) B2(u * w, h - 16, h - 11, 3.5, .3, 'sign', d * 1.04); for (const s of [-1, 1]) B2(s * w * .48, 12, h - 24, w * .34, .5, 'plate', d);
    B2(0, 10, h - 22, 2.6, .4, 'cable', d); B2(0, 14, 66 + lift, 2, .5, 'plate', d * 1.02); P(at3(0, 48 + lift, d * 1.05), at3(0, 48 + lift, d * 1.2), 1.3, 1.3, 'pin'); }
}
// a tower of either make, its stack lifting with p
const stack = (P, o, p, rise = 26) => (o.shell ? shell : arch)(P, o.x, o.z, { ...o, lift: rise * p });
const hub = (P, c, r = 5.5, ax = [1, 0, 0]) => { P(sub(c, mul(ax, 4)), add(c, mul(ax, 4)), r, r, 'plate'); P(sub(c, mul(ax, 5)), add(c, mul(ax, 5)), r * .45, r * .45, 'bar'); };
const gripAt = (P, h, s, ax = [1, 0, 0]) => { P(sub(h, mul(ax, 7)), add(h, mul(ax, 7)), 2.1, 2.1, 'grip'); P(add(h, mul(ax, 7 * s)), add(h, mul(ax, 8.2 * s)), 2.2, 2.2, 'bar'); };
const sit = (j, y = 2.6) => ({ ...j, pel: add(j.pel, [0, y, 0]) }); // machine seats in this file: cushion right under the legs
// seat on a bent post, and a tall back pad held by a tube behind it
function chair(P, j, o = {}) {
  const red = o.red ? 'padr' : 'pad', st = o.m || 'steel', sy = j.pel[1] - (o.sled ? 11 : 15) + (o.up || 0), pz = j.pel[2] - (o.sled ? 4 : 0), lean = o.lean == null ? j.lean : o.lean, jj = { pel: j.pel, lean }, X = [1, 0, 0];
  box(P, [0, sy, pz - 12], [0, sy, pz + 22], 14, 4, red, X); box(P, [0, sy - 5, pz - 8], [0, sy - 5, pz + 16], 8, 1.6, 'plate', X);
  if (!o.sled) path(P, [[0, sy - 6, pz + 6], [0, 14, pz + 6], [0, 5, pz + (o.fwd || 20)]], 3.4, 3.4, st, 9); hub(P, [0, sy - 12, pz + 6], 4);
  if (o.back === false) return;
  const a = tw(jj, [0, 4, -15]), b = tw(jj, [0, o.top || 60, -15]); box(P, a, b, o.red ? 12 : 13.5, 3.6, red, X); if (o.red) box(P, tw(jj, [0, 66, -14]), tw(jj, [0, 78, -14]), 10, 3.6, red, X);
  path(P, [tw(jj, [0, 46, -20]), tw(jj, [0, 8, -20]), [0, sy - 8, pz + 2]], 3, 2.6, st, 10);
}
// A handle lies across the palm, never along the forearm, so it turns with the arm.
const foreDir = (B, i) => nrm(sub(B.hd[i], B.el[i]));
const neutral = (j, B, i) => { const f = foreDir(B, i), z = tdir(j, [0, 0, 1]); return perp(add(mul(cross(f, tdir(j, [1, 0, 0])), 1.5), sub(z, mul(f, dot(z, f)))), f, z); }; // palms facing each other: level when the arm hangs or goes out to the side, upright when it is in front
const flatGrip = (j, B, i, a = [1, 0, 0]) => perp(tdir(j, a), foreDir(B, i), tdir(j, [0, 0, 1]));                                                                 // palms up or down
function dumbbell(P, c, axis, r = 7) {
  const a = nrm(axis);
  const bar = P(add(c, mul(a, -7)), add(c, mul(a, 7)), 1.6, 1.6, 'grip');
  for (const s of [-1, 1]) P(add(c, mul(a, s * 7.5)), add(c, mul(a, s * 12)), r, r, 'plate');
  return bar;
}
// the gym's bench laid flat (photos/bench.jpg): back pad and seat pad, one spine on the floor, a wide foot at each end. c = the middle of its top, u = along it, L = length
function flatBench(P, c, u, L) {
  const v = cross([0, 1, 0], u), q = (k, y, d = 0) => add([c[0], y, c[2]], add(mul(u, k), mul(v, d))), h = c[1], e = L / 2;
  box(P, q(-e + 4.5, h - 4.5), q(e - 41, h - 4.5), 14, 4.5, 'pad', v); box(P, q(e - 31, h - 4.5), q(e - 4.5, h - 4.5), 14, 4.5, 'pad', v); // a small gap between the two
  tube(P, q(-e + 14, h - 12), q(e - 8, h - 12), 3); tube(P, q(-e + 8, 5), q(e - 10, 5), 3.4);
  tube(P, q(e - 24, h - 12), q(e - 12, 5), 3.4); tube(P, q(-e + 34, h - 12), q(-e + 52, 6), 2.8);
  for (const [k, w] of [[-e + 8, 22], [e - 10, 15]]) { tube(P, q(k, 4, -w), q(k, 4, w), 3.2); for (const d of [-w, w]) box(P, q(k, 0, d), q(k, 2.4, d), 5, 4, 'plate', u); }
}
function barbell(P, c, half = 62, R = 17) {
  P(add(c, [-half, 0, 0]), add(c, [half, 0, 0]), 1.6, 1.6, 'bar');
  for (const s of [-1, 1]) {
    P(add(c, [s * (half - 18), 0, 0]), add(c, [s * (half - 12), 0, 0]), R, R, 'plate');
    P(add(c, [s * (half - 11), 0, 0]), add(c, [s * (half - 7), 0, 0]), 12, 12, 'plate');
    P(add(c, [s * (half - 20), 0, 0]), add(c, [s * (half - 19), 0, 0]), 3, 3, 'steel');
  }
}
// The gym's two pulley stations, drawn whole. f = where the active cable leaves its pulley, out = the way the pulleys face (to the user), u = towards the other pulley.
// Small one (photos/pulley.jpg): two towers side by side, a chrome post outside each, pull-up grips on top, a pad on the post in the middle. o.rig: the 72 inch rack (photos/pulley72.jpg).
const WIDE = 148;
function station(P, f, out, u, p, o = {}) {
  const q = (a, y, b = 0) => add([f[0], y, f[2]], add(mul(u, a), mul(out, b - 7))), B2 = (a, b, y0, y1, hw, hd, m, ax = u) => box(P, q(a, y0, b), q(a, y1, b), hw, hd, m, ax), S3 = o.rig ? 'steel' : 'silver';
  for (const [i, k] of [[0, 1], [WIDE, -1]]) { const t = x => i + k * x, on = !i || o.both, y = on ? f[1] : 112;
    P(q(i, 3), q(i, 204), 1.6, 1.6, 'bar'); box(P, q(i, y - 9, -2), q(i, y + 9, -2), 4, 3.4, 'plate', u); P(q(t(1.6), y, 4), q(t(-1.6), y, 4), 5.2, 5.2, 'plate'); // chrome post, carriage and its wheel
    if (!on) { const h = q(i, y - 24, 7), c = q(i, y - 8, 7); P(q(i, y, 7), c, .7, .7, 'cable'); for (const s of [-1, 1]) P(c, add(h, mul(u, s * 6)), .6, .6, 'cable'); P(add(h, mul(u, -6)), add(h, mul(u, 6)), 1.5, 1.5, 'grip'); } // the handle that is not in use
    for (const h of [6, 201]) tube(P, q(i, h), q(t(15), h, -12), 2.2); B2(t(7), -5, 0, 20, 4, 5, 'plate'); P(q(t(8), 212, -6), q(t(4), 212, -6), 7, 7, 'plate');
    if (o.rig) { // front and back uprights with holes, the stack between them behind a black sheet
      for (const b of [-12, -92]) { B2(t(15), b, 0, 226, 3.6, 3.6, 'steel'); box(P, q(t(15), 0, b), q(t(15), 2.4, b), 7, 7, 'plate', u); for (let h = 24; h < 210; h += 12) P(q(t(11.2), h, b), q(t(18.8), h, b), .9, .9, 'hole'); }
      B2(t(13), -50, 8, 190, 3, 27, 'shell'); for (const d of [-3.2, 3.2]) B2(t(13) + d, -50, 12, 92 + (on ? 24 * p : 0), .4, 20, 'plate'); tube(P, q(t(15), 220, -12), q(t(15), 220, -92), 3.6); tube(P, q(t(15), 4, -12), q(t(15), 4, -92), 3); }
    else { // upright, a light cover with the black stack in its lower half, a tube curving in over it
      B2(t(16), -14, 0, 216, 3.6, 4.6, S3); B2(t(33), -24, 8, 178, 12, 9, 'shell'); for (const d of [-9.4, 9.4]) { B2(t(33), -24 + d, 14, 66, 10.5, .4, 'plate'); B2(t(33), -24 + d * 1.04, 56 + (on ? 24 * p : 0), 58 + (on ? 24 * p : 0), 6, .4, 'sign'); B2(t(33), -24 + d, 150, 168, 5, .4, 'plate'); }
      path(P, [q(t(48), 0, -24), q(t(48), 190, -24), q(t(20), 208, -16)], 3.4, 3.4, S3, 24); for (const [x, b] of [[16, -14], [48, -24]]) box(P, q(t(x), 0, b), q(t(x), 2.6, b), 6, 7, 'plate', u);
      path(P, [q(t(40), 214, -14), q(t(40), 226, -4), q(t(24), 221, 24)], 1.7, 1.7, 'grip', 6); path(P, [q(t(54), 214, -14), q(t(54), 226, -8), q(t(58), 226, 10)], 1.7, 1.7, 'grip', 6); }
  }
  if (o.rig) { P(q(15, 214, -12), q(WIDE - 15, 214, -12), 2.2, 2.2, 'bar'); for (const b of [-12, -92]) if (b < -12) tube(P, q(15, 220, b), q(WIDE - 15, 220, b), 3.4); for (const h of [152, 92]) tube(P, q(15, h, -88), q(WIDE - 15, h, -88), 2.4); box(P, q(15, 24, -80), q(WIDE - 15, 24, -80), 14, 1.6, 'plate', out); }
  else { tube(P, q(0, 213, -14), q(WIDE, 213, -14), 3); for (const h of [132, 46]) box(P, q(48, h, -24), q(WIDE - 48, h, -24), 2.6, 4, S3, out); box(P, q(WIDE / 2, 132, -24), q(WIDE / 2, 22, -24), 3, 3, S3, u); box(P, q(WIDE / 2 - 13, 16, -20), q(WIDE / 2 + 13, 16, -20), 6, 5, 'pad', out); }
  S2(P, f, 2.2, 'bar');
}
// one cable of the station at (cx, cz). The rest of it stands on the side away from the camera; o.flip turns that round
function pulley(P, o, p, y = o.cy || 205) {
  const x = o.cx || 0, z = o.cz == null ? 52 : o.cz, sideways = Math.abs(x) > Math.abs(z), out = sideways ? [-Math.sign(x), 0, 0] : [0, 0, -Math.sign(z)], f = [x, y, z];
  station(P, f, out, mul(sideways ? [0, 0, -1] : [1, 0, 0], o.flip ? -1 : 1), p, o); return f;
}
// what the hands hold at the end of a cable: a stirrup handle (axis: o.grip, torso-local) or the two ends of a rope
function stirrup(P, j, B, i, from, o) {
  const h = B.hd[i], a0 = o.grip && o.grip[2] && !o.level ? neutral(j, B, i) : flatGrip(j, B, i, o.grip || [0, 1, 0]), d0 = nrm(sub(from, h)), a = o.strap ? nrm(add(a0, perp(a0, d0, a0))) : a0, hw = o.strap ? 9.5 : 6, k = add(h, mul(nrm(sub(from, h)), o.strap || 10));
  if (o.loop) { // a D-handle: its sides clear the fist before they meet. o.loop may be the way it hangs (torso-local), when the cable comes back along the arm
    const to = nrm(Array.isArray(o.loop) ? dirAt(j, SIDES[i], o.loop) : sub(from, h)), d = perp(to, a, foreDir(B, i)), k = add(h, mul(to, 14));
    for (const s of [-1, 1]) { const e = add(h, mul(a, s * 6.6)), q = add(e, mul(d, 6)); P(e, q, .7, .7, 'cable'); P(q, k, .7, .7, 'cable'); }
    const t = mul(a, 6.6 * (o.thumb || 1) * (i ? 1 : -1)), g = P(add(h, t), sub(h, t), 1.6, 1.6, 'grip'); if (o.thumb) g.hand = i; return k; // o.thumb: which end of the handle the thumbs are on
  }
  for (const s of [-1, 1]) P(k, add(h, mul(a, s * hw)), .7, .7, 'cable');
  P(add(h, mul(a, -hw)), add(h, mul(a, hw)), 1.6, 1.6, 'grip'); return k;
}
const clasp = (j, B) => nrm(sub(B.hd[1], B.hd[0]));
function ropeEnds(P, j, B, from, o = {}) {
  const m = mid(B.hd[0], B.hd[1]), k = add(m, mul(nrm(sub(from, m)), 16));
  B.hd.forEach((h, i) => { const d = nrm(sub(h, k)), f = foreDir(B, i), a = nrm(add(sub(d, mul(f, dot(d, f))), mul(neutral(j, B, i), o.knob || (from[1] < 60 ? -.3 : .3)))), t = sub(h, mul(a, 5)); // the rope bends where the fist closes on it
    P(k, t, 1.3, 1.3, 'cable'); const g = P(...(o.thumb && i ? [add(h, mul(a, 6.5)), t] : [t, add(h, mul(a, 6.5))]), 1.5, 1.5, 'grip'); if (o.thumb) g.hand = i; P(add(h, mul(a, 6.5)), add(h, mul(a, 8)), 2.5, 2.5, 'foam'); });
  return k;
}
const S2 = (P, c, r, m) => P(c, c, r, r, m);
// a bench that follows the torso: back pad behind the spine + a seat when sitting up
function benchUnder(P, j, o = {}) {
  if ((j.lean > 0.3 && !o.prone) || o.noBack) return flatBench(P, [0, j.pel[1] - (o.seat || 15) + 4.4, j.pel[2] - 32], [0, 0, 1], 112); // no backrest: he sits on the end of the flat bench
  const flat = Math.abs(j.lean) > 1.3;
  const zs = o.prone ? 18.4 : o.back || -13, a = tw(j, [0, flat ? -26 : o.prone ? 4 : -2, zs]), b = tw(j, [0, o.prone ? 46 : o.top || 60, zs]);
  pads(P, a, b, 5.5, [-8, 0, 8], tdir(j, [1, 0, 0]));
  if (o.prone) pads(P, [0, j.pel[1] - 24, -8], [0, j.pel[1] - 24, 12], 4.5, [-4, 0, 4]); // he stands astride the seat
  else if (!flat) { const sy = j.pel[1] - (o.seat || 15); pads(P, [0, sy, j.pel[2] - 12], [0, sy, j.pel[2] + 22]); }
  const z0 = Math.min(a[2], b[2]) - 4, z1 = (flat ? Math.max(a[2], b[2]) + 4 : j.pel[2] + 30) - (o.toe || 0), m = mix(a, b, .62), low = flat ? mix(a, b, .1) : [0, j.pel[1] - 20, j.pel[2] + 2]; // photos/bench.jpg: one spine on the floor, a wide foot at each end, two struts
  tube(P, [0, 5, z0], [0, 5, z1], 3.4); for (const z of [z0, z1]) { tube(P, [-20, 4, z], [20, 4, z], 3.2); for (const s of [-1, 1]) foot(P, s * 20, z); }
  tube(P, sub(m, [0, 5, 0]), [0, 6, mix([z0], [z1], .3)[0]], 2.8); tube(P, sub(low, [0, 2, 0]), [0, 6, z1 - 8], 3.2); tube(P, sub(m, [0, 5, 0]), sub(low, [0, 3, 0]), 2.6);
  if (o.hook) for (const s of [-1, 1]) P([s * 2, 46, 48], [s * 14, 46, 48], 5, 5, 'pad');
}
const tube = (P, a, b, w = 2.8) => box(P, a, b, w, w, 'steel');
// chrome peg sticking out sideways, with n weight plates on it
function horn(P, c, s, n = 0, r = 14) {
  P(c, add(c, [s * 17, 0, 0]), 1.6, 1.6, 'bar');
  for (let i = 0; i < n; i++) P(add(c, [s * (4 + i * 5), 0, 0]), add(c, [s * (7.5 + i * 5), 0, 0]), r, r, 'plate');
}
// handles on swinging arms: pivot (torso-local, or o.pw in the room) -> each hand; a stack tower stands beside or behind
function levers(P, j, B, pivot, tower3, p = 0, o = {}) {
  if (B.hd.length) {
    const pv = SIDES.map(s => (o.pw ? [s * o.pw[0], o.pw[1], o.pw[2]] : at(j, s, pivot)));
    SIDES.forEach((s, i) => { const h = B.hd[i], a = pv[i], k = add(mix(a, h, .62), [s * (o.bow == null ? 8 : o.bow), 0, (o.sweep || 0)]); path(P, [a, k, add(h, [s * 7, 0, 0])], 2.2, 2.6, o.m || 'steel', 14); gripAt(P, h, s); hub(P, a); });
    path(P, [pv[0], [pv[0][0], pv[0][1], pv[0][2] + (o.yoke || -14)], [pv[1][0], pv[1][1], pv[1][2] + (o.yoke || -14)], pv[1]], 3, 3, o.m || 'steel', 8);
  }
  stack(P, tower3, p);
}
// plate-loaded machine: a leaning square-tube frame at z0..z1, levers with plates from pivot pv to the hands, storage pegs
function plateFrame(P, B, { z0, z1, top, pv, horns = [42, 84], bow = 0, wide = 0 }) {
  const t = k => z0 + (z1 - z0) * k, zt = t(.25);
  for (const s of [-1, 1]) {
    const t0 = [s * (42 + wide), top, zt], t1 = [s * (42 + wide), top, t(.7)];
    tube(P, [s * (50 + wide), 2, z0], t0, 3); path(P, [[s * (52 + wide), 2, z1], [s * (46 + wide), top * .45, z1 + (z1 > z0 ? -4 : 4) + bow], [s * (43 + wide), top * .72, t(.8)], t1], 3, 3, 'steel', 26);
    tube(P, t0, t1, 3.4); tube(P, [s * (51 + wide), 3, z0], [s * (51 + wide), 3, z1], 3); tube(P, mix([s * (50 + wide), 0, z0], t0, .5), [s * (46 + wide), top * .45, z1 + bow], 2.6); foot(P, s * (50 + wide), z0); foot(P, s * (52 + wide), z1);
    for (const y of horns) horn(P, mix([s * (50 + wide), 0, z0], t0, y / top), s);
  }
  box(P, [-46 - wide, top, zt], [46 + wide, top, zt], 4, 3, 'steel'); tube(P, [-50 - wide, 3, z0], [50 + wide, 3, z0], 3); tube(P, [0, 3, z0], [0, 3, 8], 3.2); tube(P, [-46 - wide, top * .5, t(.14)], [46 + wide, top * .5, t(.14)], 2.8);
  SIDES.forEach((s, i) => { const a = [s * pv[0], pv[1], pv[2]], h = B.hd[i], k = add(mix(a, h, .6), [s * 7, 0, 0]);
    for (const d of [-6, 6]) box(P, add(a, [d, -6, 0]), [a[0] + d, top, zt], 1, 4.5, 'steel', [1, 0, 0]); hub(P, a, 5);
    path(P, [a, k, add(h, [s * 8, 0, 0])], 2.4, 3.2, 'steel', 14); gripAt(P, h, s); horn(P, add(mix(a, h, .32), [s * 7, 0, 0]), s, 2, 14); });
}
// fly arms from a tower: out along the top, then straight down to an upright handle
function flyTop(P, B, z, p) {
  const zp = z * .72;
  SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 12, 180, zp], e = [h[0] + s * 7, 176, h[2]];
    path(P, [a, e, add(h, [s * 7, -10, 0]), add(h, [0, -10, 0])], 2.2, 2.2, 'steel', 7); P(add(h, [0, -8, 0]), add(h, [0, 8, 0]), 2.1, 2.1, 'grip'); hub(P, a, 6, [0, 1, 0]); });
  box(P, [-16, 186, zp], [16, 186, zp], 5, 2.6, 'steel', [0, 0, 1]); tube(P, [0, 186, zp], [0, 178, z], 3.6);
  arch(P, 0, z, { ax: 'x', w: 17, lift: 26 * p }); for (const s of [-1, 1]) { path(P, [[s * 18, 40, z], [s * 34, 6, z + (z < 0 ? -10 : 10)]], 3, 3); foot(P, s * 36, z + (z < 0 ? -12 : 12)); } tube(P, [0, 3, z], [0, 3, z < 0 ? 26 : -10], 3.4);
}
// four-post cage open at the front: posts at z and z-44, storage pegs with plates behind
function cage(P, z, x = 50, h = 215) {
  for (const s of [-1, 1]) {
    for (const k of [z, z - 44]) { box(P, [s * x, 0, k], [s * x, h, k], 3.6, 3.6, 'steel'); foot(P, s * x, k); for (let y = 20; y < h - 10; y += 10) P([s * (x - 3.4), y, k], [s * (x + 3.4), y, k], .9, .9, 'hole'); } // numbered holes up the posts
    tube(P, [s * x, h, z], [s * x, h, z - 44], 3.4); tube(P, [s * x, 4, z], [s * x, 4, z - 44], 3.4); for (const [y, n, r] of [[42, 2, 20], [84, 2, 17], [122, 1, 13], [154, 1, 10]]) horn(P, [s * x, y, z - 44], s, n, r);
  }
  box(P, [-x, h - 4, z - 44], [x, h - 4, z - 44], 3, 7, 'steel', [0, 0, 1]); box(P, [-x, 14, z - 44], [x, 14, z - 44], 2.6, 6, 'steel', [0, 0, 1]); path(P, [[-x, h, z], [x, h, z]], 2, 2); P([-x, h - 3, z], [x, h - 3, z], 1.8, 1.8, 'bar');
}
const mid = (a, b) => mix(a, b, .5);
const GEAR = {
  bench: (P, j, B, p, o) => benchUnder(P, j, { back: -14.8, seat: o.pos === 'prone' ? 0 : 12.6, top: j.lean < -.5 ? 78 : 60, toe: o.pos === 'prone' ? 0 : 7, ...o, prone: o.prone || o.pos === 'prone' }), // the man lies on the cushion with his head on it, his heels clear of its front foot
  barbell: (P, j, B, p, o) => barbell(P, mid(B.hd[0], B.hd[1]), o.half, o.plate),
  rack: (P, j, B, p, o) => { const z = o.rackZ == null ? -16 : o.rackZ; cage(P, z); for (const s of [-1, 1]) { box(P, [s * 50, (o.hookY || 112) - 6, z + 5], [s * 50, (o.hookY || 112) + 6, z + 5], 4.2, 2, 'plate'); box(P, [s * 50, (o.hookY || 112) - 5, z + 4], [s * 50, (o.hookY || 112) - 5, z + 12], 3, 1.6, 'plate'); if (z > -40) box(P, [s * 50, 48, z], [s * 50, 48, z + 46], 2.4, 3.4, 'steel'); } }, // hooks and safety arms
  smith: (P, j, B, p, o) => { const c = mid(B.hd[0], B.hd[1]); barbell(P, c, o.half || 76); for (const s of [-1, 1]) { const z = c[2] - 5; path(P, [[s * 56, 0, z], [s * 56, 212, z], [s * 56, 212, z - 40], [s * 56, 0, z - 52]], 4.5, 3, 'steel', 16); tube(P, [s * 56, 3, z + 24], [s * 56, 3, z - 66], 3.4); foot(P, s * 56, z + 22); foot(P, s * 56, z - 64); for (const y of [40, 85, 130]) horn(P, [s * 56, y, z - 49], s, 1, 15); for (let y = 30; y < 200; y += 16) P([s * 50, y, z], [s * 54, y, z], 1.3, 1.3, 'bar'); } box(P, [-56, 212, c[2] - 25], [56, 212, c[2] - 25], 3, 3, 'steel'); box(P, [-56, 180, c[2] - 50], [56, 180, c[2] - 50], 3, 4, 'steel'); for (const s of [-1, 1]) P([s * 54, 8, c[2]], [s * 54, 210, c[2]], 1.4, 1.4, 'bar'); }, // the bar rides chrome guide rods
  dumbbells: (P, j, B, p, o) => SIDES.forEach((s, i) => { if (o.turn) { // o.turn(p) = how far the palms are turned over: 0 palms up (thumbs out), half a turn = palms down
    const a = o.turn(p), thumb = add(mul(flatGrip(j, B, i), s * Math.cos(a)), mul(neutral(j, B, i), Math.sin(a))); dumbbell(P, B.hd[i], mul(thumb, -s)).hand = i; return; } if (!(o.one && s < 0)) dumbbell(P, B.hd[i], o.arnold ? add(mul(flatGrip(j, B, i), s * Math.cos(Math.PI * p)), mul(neutral(j, B, i), Math.sin(Math.PI * p))) : o.dbAxis === 's' ? nrm(cross(foreDir(B, i), tdir(j, [1, 0, 0]))) : o.dbAxis === 'f' ? neutral(j, B, i) : flatGrip(j, B, i, o.dbAxis === 'y' ? [0, 1, 0] : [1, 0, 0])); }),
  dumbbellOne: (P, j, B, p, o) => {
    const c = add(mid(B.hd[0], B.hd[1]), o.under ? [0, 4, -7] : [0, 0, 0]);
    for (const [a, b, r, m] of [[-2.2, 2.2, 8, 'plate'], [-17.6, -2.2, 1.5, 'steel'], [-22, -17.6, 8, 'plate']]) P(add(c, [0, a, 0]), add(c, [0, b, 0]), r, r, m);
    SIDES.forEach((s, i) => {
      if (o.under) { B.palms[i].support = { point: add(c, [s * 11, -4.5, 9]), normal: nrm([0, -1, .6]), fingers: nrm([-s * .6, -.6, -1]) }; return; } // overhead: both palms under the top plate, the handle between them
      const normal = [s, 0, 0], fingers = perp(sub(B.hd[i], B.el[i]), normal, [0, 0, 1]);
      B.palms[i].support = { point: add(c, [s * (8 * 1.19), 0, 0]), normal, fingers, curl: .4 };
    });
  },
  // one dumbbell lying across, a palm on each end
  dumbbellEnds: (P, j, B) => {
    const c = mid(B.hd[0], B.hd[1]), a = nrm(sub(j.hands[1], j.hands[0])); dumbbell(P, c, a);
    SIDES.forEach((s, i) => { const normal = mul(a, s), fingers = perp(sub(B.hd[i], B.el[i]), normal, [0, 0, 1]); B.palms[i].support = { point: add(c, sub(mul(a, s * 16.3), mul(fingers, 8))), normal, fingers, curl: -.2 }; });
  },
  // one dumbbell upright, both hands round its top head from the sides (arms hanging) or from below (goblet)
  dumbbellUp: (P, j, B, p, o) => {
    const c = mid(B.hd[0], B.hd[1]);
    for (const [a, b, r, m] of [[-2.2, 2.2, 8, 'plate'], [-17.6, -2.2, 1.5, 'steel'], [-22, -17.6, 8, 'plate']]) P(add(c, [0, a, 0]), add(c, [0, b, 0]), r, r, m);
    SIDES.forEach((s, i) => { const normal = [s, 0, 0], fingers = perp(sub(B.hd[i], B.el[i]), normal, [0, 0, 1]); B.palms[i].support = { point: add(c, sub([s * 11, 0, 0], mul(fingers, 7))), normal, fingers, curl: .5 }; });
  },
  flatBench: (P, j, B, p, o) => flatBench(P, ...o.fb),
  // both pulleys of the small station, behind him (cz < 0) or in front
  cables: (P, j, B, p, o) => { const z = o.cz || -30, y = o.cy || 160; station(P, [-WIDE / 2, y, z], [0, 0, -Math.sign(z)], [1, 0, 0], p, { both: true });
    for (const [s, i] of [[-1, 0], [1, 1]]) { const from = [s * WIDE / 2, y, z]; S2(P, from, 2.2, 'bar'); P(from, stirrup(P, j, B, o.cross ? 1 - i : i, from, o), .8, .8, 'cable'); } },
  cableOne: (P, j, B, p, o) => {
    const from = pulley(P, o, p), m = mid(B.hd[0], B.hd[1]), a = o.clasp && clasp(j, B), k = o.clasp && add(m, mul(a, 13.5));
    P(from, o.clasp ? k : o.one ? stirrup(P, j, B, 1, from, o) : o.bar ? m : ropeEnds(P, j, B, from, o), .8, .8, 'cable');
    if (o.clasp) P(sub(m, mul(a, 13.5)), k, 1.6, 1.6, 'grip'); // the rope in one line, a fist above a fist
    else if (o.bar) { const e = mul(nrm(sub(B.hd[1], B.hd[0])), 6); P(sub(B.hd[0], e), add(B.hd[1], e), 1.5, 1.5, 'bar'); }
  },
  // chest press: two arms rise from the ends of a wide bar on the floor. dual axis: grey frame, red seat, arms hang from a beam above
  chestPress: (P, j, B, p) => { chair(P, sit(j), { top: 72 }); stack(P, { x: -44, z: -50, ax: 'x', round: 1 }, p);
    box(P, [-47, 13, 10], [47, 13, 10], 5, 6.5, 'steel', [0, 0, 1]); SIDES.forEach((s, i) => { const h = B.hd[i]; foot(P, s * 47, 12); box(P, [s * 47, 2, 10], [s * 47, 16, 10], 4, 5, 'steel'); hub(P, [s * 45, 16, 10]); path(P, [[s * 45, 16, 10], [s * 45, 64, mix([10], [h[2]], .5)[0] + 8], add(h, [s * 11.5, 0, 0])], 2.6, 3.2, 'steel', 12); gripAt(P, h, s); });
    path(P, [[-44, 8, -46], [-30, 8, -20], [0, 8, 6]], 3, 3); },
  dualPress: (P, j, B, p) => { chair(P, sit(j), { red: 1, m: 'frame' }); stack(P, { x: -46, z: -44, ax: 'x', shell: 1, m: 'frame' }, p);
    box(P, [16, 0, -44], [16, 196, -44], 4.5, 6, 'frame'); box(P, [16, 192, -48], [16, 192, -4], 7, 4, 'frame', [1, 0, 0]); box(P, [-18, 186, -12], [36, 186, -12], 4, 4, 'frame', [0, 0, 1]); box(P, [-30, 130, -44], [16, 130, -44], 4, 4, 'frame');
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 24, 184, -10]; hub(P, a, 6.5); path(P, [a, [s * 42, 150, mix([-10], [h[2]], .55)[0]], add(h, [s * 14, 16, 2]), add(h, [s * 7, 0, 0])], 2.4, 2.4, 'frame', 16); gripAt(P, h, s); }); tube(P, [16, 3, -44], [0, 3, 24], 4); foot(P, 0, 28); },
  // shoulder press: long arms pivot behind the back pad and run forward past the shoulders
  overPress: (P, j, B, p) => { chair(P, sit(j), { top: 66 }); stack(P, { x: -54, z: -46, ax: 'x' }, p); SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 30, 98, -50]; hub(P, a); tube(P, [s * 30, 2, -50], a, 3); box(P, a, add(h, [s * 9, 0, -2]), 2.6, 4, 'steel'); gripAt(P, h, s); foot(P, s * 30, -50); });
    tube(P, [-30, 92, -50], [30, 92, -50], 3.4); tube(P, [0, 92, -50], [0, 4, 24], 3); tube(P, [-30, 4, -50], [30, 4, -50], 3); foot(P, 0, 26); },
  plateLoaded: (P, j, B, p, o) => { if (Math.abs(j.lean) > 1.3) benchUnder(P, j, { back: -14.8, toe: 7, top: 78 }); else chair(P, sit(j), { top: 68 }); plateFrame(P, B, o.frame); },
  // lateral raise: chest against a pad, elbows under two rollers, the cam box in front
  elbowPads: (P, j, B, p) => { chair(P, sit(j), { back: false, fwd: 34 }); box(P, tw(j, [0, 24, 18]), tw(j, [0, 46, 18]), 11, 4, 'pad', [1, 0, 0]); path(P, [tw(j, [0, 36, 23]), [0, 84, 44], [0, 4, 36]], 3.4, 3.4, 'steel', 14); box(P, [0, 84, 46], [0, 106, 42], 11, 6, 'plate', [1, 0, 0]);
    SIDES.forEach((s, i) => { const pv = at(j, s, [19, 53, 18]), u = nrm(sub(B.el[i], B.sh[i])), n = nrm([-u[1] * s, u[0] * s, 0]), c = add(add(B.el[i], mul(u, -4)), mul(n, 10.3)), h = B.hd[i]; hub(P, pv, 6, [0, 0, 1]); path(P, [pv, add(add(c, mul(n, 4)), [0, 0, 16]), add(c, [0, 0, 8])], 2.4, 2.8, 'steel', 8); P(add(c, [0, 0, -8]), add(c, [0, 0, 10]), 5.5, 5.5, 'pad');
      path(P, [add(c, [0, 0, 8]), add(add(h, mul(u, -4)), mul(n, 10)), add(h, mul(u, -8))], 1.8, 1.8, 'steel', 6); P(add(h, mul(u, -7)), add(h, mul(u, 7)), 1.6, 1.6, 'grip'); }); // a handle on the same arm
    tube(P, [0, 4, 36], [0, 4, 72], 3.6); tube(P, [0, 96, 48], [0, 96, 72], 3); stack(P, { x: 0, z: 76, ax: 'x' }, p); },
  flyArms: (P, j, B, p) => { chair(P, sit(j), { top: 64 }); flyTop(P, B, -42, p); },
  // assist dip / chin: front posts with chin grips on top and dip grips half way, a knee cushion on the stack's lever
  dipFrame: (P, j, B, p) => {
    for (const s of [-1, 1]) {
      tube(P, [s * 33, 0, 44], [s * 33, 218, 44], 3.2); tube(P, [s * 33, 3, 44], [s * 33, 3, -46]);
      tube(P, [s * 33, 120, 44], [s * 29, 120, 12], 2.6); P([s * 25, 124, 16], [s * 25, 124, -14], 1.8, 1.8, 'grip'); tube(P, [s * 29, 120, 12], [s * 25, 121, 12], 2.2);
      tube(P, [s * 33, 216, 44], [s * 33, 216, 4], 2.6); P([s * 33, 214, 4], [s * 12, 214, 4], 2, 2, 'grip');
      box(P, [s * 22, 24, 26], [s * 22, 24, 38], 9, 1.5, 'plate', [1, 0, 0]); // step
    }
    tube(P, [-33, 218, 44], [33, 218, 44]); tube(P, [-33, 3, 44], [33, 3, 44]); tube(P, [-33, 24, 40], [33, 24, 40], 2.2);
    const kn = mid(B.kn[0], B.kn[1]); pads(P, add(kn, [0, -8.5, -20]), add(kn, [0, -8.5, 2]), 5.5, [-11, 0, 11]); tube(P, add(kn, [0, -13, 0]), [0, 60, 44], 2.6);
    arch(P, 58, 34, { h: 214, w: 19, lift: 26 * (1 - p) }); tube(P, [33, 60, 44], [-33, 60, 44], 2.6); tube(P, [33, 120, 44], [56, 120, 44], 3);
  },
};


const TB = [0, 24, -104]; // where the T-bar's beam turns
Object.assign(GEAR, {
  pullbar: (P, j, B, p, o) => {
    if (o.knees) return GEAR.dipFrame(P, j, B, p);
    station(P, [-WIDE / 2, 112, -15], [0, 0, -1], [1, 0, 0], 0, { rig: true }); // he hangs from the front bar of the rack and faces it
  },
  // low row end of the lat pull / low row: long low bench, foot plates, closed stack tower
  seatRow: (P, j, B, p, o) => {
    box(P, [0, 44.6, -34], [0, 44.6, 24], 14, 4, 'pad', [1, 0, 0]); tube(P, [0, 38, -34], [0, 38, 92], 3.4); path(P, [[0, 38, -26], [0, 3, -34], [0, 3, 90]], 3.2, 3.2, 'steel', 8); foot(P, 0, -36);
    for (const s of [-1, 1]) { box(P, [s * 15, 20, 65.4], [s * 15, 46, 74.4], 8, 1.6, 'plate', [1, 0, 0]); tube(P, [0, 36, 74], [s * 15, 36, 74], 2.4); }
    shell(P, 0, 112, { ax: 'x', w: 22, h: 168, lift: 26 * p }); const from = [0, 46, 96], hold = mid(B.hd[0], B.hd[1]); P(from, hold, .8, .8, 'cable'); box(P, [0, 39, 98], [0, 53, 98], 5, 3, 'plate'); B.hd.forEach((h, i) => { const a = mul(neutral(j, B, i), 6); P(sub(h, a), add(h, a), 1.6, 1.6, 'grip'); P(hold, sub(h, a), 1, 1, 'steel'); }); // V-handle: two grips side by side, palms facing
  },
  chestPad: (P, j, B) => { pads(P, tw(j, [0, 22, 19]), tw(j, [0, 46, 19]), 5.5, [-5, 0, 5], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 34, 24]), [0, 3, 44], 2.8); chair(P, sit(j), { back: false, fwd: 30 }); },
  rowLevers: (P, j, B, p) => { stack(P, { x: 0, z: 104, w: 20 }, p); tube(P, [0, 4, 60], [0, 4, 84], 4); path(P, [[0, 4, 8], [0, 10, 60], [0, 120, 72], [0, 176, 62]], 3.6, 4, 'steel', 40); box(P, [-24, 174, 58], [24, 174, 58], 4, 3.4, 'steel', [0, 0, 1]);
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 22, 172, 56], ax = neutral(j, B, i); hub(P, a, 5); path(P, [a, [s * 26, 140, mix([56], [h[2]], .5)[0] + 8], add(h, add(mul(ax, 7), [s * 2, 20, 4])), add(h, mul(ax, 8))], 2.4, 2.8, 'steel', 14); gripAt(P, h, 1, ax); }); foot(P, 0, 2); for (const s of [-1, 1]) box(P, [s * 14, 14, 50], [s * 14, 30, 58], 7, 1.6, 'plate', [1, 0, 0]); },
  // iso-lateral row: levers rise from the floor frame, a plate peg low on each; wide base, no stack
  isoRow: (P, j, B) => {
    box(P, [-58, 6, 84], [58, 6, 84], 4, 4, 'steel'); box(P, [-46, 6, 20], [46, 6, 20], 4, 4, 'steel'); box(P, [0, 6, -22], [0, 6, 84], 4, 4, 'steel'); for (const [x, z] of [[-58, 84], [58, 84], [-46, 20], [46, 20], [0, -24]]) box(P, [x, 0, z], [x, 5, z], 7, 7, 'plate');
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 30, 16, 66], k = add(mix(a, h, .8), [s * 12, 8, 8]); P(add(a, [-5, 0, 0]), add(a, [5, 0, 0]), 5, 5, 'plate');
      path(P, [a, add(mix(a, h, .55), [s * 12, 0, 10]), add(h, [s * 8, 16, 8]), add(h, [s * 7, 0, 0])], 2.6, 3.4, 'steel', 18); gripAt(P, h, s); tube(P, [s * 30, 10, 84], a, 3.4); horn(P, add(mix(a, k, .28), [s * 7, 0, 0]), s, 2, 14); });
  },
  plateRow: (P, j, B, p, o) => plateFrame(P, B, o.frame),
  rearFly: (P, j, B, p) => {
    pads(P, tw(j, [0, 14, 19]), tw(j, [0, 37, 19]), 5.5, [-6, 0, 6], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 28, 24]), [0, tw(j, [0, 28, 24])[1], 84], 2.8); chair(P, sit(j), { back: false, fwd: 40 });
    flyTop(P, B, 84, p);
  },
  preacherPad: (P, j, B, p, o) => {
    const c = k => add(add([0, PE[1], PE[2]], mul(PN, -7)), mul(PD, k)), under = s => at(j, s, [26, ...add(c(6), mul(PN, -1)).slice(1)]);
    box(P, tw(j, c(-6)), tw(j, c(17)), 23.5, 3, 'pad', [1, 0, 0]); box(P, [0, 43, -14], [0, 43, 14], 14, 4, 'pad', [1, 0, 0]); tube(P, [0, 37, 0], [0, 37, 24], 3);
    if (!o.machine) { for (const s of [-1, 1]) { path(P, [[s * 26, 0, -14], [s * 26, 48, -8], under(s)], 3, 3, 'steel', 26); path(P, [under(s), [s * 26, 0, 74]], 3, 3); tube(P, [s * 26, 4, -14], [s * 26, 4, 74], 3); foot(P, s * 26, -14); foot(P, s * 26, 74); }
      tube(P, [-26, 37, 2], [26, 37, 2], 3); tube(P, [-26, 10, 74], [26, 10, 74], 2.6);
      const up = SIDES.map((s, i) => cross(foreDir(B, i), [-1, 0, 0])), m = mid(B.hd[0], B.hd[1]); // EZ bar: the grips tilt, the thumb side higher
      SIDES.forEach((s, i) => { const h = B.hd[i], u = up[i], q = (x, y) => add(add(m, [s * x, 0, 0]), mul(u, y)), X = Math.abs(h[0] - m[0]), pts = [q(0, -1.2), q(X - 8, -2.4), q(X + 7, 2.2), q(X + 12, 0), q(X + 26, 0)]; for (let k = 1; k < pts.length; k++) P(pts[k - 1], pts[k], 1.3, 1.3, k === 2 ? 'grip' : 'bar'); P(q(X + 17, 0), q(X + 23, 0), 10, 10, 'plate'); });
    } else { stack(P, { x: 58, z: 26 }, p); tube(P, [0, 37, 0], [0, 4, 0], 3); tube(P, [0, 4, 18], [56, 4, 18], 3.2); tube(P, [0, 4, 0], [0, 4, 18], 3.2);
      SIDES.forEach((s, i) => { const a = at(j, s, [31, PE[1], PE[2]]), h = B.hd[i]; hub(P, a, 7); path(P, [a, add(mix(a, h, .8), [s * 9, 0, 0]), add(h, [s * 8, 0, 0])], 2.2, 2.8, 'steel', 8); gripAt(P, h, s); path(P, [under(s), [s * 26, 4, 66]], 3, 3); tube(P, [s * 26, 4, 18], [s * 26, 4, 66], 3); }); tube(P, [-26, 4, 66], [26, 4, 66], 3); tube(P, [-26, 4, 18], [0, 4, 18], 3); }
  },
  // T-bar (photos/tbar.jpg): a long low base, the beam turning at its far end, two raised foot plates beside it, a wide bar with bent ends and two grips across it, plates on the front end
  tbar: (P, j, B) => {
    const c = mid(B.hd[0], B.hd[1]), e = add(c, [0, -17, -1]), far = TB, n = nrm(sub(e, far)), z1 = 84, up = [0, -n[2], n[1]], L = (x, y = 0, z = 0) => add(add(c, [x, 0, 0]), add(mul(up, -y), mul(n, z)));
    for (const s of [-1, 1]) { tube(P, [s * 8, 5, -104], [s * 8, 5, 30], 3); tube(P, [s * 8, 5, 30], [s * 38, 5, z1], 3.4); foot(P, s * 38, z1); tube(P, [s * 36, 3, -104], [s * 36, 26, -104], 3); foot(P, s * 36, -104);
      box(P, [s * 22, 22.4, -10], [s * 22, 22.4, 24], 11, 1.6, 'plate', [1, 0, 0]); tube(P, [s * 22, 20, 20], [s * 16, 5, 34], 2.8); tube(P, [s * 22, 20, -6], [s * 9, 5, -6], 2.8); }
    tube(P, [-36, 5, -104], [36, 5, -104], 3); tube(P, [-30, 5, 64], [30, 5, 64], 3); for (const d of [-7, 7]) box(P, [d, 5, far[2]], [d, far[1] + 5, far[2]], 1.2, 5, 'steel', [1, 0, 0]); hub(P, far, 5);
    tube(P, far, e, 3.6); P(e, add(e, mul(n, 40)), 2.2, 2.2, 'bar'); for (const k of [14, 19, 24]) P(add(e, mul(n, k)), add(e, mul(n, k + 3.6)), 19, 19, 'plate');
    tube(P, e, L(0, 0, 0), 2.6); P(L(-36), L(36), 1.6, 1.6, 'grip'); for (const s of [-1, 1]) { P(L(s * 36), L(s * 42, 0, -7), 1.6, 1.6, 'grip'); P(L(s * 13, 0, 1), L(s * 13, 0, -12), 1.5, 1.5, 'grip'); }
  },
  platform: P => { box(P, [0, -1.6, -50], [0, -1.6, 50], 36, 1.6, 'wood', [1, 0, 0]); for (const s of [-1, 1]) box(P, [s * 62, -2, -50], [s * 62, -2, 50], 26, 2, 'plate', [1, 0, 0]); },
  backBench: (P, j, B) => {
    const leg = (t, m) => [0, 78 - .72 * t - .694 * m, -.694 * t + .72 * m]; for (const s of [-1, 1]) box(P, add(leg(26, 21), [s * 9, 0, 0]), add(leg(14, 21), [s * 9, 0, 0]), 7.5, 4.6, 'pad', [1, 0, 0]); // two thigh cushions along the legs, below the hip crease
    path(P, [leg(18, 29), [0, 14, -46], [0, 5, -62]], 4, 4, 'steel', 8); path(P, [[0, 30, -24], [0, 8, 26], [0, 4, 52]], 3.6, 3.6, 'steel', 14); box(P, [-30, 5, -66], [30, 5, -66], 4.5, 4.5, 'steel'); foot(P, 0, 54);
    for (const s of [-1, 1]) { box(P, [s * 15, 16.8, -67], [s * 15, 6.8, -51], 9, 1.6, 'plate', [1, 0, 0]); P([s * 5, 34, -57.5], [s * 24, 34, -57.5], 6.5, 6.5, 'pad'); P(add(leg(14, 31), [s * 20, 0, 0]), add(leg(14, 47), [s * 20, 9, 0]), 1.8, 1.8, 'grip'); }
    tube(P, [0, 14, -50], [0, 34, -58], 2.6); tube(P, add(leg(14, 31), [-20, 0, 0]), add(leg(14, 31), [20, 0, 0]), 2);
  },
});


const handles = (P, j, B) => B.hd.forEach((h, i) => { const a = mul(neutral(j, B, i), 6); P(sub(h, a), add(h, a), 1.5, 1.5, 'grip'); });
// the swinging arm from beside the knee to the ankle roller
const kneeArm = (P, B, dy = 0, dz = 0) => SIDES.forEach((s, i) => { const k = [s * 24, B.kn[i][1], B.kn[i][2]], a = [s * 24, B.an[i][1] + dy, B.an[i][2] + dz]; tube(P, k, a, 2.4); P(add(k, [-4, 0, 0]), add(k, [4, 0, 0]), 6, 6, 'plate'); });
const ankleRoller = (P, B, dy = 0, dz = 0) => { const c = mid(B.an[0], B.an[1]); P(add(c, [-21, dy, dz]), add(c, [21, dy, dz]), 5.5, 5.5, 'pad'); return c; };
// where a handle's holder joins it: in front of the fist
const stem = (j, B, i, k = 10) => { const n = neutral(j, B, i); return add(B.hd[i], mul(n, dot(n, tdir(j, [0, 0, 1])) < 0 ? -k : k)); };
const stems = (P, j, B) => SIDES.forEach((s, i) => P(stem(j, B, i, 7), stem(j, B, i), 1.2, 1.2, 'steel'));
// a flat pad touching both the hips and the shoulder blades (the back is 6 cm deeper up there)
const backPad = (P, j, y0, y1, hw = 13.5, hd = 3.6, m = 'pad') => { const q = { pel: j.pel, lean: j.lean }, v = y => tw(q, [0, y, -(5.2 + .125 * y + hd)]); box(P, v(y0), v(y1), hw, hd, m, [1, 0, 0]); return y => tw(q, [0, y, -(5.2 + .125 * y + hd * 2)]); };
// a plate whose top surface passes through c = [height, depth], tilted by a, from lo to hi along the sole
const slab = (P, [y, z], a, lo, hi, hw, x = 0, hd = 1.8, m = 'plate') => { const v = t => [x, y + t * Math.sin(a) - hd * Math.cos(a), z + t * Math.cos(a) + hd * Math.sin(a)]; box(P, v(lo), v(hi), hw, hd, m, [1, 0, 0]); return v; };
// a roller lying across the shins, `up` from the ankle, in front (1) or behind (-1)
const shinRoll = (P, B, side, up, hw = 21, gap = 2.7, r = 5.5) => { const k = mid(B.kn[0], B.kn[1]), an = mid(B.an[0], B.an[1]), u = nrm(sub(an, k)), c = add(sub(an, mul(u, up)), mul([0, u[2], -u[1]], side * (r + gap))); P(add(c, [-hw, 0, 0]), add(c, [hw, 0, 0]), r, r, 'pad'); return c; };
Object.assign(GEAR, {
  // arc leg press: the foot plate stands on the frame, stack tower beside it. linear: a plate-loaded sled on two chrome rails
  sled: (P, j, B, p, o) => {
    handles(P, j, B); stems(P, j, B); const X = [1, 0, 0];
    if (o.stack) { // arc leg press (photos/arcleg.jpg): red seat, grey rails, a big curved foot shell on a post, the closed tower beside it
      const sy = j.pel[1] - 8.2, pz = j.pel[2], bk = backPad(P, j, 4, 58, 12, 3.6, 'padr'); box(P, tw(j, [0, 66, -13]), tw(j, [0, 78, -13]), 10, 3.6, 'padr', X); box(P, [0, sy, pz - 8], [0, sy, pz + 18], 14, 4, 'padr', X); box(P, [0, sy - 5.5, pz - 6], [0, sy - 5.5, pz + 14], 9, 1.6, 'plate', X);
      path(P, [bk(46), bk(8), [0, sy - 8, pz]], 3, 2.4, 'frame', 10); hub(P, [0, sy - 10, pz + 4], 4);
      for (const s of [-1, 1]) { path(P, [[s * 10, sy - 10, pz + 12], [s * 22, sy - 14, pz], [s * 22, sy - 10, pz - 24]], 2.6, 3, 'silver', 10); path(P, [[s * 14, sy - 6, pz + 10], [s * 25, sy - 6, pz + 22], stem(j, B, (s + 1) / 2)], 1.6, 1.6, 'frame', 5); }
      const c = [80, 68], a = 1.67; slab(P, c, a, -14, 24, 26, 0, 1.6); for (const t of [-10, 5, 20]) { const v = slab(P, [80, 69], a, t - 6, t + 6, 25, 0, 4, 'shell'); v(0); }
      for (const s of [-1, 1]) { path(P, [[s * 28, 0, 96], [s * 28, 60, 94], [s * 20, 84, 76]], 3.6, 3.6, 'frame', 12); path(P, [[s * 28, 8, 96], [s * 28, 8, -46], [s * 28, 34, -48]], 3.4, 3.4, 'frame', 8); path(P, [[s * 28, 34, -48], [s * 22, 40, -20], [s * 18, 18, 30]], 2, 2.4, 'silver', 24); foot(P, s * 28, 98); foot(P, s * 28, -46); }
      for (const z of [96, -46]) tube(P, [-28, 5, z], [28, 5, z], 3.2); shell(P, 58, 56, { m: 'frame', h: 160, lift: 26 * p }); return; }
    // linear leg press (photos/linearleg.jpg): a low seat, a sled with a square foot plate on two rails
    const bk = backPad(P, j, 4, 66); box(P, [0, 42.8, -6], [0, 42.8, 18], 14, 4, 'pad', X); path(P, [bk(52), bk(6), [0, 36, -2], [0, 36, 14]], 3.4, 3, 'steel', 8); tube(P, bk(44), [0, 4, -34], 3); tube(P, [0, 36, 6], [0, 4, 6], 3); tube(P, [0, 4, -40], [0, 4, 112], 3.2);
    const c = mix([83, 42], [103.2, 70.6], p), f = slab(P, c, 2.186, -14, 26, 25, 0, 2)(0), dir = [0, .577, .817];
    const on = (s, t) => [s * 33, 68 + t * .577, 42 + t * .817];
    for (const s of [-1, 1]) {
      tube(P, on(s, -78), on(s, 82), 3); P(add(on(s, -70), [0, 5, 0]), add(on(s, 78), [0, 5, 0]), 1.5, 1.5, 'bar');
      tube(P, on(s, 82), [s * 33, 0, 112], 3); tube(P, on(s, -78), [s * 33, 0, on(s, -78)[2]], 3); tube(P, [s * 33, 3, -22], [s * 33, 3, 112]); horn(P, [s * 33, 60, 111], s, 2, 17);
      const back = add(f, mul(dir, 5)), end = add(f, mul(dir, 34)); tube(P, add(back, [s * 20, 0, 0]), add(end, [s * 20, 0, 0]), 2.6); tube(P, add(end, [s * 20, 0, 0]), add(end, [s * 33, 0, 0]), 2.6); tube(P, add(f, add(mul(dir, 18), [s * 20, 0, 0])), add(f, add(mul(dir, 18), [s * 33, -12, 8])), 2.6); horn(P, add(end, [s * 33, 8, 0]), s, 3, 17);
      path(P, [[s * 12, 36, 12], [s * 25, 36, 16], stem(j, B, (s + 1) / 2)], 1.6, 1.6, 'steel', 5);
    }
    tube(P, [-33, 3, 112], [33, 3, 112]); tube(P, on(-1, 82), on(1, 82)); for (const z of [-36, 6]) tube(P, [-33, 4, z], [33, 4, z], 2.8);
  },
  squatPad: (P, j, B, p, o) => {
    const bk = backPad(P, j, 4, 34); backPad(P, j, 42, o.swing || o.hack ? 60 : 76, 12); handles(P, j, B); stems(P, j, B); const L = v => tw(j, v);
    SIDES.forEach((s, i) => { P(L([s * 14.5, 63.5, -8]), L([s * 15.5, 62.5, 9]), 4.6, 4.6, 'pad'); tube(P, L([s * 14.5, 63, -11]), L([s * 8, 58, -19]), 2); path(P, [L([s * 16, 62, 9]), L([s * 17, 62, 21]), stem(j, B, i)], 1.6, 1.6, 'steel', 4); }); // shoulder cushions on their yoke, the grips in front
    if (o.hack) { // hack squat: sled on two chrome rails along the back, tilted foot plate
      const u = tdir(j, [0, 1, 0]), m = tw(j, [0, 0, -26]), t0 = (8 - m[1]) / u[1], on = (s, t) => add([s * 17, m[1], m[2]], mul(u, t)), t1 = t0 + 190;
      for (const s of [-1, 1]) { const hi = on(s, t1), lo = on(s, t0); tube(P, lo, hi, 3); P(add(lo, [0, 5, 3]), add(hi, [0, 5, 3]), 1.5, 1.5, 'bar'); tube(P, hi, [s * 34, 0, hi[2] - 16], 3); tube(P, [s * 34, 3, hi[2] - 16], [s * 26, 3, 84]); horn(P, mix([s * 34, 0, hi[2] - 16], hi, .35), s); tube(P, L([s * 10, 50, -20]), L([s * 25, 50, -25]), 2.4); horn(P, L([s * 25, 50, -25]), s, 3, 17); path(P, [[s * 24, 0, 88], [s * 24, 26, 84], [s * 24, 34, 74]], 2.8, 2.8, 'steel', 10); }
      slab(P, [22, 53], .62, -12, 28, 27, 0, 2); tube(P, [-34, 3, on(1, t1)[2] - 16], [34, 3, on(1, t1)[2] - 16]); tube(P, [-26, 3, 84], [26, 3, 84]);
      return;
    }
    const c = o.swing ? [22, 44] : [30, 32], a = o.swing ? .35 : .25; slab(P, c, a, -14, 30, 28); for (let t = -10; t < 28; t += 6) { const v = [0, c[0] + t * Math.sin(a) - .35 * Math.cos(a), c[1] + t * Math.cos(a) + .35 * Math.sin(a)]; box(P, add(v, [-26, 0, 0]), add(v, [26, 0, 0]), .8, .4, 'shell', [0, Math.sin(a), Math.cos(a)]); } // ribbed foot plate on four legs
    for (const s of [-1, 1]) for (const t of [-10, 26]) tube(P, [s * 22, c[0] + t * Math.sin(a) - 5, c[1] + t * Math.cos(a)], [s * 24, 3, c[1] + t * Math.cos(a) * 1.15], 2.6);
    if (o.swing) { // pendulum (photos/pendulum.jpg): peaked side frames, the pad hangs on two arms that turn on the front rail
      for (const s of [-1, 1]) { path(P, [[s * 48, 0, -78], [s * 48, 130, -72], [s * 48, 214, -30], [s * 48, 112, 88], [s * 48, 0, 94]], 3.4, 3.4, 'steel', 22); foot(P, s * 48, -78); foot(P, s * 48, 94); tube(P, [s * 48, 4, -78], [s * 48, 4, 94], 3.4);
        const pv = [s * 41, 96, 80]; P(add(pv, [-3 * s, 0, 0]), add(pv, [8 * s, 0, 0]), 5, 5, 'plate'); path(P, [pv, L([s * 41, 34, 34]), L([s * 41, 44, -20]), L([s * 8, 44, -21])], 2.6, 2.6, 'steel', 14); horn(P, [s * 48, 150, -64], s, 2, 15); horn(P, [s * 48, 40, -76], s, 2, 18); horn(P, [s * 48, 40, -38], s, 1, 18); tube(P, [s * 48, 40, -76], [s * 48, 40, -38], 2.6); }
      for (const [y, z] of [[206, -32], [4, -78], [4, 94]]) tube(P, [-48, y, z], [48, y, z], 3.2); box(P, [-48, 116, 90], [48, 116, 90], 4.5, 4, 'pad', [0, 0, 1]);
    } else { for (const s of [-1, 1]) { // V squat (photos/vsquat.jpg): a mast behind the pads on a lever that turns on the rear frame
      const pv = [s * 14, 92, -95]; tube(P, pv, L([s * 6, 56, -20]), 2.8); tube(P, pv, L([s * 6, 12, -14]), 2.4); tube(P, L([s * 6, 56, -20]), L([s * 6, 8, -14]), 2.6); P(add(pv, [-5, 0, 0]), add(pv, [5, 0, 0]), 5, 5, 'plate');
      path(P, [[s * 22, 3, -60], [s * 22, 60, -72], [s * 22, 92, -95], [s * 24, 40, -116], [s * 26, 2, -122]], 3, 3, 'steel', 14); horn(P, [s * 24, 62, -108], s, 2, 15); horn(P, [s * 24, 26, -118], s, 2, 15); tube(P, [s * 24, 3, -122], [s * 24, 3, 60]); foot(P, s * 26, -122); foot(P, s * 24, 62); }
      for (const [y, z] of [[92, -95], [4, -122], [4, -60], [4, 60]]) tube(P, [-24, y, z], [24, y, z], 2.8); }
  },
  seatPads: (P, j, B, p, o) => { // photos/legext.jpg, photos/seatedcurl.jpg: long seat, the lever and the tower on his right, the roller reaching across from there
    const X = [1, 0, 0], k = mid(B.kn[0], B.kn[1]), ky = k[1], kz = k[2], pv = [-27, ky, kz], c = shinRoll(P, B, o.curl ? -1 : 1, o.curl ? 8 : 10, 20, o.curl ? 3.9 : 2.7), bk = backPad(P, j, 4, 52);
    box(P, [0, 43.2, -8], [0, 45.2, kz - 15.5], 14, 4, 'pad', X); box(P, [0, 38, -6], [0, 39.6, kz - 16], 9, 1.6, 'plate', X); handles(P, j, B);
    P(add(c, [20, 0, 0]), add(c, [26.5, 0, 0]), 3, 3, 'bar'); tube(P, pv, [-27, c[1], c[2]], 2.6); P([-26, c[1], c[2]], add(c, [-20, 0, 0]), 2, 2, 'bar'); P(add(pv, [-4, 0, 0]), add(pv, [-7, 0, 0]), 15, 15, 'plate'); hub(P, add(pv, [-2, 0, 0]), 6); // lever, cam
    if (o.curl) { const y = ky + 13.4, z = kz - 11; box(P, [-17, y, z], [17, y, z], 7, 4, 'pad', [0, 0, 1]); path(P, [[-32, ky, z - 6], [-32, y + 6, z - 2], [0, y + 6, z - 2]], 2.6, 2.6, 'steel', 8); tube(P, [0, y + 6, z - 2], [13, y + 6, z - 2], 2.6); } // thigh pad with two upright grips on it
    else stems(P, j, B), [-1, 1].forEach(s => path(P, [[s * 12, 34, 8], [s * 25, 34, 17], stem(j, B, (s + 1) / 2)], 1.6, 1.6, 'steel', 5));
    path(P, [bk(40), bk(4), [0, 33, -8], [0, 33, kz - 14]], 3, 2.6, 'steel', 10);
    for (const s of [-1, 1]) { path(P, [[s * 16, 34, kz - 16], [s * 22, 30, -18], [s * 24, 2, -34]], 3, 3.2, 'steel', 12); foot(P, s * 24, -36); }
    path(P, [[18, 34, kz - 16], [24, 4, kz - 14]], 3, 3); foot(P, 24, kz - 14); path(P, [[-33, ky, kz], [-33, 4, kz]], 3.2, 3.2); foot(P, -33, kz); tube(P, [-33, 4, kz], [-33, 4, -34], 3); tube(P, [24, 4, kz - 14], [24, 4, -34], 3); tube(P, [-33, 4, -30], [24, 4, -30], 3); tube(P, [-33, 34, 6], [16, 34, 6], 2.6);
    arch(P, -56, 2, { lift: 26 * p }); tube(P, [-33, 4, 4], [-54, 4, 4], 3);
  },
  lyingBench: (P, j, B, p) => { // two cushions with a ridge under the hips, black frame on wide feet (photos/lyingcurl.jpg)
    const X = [1, 0, 0], k = mid(B.kn[0], B.kn[1]), h = tw(j, [0, 0, 19]), c = shinRoll(P, B, -1, 8, 20, 4.2), pv = [27, k[1], k[2]], th = [0, k[1] - h[1], k[2] - h[2]];
    box(P, [0, 42.6, -2], [0, 40.5, k[2] + 14], 14, 4, 'pad', X); box(P, tw(j, [0, 8, 18.4]), tw(j, [0, 56, 16.8]), 13, 4, 'pad', X); handles(P, j, B);
    P(add(c, [-20, 0, 0]), add(c, [-26.5, 0, 0]), 3, 3, 'bar'); tube(P, pv, [27, c[1], c[2]], 2.6); P([26, c[1], c[2]], add(c, [20, 0, 0]), 2, 2, 'bar'); P(add(pv, [4, 0, 0]), add(pv, [7, 0, 0]), 15, 15, 'plate'); hub(P, add(pv, [2, 0, 0]), 6);
    tube(P, [0, 35, k[2] + 14], [0, 34, 54], 3.2); for (const z of [k[2] + 16, 34]) for (const s of [-1, 1]) { path(P, [[0, 33, z], [s * 20, 33, z], [s * 24, 2, z]], 3.2, 3.2, 'steel', 10); foot(P, s * 24, z); } for (const s of [-1, 1]) tube(P, [s * 24, 4, k[2] + 16], [s * 24, 4, 34], 3);
    tube(P, [33, k[1], k[2]], [33, 4, k[2]], 3.2); foot(P, 33, k[2]); tube(P, [33, 4, k[2]], [33, 4, 4], 3);
    SIDES.forEach((s, i) => path(P, [[0, 34, 50], [s * 17, 33, 58], add(B.hd[i], [0, -8, 1])], 1.8, 1.8, 'steel', 6));
    arch(P, 56, 2, { lift: 26 * p }); tube(P, [33, 4, 2], [54, 4, 2], 3); },
  calfBlock: (P, j, B, p, o) => {
    box(P, [0, 8.5, 5], [0, 8.5, 26], 24, 3.5, 'plate', [1, 0, 0]); for (const z of [8, 13, 18]) box(P, [-20, 11.7, z], [20, 11.7, z], .8, .4, 'shell', [0, 0, 1]); for (const s of [-1, 1]) box(P, [s * 20, 0, 15], [s * 20, 5, 15], 3, 8, 'steel');
    const L = v => tw(j, v), y = L([0, 62, 0])[1], z = 46; // photos/calf.jpg: thick shoulder cushions on an arm from a double post, the arch behind it
    SIDES.forEach((s, i) => { box(P, L([s * 15.5, 64.6, -13]), L([s * 15.5, 64.6, 9]), 6.5, 5.5, 'pad', [1, 0, 0]); path(P, [L([s * 15, 71.5, -8]), L([s * 15, 72, 26]), [s * 8, y - 14, z]], 2.8, 2.2, 'steel', 10); path(P, [L([s * 20, 70, 14]), L([s * 27, 68, 25]), stem(j, B, i)], 1.6, 1.6, 'steel', 5);
      tube(P, [s * 8, 0, z], [s * 8, 186, z], 3.2); path(P, [[s * 28, 3, -26], [s * 28, 3, 22], [s * 8, 4, z]], 3, 3, 'steel', 12); foot(P, s * 28, -28); });
    handles(P, j, B); stems(P, j, B); hub(P, [0, y - 14, z], 6); tube(P, [-8, 186, z], [8, 186, z], 3); tube(P, [0, 110, z], [0, 110, z + 18], 3); arch(P, 0, z + 34, { lift: 26 * p });
  },
  frontPulldown: (P, j, B) => {
    chair(P, sit(j), { back: false, lean: 0, fwd: 40 });
    SIDES.forEach((s, i) => { const k = B.kn[i]; P(add(k, [-7 * s, 11.8, -4]), add(k, [7 * s, 11.8, -4]), 4.5, 4.5, 'pad'); }); // thigh pads
    const [left, right] = j.hands, gripHalf = 7.5;
    const bar = [add(left, [gripHalf, 0, 0]), add(left, [15, 2, 0]), add(right, [-15, 2, 0]), add(right, [-gripHalf, 0, 0])];
    for (let k = 1; k < bar.length; k++) P(bar[k - 1], bar[k], 1.25, 1.25, 'bar');
    SIDES.forEach((s, i) => {
      const pv = [s * (FP.grip + gripHalf), FP.y, FP.z], hd = j.hands[i];
      path(P, [pv, add(hd, [s * gripHalf, 0, 0])], 2.6, 2.8, 'steel', 10);
      const grip = P(add(hd, [-gripHalf, 0, 0]), add(hd, [gripHalf, 0, 0]), 1.25, 1.25, 'grip');
      grip.hand = i;
      hub(P, pv, 5.5); tube(P, pv, [s * 27, 152, -34], 3);
      const horn = add(pv, mul(nrm(sub(pv, hd)), 22)); P(pv, horn, 2.2, 2.2, 'steel'); P(horn, add(horn, [10 * s, 0, 0]), 1.6, 1.6, 'bar'); P(add(horn, [4.5 * s, 0, 0]), add(horn, [9 * s, 0, 0]), 9, 9, 'plate'); // weight horn behind
    });
    box(P, [-34, 152, -34], [34, 152, -34], 3.4, 4, 'steel', [0, 0, 1]);
    for (const s of [-1, 1]) { path(P, [[s * 27, 152, -34], [s * 30, 90, -42], [s * 42, 2, -56]], 3.2, 3.2, 'steel', 30); path(P, [[s * 27, 152, -34], [s * 32, 80, -24], [s * 34, 2, -14]], 3, 3, 'steel', 30); tube(P, [s * 42, 4, -56], [s * 30, 4, 64], 3.2); horn(P, [s * 36, 70, -46], s); horn(P, [s * 39, 34, -51], s); foot(P, s * 42, -58); foot(P, s * 30, 66); }
    for (const [x, z] of [[42, -56], [32, 64]]) tube(P, [-x, 4, z], [x, 4, z], 3.2); tube(P, [-32, 84, -36], [32, 84, -36], 2.6); path(P, [[0, 4, 62], [0, 92, 44], [0, 96, 30]], 3, 3, 'steel', 10); box(P, [0, 78, 32], [0, 100, 30], 10, 3.6, 'pad', [1, 0, 0]);
  },
  kneePads: (P, j, B, p, o) => { // photos/hipab.jpg: a pad beside each knee on an arm from under the seat, a footrest on the same arm
    const X = [1, 0, 0], bk = backPad(P, j, 4, 62); box(P, [0, 43.8, -8], [0, 43.8, 12], 13, 4, 'pad', X); handles(P, j, B); stems(P, j, B); path(P, [bk(48), bk(6), [0, 37, -6], [0, 20, 2], [0, 5, -24]], 3.2, 3, 'steel', 10);
    SIDES.forEach((s, i) => { const f = nrm(sub(B.kn[i], B.hip[i])), n = mul(nrm([f[2], 0, -f[0]]), s * (o.inward ? -1 : 1)), q = (along, y, side = 0) => add([B.hip[i][0] + f[0] * along, y, B.hip[i][2] + f[2] * along], mul(n, side)), ky = B.kn[i][1], g = o.inward ? 10.6 : 9.6;
      box(P, q(32, ky - 7, g), q(32, ky + 5, g), 2.8, 9, 'pad', n); path(P, [[s * 7, 33, 10], q(24, 33, 2), q(27, 33, 13.6), q(30, ky, 13.6)], 2.2, 2.2, 'steel', 5);
      const an = B.an[i], t = nrm([f[0], 0, f[2]]); path(P, [[s * 5, 24, 8], add(an, [-t[0] * 14, 4 - an[1], -t[2] * 14]), add(an, [t[0] * 2, -10.4, t[2] * 2])], 2, 2, 'steel', 6); box(P, add(an, [-t[0] * 5, -7.5, -t[2] * 5]), add(an, [t[0] * 17, -7.5, t[2] * 17]), 6, 1.2, 'plate', [t[2], 0, -t[0]]);
      path(P, [[s * 11, 33, 2], [s * 25, 33, 2], stem(j, B, i)], 1.6, 1.6, 'steel', 5); });
    tube(P, [0, 5, -24], [0, 5, 96], 4); foot(P, 0, -26); hub(P, [0, 24, 9], 7, [0, 1, 0]); tube(P, [0, 33, 9], [0, 5, 9], 3.4); shell(P, 0, 110, { ax: 'x', lift: 26 * p });
  },
  ankleCable: (P, j, B, p, o) => { const from = pulley(P, o, p, 16), u = nrm(sub(B.kn[1], B.an[1])), c = add(B.an[1], mul(u, 5)), d = nrm(perp(sub(from, c), u, [0, 0, 1])), e = cross(u, d);
    for (let i = 0; i < 12; i++) { const t = Math.PI * i / 6, n = add(mul(d, Math.cos(t)), mul(e, Math.sin(t))); box(P, add(c, add(mul(n, 5.2), mul(u, -2.5))), add(c, add(mul(n, 5.2), mul(u, 2.5))), 1.5, .5, 'plate', cross(u, n)); } // ankle cuff
    P(from, add(c, mul(d, 6)), .8, .8, 'cable'); }, // he holds the chrome post
  hipBench: (P, j, B, p, o) => {
    const top = o.machine ? 50 : 39.5, y = top - 4.4; if (!o.machine) flatBench(P, [0, top, -57.5], [1, 0, 0], 112); else { pads(P, [-24, y, -56], [24, y, -56], 5.5, [0, 7], [0, 0, 1]); for (const s of [-1, 1]) { path(P, [[s * 18, y - 5, -52], [s * 20, 2, -44]], 3, 3); path(P, [[s * 18, y - 5, -52], [s * 20, 2, -66]], 3, 3); foot(P, s * 20, -42); foot(P, s * 20, -68); } tube(P, [-20, 18, -55], [20, 18, -55], 2.6); }
    const c = mid(B.hd[0], B.hd[1]), L = v => tw(j, v);
    if (o.machine) { // Booty Builder (photos/booty.jpg): a padded belt over the hips, pulled down from both sides by low pulleys, tilted foot plates high in front of the tower
      box(P, L([-12, 4 + 10.5 * (1 - p), 17.2 + 1 * (1 - p)]), L([12, 4 + 10.5 * (1 - p), 17.2 + 1 * (1 - p)]), 3.4, 2.2, 'pad', tdir(j, [0, 1, 0])); handles(P, j, B);
      SIDES.forEach((s, i) => { box(P, L([s * 14, 4 + 10.5 * (1 - p), 17.2 + 1 * (1 - p)]), sub(B.hd[i], tdir(j, [s * 2, 0, 0])), 2.4, .6, 'cable', tdir(j, [0, 1, 0])); const q = [s * 27, 9, -6]; P(stem(j, B, i, -6.5), q, .7, .7, 'cable'); P(add(q, [-1.5, 0, 0]), add(q, [1.5, 0, 0]), 5, 5, 'plate'); tube(P, [s * 27, 3, -70], [s * 27, 3, 74]); });
      for (const s of [-1, 1]) { slab(P, [25, 34], .45, -12, 26, 12, s * 15, 1.6); tube(P, [s * 15, 30, 50], [s * 15, 3, 64], 3); tube(P, [s * 15, 18, 28], [s * 15, 3, 56], 2.6); }
      tube(P, [-27, 3, 74], [27, 3, 74]); tube(P, [-27, 3, 56], [27, 3, 56]); tube(P, [-27, 3, -70], [27, 3, -70]); shell(P, 0, 92, { ax: 'x', h: 128, lift: 26 * p }); for (const s of [-1, 1]) box(P, [s * 29, 10, 92], [s * 29, 60, 92], 2, 9, 'orange'); for (const s of [-1, 1]) foot(P, s * 27, -70); }
    else if (o.db) { const q = L([0, 6 + 7 * (1 - p), 22.1 + (1 - p)]), r = 8; dumbbell(P, q, [1, 0, 0], r); SIDES.forEach((s, i) => { const n = [s, 0, 0], f = perp(add(nrm(sub(B.hd[i], B.el[i])), tdir(j, [0, 0, .7])), n, [0, 0, 1]); B.palms[i].support = { point: add(q, sub([s * 17.6, 0, 0], mul(f, 8))), normal: n, fingers: f, curl: .3 }; }); } // a hand on each end keeps it in the hip crease
    else { barbell(P, c); P(add(c, [-15, 0, 0]), add(c, [15, 0, 0]), 3.8, 3.8, 'foam'); } // with a bar pad
  },
});


Object.assign(GEAR, {
  crunchMachine: (P, j, B, p) => { // photos/abcrunch.jpg: open frame, a bar across the back on two arms carrying the big cushion and two long handles, a small cushion for the lower back, two rollers on an arm under the seat, the slim tower at one side
    const X = [1, 0, 0], low = { ...j, bend: null }, bar = CRUNCH.bar(j); chair(P, { ...j, pel: [0, 58.1, 0] }, { back: false });
    box(P, tw(low, [0, 7, -10]), tw(low, [0, 20, -11]), 13, 3.4, 'pad', X); box(P, at(j, 1, [0, 33, -15.6]), at(j, 1, [0, 57, -15.6]), 13, 3.6, 'pad', X); tube(P, at(j, 1, [0, 46, -18]), bar, 3);
    tube(P, tw(low, [0, 13, -13]), [0, 70, -26], 2.4); tube(P, [-37, 70, -26], [37, 70, -26], 2.8); tube(P, add(bar, [-43, 0, 0]), add(bar, [43, 0, 0]), 2.8);
    for (const s of [-1, 1]) { tube(P, [s * 37, 3, -36], [s * 37, 74, -26], 3.2); path(P, [[s * 37, 3, 22], [s * 37, 44, 14], [s * 37, 64, 3]], 3, 3.4, 'steel', 20); tube(P, [s * 37, 56, -28], [s * 37, 62, 2], 2.6); tube(P, [s * 37, 4, -36], [s * 37, 4, 22], 3); foot(P, s * 37, -38); foot(P, s * 37, 24);
      hub(P, [s * 41, 64, 3], 6); tube(P, [s * 41, 64, 3], add(bar, [s * 41, 0, 0]), 3); }
    for (const z of [-36, 22]) tube(P, [-37, 4, z], [37, 4, z], 3); tube(P, [0, 4, -36], [0, 4, 22], 3);
    SIDES.forEach((s, i) => { const h = B.hd[i], g = nrm(sub(CRUNCH.turn(j, [s * 19 + s * 2.4, 139, -4]), CRUNCH.turn(j, [s * 19, 130, -6]))); path(P, [add(bar, [s * 14, 0, 0]), add(h, mul(g, -15)), add(h, mul(g, -6))], 1.6, 1.6, 'steel', 5); P(add(h, mul(g, -7)), add(h, mul(g, 9)), 1.6, 1.6, 'grip'); });
    const c = shinRoll(P, B, 1, 9, 24, 2.7, 6.5); P(add(c, [-3, 0, 0]), add(c, [3, 0, 0]), 6.8, 6.8, 'steel'); tube(P, [0, 38, 14], c, 2.6);
    const x = -64; box(P, [x, 0, -8], [x, 4, -8], 14, 20, 'plate', X); box(P, [x, 4, -8], [x, 136, -8], 8, 15, 'shell', X); for (const d of [-8.3, 8.3]) { box(P, [x + d, 12, -8], [x + d, 78, -8], .5, 11, 'plate', X); box(P, [x + d * 1.03, 46 + 24 * p, -8], [x + d * 1.03, 48 + 24 * p, -8], .5, 6, 'sign', X); } box(P, [x, 136, -8], [x, 148, -8], 5, 8, 'plate', X); tube(P, [x, 4, 6], [-37, 4, 6], 3); tube(P, [x, 70, 0], [-41, 64, 3], 4); },
  declineBench: (P, j, B) => { // photos/abbench.jpg: one long sloping pad, a roller under the knees and one over the ankles, a grip between them
    const q = { pel: j.pel, lean: -1.905 }, v = y => tw(q, [0, y, -(5.6 + .02 * Math.abs(y) + 4)]), S3 = 'silver'; box(P, v(-16), v(48), 13.5, 4, 'pad', [1, 0, 0]); box(P, v(58), v(76), 13, 4, 'pad', [1, 0, 0]);
    const a = shinRoll(P, B, -1, 35, 20, 7.4), b = shinRoll(P, B, 1, 9, 20), lo = add(v(74), [0, -6, 0]), hi = add(v(-20), [0, -6, 0]), m = mix(hi, lo, .25);
    path(P, [lo, hi, sub(a, [0, 7, 0])], 3, 3, S3, 10); P(sub(a, [0, 8, 0]), a, 2, 2, S3); path(P, [sub(a, [0, 7, 0]), [0, b[1] - 12, b[2] - 6]], 2.6, 2.6, S3);
    path(P, [m, [0, 4, lo[2] + 14]], 3.4, 3.4, S3); path(P, [m, [0, 36, 22], [0, 4, 48]], 3, 3, S3, 14); for (const z of [lo[2] + 14, 48]) { box(P, [-22, 4, z], [22, 4, z], 3, 3, S3); for (const s of [-1, 1]) foot(P, s * 22, z); }
    const g = mix(a, b, .5); path(P, [[0, b[1] - 12, b[2] - 6], b], 2, 2, S3); P([0, g[1] - 10, g[2]], [0, g[1] + 22, g[2]], 1.7, 1.7, 'grip');
  },
  captainsChair: (P, j, B) => { // photos/legraise.jpg: two bent posts on long skids, a blue ball behind the back, arm rests with upright grips, a step on each side
    S2(P, [0, 142, -35.5], 23, 'ball'); P([-4, 142, -57], [4, 142, -57], 16, 16, 'plate');
    SIDES.forEach((s, i) => { const h = B.hd[i], x = s * 23, y = 130.7; path(P, [[s * 30, 4, -24], [s * 30, 70, -26], [s * 30, 118, -40], [s * 30, 170, -54]], 3.4, 4.2, 'steel', 34); box(P, [s * 30, 5, -66], [s * 30, 5, 40], 5, 4.5, 'steel');
      box(P, [x, y, -4], [x, y, 12], 5, 2.6, 'pad', [1, 0, 0]); path(P, [[s * 30, 146, -48], [s * 29, y - 5.5, -8], [x, y - 5.5, 10], [x, y - 5.5, h[2] + 2], [x, h[1] - 5, h[2] + 1]], 2, 2.4, 'steel', 6); P(add(h, [0, -6, 0]), add(h, [0, 9, 0]), 1.6, 1.6, 'grip'); path(P, [[s * 30, 8, 20], [s * 30, 30, 20]], 2.6, 2.6); box(P, [s * 28, 31, 14], [s * 28, 31, 30], 9, 1.8, 'plate', [1, 0, 0]); });
    tube(P, [-30, 156, -51], [30, 156, -51], 3); tube(P, [-30, 5, -60], [30, 5, -60], 3.4);
  },
  wall: P => box(P, [0, 0, 64], [0, 176, 64], 44, 2, 'steel', [1, 0, 0]),
  sideWall: P => box(P, [52, 0, -34], [52, 176, -34], 40, 2, 'steel', [0, 0, 1]),
  door: P => { for (const s of [-1, 1]) box(P, [s * 49, 0, 8], [s * 49, 190, 8], 4, 6, 'steel'); box(P, [-53, 193, 8], [53, 193, 8], 4, 6, 'steel'); },
  mat: P => box(P, [0, -.3, -100], [0, -.3, 100], 34, 1.2, 'mat', [1, 0, 0]),
  // stretching pole, lying on the mat: along the spine (it rolls with him), or across the upper back
  pole: (P, j, B, p, o) => (o.across ? P([-45, 8.4, -42], [45, 8.4, -42], 7.5, 7.5, 'foam') : P([j.poleX || 0, 8.4, 22], [j.poleX || 0, 8.4, -76], 7.5, 7.5, 'foam')),
  floorMat: (P) => pads(P, [-30, 1, -40], [30, 1, -40], 1.2, [0, 125], [0, 0, 1]),
  rope: (P, j, B, p, o) => { const from = [0, o.cy, o.cz], m = mid(B.hd[0], B.hd[1]), k = add(m, mul(nrm(sub(from, m)), 16)); // each fist closes on its end of the rope from the side: the cable swings from front to back as he curls down, the hands must not turn with it
    SIDES.forEach((s, i) => { const h = B.hd[i]; P(k, add(h, [s * -6, 0, 0]), 1.3, 1.3, 'cable'); P(add(h, [s * -6, 0, 0]), add(h, [s * 6, 0, 0]), 1.5, 1.5, 'grip'); P(add(h, [s * 6.5, 0, 0]), add(h, [s * 8, 0, 0]), 2.5, 2.5, 'foam'); }); P(from, k, .8, .8, 'cable'); pulley(P, o, p); },
  torsoPads: (P, j, B, p) => { const hip = { pel: j.pel, lean: 0, twist: j.twist }, X = tdir(hip, [1, 0, 0]), Z = tdir(hip, [0, 0, 1]), at2 = (x, y, z) => add(add(mul(X, x), mul(Z, z)), [0, y, 0]);
    box(P, at2(0, 46, -14), at2(0, 46, 16), 17, 5, 'pad', X); for (const s of [-1, 1]) { box(P, at2(s * 21, 50, 4), at2(s * 21, 70, 4), 3, 12, 'pad', X); path(P, [at2(0, 38, 4), at2(s * 25, 38, 4), at2(s * 25, 58, 4)], 2.4, 2.4, 'steel', 6); } // the turning seat with a pad beside each thigh
    P([0, 24, 0], [0, 30, 0], 17, 17, 'plate'); P([0, 4, 0], [0, 40, 0], 5, 5, 'steel'); tube(P, [0, 5, -30], [0, 5, 60], 4.2); foot(P, 0, -32); foot(P, 0, 62); tube(P, [-26, 5, 54], [62, 5, 54], 3.6);
    box(P, [0, 2, 56], [0, 172, 56], 5, 5, 'steel'); box(P, [0, 140, 56], [0, 140, 34], 4, 4, 'steel'); box(P, [-22, 140, 34], [22, 140, 34], 3, 3.4, 'steel', [0, 0, 1]);
    SIDES.forEach((s, i) => { const h = B.hd[i]; box(P, [s * 11, 132, 23], [s * 11, 148, 23], 8, 5, 'pad', [1, 0, 0]); tube(P, [s * 11, 140, 34], [s * 11, 140, 26], 2.4); tube(P, [s * 20, 140, 34], add(h, [0, 9, 0]), 2.2); P(add(h, [0, -7, 0]), add(h, [0, 8, 0]), 1.5, 1.5, 'grip'); });
    tube(P, [0, 108, 56], [58, 108, 50], 3.4); shell(P, 62, 30, { lift: 26 * p }); },
  // cardio machines
  treadmill: P => {
    box(P, [0, 4, -82], [0, 4, 62], 30, 2, 'shell', [1, 0, 0]); for (const s of [-1, 1]) { box(P, [s * 36, 5, -84], [s * 36, 5, 58], 6, 5, 'shell', [1, 0, 0]); path(P, [[s * 37, 8, 62], [s * 37, 70, 66], [s * 36, 112, 52]], 4, 8, 'shell', 16); box(P, [s * 36, 114, 60], [s * 36, 114, -18], 4, 4.5, 'shell', [1, 0, 0]); }
    box(P, [0, 4, 56], [0, 4, 88], 38, 12, 'shell', [1, 0, 0]); box(P, [-36, 112, 56], [36, 112, 56], 8, 5, 'shell', [0, 0, 1]); screen(P, [0, 138, 60]); P([-14, 118, 48], [14, 118, 48], 2, 2, 'grip');
  },
  upbike: (P, j, B) => {
    const c = [0, 34, 16]; for (const [y, r] of [[40, 24], [62, 12]]) box(P, [-7, y, y > 50 ? 30 : 24], [7, y, y > 50 ? 30 : 24], r, r * .95, 'shell', [0, 0, 1]); P([-8, 40, 30], [8, 40, 30], 23, 23, 'shell'); hub(P, [0, 34, 16], 7);
    box(P, [0, 30, -2], [0, 60, -12], 5, 6, 'shell'); box(P, [0, 56, -12], [0, 76, -15], 3, 3, 'silver'); box(P, [0, 80, -22], [0, 78.5, -12], 9, 3.4, 'pad', [1, 0, 0]); box(P, [0, 76.5, -10], [0, 74, 3], 3, 2.4, 'pad', [1, 0, 0]);
    box(P, [0, 60, 34], [0, 116, 42], 3.6, 3.6, 'silver'); for (const z of [-36, 54]) { box(P, [-25, 5, z], [25, 5, z], 4.5, 4.5, 'frame'); } box(P, [0, 10, -36], [0, 12, 54], 5, 6, 'shell');
    path(P, [[-18, 108, 42], [18, 108, 42]], 2.2, 2.2, 'silver', 10); for (const s of [-1, 1]) P([s * 18, 108.5, 25], [s * 18, 108.5, 42], 1.8, 1.8, 'silver'); for (const s of [-1, 1]) P([s * 14, 110, 42], [s * 16, 126, 50], 2, 2, 'grip').hand = (s + 1) / 2; screen(P, [0, 134, 52]); cranks(P, c, B, 8.2);
  },
  recumbent: (P, j, B) => {
    const c = [0, 46, 67]; chair(P, j, { top: 52, m: 'shell', up: 6 }); handles(P, j, B); for (const s of [-1, 1]) path(P, [[s * 18, 38, -4], [s * 24, 48, -2], sub(B.hd[(s + 1) / 2], [0, 5.5, 2])], 2, 2, 'steel', 6);
    P([-8, 44, 76], [8, 44, 76], 27, 27, 'shell'); box(P, [0, 10, 64], [0, 44, 72], 8, 20, 'shell'); path(P, [[0, 34, -22], [0, 9, -26], [0, 9, 92]], 5, 5, 'shell', 14); for (const z of [-34, 92]) box(P, [-24, 5, z], [24, 5, z], 4.5, 4.5, 'shell');
    path(P, [[0, 66, 82], [0, 108, 62]], 5, 6, 'shell'); screen(P, [0, 130, 70]); cranks(P, c, B, 9.2, nrm([0, 10.5, 6]));
  },
  ellipticalFrame: (P, j, B) => {
    P([-12, 34, -58], [12, 34, -58], 31, 31, 'shell'); box(P, [0, 20, -82], [0, 16, 20], 5, 13, 'shell', [1, 0, 0]); box(P, [0, 10, 10], [0, 10, 66], 5, 5, 'shell', [1, 0, 0]); for (const z of [-92, 66]) box(P, [-28, 4, z], [28, 4, z], 4.5, 4, 'shell');
    for (const s of [-1, 1]) path(P, [[s * 12, 8, 60], [s * 7, 70, 54], [s * 6, 122, 54]], 3, 3, 'shell', 20); box(P, [-14, 122, 52], [14, 122, 52], 7, 5, 'shell', [0, 0, 1]); screen(P, [0, 146, 56]);
    SIDES.forEach((s, i) => { const a = B.an[i], h = B.hd[i], k = [s * 22, 36, 50 + (h[2] - 30) * -.4]; box(P, add(a, [0, -8, -14]), add(a, [0, -8, 18]), 7, 2, 'pad', [1, 0, 0]); tube(P, add(a, [s * 6, -13.5, 10]), k, 2.6); tube(P, add(a, [0, -11, -6]), [s * 13, 34 + (a[1] - 24) * 2, -58 + a[2] * .6], 2.6); hub(P, [s * 18, 82, 52], 4); path(P, [k, [s * 20, 82, 52], add(h, [0, -22, 3]), add(h, [0, -11, 0])], 2.2, 2.6, 'steel', 14); const grip = P(add(h, [0, -10, 0]), add(h, [0, 10, 0]), 1.25, 1.25, 'grip'); grip.hand = i; });
  },
  stairs: (P, j, B, p) => {
    for (let i = -2; i < 5; i++) { const n = STEP.at + i - 2 * (p % .5), k = clamp(Math.min(n + 2.1, 1.9 - n) * 3, 0, 1), [y, z] = STEP.pos(n); if (k > .02) { box(P, [-21, y - 2, z], [21, y - 2, z], 11 * k, 2.4 * k, 'plate', [0, 0, 1]); box(P, [-20, y + .6, z - 8 * k], [20, y + .6, z - 8 * k], 1, .5, 'sign', [0, 0, 1]); } }
    for (const s of [-1, 1]) { box(P, [s * 27, 12, -38], [s * 27, 66, 34], 4, 12, 'shell', [1, 0, 0]); box(P, [s * 27, 12, -20], [s * 27, 70, 46], 4, 18, 'shell', [1, 0, 0]); box(P, [s * 27, 10, -44], [s * 27, 10, 62], 5, 8, 'shell', [1, 0, 0]); box(P, [s * 27, 14, 46], [s * 27, 86, 52], 4, 14, 'shell', [1, 0, 0]); path(P, [[s * 30, 4, -48], [s * 30, 66, -40], [s * 34, 124, 18], [s * 32, 128, 46]], 2.4, 2.8, 'frame', 24); tube(P, [s * 34, 124, 18], [s * 26, 127, 17], 2); const grip = P([s * 26, 127, 17], [s * 26, 127, 35], 1.25, 1.25, 'grip'); grip.hand = (s + 1) / 2; }
    box(P, [0, 8, 62], [0, 88, 58], 27, 6, 'shell', [1, 0, 0]); box(P, [0, 84, 54], [0, 138, 50], 4.5, 4.5, 'silver'); box(P, [-30, 130, 48], [30, 130, 48], 6, 3, 'shell', [0, 0, 1]); screen(P, [0, 154, 50]);
  },
});
// console screen facing the rider
function screen(P, c) { const u = [0, .94, .34], n = [0, .34, -.94], a = sub(c, mul(u, 11)), b = add(c, mul(u, 11)); box(P, a, b, 19, 2, 'plate', [1, 0, 0]); box(P, add(a, add(mul(n, 1.9), mul(u, 2.5))), add(b, add(mul(n, 1.9), mul(u, -2))), 16.5, .5, 'screen', [1, 0, 0]); box(P, sub(a, mul(u, 12)), a, 4, 3, 'shell', [1, 0, 0]); }
// crank arms with pedals, one per foot
function cranks(P, c, B, w, toe = [0, 0, 1]) { const d = add(mul(cross([1, 0, 0], toe), 8.8), mul(toe, 3.5)); /* ankle -> pedal under the ball of the foot */ SIDES.forEach((s, i) => { const x = s * (w + .8), k = add([x, c[1], c[2]], d), a = add(B.an[i], d), q = [x, a[1], a[2]]; P(k, add(k, [s * .2, 0, 0]), 5, 5, 'plate'); box(P, k, q, .8, 2, 'silver', [1, 0, 0]); box(P, sub(a, mul(toe, 5)), add(a, mul(toe, 5)), 5, 1.6, 'plate', [1, 0, 0]); }); }

// ---- which move + equipment each exercise uses ----
const E = (move, gear, o = {}) => ({ move, gear, o });
const DB_LIE = (o = {}) => ({ pos: 'lie', head: REST, ...o });
const BENCH = [[-20, 42, -3], [0, 0, 1], 112]; // flat bench beside him, under one knee and hand
// ---- stretches: held ones start relaxed, move in, hold for a few breaths and come back; swept ones go 0→1→0 ----
// p: 0 relaxed, IN = in the stretch, 1 = the deepest point of a breath out
const IN = .85, BREATHS = 2, HOLD = { go: 2.4, stay: 5, total: 9.8 };
const mixJ = (a, b, t) => { const j = { ...b }; // one posture on its way to another
  for (const k of ['lean', 'side', 'twist', 'roll', 'shrug', 'reach']) if (a[k] || b[k]) j[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t;
  j.pel = add(mix(a.pel, b.pel, t), [0, (a.up || 0) * Math.sin(Math.PI * t), 0]); for (const k of ['feet', 'knees', 'elbows']) j[k] = SIDES.map((_, i) => mix(a[k][i], b[k][i], t));
  if (a.step) j.feet = j.feet.map((v, i) => add(v, mul(a.step[i], Math.sin(Math.PI * t)))); // a foot lifted over the other leg on its way
  const ds = SIDES.map(s => [s, -4, 12]); if (a.toes || b.toes) j.toes = SIDES.map((_, i) => { const u = (a.toes || ds)[i], v = (b.toes || ds)[i]; return add(mix(u, v, t), [0, dot(u, v) < 0 ? -10 * Math.sin(Math.PI * t) : 0, 0]); }); // a foot turning right round goes through pointing down
  const z = [0, 0, 0]; if (a.bend || b.bend) j.bend = mix(a.bend || z, b.bend || z, t); if (a.head || b.head) { const h = mix([...(a.head || [0, 0]), 0], [...(b.head || [0, 0]), 0], t); j.head = h.slice(0, 2); }
  const w = Math.sin(Math.PI * t); j.hands = SIDES.map((s, i) => { const arc = (a.arcs ? a.arcs[i] : a.arc) || z; return add(mix(a.hands[i], b.hands[i], t), [s * (arc[0] * w + (arc[3] || 0) * Math.sin(2 * Math.PI * t)), arc[1] * w, arc[2] * w]); }); // round the body, not through it
  if (b.palms && a.palms && a.palms !== b.palms) j.palms = b.palms.map((q, i) => ({ ...q, d: mix(a.palms[i].d, q.d, t), n: mix(a.palms[i].n, q.n, t), curl: (a.palms[i].curl || 0) * (1 - t) + (q.curl || 0) * t }));
  if (b.palms && !a.palms) j.palms = b.palms.map(q => q && { ...q, k: t ** (a.late ?? 1) }); // late: the hand turns onto the body only at the end
  return j; };
// joints(p) draws the stretch itself (0 to 1 = one breath); start(j) turns that posture into the relaxed one before it
// resting on things. A spot is where a hand lies flat: h the wrist, q how the palm is turned
const offMat = x => .9 * clamp((Math.abs(x) - 36) / 8, 0, 1); // past the edge of the mat: down on the floor
const onMat = (x, z, d = [0, 0, 1], up = 1) => ({ h: [x, (up > 0 ? 4.5 : 2.6) - offMat(x), z], q: { d, n: [0, -up, 0], chest: true }, tilt: up > 0 ? [.06, .24] : [0, 0] });
// the thumb hangs a little under the open hand: tilt lifts [fingers, thumb side] so thumb, fingers and outer edge touch together
const rest = (j, spots, poles) => { j.hands = spots.map(q => q.h); j.palms = spots.map(({ q, tilt: [f, t] = [0, 0] }, i) => ({ ...q, d: sub(q.d, mul(q.n, f)), n: add(q.n, add(mul(q.d, f), mul(cross(q.d, q.n), -SIDES[i] * t))) })); j.elbows = poles; return j; };
// on leg i: u 0 hip, 1 knee, 2 ankle; round 0 = front of the leg, PI/2 = its outer side; turn = fingers along the leg (0) or across it (PI/2 = to the outside); r = extra height over the skin
const SKIN = [[0, 12.2], [.65, 12.2], [.8, 11], [.95, 8], [1.1, 6], [1.2, 5.8], [1.4, 4.4], [2, 3.6]]; // [how far down the leg, thickness over the bone]
const onLeg = (j, i, u, r, round = 0, turn = 0, curl = 0) => {
  const s = SIDES[i], hip = tw(j, [s * 9.5, 0, 3]), [kn, an] = ik(hip, j.feet[i], 39, 43, j.knees[i]), w = ease(clamp((u - .8) / .4, 0, 1));
  const y = nrm(mix(nrm(sub(kn, hip)), nrm(sub(an, kn)), w)), c = u < 1 ? mix(hip, kn, u) : mix(kn, an, u - 1), back = nrm(sub(an, kn)), f = perp(add(mix(mul(back, -1), nrm(sub(kn, hip)), w), mul(nrm(j.knees[i]), .15)), y, [0, 1, 0]), out = mul(cross(y, f), -s);
  const m = SKIN.findIndex(q => q[0] >= u), [q0, q1] = [SKIN[Math.max(0, m - 1)], SKIN[m]], thick = q0[1] + (q1[1] - q0[1]) * (u - q0[0]) / (q1[0] - q0[0] || 1);
  const n = add(mul(f, Math.cos(round)), mul(out, Math.sin(round))), a = add(mul(out, Math.cos(round)), mul(f, -Math.sin(round))), d = add(mul(y, Math.cos(turn)), mul(a, Math.sin(turn)));
  return { h: sub(add(c, mul(n, r + thick + 2.4)), mul(d, 8)), q: { d, n: mul(n, -1), chest: true, curl }, tilt: [0, .22] }; };
// j.kneel[i] = [x, y, z, ankle height]: that knee stays put on the mat and the hips swing over it; j.touch = hands that follow the legs
const settle = j => {
  (j.kneel || []).forEach((k, i) => { if (!k) return; const s = SIDES[i], o = tdir(j, [s * 9.5, 0, 3]), dx = j.pel[0] + o[0] - k[0], dz = j.pel[2] + o[2] - k[2];
    j.pel = [j.pel[0], k[1] + Math.sqrt(Math.max(0, 39 * 39 - dx * dx - dz * dz)) - o[1], j.pel[2]];
    j.feet = j.feet.map((v, m) => (m === i ? [k[0], k[3], k[2] - Math.sqrt(43 * 43 - (k[3] - k[1]) ** 2)] : v)); j.knees = j.knees.map((v, m) => (m === i ? sub(k.slice(0, 3), mix(add(j.pel, o), j.feet[i], .5)) : v)); });
  if (j.touch) j.touch(j);
  return j; };
const hmv = (label, yaw, pitch, joints, start) => ({ hold: true, sweep: !start, labels: [label, label], view: { yaw, pitch },
  joints: !start ? (p, o) => settle(joints(p, o)) : (p, o) => { if (p >= IN) return settle(joints((p - IN) / (1 - IN), o)); const j = joints(0, o); return settle(mixJ(start({ ...j, palms: undefined, head: undefined, bend: undefined }, j), j, p / IN)); } });
const UP = -Math.PI / 2; // lying face up, head toward -z
const FLAT = UP + .09; // the back and the seat both on the mat
const KNEES_UP = { feet: [[-17, 7.1, 38], [17, 7.1, 38]], knees: [[-.2, 1, .2], [.2, 1, .2]] };
const onPole = () => ({ pel: [0, 23.7, 0], lean: UP, ...KNEES_UP });
const arms = (j, hs, poles) => { j.hands = hs; j.elbows = poles; return j; };
const hang = j => arms(Object.assign(j, { pel: [0, 86, 0], lean: 0, side: 0, twist: 0, arc: [12, 0, 14] }), SIDES.map(s => [s * 26, 82, 3]), SIDES.map(s => [s * .4, 0, -1])); // standing, arms down
const lying = j => rest(Object.assign(j, { pel: [0, 7.9, 0], lean: FLAT, roll: 0, touch: null, arc: [16, 14, -6] }, KNEES_UP), SIDES.map(s => onMat(s * 36, -8)), SIDES.map(s => [s, .3, 0]));
Object.assign(MOVES, {
  poleChest: hmv('HOLD · BREATHE', 1.0, 0.5, p => { const j = onPole(); return rest(j, SIDES.map(s => ({ h: [s * 63, 4.4 - 2.7 * p, -46], q: { d: [s, -.05, .05], n: [0, 1, 0], chest: true } })), SIDES.map(s => [0, -.4, 1])); },
    j => rest(j, SIDES.map(s => ({ h: [s * 9, 68, -48], q: { d: [0, 1, 0], n: [-s, 0, 0], chest: true } })), SIDES.map(s => [s, 0, 1]))),
  poleAngels: hmv('SWEEP ARMS ↕', 1.0, 0.9, p => { const j = onPole(), a = .4 + 1.95 * p; return rest(j, SIDES.map(s => (onMat(s * (20 + 44 * Math.sin(a)), -51 + 44 * Math.cos(a), [s * Math.sin(a), 0, Math.cos(a)], -1))), SIDES.map(s => [s * Math.cos(a) + s * .2, -.3, -Math.sin(a)])); }),
  poleRock: hmv('ROCK SIDE TO SIDE', 0.5, 0.6, p => {
    const j = onPole(), r = (p - 0.5) * 2; j.poleX = r * 3; j.roll = r * .22; j.pel = [j.poleX + 15.2 * Math.sin(r * .22), 8.4 + 15.2 * Math.cos(r * .22), 0]; // the pole rolls a little under him
    j.knees = SIDES.map(s => [s * .2 + r * .6, 1, .2]);
    return rest(j, SIDES.map(s => onMat(s * 46, -30, [s * .35, 0, 1])), SIDES.map(s => [s, .5, 0]));
  }),
  poleUpperBack: hmv('ARCH OVER THE POLE', 1.3, 0.25, p => {
    const j = { pel: [0, 7.5, 0], lean: -1.269 + .315 * p + .06 * p * p, bend: [.3 - .9 * p, 0, 0], head: [.25 - .4 * p, 0], ...KNEES_UP }, nod = v => add(rotX(v, -j.head[0]), [0, 56, -1]); // the hands carry the head
    return rest(j, SIDES.map(s => ({ h: at(j, s, nod([13, 8, -13.8])), q: { d: dirAt(j, s, rotX([-.85, .5, 0], -j.head[0])), n: dirAt(j, s, rotX([0, 0, 1], -j.head[0])), chest: true, curl: .2 } })), SIDES.map(s => dirAt(j, s, [1, .3, .35])));
  }),
  neckSide: hmv('HOLD · BREATHE', 0.35, 0.1, p => {
    const j = STAND({}); j.bend = [0, -.04, 0]; const q = 0.5 + 0.12 * p, on = (x, y) => [x * Math.cos(q) + y * Math.sin(q), y * Math.cos(q) - x * Math.sin(q), 0]; j.head = [.05, -q]; // the palm lies on the far side of the tilted head
    j.palms = [null, { d: on(-.1, -1), n: add(on(1, .04), [0, 0, -.1]), chest: true }];
    return arms(j, [[-27, 80, 4], add([0, 142, 0], add(on(-9, 24.3), [0, 0, -7]))], [[-.3, 0, -1], dirAt(j, 1, [1, .5, .1])]);
  }, j => Object.assign(hang(j), { arcs: [null, [0, 56, 0, 10]], late: 2 })),
  crossBody: hmv('HOLD · BREATHE', 0.4, 0.1, p => {
    const j = STAND({}); j.bend = [0, 0, .12 + .06 * p];
    j.palms = [null, { d: [-.6, .8, 0], n: [0, 0, -1], chest: true }];
    return arms(j, [[28 + 4 * p, 133, 18], [11 + 2 * p, 122, 27]], [[-1, -.6, .6], [.6, -1, .2]]);
  }, j => Object.assign(hang(j), { arcs: [[10, 12, 16], [10, 4, 28]] })),
  overheadTri: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({}); j.bend = [-.06, .05 + .05 * p, 0];
    j.palms = [{ d: [.9, 0, -.2], n: [.1, -1, 0], chest: true }, { d: [-.35, -1, 0], n: [0, 0, 1], chest: true }]; j.head = [.25, 0];
    return arms(j, [[5 - 3 * p, 168.2 - p, -11], [9 - 2 * p, 144 - 3 * p, -16]], [[-1, .5, -.3], [.3, 1, 0]]); // one palm down the back, the other on top of that elbow
  }, j => Object.assign(hang(j), { arcs: [[34, 34, -4], [44, 22, -4]] })),
  latReach: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 0, -14 - 3 * p], lean: 1.3 + .04 * p, bend: [.25, .14 + .12 * p, 0], kneel: SIDES.map(s => [s * 11, 6, 14, 7]), feet: [[0, 0, 0], [0, 0, 0]], knees: [[0, 0, 1], [0, 0, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return rest(j, [onMat(-24, 65), onMat(0, 65)], [[-1, .3, 0], [1, .3, 0]]);
  }, j => rest(Object.assign(j, { pel: [0, 0, 11], lean: 1.45 }), [onMat(-22, 62), onMat(14, 62)], [[-.3, 0, -1], [.3, 0, -1]])),
  spineTwist: hmv('HOLD · BREATHE', 0.9, 0.9, p => {
    const r = .95 + .15 * p, j = { pel: [2, 12.8, 0], lean: FLAT, roll: -r, bend: [0, 0, r], feet: [[-30 - 4 * p, 9, 22], [-24 - 4 * p, 21, 26]], knees: [[-1, .17, -.8], [-1, .42 - .1 * p, -.8]] };
    return rest(j, SIDES.map(s => onMat(s * 62, -48, [s, 0, 0], -1)), SIDES.map(s => [s * .1, -.2, 1]));
  }, j => { const h = j.hands; lying(j); j.arc = null; j.feet = [[-7, 7.1, 34], [7, 7.1, 34]]; j.hands = h; return rest(j, SIDES.map(s => onMat(s * 62, -48, [s, 0, 0], -1)), SIDES.map(s => [s * .1, -.2, 1])); }),
  hipFlexor: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 0, 10 + 6 * p], lean: .02, bend: [-.12 - .1 * p, 0, 0], kneel: [[-10, 6, -8, 7], null], feet: [[0, 0, 0], [11, 7.1, 46]], knees: [[0, -1, 0], [.1, .2, 1]], toes: [[0, -1, -11], [1, -4, 12]] };
    j.touch = j => rest(j, [{ h: at(j, -1, [20, 9, -3]), q: { d: dirAt(j, -1, [-.1, -.5, 1]), n: dirAt(j, -1, [-1, 0, 0]), chest: true }, tilt: [0, .24] }, onLeg(j, 1, .62, .5, .1, -.3)], [dirAt(j, -1, [1, 0, -.8]), dirAt(j, 1, [1, 0, -.8])]); // one hand on the hip, one on the front thigh
    return arms(j, [[0, 0, 0], [0, 0, 0]], [[0, 0, -1], [0, 0, -1]]);
  }, j => { j.pel = [0, 0, -8]; j.lean = .06; return j; }),
  figure4: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 7.9, 0], lean: FLAT, feet: [[12, 54.5, -26.5 - 4 * p], [12, 45, 23 - 4 * p]], knees: [[-1, .42, .2], [0, 1, -1]], toes: [[9, 6, -6], [1, -4, 12]] };
    return rest(j, [onLeg(j, 1, .57, 0, -2.2, -Math.PI / 2, .3), onLeg(j, 1, .5, 0, 2.2, Math.PI / 2, .3)], [[-.6, 1, 0], [1, .3, 0]]); // hands meet behind the thigh, one through the gap between the legs
  }, j => Object.assign(rest(lying(j), SIDES.map(s => ({ h: at(j, s, [17.5, 17, 19.6]), q: { d: dirAt(j, s, [-.95, .2, 0]), n: dirAt(j, s, [0, 0, -1]), chest: true }, tilt: [0, .2] })), SIDES.map(s => dirAt(j, s, [1, 0, -.3]))), { knees: [[-.6, 1, .2], [.2, 1, .2]], arc: [10, 12, -20], step: [[-10, 13, -2], [0, 0, 0]] })), // hands start on the belly, out of the way of the crossing leg
  hamstring: hmv('HOLD · BREATHE', 1.3, 0.25, p => {
    const j = { pel: [0, 7.8, 0], lean: 0.4 + 0.08 * p, bend: [.5 + .16 * p, 0, 0], head: [-.15, 0], reach: 1.5 + .12 * p, feet: [[-10, 6.6, 83], [10, 6.6, 83]], knees: [[-.05, 1, 0], [.05, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    j.touch = j => rest(j, SIDES.map((s, i) => onLeg(j, i, j.reach, 0, .2)), SIDES.map(s => [s, .2, -.4])); // hands slide down the legs
    return arms(j, [[0, 0, 0], [0, 0, 0]], [[0, 0, -1], [0, 0, -1]]);
  }, j => Object.assign(j, { lean: 0, reach: .62 })),
  quadStand: hmv('HOLD · BREATHE', -1.25, 0.1, p => {
    const j = STAND({}); j.feet = [[-8, 6, 2], [10, 98 + 2 * p, -21 + 2 * p]]; j.knees = [[-.1, 0, 1], [0, -1, .3 - .25 * p]]; j.toes = [[-1, -4, 12], [0, 9, -8]];
    return arms(j, [at(j, -1, [30, -2, 4]), [16, 101 + 2 * p, -27 + 2 * p]], [dirAt(j, -1, [.4, 0, -1]), [.3, 0, -1]]);
  }, j => Object.assign(hang(j), { arcs: [null, [20, -14, -18]], feet: [[-8, 6, 2], [10, 6, 2]], knees: [[-.1, 0, 1], [0, -.3, 1]], toes: [[-1, -4, 12], [1, -4, 12]] })),
  calfWall: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 77.5, -1 + 4 * p], lean: 0.24 + .04 * p, feet: [[-10, 6, 20], [10, 6, -34]], knees: [[-.1, 0, 1], [.1, 0, 1]] };
    j.palms = SIDES.map(() => ({ d: [0, 1, .1], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 16, 124, 59]), SIDES.map(s => [s, -.5, 0]));
  }, (j, e) => Object.assign(j, { pel: [0, 78.5, -7], lean: .3, palms: e.palms })),
  catCow: hmv('ROUND ↔ ARCH', 1.3, 0.2, p => {
    const b = .85 - 1.5 * p, j = { pel: [0, 0, -4], lean: 1.42 - b / 2, bend: [b, 0, 0], head: [.55 - 1.15 * p, 0], kneel: SIDES.map(s => [s * 10, 6, -1, 7]), feet: [[0, 0, 0], [0, 0, 0]], knees: [[0, 0, 1], [0, 0, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return rest(j, SIDES.map(s => onMat(s * 19, 41)), SIDES.map(s => [s * .2, 0, -1]));
  }),
  butterfly: hmv('HOLD · BREATHE', 0.35, 0.4, p => {
    const j = { pel: [0, 5.8, 0], lean: 0.12 + .06 * p, bend: [.3 + .22 * p, 0, 0], feet: [[-8.6, 9, 32], [8.6, 9, 32]], knees: [[-1, .42 - .2 * p, 0], [1, .42 - .2 * p, 0]], toes: [[3, -4, 11], [-3, -4, 11]] };
    j.touch = j => rest(j, SIDES.map((s, i) => onLeg(j, i, 1.86, 1.5, .3, .7, .4)), SIDES.map(s => [s, .2, -.3]));
    return arms(j, [[0, 0, 0], [0, 0, 0]], [[0, 0, -1], [0, 0, -1]]);
  }, j => Object.assign(j, { lean: .1, knees: [[-1, 1.1, 0], [1, 1.1, 0]] })),
  // more stretches to choose from
  childPose: hmv('SINK BACK · BREATHE', 1.3, 0.3, p => {
    const j = { pel: [0, 0, -19 - 3 * p], lean: 1.42 + .05 * p, bend: [.45, 0, 0], kneel: SIDES.map(s => [s * 15, 6, 14, 7.6]), feet: [[0, 0, 0], [0, 0, 0]], knees: [[0, 0, 1], [0, 0, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return rest(j, SIDES.map(s => onMat(s * 16, 64)), SIDES.map(s => [s, .3, 0]));
  }, j => rest(Object.assign(j, { pel: [0, 0, 13], lean: 1.4 }), SIDES.map(s => onMat(s * 18, 66)), SIDES.map(s => [s * .3, 0, -1]))),
  cobra: hmv('PRESS UP · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 16.8, 0], lean: 1.45 - .05 * p, bend: [-.8 - .2 * p, 0, 0], head: [-.3 - .12 * p, 0], feet: [[-10, 8, -84], [10, 8, -84]], knees: [[0, -1, 0], [0, -1, 0]], toes: [[0, -1, -11], [0, -1, -11]] };
    return rest(j, SIDES.map(s => onMat(s * 22, 34)), SIDES.map(s => [s * .4, 0, -1]));
  }, j => Object.assign(j, { pel: [0, 17.2, 0], lean: 1.575, late: 0, head: [-.15, 0], elbows: SIDES.map(s => [s * .5, 1, -.6]) })),
  sideBend: hmv('HOLD · BREATHE', 0.15, 0.1, p => {
    const j = STAND({}); j.pel = [3 + 2 * p, 86, 0]; j.side = .05; j.bend = [0, .5 + .14 * p, 0];
    return arms(j, SIDES.map(s => at(j, s, [8, 104, 2])), SIDES.map(s => dirAt(j, s, [1, .3, 0])));
  }, j => { Object.assign(j, { pel: [0, 86, 0], side: 0 }); return arms(j, SIDES.map(s => at(j, s, [8, 104, 2])), SIDES.map(s => [s, .3, 0])); }),
  forwardFold: hmv('HANG · BREATHE', 1.35, 0.1, p => {
    const j = STAND({ lean: 1.25 + .08 * p }); j.pel = [0, 85, -9]; j.bend = [.85 + .15 * p, 0, 0]; j.head = [.2, 0];
    return arms(j, SIDES.map(s => [s * 12, 18 - 6 * p, 12]), SIDES.map(s => [s, 0, -.3]));
  }, j => Object.assign(hang(j), { arc: [0, 0, 34] })),
  kneesChest: hmv('HUG · BREATHE', 1.2, 0.35, p => {
    const j = { pel: [0, 7.9, 0], lean: FLAT, feet: [[-9, 33, 19 - 6 * p], [9, 33, 19 - 6 * p]], knees: [[-.1, .6, -1], [.1, .6, -1]] };
    return rest(j, SIDES.map((s, i) => onLeg(j, i, 1.2, 1, .2, -1.2, .3)), SIDES.map(s => [s, .4, 0])); // hands over the knees
  }, lying),
  straddle: hmv('REACH · BREATHE', 0.5, 0.45, p => {
    const j = { pel: [0, 8.3, 0], lean: 0.8 + 0.1 * p, bend: [.55 + .15 * p, 0, 0], feet: [[-54, 5.2, 62], [54, 5.2, 62]], knees: [[-.3, 1, 0], [.3, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    return rest(j, SIDES.map(s => onMat(s * 14, 65 + 6 * p)), SIDES.map(s => [s, .2, -.4]));
  }, j => rest(Object.assign(j, { lean: .62, bend: [.2, 0, 0] }), SIDES.map(s => onMat(s * 12, 45)), SIDES.map(s => [s * .3, .2, -1]))),
  doorway: hmv('LEAN IN · BREATHE', 0.6, 0.1, p => {
    const j = STAND({ lean: .07 }); j.pel = [0, 85, -2 + 4 * p]; j.bend = [-.08 - .06 * p, 0, 0]; j.feet = [[-11, 6, 14], [11, 6, -22]]; j.palms = SIDES.map(() => ({ d: [0, 1, 0], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 49, 162, -5]), SIDES.map(s => [s, -.4, -.45]));
  }, (j, e) => Object.assign(j, { pel: [0, 84, -10], lean: 0, palms: e.palms })),
  bicepsWall: hmv('HOLD · BREATHE', 2.3, 0.1, p => {
    const j = STAND({}); j.pel = [5, 86, -5];
    j.twist = -.1; j.bend = [0, 0, -.15 - .2 * p]; j.palms = [null, { d: [0, .1, -1], n: [1, 0, 0] }];
    return arms(j, [at(j, -1, [27, -3, 4]), [46, 132, -42]], [dirAt(j, -1, [.4, 0, -1]), [0, -1, 0]]);
  }, (j, e) => Object.assign(j, { twist: .15, bend: [0, 0, .35], palms: e.palms })),
  // glutes: sit tall, one leg long, the other foot crossed over it; hug the knee and turn toward it
  seatTwist: hmv('TURN · BREATHE', 1.2, 0.3, p => {
    const j = { pel: [0, 6.7, 0], lean: -.15, twist: .08, bend: [0, 0, .75 + .25 * p], feet: [[3, 6.6, 83], [-32, 7.1, 36]], knees: [[-.05, 1, 0], [-.2, 1, .4]], toes: [[0, 12, 2], [0, -4, 12]] };
    j.touch = j => rest(j, [onLeg(j, 1, 1.12, -.4, .9, 1.2, .3), { h: j.hands[1], q: { d: [.3, -.8, -.6], n: [0, -.6, .8], chest: true } }], j.elbows); // hug the knee, fingertips on the mat behind
    return arms(j, [[0, 0, 0], [19, 18, -26]], [[-.8, -.6, 1], [1, 0, -.4]]);
  }, j => arms(Object.assign(j, { twist: 0 }), [[0, 0, 0], [28, 18, -12]], [[-.8, -.6, .8], [1, 0, -.6]])),
  // glutes: front shin across the body, back leg long behind; fold forward over the front leg
  pigeon: hmv('SINK · BREATHE', 1.0, 0.3, p => {
    const j = { pel: [0, 16.5, 0], lean: 0.95 + 0.12 * p, bend: [.5 + .2 * p, 0, 0], feet: [[-10, 7.9, -81], [-16, 6.5, 27]], knees: [[0, -1, 0], [1, 0, .4]], toes: [[0, -1, -11], [-11, -2, 2]] };
    return rest(j, SIDES.map(s => onMat(s * 20, 62 + 5 * p)), SIDES.map(s => [s, .2, -.3]));
  }, j => rest(Object.assign(j, { lean: .62, bend: [.15, 0, 0] }), SIDES.map(s => onMat(s * 14, 43)), SIDES.map(s => [s, 0, -.6]))),
  // glutes: on your back, pull one knee across toward the other shoulder
  kneeShoulder: hmv('PULL ACROSS · BREATHE', 0.35, 0.9, p => {
    const j = { pel: [0, 7.9, 0], lean: FLAT, feet: [[-10, 6.6, 82], [-16 - 3 * p, 28, 12 - 3 * p]], knees: [[-.05, 1, 0], [-.1 - .2 * p, .65, -.75]], toes: [[0, 12, 2], [-11, -2, 2]] };
    return rest(j, [onLeg(j, 1, 1.35, .6, -.2, 1.4, .35), onLeg(j, 1, 1.05, -.6, .7, -1, .3)], [[-1, .1, 0], [1, .1, 0]]);
  }, j => Object.assign(lying(j), { arc: [30, 14, -8], step: [[0, 0, 0], [8, 22, 0]], feet: [[-10, 6.6, 82], [12, 7.1, 36]], knees: [[-.05, 1, 0], [.1, 1, .2]], toes: [[0, 12, 2], [1, -4, 12]] })),
  // glutes: front leg bent 90° in front, back leg bent 90° to the side; lean over the front shin
  ninety: hmv('LEAN · BREATHE', 0.9, 0.5, p => {
    const j = { pel: [8, 13.6, 0], lean: 1 + 0.1 * p, bend: [.4 + .15 * p, 0, 0], feet: [[-32, 8, -34], [-6, 6.5, 42]], knees: [[-1, 0, .3], [1, 0, .5]], toes: [[-2, -1, -11], [-11, -2, 2]] };
    return rest(j, SIDES.map(s => onMat(s * 18 + 8, 64 + 5 * p)), SIDES.map(s => [s, .2, -.3]));
  }, j => rest(Object.assign(j, { lean: .85, bend: [.1, 0, 0] }), SIDES.map(s => onMat(s * 16 + 8, 57)), SIDES.map(s => [s, 0, -.5]))),
  // ankles: kneel and sit back on your heels, tops of the feet flat; lean back a little
  ankleSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { reach: .55, pel: [0, 0, -24 - p], lean: 0.02 - 0.1 * p, kneel: SIDES.map(s => [s * 11, 6, 14, 7]), feet: [[0, 0, 0], [0, 0, 0]], knees: [[0, 0, 1], [0, 0, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    j.touch = j => rest(j, SIDES.map((s, i) => onLeg(j, i, j.reach, 1, .3)), SIDES.map(s => [s, 0, -.6]));
    return arms(j, [[0, 0, 0], [0, 0, 0]], [[0, 0, -1], [0, 0, -1]]);
  }, j => Object.assign(j, { reach: .26, pel: [0, 0, -7], lean: .12 })),
  // feet: kneel with the toes tucked under, sit back on your heels
  plantarSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { reach: .5, pel: [0, 0, -19.5 - p], lean: 0.05, kneel: SIDES.map(s => [s * 11, 6, 14, 16]), feet: [[0, 0, 0], [0, 0, 0]], knees: [[0, 0, 1], [0, 0, 1]], toes: [[0, -9, 7], [0, -9, 7]] };
    j.touch = j => rest(j, SIDES.map((s, i) => onLeg(j, i, j.reach, 1, .3)), SIDES.map(s => [s, 0, -.6]));
    return arms(j, [[0, 0, 0], [0, 0, 0]], [[0, 0, -1], [0, 0, -1]]);
  }, j => Object.assign(j, { reach: .26, pel: [0, 0, -10], lean: .2 })),
  // hips + hamstrings: from a low lunge, rock back onto the back knee and straighten the front leg; 8 reps
  hipHam: hmv('ROCK BACK ↔ FORWARD', 1.4, 0.2, p => {
    const j = { pel: [0, 0, 5 - 27 * p], lean: 1.39 + .12 * p, bend: [.12 + .15 * p, 0, 0], kneel: [[-10, 6, -9, 7], null], feet: [[0, 0, 0], [30, 7.1, 44]], knees: [[0, -1, 0], mix([.6, .2, 1], [.3, 1, 0], p)], toes: [[0, -1, -11], mix([1, -4, 12], [1, 10, 4], p)] }; j.feet[1][1] += 4 * p * (1 - p);
    return rest(j, [onMat(-21, 42), onMat(1, 41)], SIDES.map(s => [s, 0, -.2]));
  }),
  // the world's greatest stretch: deep lunge, back-leg hand on the floor, the other arm turns up to the sky; 8 reps
  worldGreatest: hmv('TURN · REACH UP', 0.9, 0.3, p => {
    const j = { pel: [0, 44, -6], lean: 1.37, bend: [.15, 0, 1.15 * p], feet: [[-10, 16, -76], [28, 7.1, 38]], knees: [[-.1, -1, -.2], [.6, .2, 1]], toes: [[0, -9, 7], [0, -4, 12]] };
    const a = Math.PI * .95 * p, q = Math.PI / 2 * ease(p), u = [.35 * Math.sin(a), -Math.cos(a), .94 * Math.sin(a)], o = at(j, 1, [20, 51, 0]); // the arm swings forward and up round the shoulder, the hand opens in line with it
    return rest(j, [onMat(-18, 41), { h: add(add(o, [-12 * (1 - Math.min(1, 3 * p)), 0, 0]), mul(u, mix([o[1] - 4.5], [47], Math.min(1, 4 * p))[0])), q: { d: [0, Math.sin(q), Math.cos(q)], n: [0, -Math.cos(q), Math.sin(q)], chest: true }, tilt: [.06 * (1 - p), .24 * (1 - p)] }], [[-1, 0, 0], [0, 0, -1]]);
  }),
  backHug: hmv('HUG · BREATHE', 0.7, 0.15, p => {
    const j = STAND({ lean: 0.04 }); j.bend = [.35 + .16 * p, 0, 0];
    j.head = [.3, 0]; j.palms = SIDES.map(s => ({ d: dirAt(j, s, s > 0 ? [-.97, .15, -.1] : [-.9, .1, -.4]), n: dirAt(j, s, s > 0 ? [.1, 0, -1] : [.4, 0, -.9]), chest: true }));
    return arms(j, SIDES.map(s => at(j, s, s > 0 ? [-8, 53, 21] : [-8, 39, 21])), SIDES.map(s => dirAt(j, s, s > 0 ? [.2, .1, 1] : [.2, -1, .8]))); // one hand over on the far shoulder, the other under it on the ribs
  }, j => Object.assign(hang(j), { arc: [26, 0, 26] })),
  wrist: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    j.palms = [{ d: [0, 1, -.1 - .45 * p], n: [0, .2, 1] }, { d: [-.95, .3, 0], n: [0, 0, -1] }];
    return arms(j, [[-4, 134, 50], [8, 143, 55 - 5 * p]], [[-1, -1, 0], [1, -.8, 0]]);
  }, j => Object.assign(hang(j), { arc: [0, 0, 20] })),
});
const EX = {
  // stretches (names from stretch.js)
  'Pole chest opener': E('poleChest', ['mat', 'pole']),
  'Pole snow angels': E('poleAngels', ['mat', 'pole']),
  'Pole side rocking': E('poleRock', ['mat', 'pole']),
  'Pole upper-back extension': E('poleUpperBack', ['mat', 'pole'], { across: true }),
  'Neck side stretch': E('neckSide', []),
  'Cross-body shoulder stretch': E('crossBody', []),
  'Overhead triceps stretch': E('overheadTri', []),
  'Kneeling lat reach': E('latReach', ['mat']),
  'Lying spinal twist': E('spineTwist', ['mat']),
  'Kneeling hip flexor stretch': E('hipFlexor', ['mat']),
  'Figure-4 glute stretch': E('figure4', ['mat']),
  'Seated hamstring stretch': E('hamstring', ['mat']),
  'Standing quad stretch': E('quadStand', [], { ankleGrip: true }),
  'Wall calf stretch': E('calfWall', ['wall'], { support: [2, 58.4, -1, null, .18] }),
  'Cat-cow': E('catCow', ['mat']),
  'Butterfly stretch': E('butterfly', ['mat']),
  'Wrist and forearm stretch': E('wrist', []),
  "Child's pose": E('childPose', ['mat']),
  'Cobra': E('cobra', ['mat']),
  'Standing side bend': E('sideBend', []),
  'Standing forward fold': E('forwardFold', []),
  'Knees to chest': E('kneesChest', ['mat']),
  'Seated straddle': E('straddle', ['mat']),
  'Doorway chest stretch': E('doorway', ['door'], { support: [2, -1.6, -1, null, .18] }),
  'Biceps wall stretch': E('bicepsWall', ['sideWall'], { support: [0, 46.4, -1, 1, .18] }),
  'Upper-back hug': E('backHug', []),
  'Seated twist': E('seatTwist', ['mat'], { yaw: -1.2 }),
  'Pigeon pose': E('pigeon', ['mat'], { yaw: -1 }),
  'Knee to opposite shoulder': E('kneeShoulder', ['mat'], { yaw: -1 }),
  '90/90 hip stretch': E('ninety', ['mat'], { yaw: -0.9 }),
  'Ankle sits': E('ankleSit', ['mat']),
  'Plantar stretch sits': E('plantarSit', ['mat']),
  'Dynamic hip/hamstring stretch': E('hipHam', ['mat'], { yaw: -1.2 }),
  "World's greatest stretch": E('worldGreatest', ['mat'], { yaw: -1 }),
  // push: chest
  'Assisted dip': E('dip', ['dipFrame'], { yaw: 1.65 }),
  'Chest press': E('press', ['chestPress'], { pos: 'seat', lean: -0.12, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Decline chest press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.3, w: 34, down: true, frame: { z0: -66, z1: 0, top: 178, pv: [30, 168, -32], wide: 14 }, labels: ['PUSH ↘', 'SLOW BACK'] }),
  'Horizontal bench press': E('press', ['plateLoaded'], { pos: 'lie', head: REST, angle: 0, frame: { z0: -128, z1: -84, top: 122, pv: [32, 112, -104], horns: [40], wide: 15 } }),
  'Dual axis chest press': E('press', ['dualPress'], { pos: 'seat', lean: -0.12, w: 32, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Iso-lateral incline press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.45, frame: { z0: -84, z1: -18, top: 182, pv: [30, 150, -66], wide: 14 }, labels: ['PUSH ↗', 'SLOW BACK'] }),
  'Pec fly': E('fly', ['flyArms'], { pos: 'seat', lean: -0.06, from: [56, 48, 2], to: [6, 48, 46] }),
  'Barbell bench press': E('press', ['bench', 'barbell', 'rack'], { pos: 'lie', head: REST, angle: 0, w: 35, z0: 12, half: 80, rackZ: -62, rackH: 125, hookY: 116, yaw: .75 }),
  'Smith incline press': E('press', ['bench', 'smith'], { pos: 'lie', head: REST, angle: 0.6, w: 35, y0: 48, z0: 10.7, rails: true, half: 81 }),
  'Dumbbell bench press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 38, in: 24 })),
  'Dumbbell incline press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, w: 38, in: 24 })),
  'Dumbbell squeeze press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 11.4, in: 9.3, bow: 1.2, y0: 36, z0: 20.5, dbAxis: 'y', pole: [.8, -1, -.3] })),
  'Dumbbell fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0, dbAxis: 'y', from: [70, 47, 10], to: [10, 48, 50] })),
  'Dumbbell incline fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, dbAxis: 'y', from: [70, 47, 10], to: [10, 48, 50] })),
  'Dumbbell pullover': E('pullover', ['bench', 'dumbbellOne'], { both: true, under: true }),
  'Dumbbell close-grip press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 17, in: 17, y0: 33, dbAxis: 'y', pole: [.3, -1, -.2] })),
  'Cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [72, 47, 0], to: [7, 44, 53], cz: -34, cy: 130, loop: true }),
  'High-to-low cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [64, 78, 2], to: [8, 20, 46], cz: -34, cy: 190, loop: true }),
  'Low-to-high cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.1, from: [54, 8, 0], to: [8, 62, 52], cz: -24, cy: 18, loop: true }),
  'Standing cable chest press': E('press', ['cables'], { loop: [.2, -1, -.3], grip: [1, 0, 0], pos: 'stand', lean: 0.22, w: 36, in: 24, cy: 112, labels: ['PUSH →', 'SLOW BACK ←'] }),
  // push: shoulders
  'Shoulder press': E('overhead', ['overPress']),
  'Iso-lateral shoulder press': E('overhead', ['plateLoaded'], { lean: -0.12, frame: { z0: -70, z1: -4, top: 196, pv: [32, 150, -50] } }),
  'Lateral raise (machine)': E('raise', ['elbowPads'], { yaw: 2.45, pos: 'seat', lean: -0.02, bent: true }),
  'Barbell overhead press': E('overhead', ['barbell', 'rack'], { pos: 'stand', w: 29, face: 9, half: 80, rackZ: -28, rackH: 160, hookY: 140 }),
  'Dumbbell shoulder press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, w: 38, in: 22 }),
  'Arnold press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, arnold: true, dbAxis: 'f', yaw: .9 }),
  'Dumbbell lateral raise': E('raise', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell front raise': E('raise', ['dumbbells'], { from: [20, 1, 23], to: [17, 56, 54], pole: [1, 0, -.4], yaw: 1.15 }),
  'Cable lateral raise': E('raise', ['cableOne'], { grip: [0, 0, 1], yaw: -.4, one: true, cx: -54, cz: 33, cy: 16, rest: [20, 12, 14], from: [18, -2, 24], to: [77, 52, 8], loop: true }),
  'Cable front raise': E('raise', ['cableOne'], { to: [15, 56, 61], pole: [1, 0, -.4], cz: -28, cy: 16, bar: true, from: [15, -6, 21], yaw: 1.15 }),
  'Cable Y-raise': E('raise', ['cables'], { grip: [0, 0, 1], to: [50, 98, 26], from: [15, -2, 22], pole: [1, .5, -.5], cz: 46, cy: 16, yaw: 2.7, loop: [.7, -1, .1], thumb: 1 }),
  'Cable upright row': E('uprow', ['cableOne'], { cz: 46, cy: 14, bar: true, yaw: 1.15 }),
  // push: triceps
  'Bench dip': E('dip', ['flatBench'], { bench: true, support: [1, 45.5], fb: [[0, 44.5, -25], [1, 0, 0], 112] }),
  'Dumbbell overhead triceps extension': E('overext', ['bench', 'dumbbellOne'], { both: true, under: true, noBack: true }),
  'Dumbbell skull crusher': E('skull', ['bench', 'dumbbells'], { dbAxis: 's' }),
  'Dumbbell triceps kickback': E('kickback', ['flatBench', 'dumbbells'], { one: true, dbAxis: 'f', fb: BENCH, support: [1, 43, 1, 0], yaw: -1.25 }),
  'Cable triceps pushdown (bar)': E('pushdown', ['cableOne'], { cz: 60, bar: true }),
  'Cable rope pushdown': E('pushdown', ['cableOne'], { cz: 60, rope: true, w: 8 }),
  'Overhead cable triceps extension': E('overext', ['cableOne'], { pos: 'stand', lean: 0.35, cz: -50, cy: 150, bar: true }),
  'Single-arm cable pushdown': E('pushdown', ['cableOne'], { cz: 60, grip: [1, 0, 0], one: true, cx: 20, w: 20, rest: [26, -4, 6], loop: true }),

  // pull: back
  'Low row (pulley)': E('row', ['seatRow'], { pos: 'seat', w: 8, end: [9, 23, 23], yaw: 1.95 }),
  'Front lat pulldown': E('frontpull', ['frontPulldown']),
  'Iso-lateral row': E('row', ['chestPad', 'isoRow'], { pos: 'pad' }),
  'Seated row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad', w: 15 }),
  'Assisted chin-up': E('pullup', ['pullbar'], { knees: true, chin: true, w: 19, yaw: 2.6 }),
  'T-bar row': E('row', ['tbar'], { tbar: true }),
  'Iso-lateral D.Y. row': E('row', ['chestPad', 'plateRow'], { yaw: 1.85, pos: 'pad', w: 18, to: [23, 25, 15], frame: { z0: 108, z1: 48, top: 192, pv: [28, 180, 72], wide: 12 } }),
  'Back extension': E('backext', ['backBench']),
  'Rear delt fly (machine)': E('reardelt', ['rearFly'], { yaw: 2.55 }),
  'Barbell row': E('row', ['barbell']),
  'Deadlift': E('deadlift', ['barbell', 'platform'], { plate: 22.5 }),
  'One-arm dumbbell row': E('row', ['flatBench', 'dumbbells'], { one: true, dbAxis: 'f', fb: BENCH, support: [1, 43, 1, 0], yaw: -1.1 }),
  'Chest-supported dumbbell row': E('row', ['bench', 'dumbbells'], { pos: 'prone', dbAxis: 'f' }),
  'Dumbbell rear delt fly': E('reardelt', ['dumbbells'], { pos: 'bent', dbAxis: 'f', yaw: 0.55 }),
  'Dumbbell shrug': E('shrug', ['dumbbells'], { dbAxis: 'f', w: 28, low: -3, yaw: 2.75 }),
  'Dumbbell curl': E('curl', ['dumbbells'], { turn: p => 1.35 * (1 - ease(clamp(p / .6, 0, 1))), yaw: 0.75 }),
  'Dumbbell hammer curl': E('curl', ['dumbbells'], { turn: () => Math.PI / 2, yaw: 0.75 }),
  'Incline dumbbell curl': E('inclineCurl', ['bench', 'dumbbells']),
  'Concentration curl': E('concentration', ['bench', 'dumbbells'], { one: true }),
  'Zottman curl': E('zottman', ['dumbbells'], { turn: p => zot(p).turn }),
  'Dumbbell wrist curl': E('wristcurl', ['bench', 'dumbbells']),
  'Biceps curl (machine)': E('preacher', ['preacherPad'], { machine: true }),
  'Seated arm curl (EZ bar)': E('preacher', ['preacherPad'], { w: 14 }),
  // pull: cables
  'Cable face pull': E('facepull', ['cableOne'], { yaw: 2.2, cz: 100, cy: 166, knob: 2, thumb: 1 }),
  'Cable rear delt fly': E('reardelt', ['cables'], { yaw: 2.8, pos: 'stand', from: [-6, 48, 48], cz: 62, cy: 150, cross: true, loop: [-1, .3, .4] }),
  'Cable biceps curl (bar)': E('curl', ['cableOne'], { cz: 60, cy: 14, bar: true, w: 21, pin: -1.2 }),
  'Cable rope hammer curl': E('curl', ['cableOne'], { cz: 60, cy: 14, knob: 1, w: 11, pin: -1.04, thumb: 1 }),
  'Bayesian cable curl': E('bayesian', ['cableOne'], { grip: [1, 0, 0], one: true, yaw: -1.1, flip: true, cz: -56, cy: 30, cx: 24, rest: [26, -4, 6], loop: true }),
  'Cable high curl': E('highcurl', ['cables'], { grip: [0, 0, 1], level: true, cz: -26, cy: 140, loop: true, thumb: -1 }),
  'Cable reverse curl': E('curl', ['cableOne'], { cz: 60, cy: 14, bar: true, w: 18, pin: -1.2 }),
  'Single-arm cable pulldown': E('onepulldown', ['cableOne'], { yaw: 3.7, grip: [0, 0, 1], one: true, flip: true, cx: 30, cz: 40, cy: 198, strap: 22, rest: [21, 11, 1], support: [0, -16.6, -1, 0] }),
  'Straight-arm cable pulldown': E('straightarm', ['cableOne'], { cz: 82, cy: 205, bar: true }),
  'Single-arm cable row': E('row', ['cableOne'], { pos: 'stand', one: true, cx: 22, cz: 112, cy: 104, grip: [0, 0, 1], loop: true, rest: [26, -4, 6], flip: true, yaw: -1.2 }),
  'Pull-up': E('pullup', ['pullbar'], { yaw: 2.35 }),
  'Chin-up': E('pullup', ['pullbar'], { chin: true, w: 19, yaw: 2.35 }),
  'Cable shrug': E('shrug', ['cableOne'], { yaw: 2.5, rig: true, flip: true, cz: 40, cy: 14, bar: true, w: 18 }),

  // legs and glutes
  'Arc leg press': E('legpress', ['sled'], { stack: true }),
  'Linear leg press': E('legpress', ['sled']),
  'Hip abduction': E('abduct', ['kneePads']),
  'Hip adduction': E('abduct', ['kneePads'], { inward: true, labels: ['KNEES IN ↔', 'SLOW OPEN'] }),
  'Pendulum squat': E('squat', ['squatPad'], { machine: true, swing: true, yaw: 1.25 }),
  'Hip thrust (Booty Builder)': E('thrust', ['hipBench'], { w: 30, machine: true }),
  'Leg extension': E('legext', ['seatPads'], { yaw: -1.2 }),
  'Seated leg curl': E('legcurl', ['seatPads'], { curl: true, yaw: -1.2 }),
  'Lying leg curl': E('legcurl', ['lyingBench'], { lying: true }),
  'V squat': E('squat', ['squatPad'], { machine: true, yaw: .75 }),
  'Standing calf raise': E('calf', ['calfBlock'], { machine: true, yaw: 1.95 }),
  'Hack squat': E('squat', ['squatPad'], { machine: true, hack: true, yaw: .8 }),
  'Barbell back squat': E('squat', ['barbell', 'rack'], { rackZ: -26, hookY: 140, rackH: 170, half: 80, barZ: 4 }),
  'Barbell front squat': E('squat', ['barbell', 'rack'], { hold: 'front', rackZ: -26, hookY: 140, rackH: 170, half: 80 }),
  'Smith machine squat': E('squat', ['smith'], { barZ: 2, half: 81 }),
  'Smith split squat': E('lunge', ['smith'], { bar: true, half: 81 }),
  'Romanian deadlift': E('hinge', ['barbell', 'platform'], { slide: true }),
  'Barbell hip thrust': E('thrust', ['hipBench']),
  'Goblet squat': E('squat', ['dumbbellUp'], { hold: 'goblet', both: true }),
  'Dumbbell Bulgarian split squat': E('lunge', ['dumbbells', 'flatBench'], { bulgarian: true, dbAxis: 'f', out: 28, fb: [[0, 44, -60], [1, 0, 0], 100] }),
  'Dumbbell walking lunge': E('lungeWalk', ['dumbbells'], { walk: true, dbAxis: 'f', out: 28 }),
  'Dumbbell reverse lunge': E('lunge', ['dumbbells'], { reverse: true, dbAxis: 'f', out: 28, labels: ['STEP UP ↑', 'STEP BACK ↓'] }),
  'Dumbbell step-up': E('lunge', ['dumbbells', 'flatBench'], { step: true, dbAxis: 'f', out: 28, fb: [[0, 42, 31], [1, 0, 0], 100], labels: ['STEP UP ↑', 'SLOW DOWN ↓'] }),
  'Dumbbell sumo squat': E('squat', ['dumbbellUp'], { sumo: true, hold: 'hang', both: true, yaw: 0.6 }),
  'Dumbbell Romanian deadlift': E('hinge', ['dumbbells'], { db: true, dbAxis: 'x' }),
  'Single-leg dumbbell RDL': E('hinge', ['dumbbells'], { db: true, single: true, one: true, dbAxis: 'x', yaw: -1.2 }),
  'Dumbbell hip thrust': E('thrust', ['hipBench'], { db: true }),
  'Dumbbell calf raise': E('calf', ['dumbbells'], { dbAxis: 'f', yaw: 1.95 }),
  'Cable pull-through': E('hinge', ['cableOne'], { through: true, rig: true, cz: -70, cy: 16, yaw: 1.9 }),
  'Cable glute kickback': E('gluteKick', ['ankleCable'], { rig: true, flip: true, cz: 46, yaw: -1.9 }),
  'Standing cable hip abduction': E('sideLeg', ['ankleCable'], { rig: true, cz: 12, cx: -33, yaw: 3.5, support: [0, 16.6, 1, 1] }),
  'Cable Romanian deadlift': E('hinge', ['cableOne'], { rig: true, cz: 68, cy: 14, bar: true, close: true, yaw: 1.9 }),

  // core
  'Ab crunch (MTS)': E('crunchMachine', ['crunchMachine'], { yaw: -.95 }),
  'Torso rotation': E('torso', ['torsoPads']),
  'Decline sit-up': E('situp', ['declineBench']),
  'Leg raise': E('legraise', ['captainsChair']),
  'Dumbbell side bend': E('sidebend', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Dumbbell Russian twist': E('twist', ['dumbbellEnds', 'floorMat'], { both: true }),
  'Cable crunch': E('cableCrunch', ['rope'], { cz: 98, cy: 205 }),
  'Cable woodchopper': E('chop', ['cableOne'], { rig: true, cx: -70, cz: 20, cy: 190, bar: true, clasp: true }),
  'Pallof press': E('pallof', ['cableOne'], { rig: true, cx: -80, cz: 24, cy: 130, bar: true, clasp: true }),
  // cardio
  'Treadmill': E('walk', ['treadmill']),
  'Upright bike': E('bike', ['upbike']),
  'Recumbent bike': E('recumbent', ['recumbent']),
  'Cross trainer': E('elliptical', ['ellipticalFrame']),
  'Stair climber': E('climb', ['stairs'], { yaw: 2.35 }),
};




// ---- exercise -> poseSet ----
const SLUGS_OF = {};
const catalogF = n => { const c = [...(globalThis.CATALOG || []), ...((globalThis.Stretch || {}).LIBRARY || [])].find(e => e.n === n); return c ? c.f : {}; };
function makePose(name, ex) {
  const move = MOVES[ex.move], o = ex.o, labels = o.labels || move.labels, f = catalogF(name);
  const lying = Math.abs(move.joints(0, o).lean) > 1.2; // seen from the side so the body lies across the screen
  const raw = p => {
    const prims = [], j = move.joints(p, o), B = body(prims, j), { P } = pen(prims);
    if (ex.gear[0] === 'mat') for (const q of prims) { q.ra = clamp(q.a[1] + 1.4, .3, q.ra); q.rb = clamp(q.b[1] + 1.4, .3, q.rb); } // the simple figure is rounder than the man: keep it out of the floor under the mat
    for (const g of ex.gear) GEAR[g](P, j, B, p, o);
    if (o.support) { // axis and plane coordinate, outward normal sign, optional single hand
      const [axis, plane, sign = 1, hand, tilt] = o.support;
      const flat = [0, 0, 0]; flat[axis] = sign;
      B.palms.forEach((palm, i) => {
        if (hand != null && i !== hand) return;
        const point = [...j.hands[i]]; point[axis] = plane;
        const normal = tilt ? nrm(add(flat, mul(cross(flat, j.palms[i].d), tilt * SIDES[i]))) : flat; // rolled a little, so the thumb and the fingertips both touch
        const fingers = nrm(j.palms?.[i]?.d || [0, 0, 1]);
        palm.support = { point, normal, fingers: perp(fingers, normal, [0, 0, 1]) };
      });
    }
    if (o.ankleGrip && p > .65) {
      // Close around the lifted ankle as the reaching hand arrives, then follow the ankle.
      const palm = B.palms[1], weight = ease(clamp((p - .65) / (IN - .65), 0, 1));
      const normal = nrm([.2, -.1, -1]), ankle = add(B.an[1], [5.5, 2, -6]);
      palm.support = { point: ankle, normal,
        fingers: perp([-1, 0, 0], normal, [0, 1, 0]), curl: .65 * weight, weight };
    }
    return prims;
  };
  // frame the whole movement: centre it in depth, fit the box to what it covers
  const yaw = o.yaw != null ? o.yaw : lying ? 1.3 : move.view.yaw, pitch = move.view.pitch;
  const BODY = { skin: 1, shorts: 1, hair: 1, shoe: 1 };
  const rt = [Math.cos(yaw), 0, Math.sin(yaw)], dir = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], up = cross(dir, rt);
  const man = [1e9, -1e9, 1e9, -1e9], all = [1e9, -1e9, 1e9, -1e9]; // left, right, bottom, top on the screen
  for (const p of [0, .25, .5, .75, 1]) for (const pr of raw(p)) { const r = pr.bx ? Math.max(...pr.bx) : Math.max(pr.ra, pr.rb), m = BODY[pr.m] ? [man, all] : [all];
    for (const v of [pr.a, pr.b]) { const q = sub(v, [0, 80, 0]), k = 1 / (1 - dot(q, dir) / 380), x = dot(q, rt) * k, y = dot(q, up) * k; // nearer looks bigger
      for (const e of m) { e[0] = Math.min(e[0], x - r); e[1] = Math.max(e[1], x + r); e[2] = Math.min(e[2], y - r); e[3] = Math.max(e[3], y + r); } } }
  // all of the man, and the machine up to half his size past him, so he never gets small
  const past = Math.max(man[1] - man[0], man[3] - man[2]) * .45, [l, r, d, t] = man.map((v, i) => (i % 2 ? Math.min(all[i], v + past) : Math.max(all[i], v - past)));
  const half = (r - l) / 2 + 4, tall = (t - d) / 2 + 4, c = add(mul(rt, (l + r) / 2), mul(up, (d + t) / 2)), yc = 80 + c[1], off = [c[0], 0, c[2]];
  const shift = pr => {
    const shifted = { ...pr, a: sub(pr.a, off), b: sub(pr.b, off) };
    if (pr.support) shifted.support = { ...pr.support, point: sub(pr.support.point, off) };
    return shifted;
  };
  return {
    view: { yaw, pitch, box: { x0: -half, x1: half, y0: yc - tall, y1: yc + tall } },
    loop: !!move.cardio, cycle: move.cardio ? move.cycle : move.hold ? (move.sweep ? 5 : HOLD.total) : 3.6,
    frame(t) {
      if (move.cardio) return { p: (t % move.cycle) / move.cycle, label: move.say ? move.say((t % move.cycle) / move.cycle) : 'STEADY', color: '#ff3b30', act: { ...f } };
      if (move.hold) {
        const b = x => .5 - .5 * Math.cos(Math.PI * x), { go, stay, total } = HOLD; let p, label = labels[0];
        if (move.sweep) p = b(2 * t / 5);
        else if (t < go) { p = IN * b(t / go); label = 'GO IN SLOWLY'; }
        else if (t < go + stay) p = IN + (1 - IN) * b(2 * BREATHS * (t - go) / stay); // sinks a little deeper with each breath out
        else { p = IN * b((total - t) / go); label = 'COME BACK SLOWLY'; }
        return { p, label, color: '#ff3b30', act: { ...f } }; }
      let p, label, color;
      if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
      else if (t < 1.4) { p = ease(t - .4); label = labels[0]; color = '#ff3b30'; }
      else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ff3b30'; }
      else { p = 1 - ease((t - 1.9) / 1.7); label = labels[1]; color = '#555555'; }
      return { p, label, color, act: { ...f } };
    },
    build: p => raw(p).map(shift),
  };
}

const POSES = { 'Lat pulldown': PULLDOWN, 'Lat pulldown (pulley)': pulldown(GRIPS.wide, 0.6, true),
  'Close-grip lat pulldown': pulldown(GRIPS.close, 0.75), 'Reverse-grip lat pulldown': pulldown(GRIPS.reverse, 0.85) };
const made = {};
function poseFor(name) {
  const p = POSES[name] || made[name] || (EX[name] && (made[name] = makePose(name, EX[name])));
  if (p) p.name = name;
  if (p) p.under = /curl|chin-up|reverse-grip|D\.Y\./i.test(name) && !/hammer|reverse curl|leg curl/i.test(name); // palms up: the 3D hands need to know
  // the grip: thumb beside the first finger on pulling machines and cable bars; a full grip, thumb closed over the fingers, for everything else (a bar above the body must not slip)
  if (p) p.hook = name !== 'Front lat pulldown' && /lat pulldown|cable pulldown|low row|seated row|iso-lateral .*row|cable row|pushdown \(bar\)/i.test(name);
  return p || null;
}

globalThis.Poses = { POSES, EX, MOVES, GEAR, body, poseFor, caps, boxAxes };
})();
