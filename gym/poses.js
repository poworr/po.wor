// Exercises as moving figures: machine parts + body keyframes. Needs figure.js loaded first.
// poseFor(exerciseName) -> poseSet | null (see figure.js for the shape)
(function () {
const { add, sub, mul, dot, len, nrm, mix, clamp, ease, rotX, ik } = globalThis.Fig.V;

// ---- lat pulldown: seated, wide grip, bar to upper chest; seen from behind ----
// grips: hand spread at the top and bottom, where the bar ends (height, in front), elbow path, lean back
const GRIPS = {
  wide: { half: [40, 35], end: [57, 16], pole: s => [s, -0.7, -0.6], lean: 0.24 },          // elbows out and down, bar to the chin
  close: { half: [6, 6], end: [50, 21], pole: s => [s * 0.45, -1, 0.35], lean: 0.32, v: true }, // V-handle: elbows down and in, to the upper chest
  reverse: { half: [17, 17], end: [52, 19], pole: s => [s * 0.35, -1, 0.45], lean: 0.28 },  // palms toward you: elbows forward, to the upper chest
};
function pulldownBuild(p, g = GRIPS.wide, low = false) {
  const prims = [], { P, S } = pen(prims);
  const startY = g.v ? 93 : 103;
  const barY = startY - (startY - g.end[0]) * p, barZ = 5 + (g.end[1] - 5) * p, half = g.half[0] + (g.half[1] - g.half[0]) * p;
  const B = body(prims, { pel: [0, 0, 0], lean: -p * g.lean, hands: SIDES.map(s => [s * half, barY, barZ]), elbows: SIDES.map(g.pole),
    feet: [[-14, -49, 40], [14, -49, 40]], knees: [[-.2, 0, 1], [.2, 0, 1]] }), kn = mid(B.kn[0], B.kn[1]);

  // bar, cable, frame, seat, knee pad, weight stack
  const by = barY + 1, top = 150, fz = -34;
  if (g.v) for (const s of [-1, 1]) { // V-handle: two grips side by side, palms facing
    P([0, by + 10, barZ], [s * 6, by, barZ], 2, 2, 'bar');
    P([s * 6, by, barZ - 4], [s * 6, by, barZ + 4], 2.3, 2.3, 'grip');
  } else {
    P([-41, by, barZ], [41, by, barZ], 2.4, 2.4, 'bar');
    for (const s of [-1, 1]) {
      P([s * 41, by, barZ], [s * 54, by - 8, barZ], 2.4, 2.4, 'bar');
      P([s * 34, by, barZ], [s * 46, by - 3, barZ], 2.3, 2.3, 'grip');
    }
  }
  P([0, by + (g.v ? 10 : 0), barZ], [0, top, barZ], 1.1, 1.1, 'cable');
  // he faces the stack: an arch tower (photos/latpd.jpg) or the closed one with a slanted boom and a long bench (photos/latlow.jpg)
  const lift = 34 * p, kz = kn[2] - 6, ky = kn[1] + 12, room = []; S([0, top, barZ], 4.5, 'plate');
  const F = -55, G = (a, b, ra, rb, m) => { const o = { a: add(a, [0, F, 0]), b: add(b, [0, F, 0]), ra, rb, m }; if (m === 'steel' && len(sub(b, a)) > 10) o.bx = [ra, rb]; prims.push(o); return o; }; // floor at 0, like the other machines
  for (const s of [-1, 1]) { G([s * 5, ky - F, kz], [s * 24, ky - F, kz], 6.5, 6.5, 'pad'); G([s * 24, ky - F, kz], [s * 25, ky - F, kz], 3, 3, 'bar'); }
  if (low) {
    shell(G, 0, 92, { ax: 'x', w: 22, h: 165, lift }); path(G, [[0, 150, 78], [0, 208, barZ + 4]], 5, 5); box(G, [-4, 205, barZ], [4, 205, barZ], 6, 5, 'steel', [0, 0, 1]);
    box(G, [0, 39, -40], [0, 39, 22], 14, 4, 'pad', [1, 0, 0]); path(G, [[0, 33, -34], [0, 3, -40], [0, 3, 84]], 3.2, 3.2, 'steel', 8); tube(G, [0, 34, -34], [0, 34, 76], 3.2); foot(G, 0, -42); tube(G, [0, 34, kz + 6], [0, ky - F, kz], 3);
    for (const s of [-1, 1]) { path(G, [[s * 18, 30, 92], [s * 30, 4, 104]], 2.8, 2.8); foot(G, s * 31, 105); }
  } else {
    arch(G, 0, 84, { w: 19, h: 208, lift }); box(G, [0, 205, 66], [0, 205, barZ - 5], 4.5, 5, 'steel'); box(G, [0, 203, barZ], [0, 211, barZ], 6, 7, 'steel');
    box(G, [0, 39, -14], [0, 39, 22], 15, 4.5, 'pad', [1, 0, 0]); path(G, [[0, 34, -6], [0, 4, -12], [0, 4, 66]], 4.5, 4, 'steel', 10); tube(G, [0, ky - F, kz], [0, ky - F - 4, 66], 3); foot(G, 0, -10);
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
    if (flat?.chest) palm.support = { point: add(j.hands[i], mul(flat.n, 1.6)), normal: mul(flat.n, -1), fingers: perp(flat.d, flat.n, fd) };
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
  if (a > 0.2) return { pel: [0, 55, 0], lean, feet: [[-19, 6, 42], [19, 6, 42]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
  return { pel: [0, 58, 0], lean, feet: [[-21, 6, 40], [21, 6, 40]], knees: [[-.3, 0, 1], [.3, 0, 1]] };
}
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
const cup = j => { j.palms = SIDES.map(s => ({ d: [-s, .2, 0], n: [-s, .1, 0], k: .3 })); return j; }; // open hands on both sides of a plate
const arc = (j, o, p, from, to, pole) => hands(j, o, 0, swing(from, to, p), [0, 0, 0], pole);
const mv = (labels, yaw, pitch, joints) => ({ labels, view: { yaw, pitch }, joints });
const w = (o, d) => (o.w == null ? d : o.w);

const FP = { y: 146.5, z: -9, r: 43, grip: 27 }; // fixed machine pivot and grip radius
const MOVES = {
  // presses: flat / incline / decline / seated machine / standing cable (o.pos + o.angle)
  press: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.75, 0.32, (p, o) => {
    const j = POS[o.pos || 'lie'](o);
    const x = w(o, 34), x1 = o.in || x - 2; return hands(j, o, p, [x, 43, 19], [x1, 49, Math.sqrt(56 ** 2 - (20 - x1) ** 2)], [1, -.45, -.5]); // at the bottom the hand is right above the elbow
  }),
  overhead: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.6, 0.18, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: -0.04, ...o });
    if (o.arnold) return hands(j, o, p, [15, 58, 20], [24, 107, 4], [.2, -1, .5], [1, -.4, -.1]);
    const x = w(o, 34); return hands(j, o, p, [x, 60, 10], [o.in || x - 2, 106, 4], [.7, -1, .15], [1, -.3, -.1]);
  }),
  fly: mv(['SQUEEZE IN', 'SLOW OPEN'], 0.5, 0.5, (p, o) => {
    const j = POS[o.pos || 'lie'](o), f = o.from || [58, 46, 12], t = o.to || [7, 48, 50];
    return arc(j, o, p, f, t, [.4, -.7, -.7]);
  }),
  raise: mv(['RAISE ↑', 'SLOW DOWN ↓'], 0.35, 0.12, (p, o) => {
    const j = POS[o.pos || 'stand']({ lean: 0.06, ...o });
    return arc(j, o, p, o.from || [26, -1, 8], o.to || [73, 52, 8], o.pole || [.3, .3, -1]);
  }),
  pushdown: mv(['PUSH ↓', 'SLOW UP ↑'], 1.1, 0.15, (p, o) => {
    const j = STAND({ lean: 0.18 });
    return hands(j, o, p, [w(o, 9), 30, 27], [w(o, 9) + (o.rope ? 6 : 0), 0, 14], [.15, 0, -1]);
  }),
  // straighten the elbows overhead (o.lean > 0 faces away from a cable)
  overext: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.2, 0.15, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: o.lean || 0 });
    hands(j, o, p, [o.both ? 10 : 15, 64, -18], [o.both ? 10 : 15, o.both ? 98 : 105, 8], [.25, 1, .35]); return o.both ? cup(j) : j;
  }),
  skull: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.25, 0.3, (p, o) => {
    const j = LIE({ angle: 0 });
    // the elbow stays at one point above the shoulder; the forearm swings from beside the head to straight up
    const E = [14.5, 55, 28.3], u = [-0.19, 0.14, 0.97], w = [0, 0.99, -0.14], a = 2.0 * (1 - p);
    const hand = add(E, mul(add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), 28));
    j.hands = SIDES.map(s => at(j, s, hand)); j.elbows = SIDES.map(() => [0, 1, -.5]);
    return j;
  }),
  kickback: mv(['EXTEND ←', 'SLOW BACK'], 1.35, 0.2, (p, o) => {
    const j = { pel: [0, 80, 0], lean: 1.1, feet: [[-14, 6, 14], [14, 6, -10]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    j.hands = [at(j, -1, [18, 6, 22]), null]; j.elbows = [dirAt(j, -1, [.3, 0, -1]), dirAt(j, 1, [0, 0, -1])];
    const el = at(j, 1, [19, 24, -5]);
    j.hands[1] = mix(add(el, [0, -26, 5]), at(j, 1, [17, -4, -6]), p);
    return j;
  }),
  dip: mv(['PUSH UP ↑', 'SLOW DOWN ↓'], 0.7, 0.15, (p, o) => {
    if (o.bench) {
      const j = { pel: [0, 27 + 17 * p, -6], lean: -0.04, feet: [[-12, 6, 62], [12, 6, 62]], knees: [[-.2, 1, .3], [.2, 1, .3]] };
      j.hands = SIDES.map(s => [s * 19, 46, -22]); j.elbows = SIDES.map(s => [s * .1, .2, -1]);
      return j;
    }
    const y = 103 + 23 * p;
    const back = 4 - 12 * (1 - p), j = { pel: [0, y, back], lean: 0.1 + 0.32 * (1 - p), feet: [[-11, y - 58, back - 34], [11, y - 58, back - 34]], knees: [[-.1, 0, 1], [.1, 0, 1]], toes: [[0, -4, -11], [0, -4, -11]] }; // low down the chest comes forward, so the forearms stay upright
    j.hands = SIDES.map(s => [s * 25, 124, -1]); j.elbows = SIDES.map(s => [s * .2, 0, -1]);
    return j;
  }),
  pullover: mv(['PULL OVER ↑', 'SLOW BACK'], 1.3, 0.3, (p, o) => {
    const j = LIE({ angle: 0 });
    return cup(arc(j, o, p, [10, 94, 14], [10, 52, 48], [.6, 1, .2]));
  }),
};
MOVES.uprow = mv(['PULL UP ↑', 'SLOW DOWN ↓'], 0.4, 0.12, (p, o) => {
  const j = STAND({ lean: 0.04 });
  return hands(j, o, p, [25, 0, 14], [25, 42, 16], [1, .5, -.3], [1, .9, -.1]);
});


// ---- pull moves ----
const shoulderW = (j, s) => tw(j, [s * 20, 51, 0]);
const BENT = o => ({ pel: [0, 80, 0], lean: o.lean || 1.0, feet: [[-14, 6, 8], [14, 6, 8]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
// hands hang under the shoulders (world) and pull up to the belly (torso-local)
function hangPull(j, o, p, to, poleL = [.35, 0, -1]) {
  j.hands = SIDES.map(s => (o.one && s < 0 ? (o.restW || at(j, s, [18, 8, 12])) : mix(add(shoulderW(j, s), [0, -54, 6]), at(j, s, [to[0], to[1], to[2]]), p)));
  j.elbows = SIDES.map(s => dirAt(j, s, poleL));
  return j;
}
Object.assign(MOVES, {
  row: mv(['PULL ←', 'SLOW FORWARD →'], 1.25, 0.22, (p, o) => {
    if (o.pos === 'seat') {
      const j = { pel: [0, 55, 0], lean: 0.05 + 0.12 * (1 - p), feet: [[-14, 28, 60], [14, 28, 60]], knees: [[-.2, .3, 1], [.2, .3, 1]] };
      return hands(j, o, p, [w(o, 8), 42, 60], [w(o, 8) + 6, 30, 12], [.4, 0, -1]);
    }
    if (o.pos === 'pad') { // chest on a pad, handles in front
      const j = { pel: [0, 55, 0], lean: 0.18, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
      return hands(j, o, p, [w(o, 14), 40, 60], [w(o, 14) + 4, 34, 10], [.4, 0, -1]);
    }
    if (o.pos === 'prone') { // chest-supported on an incline bench
      const j = { pel: [0, 66, 0], lean: 0.95, feet: [[-14, 6, -34], [14, 6, -34]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
      return hangPull(j, o, p, [17, 26, 4]);
    }
    const j = BENT(o);
    if (o.one) { j.feet = [[-16, 6, 24], [14, 6, -8]]; j.lean = 1.2; j.pel = [0, 76, 0]; }
    return hangPull(j, o, p, [w(o, 17), 22, 12]);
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
    const y = 104 + 40 * p;
    const j = { pel: [0, y, 0], lean: -0.08, feet: o.knees ? [[-11, y - 56, -36], [11, y - 56, -36]] : [[-10, y - 74, -22], [10, y - 74, -22]],
      knees: [[-.1, 0, 1], [.1, 0, 1]], toes: [[0, -4, -11], [0, -4, -11]] };
    j.hands = SIDES.map(s => [s * w(o, 32), 214, 4]);
    j.elbows = SIDES.map(s => (o.chin ? [s * .25, -.3, 1] : [s, -.3, 0]));
    return j;
  }),
  reardelt: mv(['OPEN ↔', 'SLOW BACK'], 0.25, 0.45, (p, o) => {
    if (o.pos === 'bent') {
      const j = BENT({ lean: 1.15 });
      j.hands = SIDES.map(s => mix(add(shoulderW(j, s), [0, -50, 6]), add(shoulderW(j, s), [s * 50, -10, 2]), p));
      j.elbows = SIDES.map(s => [s * .4, .6, -.5]);
      return j;
    }
    const j = o.pos === 'stand' ? STAND({ lean: 0.04 }) : { pel: [0, 55, 0], lean: 0.12, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    return arc(j, o, p, o.from || [8, 48, 52], [70, 49, 10], [.3, -.4, -1]);
  }),
  facepull: mv(['PULL TO FACE', 'SLOW FORWARD'], 1.0, 0.2, (p, o) => hands(STAND({ lean: -0.04 }), o, p, [7, 58, 58], [19, 68, 12], [1, .5, -.6])),
  shrug: mv(['SHRUG ↑', 'SLOW DOWN ↓'], 0.45, 0.12, (p, o) => {
    const j = STAND({ lean: 0.02 }); j.shrug = p;
    return hands(j, o, p, [w(o, 19), 4, 8], [w(o, 19), 11, 8], [.2, 0, -1]);
  }),
  curl: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.15, 0.15, (p, o) => {
    const j = POS[o.pos || 'stand']({ lean: 0.02 });
    return hands(j, o, p, [w(o, 18), -4, 8], [w(o, 18) - 3, 44, 19], [.1, 0, -1]);
  }),
  preacher: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.2, 0.25, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.22, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    const a = -.6 + 1.95 * p, x = w(o, 15); return hands(j, o, 0, [x, 31.5 + 30 * Math.sin(a), 18.7 + 30 * Math.cos(a)], [0, 0, 0], [.1, -1, .5]); // the elbow rests on the pad, the forearm swings round it
  }),
  inclineCurl: mv(['CURL ↑', 'SLOW DOWN ↓'], 1.3, 0.2, (p, o) => {
    const j = LIE({ angle: 0.8 });
    j.hands = SIDES.map(s => mix(add(shoulderW(j, s), [0, -55, 4]), add(shoulderW(j, s), [s * -2, -6, 28]), p));
    j.elbows = SIDES.map(s => [s * .15, -.3, -1]);
    return j;
  }),
  concentration: mv(['CURL ↑', 'SLOW DOWN ↓'], 0.6, 0.3, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.85, feet: [[-24, 6, 40], [24, 6, 40]], knees: [[-.6, 0, 1], [.6, 0, 1]] };
    j.hands = [at(j, -1, [14, 6, 22]), mix([12, 37, 46], [4, 77, 58], p)];
    j.elbows = [dirAt(j, -1, [.3, 0, -1]), [.05, -1, -.3]];
    return j;
  }),
  bayesian: mv(['CURL ↑', 'SLOW BACK'], 1.25, 0.15, (p, o) => {
    const j = STAND({ lean: 0.12 }); j.feet = [[-13, 6, 22], [13, 6, -12]];
    return hands(j, { ...o, one: true }, p, [20, 8, -30], [17, 46, 14], [.1, -.4, -1]);
  }),
  highcurl: mv(['CURL IN', 'SLOW OUT'], 0.2, 0.15, (p, o) => hands(STAND({}), o, p, [76, 54, 4], [30, 64, 8], [0, -1, .1])),
  wristcurl: mv(['WRIST UP ↑', 'SLOW DOWN ↓'], 1.0, 0.3, (p, o) => {
    const j = { pel: [0, 55, 0], lean: 0.5, feet: [[-15, 6, 40], [15, 6, 40]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    j.hands = SIDES.map(s => [s * 11, 54 + 7 * p, 60 - 2 * p]); j.elbows = SIDES.map(s => [s * .2, -.2, -1]);
    return j;
  }),
  deadlift: mv(['LIFT ↑', 'SLOW DOWN ↓'], 1.15, 0.15, (p, o) => {
    const j = { pel: mix([0, 60, -16], [0, 86, 0], p), lean: 1.0 * (1 - p) + 0.02, feet: [[-13, 6, 6], [13, 6, 6]], knees: [[-.25, 0, 1], [.25, 0, 1]] };
    j.hands = SIDES.map(s => [s * 22, 22 + 56 * p, 10 - 2 * p]); j.elbows = SIDES.map(s => [s * .15, 0, -1]);
    return j;
  }),
  backext: mv(['RAISE ↑', 'SLOW DOWN ↓'], 1.4, 0.15, (p, o) => {
    const j = { pel: [0, 78, 0], lean: 1.75 - 0.95 * p, bend: [.35 - .4 * p, 0, 0], feet: [[-10, 22, -54], [10, 22, -54]], knees: [[-.1, -1, .6], [.1, -1, .6]], toes: [[0, -8, 9], [0, -8, 9]] };
    return crossArms(hands(j, o, p, [-3, 42, 19], [-3, 42, 19], [.5, -.8, -.2]));
  }),
  straightarm: mv(['PUSH DOWN ↓', 'SLOW UP ↑'], 1.15, 0.15, (p, o) => arc(STAND({ lean: 0.35 }), o, p, [15, 90, 38], [15, -1, 18], [1, .4, -.5])),
  onepulldown: mv(['PULL ↓', 'SLOW UP ↑'], 0.4, 0.15, (p, o) => hands(STAND({ lean: 0.05 }), { ...o, one: true }, p, [25, 106, 14], [27, 44, 20], [1, -.2, -.6], [.5, -1, -.5])),
});


// ---- legs moves ----
const sideHands = (j, o, w0 = 21) => { j.hands = SIDES.map(s => at(j, s, [w0, 0, 7])); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1])); return j; };
const crossArms = j => { j.palms = SIDES.map(s => ({ d: dirAt(j, s, [-.85, .5, -.05]), n: tdir(j, [0, 0, -1]), chest: true })); return j; }; // hands flat on the chest
const holdHands = (j, local, pole = [.2, -.5, -1]) => { j.hands = SIDES.map(s => at(j, s, local)); j.elbows = SIDES.map(s => dirAt(j, s, pole)); return j; };
Object.assign(MOVES, {
  legpress: mv(['PUSH ↗', 'SLOW BACK'], 1.3, 0.2, (p, o) => {
    if (o.stack) return holdHands({ pel: [0, 48 + 11 * p - 3 * Math.sin(Math.PI * p), 24 - 33 * p], lean: -.62 - .16 * p, feet: SIDES.map(s => [s * 15, 88, 62]), knees: SIDES.map(s => [s * .25, 1, .1]), toes: SIDES.map(s => [s, 11, -1]) }, [24, 4, 8]); // the seat rides back and up on its arc
    const j = { pel: [0, 50, 0], lean: -0.75, feet: SIDES.map(s => mix([s * 15, 80, 30], [s * 16, 104, 64], p)), knees: SIDES.map(s => [s * .25, 1, .1]), toes: SIDES.map(s => [s, 10, -3]) };
    return holdHands(j, [24, 4, 8]);
  }),
  squat: mv(['STAND UP ↑', 'SLOW DOWN ↓'], 1.0, 0.15, (p, o) => {
    if (o.hack) { // lying back on a sled: hips travel along the rails, feet on the tilted plate in front
      const u = [0, Math.cos(.62), -Math.sin(.62)], foot = [0, 24, 50];
      return holdHands({ pel: add(foot, mul(u, 42 + 36 * p)), lean: -.62, feet: SIDES.map(s => [s * 15, foot[1], foot[2]]), knees: SIDES.map(s => [s * .3, .4, 1]), toes: SIDES.map(s => [s * 2, 5, 11]) }, [22, 58, 8], [.3, -1, .1]);
    }
    const wide = o.sumo ? 26 : 16, deep = o.machine ? 0.18 : 0.55;
    const j = { pel: mix([0, 48, -20], [0, 86, 0], p), lean: deep * (1 - p) + 0.03 * p, feet: SIDES.map(s => [s * wide, 6, 8]),
      knees: SIDES.map(s => [s * (o.sumo ? .8 : .3), 0, 1]), toes: SIDES.map(s => [s * (o.sumo ? 6 : 2), -4, 11]) };
    if (o.hold === 'front') return holdHands(j, [13, 54, 18], [.2, -1, 1.2]);
    if (o.hold === 'goblet') return cup(holdHands(j, [9.5, 42, 24], [.4, -1, .3]));
    if (o.hold === 'hang') { j.hands = SIDES.map(s => add(tw(j, [s * 10, 51, 0]), [0, -44, 15 - 4 * (1 - p)])); j.elbows = SIDES.map(s => [s, 0, -.6]); return cup(j); }
    if (o.hold === 'handles') return holdHands(j, [22, 58, 6], [.3, -1, .1]);
    return holdHands(j, [30, 53, -6], [.3, -1, -.3]);   // bar on the upper back
  }),
  lunge: mv(['STAND UP ↑', 'SLOW DOWN ↓'], 1.25, 0.15, (p, o) => {
    const backY = o.bulgarian ? 46 : 6, backZ = o.bulgarian ? -52 : -40;
    const j = { pel: mix([0, o.bulgarian ? 52 : 46, -4], [0, o.bulgarian ? 78 : 80, -4], p), lean: 0.1,
      feet: [[-12, backY, backZ], [12, 6, 34]], knees: [[-.1, -.2, 1], [.15, 0, 1]], toes: [[-1, -6, 11], [1, -4, 12]] };
    if (o.step) { j.feet = [mix([-12, 6, -10], [-12, 56, 22], p), [12, 51, 26]]; j.pel = mix([0, 64, 0], [0, 128, 8], p); j.lean = 0.25 * (1 - p) + .05; }
    if (o.bar) return holdHands(j, [30, 53, -6], [.3, -1, -.3]);
    return sideHands(j, o);
  }),
  hinge: mv(['HIPS FORWARD ↑', 'SLOW DOWN ↓'], 1.2, 0.15, (p, o) => {
    const j = { pel: mix([0, 80, -16], [0, 86, 0], p), lean: 1.25 * (1 - p) + 0.03, feet: [[-13, 6, 4], [13, 6, 4]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    if (o.single) { j.feet[0] = mix([-10, 64, -64], [-10, 6, -6], p); j.knees[0] = [-.1, -1, .2]; j.toes = [mix([0, -8, -6], [-1, -4, 12], p), [1, -4, 12]]; }
    if (o.through) { // facing away from a low cable, rope between the legs
      j.hands = SIDES.map(s => mix([s * 4, 46, -26], at(j, s, [4, -4, 16]), p)); j.elbows = SIDES.map(s => [s * .2, 0, -1]);
      return j;
    }
    j.hands = SIDES.map(s => (o.single && s < 0 ? at(j, s, [20, 4, 10]) : mix(add(shoulderW(j, s), [0, -54, 8]), at(j, s, [w(o, 19), -2, 12]), p)));
    j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1]));
    return j;
  }),
  legcurl: mv(['CURL ↓', 'SLOW UP ↑'], 1.3, 0.2, (p, o) => {
    if (o.lying) {
      const j = { pel: [0, 62, 0], lean: Math.PI / 2, feet: SIDES.map(s => mix([s * 10, 64, -80], [s * 10, 108, -30], p)), knees: SIDES.map(s => [s * .1, -1, 0]), toes: SIDES.map(s => [s, -10, -6]) };
      return holdHands(j, [21, 60, 10], [.3, 0, 1]);
    }
    const j = { pel: [0, 55, 0], lean: -0.25, feet: SIDES.map(s => mix([s * 12, 54, 84], [s * 12, 22, 30], p)), knees: SIDES.map(s => [s * .1, 1, .3]) };
    return holdHands(j, [26, 2, 10]);
  }),
  legext: mv(['KICK UP ↑', 'SLOW DOWN ↓'], 1.3, 0.2, (p, o) => {
    const j = { pel: [0, 55, 0], lean: -0.15, feet: SIDES.map(s => mix([s * 12, 14, 44], [s * 12, 56, 84], p)), knees: SIDES.map(s => [s * .1, 1, .4]) };
    return holdHands(j, [26, 2, 10]);
  }),
  calf: mv(['UP ON TOES ↑', 'SLOW DOWN ↓'], 1.1, 0.12, (p, o) => {
    const up = 9 * p, j = { pel: [0, 92 + up, 0], lean: 0.02, feet: [[-13, 12 + up, 2], [13, 12 + up, 2]], knees: [[-.15, 0, 1], [.15, 0, 1]], toes: SIDES.map(s => [s, -4 - 9 * p, 11]) };
    if (o.machine) return holdHands(j, [24, 60, 4], [.3, -1, .2]);
    return sideHands(j, o);
  }),
  abduct: mv(['KNEES OUT ↔', 'SLOW BACK'], 1.0, 0.5, (p, o) => {
    const q = o.inward ? 1 - p : p, j = { pel: [0, 55, 0], lean: -0.18,
      feet: SIDES.map(s => [s * (12 + 24 * q), 8, 40]), knees: SIDES.map(s => [s * (.1 + 2.4 * q), .2, 1]) };
    return holdHands(j, [26, 2, 10]);
  }),
  sideLeg: mv(['LEG OUT ↗', 'SLOW BACK'], 0.1, 0.12, (p, o) => {
    const j = STAND({ lean: 0.03 }); j.feet = [[-13, 6, 2], mix([13, 6, 2], [44, 26, 2], p)]; j.knees = [[-.15, 0, 1], [.2, 0, 1]];
    j.hands = [[-37, 112, 8], at(j, 1, [18, 8, 12])]; j.elbows = [[-.3, -1, -.2], dirAt(j, 1, [.3, 0, -1])]; return j;
  }),
  gluteKick: mv(['KICK BACK ↖', 'SLOW FORWARD'], 1.3, 0.15, (p, o) => {
    const j = STAND({ lean: 0.4 }); j.pel = [0, 84, 0];
    j.feet = [[-12, 6, 6], mix([12, 8, 6], [12, 46, -50], p)]; j.knees = [[-.15, 0, 1], [.1, -.3, 1]]; j.toes = [[-1, -4, 12], [1, -6, 6]];
    return holdHands(j, [14, 42, 40], [.3, -.4, -1]);
  }),
  thrust: mv(['HIPS UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const j = { pel: mix([0, 22, -6], [0, 52, 0], p), lean: -(0.98 + (Math.PI / 2 - 0.98) * p), feet: [[-16, 6, 36], [16, 6, 36]],
      knees: [[-.25, 1, .3], [.25, 1, .3]] };
    return holdHands(j, o.db ? [10, 10 - 10 * p, 20] : [w(o, 24), -2, 17], [.2, 1, .2]);
  }),
});

// ---- core moves ----
const SEATED = (lean) => ({ pel: [0, 55, 0], lean, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
Object.assign(MOVES, {
  crunchMachine: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => holdHands({ ...SEATED(-0.1 + 0.25 * p), bend: [.75 * p, 0, 0] }, [18, 63, 17], [.3, -1, .4])),
  situp: mv(['SIT UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const j = { pel: [0, 60, 0], lean: -1.45 + 1.0 * p, bend: [.15 + .5 * Math.sin(Math.PI * Math.min(1, p * .75)), 0, 0], feet: [[-10, 78, 42], [10, 78, 42]], knees: [[-.1, 1, .2], [.1, 1, .2]], toes: [[0, 6, 11], [0, 6, 11]] };
    return crossArms(holdHands(j, [-3, 42, 19], [.5, -.8, -.2]));
  }),
  legraise: mv(['LEGS UP ↑', 'SLOW DOWN ↓'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 112, 0], lean: -0.06 - 0.3 * p, bend: [.4 * p, 0, 0], feet: SIDES.map(s => mix([s * 10, 32, 6], [s * 10, 104, 80], p)), knees: SIDES.map(s => [s * .1, 0, 1]) };
    return holdHands(j, [22, 40, 26], [.2, -1, -.7]);
  }),
  sidebend: mv(['BEND OVER', 'SIT TALL'], 0.15, 0.1, (p, o) => {
    const j = STAND({}); j.side = -0.08 * p; j.bend = [0, .06 - .5 * p, 0];
    j.hands = [at(j, -1, [16, 4, 10]), add(tw(j, [20, 51, 0]), [0, -54, 4])]; j.elbows = [dirAt(j, -1, [1, 0, -1]), [.2, 0, -1]];
    return j;
  }),
  twist: mv(['TWIST ↔', 'TWIST ↔'], 0.4, 0.4, (p, o) => {
    const j = { pel: [0, 16, 0], lean: -0.6, bend: [.25, 0, -0.75 + 1.5 * p], feet: [[-10, 26, 44], [10, 26, 44]], knees: [[-.2, 1, .2], [.2, 1, .2]] };
    return holdHands(j, [4, 36, 30], [.6, -.6, .2]);
  }),
  cableCrunch: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 52, 0], lean: 0.2 + 0.45 * p, bend: [1.0 * p, 0, 0], feet: [[-10, 6, -36], [10, 6, -36]], knees: [[-.1, -1, .3], [.1, -1, .3]], toes: [[0, -2, -11], [0, -2, -11]] };
    return holdHands(j, [9, 68, 10], [.4, 0, 1]);
  }),
  chop: mv(['CHOP ↘', 'SLOW BACK ↖'], 0.25, 0.15, (p, o) => {
    const j = STAND({ lean: 0.06 }); j.twist = -0.35 + 0.7 * p; j.bend = [0, 0, -0.35 + 0.7 * p]; j.feet = [[-20, 6, 2], [20, 6, 2]];
    const h = mix([-13, 80, 28], [10, 16, 27], p);
    j.hands = [tw(j, [h[0] - 3, h[1], h[2]]), tw(j, [h[0] + 3, h[1], h[2]])];
    j.elbows = SIDES.map(s => [s * .5, -.5, -.5]);
    return j;
  }),
  pallof: mv(['PRESS OUT →', 'SLOW IN'], 0.2, 0.2, (p, o) => {
    const j = STAND({}); j.feet = [[-20, 6, 2], [20, 6, 2]];
    return hands(j, o, p, [3, 44, 16], [3, 46, 56], [.6, -1, 0]);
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
  walk: cmv(1.15, 0.15, 1.1, p => {
    const a = TAU * p, j = { pel: [0, 88 + 2 * Math.abs(Math.cos(a)), 0], lean: 0.05 };
    j.feet = SIDES.map((s, i) => { const q = a + i * Math.PI; return [s * 11, 6 + Math.max(0, 9 * Math.sin(q)), 22 * Math.cos(q)]; });
    j.knees = [[-.1, 0, 1], [.1, 0, 1]];
    j.hands = SIDES.map((s, i) => at(j, s, [20, 8, 6 - 16 * Math.cos(a + i * Math.PI)])); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1]));
    return j;
  }),
  bike: cmv(1.25, 0.15, 1.0, p => {
    const a = TAU * p, c = [0, 34, 16];
    const j = { pel: [0, 90, -12], lean: 0.4, knees: [[-.15, .2, 1], [.15, .2, 1]] };
    j.feet = SIDES.map((s, i) => add(c, [s * 12, 15 * Math.cos(a + i * Math.PI), 15 * Math.sin(a + i * Math.PI)]));
    j.hands = SIDES.map(s => [s * 18, 108, 40]); j.elbows = SIDES.map(s => [s * .4, -.6, -.5]);
    return j;
  }),
  recumbent: cmv(1.3, 0.2, 1.0, p => {
    const a = TAU * p, c = [0, 46, 70];
    const j = { pel: [0, 50, 0], lean: -0.45, knees: [[-.15, 1, .2], [.15, 1, .2]] };
    j.feet = SIDES.map((s, i) => add(c, [s * 12, 14 * Math.cos(a + i * Math.PI), 14 * Math.sin(a + i * Math.PI)]));
    return holdHands(j, [26, 4, 8]);
  }),
  elliptical: cmv(1.15, 0.15, 1.3, p => {
    const a = TAU * p, j = { pel: [0, 104 + 2 * Math.sin(2 * a), 0], lean: 0.06, knees: [[-.15, 0, 1], [.15, 0, 1]] };
    j.feet = SIDES.map((s, i) => { const q = a + i * Math.PI; return [s * 12, 24 + 6 * Math.sin(q), 18 * Math.cos(q)]; });
    j.hands = SIDES.map((s, i) => [s * 22, 122, 30 - 16 * Math.cos(a + i * Math.PI)]); j.elbows = SIDES.map(s => [s * .5, -.5, -.6]);
    return j;
  }),
  climb: cmv(1.15, 0.15, 1.2, p => {
    const a = TAU * p, j = { pel: [0, 118 + 4 * Math.sin(2 * a), 0], lean: 0.18, knees: [[-.15, 0, 1], [.15, 0, 1]] };
    // each foot rides its step down, then lifts two steps up
    j.feet = SIDES.map((s, i) => { const u = (p + i * .5) % 1, f = clamp((u - .6) / .4, 0, 1), n = u < .6 ? STEP.at - 2 * u : STEP.at - 1.2 * (1 - ease(f)), [y, z] = STEP.pos(n); return [s * 12, y + 6 + 9 * Math.sin(Math.PI * f), z - 4 - 5 * Math.sin(Math.PI * f)]; });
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
// seat on a bent post, and a tall back pad held by a tube behind it
function chair(P, j, o = {}) {
  const red = o.red ? 'padr' : 'pad', st = o.m || 'steel', sy = j.pel[1] - (o.sled ? 11 : 15), pz = j.pel[2] - (o.sled ? 4 : 0), lean = o.lean == null ? j.lean : o.lean, jj = { pel: j.pel, lean }, X = [1, 0, 0];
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
  P(add(c, mul(a, -7)), add(c, mul(a, 7)), 1.6, 1.6, 'grip');
  for (const s of [-1, 1]) P(add(c, mul(a, s * 7.5)), add(c, mul(a, s * 12)), r, r, 'plate');
}
function barbell(P, c, half = 62) {
  P(add(c, [-half, 0, 0]), add(c, [half, 0, 0]), 1.6, 1.6, 'bar');
  for (const s of [-1, 1]) {
    P(add(c, [s * (half - 18), 0, 0]), add(c, [s * (half - 12), 0, 0]), 17, 17, 'plate');
    P(add(c, [s * (half - 11), 0, 0]), add(c, [s * (half - 7), 0, 0]), 12, 12, 'plate');
    P(add(c, [s * (half - 20), 0, 0]), add(c, [s * (half - 19), 0, 0]), 3, 3, 'steel');
  }
}
// adjustable pulley station: a black shroud with the stack, and a chrome post in front whose carriage holds the pulley at `from`
function column(P, base, from, to, p, stackOut = 1, m = 'steel') {
  const [x, , z] = base, d = nrm([from[0] - x || 0, 0, from[2] - z || 0]), q = k => [x + d[0] * k, 0, z + d[2] * k], side = cross([0, 1, 0], d), up = (v, y) => [v[0], y, v[2]], B2 = (k, a, b, hw, hd, m, off = 0) => box(P, add(up(q(k), a), mul(side, off)), add(up(q(k), b), mul(side, off)), hw, hd, m, side);
  path(P, [up(q(-20), 0), up(q(-20), 206), up(q(2), 206)], 11, 3, m, 22); B2(-9, 4, 150, 10, 8, 'shell'); for (const o of [-10.2, 10.2]) { B2(-9, 100, 146, .4, 6, 'plate', o); B2(-9, 12, 62 + 24 * p * stackOut, .5, 5, 'plate', o); }
  B2(-8, 0, 4, 13, 17, 'plate'); P(up(q(1), 2), up(q(1), 206), 2.6, 2.6, 'bar'); B2(0, 202, 210, 6, 6, 'steel');
  B2(1, from[1] - 8, from[1] + 8, 5, 5, 'plate'); P(add(up(q(5), from[1]), mul(side, -2)), add(up(q(5), from[1]), mul(side, 2)), 5.5, 5.5, 'plate'); S2(P, from, 2.2, 'bar');
  for (const h of to) P(from, h, .8, .8, 'cable');
}
// what the hands hold at the end of a cable: a stirrup handle (axis: o.grip, torso-local) or the two ends of a rope
function stirrup(P, j, B, i, from, o) {
  const h = B.hd[i], a = o.grip && o.grip[2] && !o.level ? neutral(j, B, i) : flatGrip(j, B, i, o.grip || [0, 1, 0]), k = add(h, mul(nrm(sub(from, h)), 10));
  for (const s of [-1, 1]) P(k, add(h, mul(a, s * 6)), .7, .7, 'cable');
  P(add(h, mul(a, -6)), add(h, mul(a, 6)), 1.6, 1.6, 'grip'); return k;
}
function ropeEnds(P, j, B, from) {
  const m = mid(B.hd[0], B.hd[1]), k = add(m, mul(nrm(sub(from, m)), 16));
  B.hd.forEach((h, i) => { const d = nrm(sub(h, k)), f = foreDir(B, i), a = nrm(add(sub(d, mul(f, dot(d, f))), mul(neutral(j, B, i), from[1] < 60 ? -.3 : .3))), t = sub(h, mul(a, 5)); // the rope bends where the fist closes on it
    P(k, t, 1.3, 1.3, 'cable'); P(t, add(h, mul(a, 6.5)), 1.5, 1.5, 'grip'); P(add(h, mul(a, 6.5)), add(h, mul(a, 8)), 2.5, 2.5, 'foam'); });
  return k;
}
const S2 = (P, c, r, m) => P(c, c, r, r, m);
// a bench that follows the torso: back pad behind the spine + a seat when sitting up
function benchUnder(P, j, o = {}) {
  if (j.lean > 0.3 && !o.prone) { // leaning forward: a flat bench, no backrest (under the resting hand if there is one)
    const r = o.restW, y = r ? r[1] - 6 : j.pel[1] - 15, x = r ? r[0] : 0, z = r ? r[2] - 6 : j.pel[2] - 12;
    pads(P, [x, y, z], [x, y, z + (r ? 50 : 34)]); post(P, [x, y - 5, z + 4]); post(P, [x, y - 5, z + (r ? 46 : 30)]);
    return;
  }
  const flat = Math.abs(j.lean) > 1.3;
  const zs = o.prone ? 13 : -13, a = tw(j, [0, flat ? -26 : -2, zs]), b = tw(j, [0, o.prone ? 46 : 60, zs]);
  pads(P, a, b, 5.5, [-8, 0, 8], tdir(j, [1, 0, 0]));
  if (!flat) { const sy = j.pel[1] - 15; pads(P, [0, sy, j.pel[2] - 12], [0, sy, j.pel[2] + 22]); }
  const z0 = Math.min(a[2], b[2]) - 4, z1 = flat ? Math.max(a[2], b[2]) + 4 : j.pel[2] + 30, m = mix(a, b, .62), low = flat ? mix(a, b, .1) : [0, j.pel[1] - 20, j.pel[2] + 2]; // photos/bench.jpg: one spine on the floor, a wide foot at each end, two struts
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
function plateFrame(P, B, { z0, z1, top, pv, horns = [42, 84], bow = 0 }) {
  const t = k => z0 + (z1 - z0) * k, zt = t(.25);
  for (const s of [-1, 1]) {
    const t0 = [s * 42, top, zt], t1 = [s * 42, top, t(.7)];
    tube(P, [s * 50, 2, z0], t0, 3); path(P, [[s * 52, 2, z1], [s * 46, top * .45, z1 + (z1 > z0 ? -4 : 4) + bow], [s * 43, top * .72, t(.8)], t1], 3, 3, 'steel', 26);
    tube(P, t0, t1, 3.4); tube(P, [s * 51, 3, z0], [s * 51, 3, z1], 3); tube(P, mix([s * 50, 0, z0], t0, .5), [s * 46, top * .45, z1 + bow], 2.6); foot(P, s * 50, z0); foot(P, s * 52, z1);
    for (const y of horns) horn(P, mix([s * 50, 0, z0], t0, y / top), s);
  }
  box(P, [-46, top, zt], [46, top, zt], 4, 3, 'steel'); tube(P, [-50, 3, z0], [50, 3, z0], 3); tube(P, [0, 3, z0], [0, 3, 8], 3.2); tube(P, [-46, top * .5, t(.14)], [46, top * .5, t(.14)], 2.8);
  SIDES.forEach((s, i) => { const a = [s * pv[0], pv[1], pv[2]], h = B.hd[i], k = add(mix(a, h, .6), [s * 7, 0, 0]);
    for (const d of [-6, 6]) box(P, add(a, [d, -6, 0]), [a[0] + d, top, zt], 1, 4.5, 'steel', [1, 0, 0]); hub(P, a, 5);
    path(P, [a, k, add(h, [s * 8, 0, 0])], 2.4, 3.2, 'steel', 14); gripAt(P, h, s); horn(P, mix(a, h, .32), s, 2, 14); });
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
  bench: (P, j, B, p, o) => benchUnder(P, j, { ...o, prone: o.prone || o.pos === 'prone' }),
  barbell: (P, j, B) => barbell(P, mid(B.hd[0], B.hd[1])),
  rack: (P, j, B, p, o) => { const z = o.rackZ == null ? -16 : o.rackZ; cage(P, z); for (const s of [-1, 1]) { box(P, [s * 50, (o.hookY || 112) - 6, z + 5], [s * 50, (o.hookY || 112) + 6, z + 5], 4.2, 2, 'plate'); box(P, [s * 50, (o.hookY || 112) - 5, z + 4], [s * 50, (o.hookY || 112) - 5, z + 12], 3, 1.6, 'plate'); if (z > -40) box(P, [s * 50, 48, z], [s * 50, 48, z + 46], 2.4, 3.4, 'steel'); } }, // hooks and safety arms
  smith: (P, j, B) => { const c = mid(B.hd[0], B.hd[1]); barbell(P, c, 76); for (const s of [-1, 1]) { const z = c[2] - 5; path(P, [[s * 56, 0, z], [s * 56, 212, z], [s * 56, 212, z - 40], [s * 56, 0, z - 52]], 4.5, 3, 'steel', 16); tube(P, [s * 56, 3, z + 24], [s * 56, 3, z - 66], 3.4); foot(P, s * 56, z + 22); foot(P, s * 56, z - 64); for (const y of [40, 85, 130]) horn(P, [s * 56, y, z - 49], s, 1, 15); for (let y = 30; y < 200; y += 16) P([s * 50, y, z], [s * 54, y, z], 1.3, 1.3, 'bar'); } box(P, [-56, 212, c[2] - 25], [56, 212, c[2] - 25], 3, 3, 'steel'); box(P, [-56, 180, c[2] - 50], [56, 180, c[2] - 50], 3, 4, 'steel'); for (const s of [-1, 1]) P([s * 54, 8, c[2]], [s * 54, 210, c[2]], 1.4, 1.4, 'bar'); }, // the bar rides chrome guide rods
  dumbbells: (P, j, B, p, o) => SIDES.forEach((s, i) => { if (!(o.one && s < 0)) dumbbell(P, B.hd[i], o.arnold ? add(mul(flatGrip(j, B, i), s * Math.cos(Math.PI * p)), mul(neutral(j, B, i), Math.sin(Math.PI * p))) : o.dbAxis === 'f' ? neutral(j, B, i) : flatGrip(j, B, i, o.dbAxis === 'y' ? [0, 1, 0] : [1, 0, 0])); }),
  dumbbellOne: (P, j, B) => {
    const c = mid(B.hd[0], B.hd[1]);
    for (const [a, b, r, m] of [[-2.2, 2.2, 8, 'plate'], [-17.6, -2.2, 1.5, 'steel'], [-22, -17.6, 8, 'plate']]) P(add(c, [0, a, 0]), add(c, [0, b, 0]), r, r, m);
    SIDES.forEach((s, i) => {
      const normal = [s, 0, 0], fingers = perp(sub(B.hd[i], B.el[i]), normal, [0, 0, 1]);
      B.palms[i].support = { point: add(c, [s * (8 * 1.19), 0, 0]), normal, fingers, curl: .4 };
    });
  },
  // two pulley columns either side (fly, raise, pushdown pairs) or one in front / behind
  cables: (P, j, B, p, o) => { const z = o.cz || -12, cx = o.cx || 78; for (const [s, i] of [[-1, 0], [1, 1]]) { const from = [s * (cx - 6), o.cy || 160, z + 6]; column(P, [s * cx, 0, z], from, [stirrup(P, j, B, i, from, o)], p, 0.5, 'frame'); } box(P, [-cx - 6, 210, z], [cx + 6, 210, z], 3, 4, 'frame'); for (const s of [-1, 1]) path(P, [[s * 14, 210, z], [s * 17, 222, z + 4], [s * 38, 222, z + 4], [s * 41, 210, z]], 1.6, 1.6, 'grip', 6); },
  cableOne: (P, j, B, p, o) => {
    const z = o.cz == null ? 52 : o.cz, x = o.cx || 0, y = o.cy || 205, from = [x, y, z - Math.sign(z || 1) * 6];
    column(P, [x, 0, z], from, [o.one ? stirrup(P, j, B, 1, from, o) : o.bar ? mid(B.hd[0], B.hd[1]) : ropeEnds(P, j, B, from)], p);
    if (o.clasp) { const m = mid(B.hd[0], B.hd[1]), a = nrm(cross(tdir(j, [1, 0, 0]), sub(m, mid(B.el[0], B.el[1])))); P(sub(m, mul(a, 8)), add(m, mul(a, 8)), 1.6, 1.6, 'grip'); } // both hands around one handle
    else if (o.bar) { const e = mul(nrm(sub(B.hd[1], B.hd[0])), 6); P(sub(B.hd[0], e), add(B.hd[1], e), 1.5, 1.5, 'bar'); }
  },
  // chest press: two arms rise from the ends of a wide bar on the floor. dual axis: grey frame, red seat, arms hang from a beam above
  chestPress: (P, j, B, p) => { chair(P, j, { top: 72 }); stack(P, { x: -44, z: -50, ax: 'x', round: 1 }, p);
    box(P, [-47, 13, 10], [47, 13, 10], 5, 6.5, 'steel', [0, 0, 1]); SIDES.forEach((s, i) => { const h = B.hd[i]; foot(P, s * 47, 12); box(P, [s * 47, 2, 10], [s * 47, 16, 10], 4, 5, 'steel'); hub(P, [s * 45, 16, 10]); path(P, [[s * 45, 16, 10], [s * 45, 64, mix([10], [h[2]], .5)[0] + 8], add(h, [s * 16, 2, 0]), add(h, [s * 9.5, 0, 0])], 2.6, 3.2, 'steel', 12); gripAt(P, h, s); });
    path(P, [[-44, 8, -46], [-30, 8, -20], [0, 8, 6]], 3, 3); },
  dualPress: (P, j, B, p) => { chair(P, j, { red: 1, m: 'frame' }); stack(P, { x: -46, z: -44, ax: 'x', shell: 1, m: 'frame' }, p);
    box(P, [16, 0, -44], [16, 196, -44], 4.5, 6, 'frame'); box(P, [16, 192, -48], [16, 192, -4], 7, 4, 'frame', [1, 0, 0]); box(P, [-18, 186, -12], [36, 186, -12], 4, 4, 'frame', [0, 0, 1]); box(P, [-30, 130, -44], [16, 130, -44], 4, 4, 'frame');
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 24, 184, -10]; hub(P, a, 6.5); path(P, [a, [s * 42, 150, mix([-10], [h[2]], .55)[0]], add(h, [s * 14, 16, 2]), add(h, [s * 7, 0, 0])], 2.4, 2.4, 'frame', 16); gripAt(P, h, s); }); tube(P, [16, 3, -44], [0, 3, 24], 4); foot(P, 0, 28); },
  // shoulder press: long arms pivot behind the back pad and run forward past the shoulders
  overPress: (P, j, B, p) => { chair(P, j, { top: 66 }); stack(P, { x: -54, z: -46, ax: 'x' }, p); SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 30, 98, -50]; hub(P, a); tube(P, [s * 30, 2, -50], a, 3); box(P, a, add(h, [s * 9, 0, -2]), 2.6, 4, 'steel'); gripAt(P, h, s); foot(P, s * 30, -50); });
    tube(P, [-30, 92, -50], [30, 92, -50], 3.4); tube(P, [0, 92, -50], [0, 4, 24], 3); tube(P, [-30, 4, -50], [30, 4, -50], 3); foot(P, 0, 26); },
  plateLoaded: (P, j, B, p, o) => { if (Math.abs(j.lean) > 1.3) benchUnder(P, j); else chair(P, j, { top: 68 }); plateFrame(P, B, o.frame); },
  // lateral raise: chest against a pad, elbows under two rollers, the cam box in front
  elbowPads: (P, j, B, p) => { chair(P, j, { back: false, fwd: 34 }); box(P, tw(j, [0, 24, 18]), tw(j, [0, 46, 18]), 11, 4, 'pad', [1, 0, 0]); path(P, [tw(j, [0, 36, 23]), [0, 84, 44], [0, 4, 36]], 3.4, 3.4, 'steel', 14); box(P, [0, 84, 46], [0, 106, 42], 11, 6, 'plate', [1, 0, 0]);
    SIDES.forEach((s, i) => { const pv = at(j, s, [19, 53, 18]), u = nrm(sub(B.el[i], B.sh[i])), n = [-u[1] * s, u[0] * s, 0], c = add(add(B.el[i], mul(u, -4)), mul(n, 9)); hub(P, pv, 6, [0, 0, 1]); path(P, [pv, add(add(c, mul(n, 4)), [0, 0, 16]), add(c, [0, 0, 8])], 2.4, 2.8, 'steel', 8); P(add(c, [0, 0, -8]), add(c, [0, 0, 10]), 5.5, 5.5, 'pad'); });
    tube(P, [0, 4, 36], [0, 4, 72], 3.6); tube(P, [0, 96, 48], [0, 96, 72], 3); stack(P, { x: 0, z: 76, ax: 'x' }, p); },
  flyArms: (P, j, B, p) => { chair(P, j, { top: 64 }); flyTop(P, B, -42, p); },
  // assist dip / chin: front posts with chin grips on top and dip grips half way, a knee cushion on the stack's lever
  dipFrame: (P, j, B, p) => {
    for (const s of [-1, 1]) {
      tube(P, [s * 33, 0, 44], [s * 33, 218, 44], 3.2); tube(P, [s * 33, 3, 44], [s * 33, 3, -46]);
      tube(P, [s * 33, 120, 44], [s * 29, 120, 12], 2.6); P([s * 25, 124, 16], [s * 25, 124, -14], 1.8, 1.8, 'grip'); tube(P, [s * 29, 120, 12], [s * 25, 121, 12], 2.2);
      tube(P, [s * 33, 216, 44], [s * 33, 216, 4], 2.6); P([s * 33, 214, 4], [s * 12, 214, 4], 2, 2, 'grip');
      box(P, [s * 22, 24, 26], [s * 22, 24, 38], 9, 1.5, 'plate', [1, 0, 0]); // step
    }
    tube(P, [-33, 218, 44], [33, 218, 44]); tube(P, [-33, 3, 44], [33, 3, 44]); tube(P, [-33, 24, 40], [33, 24, 40], 2.2);
    const kn = mid(B.kn[0], B.kn[1]); pads(P, add(kn, [0, -10, -20]), add(kn, [0, -10, 6]), 5.5, [-11, 0, 11]); tube(P, add(kn, [0, -15, 4]), [0, 60, 44], 2.6);
    arch(P, 58, 34, { h: 214, w: 19, lift: 26 * (1 - p) }); tube(P, [33, 60, 44], [-33, 60, 44], 2.6); tube(P, [33, 120, 44], [56, 120, 44], 3);
  },
  dipBench: (P) => { pads(P, [0, 40, -40], [0, 40, -12], 5.5, [-14, -5, 5, 14]); post(P, [0, 35, -26]); },
};


Object.assign(GEAR, {
  pullbar: (P, j, B, p, o) => {
    if (o.knees) return GEAR.dipFrame(P, j, B, p);
    P([-70, 214, 4], [70, 214, 4], 2.2, 2.2, 'bar');
    for (const s of [-1, 1]) { tube(P, [s * 70, 0, -10], [s * 70, 222, -10], 3.2); tube(P, [s * 70, 0, -54], [s * 70, 222, -54], 3.2); tube(P, [s * 70, 216, 4], [s * 70, 216, -54]); tube(P, [s * 70, 3, -10], [s * 70, 3, -54]); }
    for (const y of [222, 150, 100, 30]) tube(P, [-70, y, -54], [70, y, -54], 2.4);
  },
  // low row end of the lat pull / low row: long low bench, foot plates, closed stack tower
  seatRow: (P, j, B, p, o) => {
    box(P, [0, 40, -34], [0, 40, 24], 14, 4, 'pad', [1, 0, 0]); tube(P, [0, 34, -34], [0, 34, 92], 3.4); path(P, [[0, 34, -26], [0, 3, -34], [0, 3, 90]], 3.2, 3.2, 'steel', 8); foot(P, 0, -36);
    for (const s of [-1, 1]) { box(P, [s * 15, 18, 68], [s * 15, 38, 64], 8, 1.6, 'plate', [1, 0, 0]); tube(P, [0, 26, 68], [s * 15, 26, 68], 2.4); }
    shell(P, 0, 112, { ax: 'x', w: 22, h: 168, lift: 26 * p }); const from = [o.cx || 0, 30, 96], hold = o.one ? stirrup(P, j, B, 1, from, o) : mid(B.hd[0], B.hd[1]); P(from, hold, .8, .8, 'cable'); box(P, [0, 24, 98], [0, 38, 98], 5, 3, 'plate'); if (!o.one) { const e = mul(nrm(sub(B.hd[1], B.hd[0])), 6); P(sub(B.hd[0], e), add(B.hd[1], e), 1.6, 1.6, 'bar'); }
  },
  chestPad: (P, j, B) => { pads(P, tw(j, [0, 22, 24]), tw(j, [0, 48, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 34, 29]), [0, 3, 44], 2.8); chair(P, j, { back: false, fwd: 30 }); },
  rowLevers: (P, j, B, p) => { stack(P, { x: 0, z: 104, w: 20 }, p); tube(P, [0, 4, 60], [0, 4, 84], 4); path(P, [[0, 4, 8], [0, 10, 60], [0, 120, 72], [0, 176, 62]], 3.6, 4, 'steel', 40); box(P, [-24, 174, 58], [24, 174, 58], 4, 3.4, 'steel', [0, 0, 1]);
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 22, 172, 56]; hub(P, a, 5); path(P, [a, [s * 26, 140, mix([56], [h[2]], .5)[0] + 8], add(h, [s * 7, 20, 4]), add(h, [s * 7, 0, 0])], 2.4, 2.8, 'steel', 14); gripAt(P, h, s); }); foot(P, 0, 2); for (const s of [-1, 1]) box(P, [s * 14, 14, 50], [s * 14, 30, 58], 7, 1.6, 'plate', [1, 0, 0]); },
  // iso-lateral row: levers rise from the floor frame, a plate peg low on each; wide base, no stack
  isoRow: (P, j, B) => {
    box(P, [-58, 6, 84], [58, 6, 84], 4, 4, 'steel'); box(P, [-46, 6, 20], [46, 6, 20], 4, 4, 'steel'); box(P, [0, 6, -22], [0, 6, 84], 4, 4, 'steel'); for (const [x, z] of [[-58, 84], [58, 84], [-46, 20], [46, 20], [0, -24]]) box(P, [x, 0, z], [x, 5, z], 7, 7, 'plate');
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 30, 16, 66], k = add(mix(a, h, .8), [s * 12, 8, 8]); P(add(a, [-5, 0, 0]), add(a, [5, 0, 0]), 5, 5, 'plate');
      path(P, [a, add(mix(a, h, .55), [s * 12, 0, 10]), add(h, [s * 8, 16, 8]), add(h, [s * 7, 0, 0])], 2.6, 3.4, 'steel', 18); gripAt(P, h, s); tube(P, [s * 30, 10, 84], a, 3.4); horn(P, mix(a, k, .28), s, 2, 14); });
  },
  plateRow: (P, j, B, p, o) => plateFrame(P, B, o.frame),
  rearFly: (P, j, B, p) => {
    pads(P, tw(j, [0, 22, 24]), tw(j, [0, 50, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 36, 29]), [0, tw(j, [0, 36, 29])[1], 84], 2.8); chair(P, j, { back: false, fwd: 40 });
    flyTop(P, B, 84, p);
  },
  preacherPad: (P, j, B, p, o) => {
    pads(P, at(j, 1, [0, 34, 30]), at(j, 1, [0, 16, 50]), 5.5, [-18, -6, 6, 18], tdir(j, [1, 0, 0])); box(P, [0, 40, -14], [0, 40, 14], 14, 4, 'pad', [1, 0, 0]); tube(P, [0, 35, 0], [0, 35, 40], 3);
    if (!o.machine) for (const s of [-1, 1]) { path(P, [[s * 24, 0, -14], [s * 24, 44, -8], [s * 22, at(j, 1, [0, 26, 34])[1], 36]], 3, 3, 'steel', 26); path(P, [at(j, s, [20, 24, 38]), [s * 25, 0, 74]], 3, 3); tube(P, [s * 24, 4, -14], [s * 25, 4, 74], 3); foot(P, s * 24, -14); foot(P, s * 25, 74); }
    if (!o.machine) { tube(P, [-24, 35, 2], [24, 35, 2], 3); tube(P, [-25, 10, 74], [25, 10, 74], 2.6); }
    if (o.machine) { stack(P, { x: 52, z: 26 }, p); SIDES.forEach((s, i) => { const a = at(j, s, [23, 18, 46]), h = B.hd[i]; hub(P, a, 7); path(P, [a, add(mix(a, h, .7), [s * 5, 0, 0]), add(h, [s * 7, 0, 0])], 2.4, 3, 'steel', 8); gripAt(P, h, s); }); tube(P, [0, 4, 36], [50, 4, 36], 3.2); for (const s of [-1, 1]) path(P, [at(j, s, [20, 16, 48]), [s * 22, 4, 66]], 3, 3); tube(P, [-22, 4, 66], [22, 4, 66], 3); } else { P(add(B.hd[0], [-22, 0, 0]), add(B.hd[1], [22, 0, 0]), 1.6, 1.6, 'bar'); SIDES.forEach((s, i) => P(add(B.hd[i], [s * 12, 0, 0]), add(B.hd[i], [s * 17, 0, 0]), 9, 9, 'plate')); }
  },
  // T-bar: a long floor frame, foot plates, the lever from its far end, plates on the near end
  tbar: (P, j, B) => {
    const c = mid(B.hd[0], B.hd[1]), an = mid(B.an[0], B.an[1]), e = add(c, [0, -5, 0]), far = [0, 12, -96];
    for (const s of [-1, 1]) { tube(P, [s * 9, 3, -98], [s * 9, 3, 62]); box(P, [s * 19, 1, an[2] - 10], [s * 19, 1, an[2] + 20], 9, 1.2, 'plate', [1, 0, 0]); }
    tube(P, [-34, 3, 62], [34, 3, 62]); tube(P, [-34, 3, -98], [34, 3, -98]); tube(P, [0, 3, -96], far, 4);
    tube(P, far, e, 3); P(e, add(e, mul(nrm(sub(e, far)), 30)), 2, 2, 'bar'); const n = nrm(sub(e, far)); for (const k of [9, 14, 19]) P(add(e, mul(n, k)), add(e, mul(n, k + 3.5)), 17, 17, 'plate');
    tube(P, e, c, 2); P(add(B.hd[0], [-6, 0, 0]), add(B.hd[1], [6, 0, 0]), 1.8, 1.8, 'grip');
  },
  platform: P => { box(P, [0, 1, -50], [0, 1, 50], 36, 1.6, 'wood', [1, 0, 0]); for (const s of [-1, 1]) box(P, [s * 62, 1, -50], [s * 62, 1, 50], 26, 2, 'plate', [1, 0, 0]); },
  backBench: (P, j, B) => {
    const h = [0, 58, 4]; pads(P, [0, 52, -3], [0, 64, 9], 6, [-10, 0, 10]); // thigh cushion, fixed, along the legs
    path(P, [[0, 50, 6], [0, 14, -50], [0, 5, -62]], 4, 4, 'steel', 8); path(P, [[0, 30, -24], [0, 8, 26], [0, 4, 52]], 3.6, 3.6, 'steel', 14); box(P, [-30, 5, -66], [30, 5, -66], 4.5, 4.5, 'steel'); foot(P, 0, 54);
    for (const s of [-1, 1]) { box(P, [s * 15, 18, -66], [s * 15, 8, -50], 9, 1.6, 'plate', [1, 0, 0]); P([s * 5, 34, -58], [s * 24, 34, -58], 6.5, 6.5, 'pad'); P([s * 20, 56, 2], [s * 20, 62, 22], 1.8, 1.8, 'grip'); }
    tube(P, [0, 14, -50], [0, 34, -58], 2.6); tube(P, [-20, 54, 2], [20, 54, 2], 2);
  },
});


const handles = (P, j, B) => B.hd.forEach((h, i) => { const a = mul(neutral(j, B, i), 6); P(sub(h, a), add(h, a), 1.5, 1.5, 'grip'); });
// the swinging arm from beside the knee to the ankle roller
const kneeArm = (P, B, dy = 0, dz = 0) => SIDES.forEach((s, i) => { const k = [s * 24, B.kn[i][1], B.kn[i][2]], a = [s * 24, B.an[i][1] + dy, B.an[i][2] + dz]; tube(P, k, a, 2.4); P(add(k, [-4, 0, 0]), add(k, [4, 0, 0]), 6, 6, 'plate'); });
const ankleRoller = (P, B, dy = 0, dz = 0) => { const c = mid(B.an[0], B.an[1]); P(add(c, [-21, dy, dz]), add(c, [21, dy, dz]), 5.5, 5.5, 'pad'); return c; };
Object.assign(GEAR, {
  // arc leg press: the foot plate stands on the frame, stack tower beside it. linear: a plate-loaded sled on two chrome rails
  sled: (P, j, B, p, o) => {
    if (!o.stack) benchUnder(P, j); handles(P, j, B);
    const c = mid(B.an[0], B.an[1]), f = add(c, [0, 5, 7]);
    box(P, add(f, [0, -18, 5.4]), add(f, [0, 20, -6]), 27, 2, 'plate', [1, 0, 0]);
    if (o.stack) { // arc leg press (photos/arcleg.jpg): red seat, grey rails, a big curved foot shell on a post, the closed tower beside it
      chair(P, j, { red: 1, m: 'frame', sled: true }); { const c0 = tw(j, [0, -16, -4]); for (const s of [-1, 1]) path(P, [add(c0, [s * 10, -2, 16]), add(c0, [s * 20, -8, 2]), add(c0, [s * 20, -4, -22])], 2.6, 3, 'silver', 10); }
      for (const y of [-14, 0, 14]) box(P, add(f, [-24, y, Math.abs(y) * -.12 + 4]), add(f, [24, y, Math.abs(y) * -.12 + 4]), 8, 4, 'pad', [0, 1, 0]);
      for (const s of [-1, 1]) { path(P, [[s * 28, 0, 96], [s * 28, 60, 94], add(f, [s * 24, 0, 8])], 3.6, 3.6, 'frame', 12); path(P, [[s * 28, 8, 96], [s * 28, 8, -46], [s * 28, 34, -48]], 3.4, 3.4, 'frame', 8); path(P, [[s * 28, 34, -48], [s * 22, 44, -20], [s * 18, 26, 30]], 2, 2.4, 'silver', 24); foot(P, s * 28, 98); foot(P, s * 28, -46); }
      for (const z of [96, -46]) tube(P, [-28, 5, z], [28, 5, z], 3.2); shell(P, 58, 56, { m: 'frame', h: 160, lift: 26 * p }); return; }
    const on = (s, t) => [s * 33, 68 + t * .577, 42 + t * .817];
    for (const s of [-1, 1]) {
      tube(P, on(s, -78), on(s, 82), 3); P(add(on(s, -70), [0, 5, 0]), add(on(s, 78), [0, 5, 0]), 1.5, 1.5, 'bar');
      tube(P, on(s, 82), [s * 33, 0, 112], 3); tube(P, on(s, -78), [s * 33, 0, on(s, -78)[2]], 3); tube(P, [s * 33, 3, -22], [s * 33, 3, 112]); horn(P, [s * 33, 60, 111], s, 2, 17);
      tube(P, add(f, [s * 24, -4, 8]), add(f, [s * 33, -10, 12]), 3); horn(P, add(f, [s * 33, 14, 34]), s, 3, 17);
    }
    tube(P, [-33, 3, 112], [33, 3, 112]); tube(P, on(-1, 82), on(1, 82));
  },
  squatPad: (P, j, B, p, o) => {
    pads(P, tw(j, [0, 6, -13]), tw(j, [0, 62, -13]), 5.5, [-8, 0, 8], tdir(j, [1, 0, 0]));
    for (const s of [-1, 1]) P(at(j, s, [7, 64, -6]), at(j, s, [16, 63, 8]), 4.5, 4.5, 'pad');
    handles(P, j, B);
    if (o.hack) { // hack squat: sled on two chrome rails along the back, tilted foot plate
      const u = tdir(j, [0, 1, 0]), m = tw(j, [0, 0, -24]), t0 = (8 - m[1]) / u[1], on = (s, t) => add([s * 17, m[1], m[2]], mul(u, t)), t1 = t0 + 190, foot = mid(B.an[0], B.an[1]);
      for (const s of [-1, 1]) { const hi = on(s, t1), lo = on(s, t0); tube(P, lo, hi, 3); P(add(lo, [0, 5, 3]), add(hi, [0, 5, 3]), 1.5, 1.5, 'bar'); tube(P, hi, [s * 34, 0, hi[2] - 16], 3); tube(P, [s * 34, 3, hi[2] - 16], [s * 26, 3, 84]); horn(P, mix([s * 34, 0, hi[2] - 16], hi, .35), s); horn(P, at(j, s, [17, 50, -22]), s, 3, 17); tube(P, [s * 22, 0, 74], [s * 22, 26, 60], 2.8); }
      box(P, add(foot, tdir(j, [0, -7, -14])), add(foot, tdir(j, [0, -7, 24])), 27, 2, 'plate', [1, 0, 0]); tube(P, [-34, 3, on(1, t1)[2] - 16], [34, 3, on(1, t1)[2] - 16]);
      return;
    }
    box(P, [0, 1, -12], [0, 1, 30], 30, 1.8, 'plate', [1, 0, 0]); for (let z = -8; z < 28; z += 6) box(P, [-26, 2.9, z], [26, 2.9, z], .8, .4, 'shell', [0, 0, 1]); // ribbed foot plate
    for (const s of [-1, 1]) tube(P, [s * 22, 3, -92], [s * 22, 3, 34]); tube(P, [-36, 3, -92], [36, 3, -92]);
    if (o.swing) { // pendulum: peaked side frames, the pad swings from the top, plates behind
      for (const s of [-1, 1]) { const q = [[s * 40, 0, -92], [s * 40, 140, -84], [s * 40, 222, -46], [s * 40, 112, 62], [s * 40, 0, 72]]; path(P, q, 3.4, 3.4, 'steel', 22); foot(P, s * 40, -92); foot(P, s * 40, 72); tube(P, [s * 40, 4, -92], [s * 40, 4, 72], 3.4);
        tube(P, [s * 12, 216, -48], tw(j, [s * 12, 60, -18]), 2.6); horn(P, [s * 40, 150, -80], s, 2, 15); horn(P, [s * 40, 40, -88], s, 2, 18); horn(P, [s * 40, 40, -50], s, 1, 18); }
      tube(P, [-40, 216, -46], [40, 216, -46], 3.4); tube(P, [-40, 4, -92], [40, 4, -92], 3.4); box(P, [-40, 112, 64], [40, 112, 64], 4.5, 4, 'pad', [0, 0, 1]);
    } else for (const s of [-1, 1]) { // V squat: two arms from a low pivot behind, pegs with plates
      const pv = [s * 20, 48, -86], up = tw(j, [s * 12, 58, -19]), lo = tw(j, [s * 12, 12, -19]); tube(P, [s * 20, 0, -92], pv, 3); tube(P, pv, up, 2.8); tube(P, pv, lo, 2.4); tube(P, up, lo, 2.4); horn(P, mix(pv, up, .3), s, 3, 17); P(add(pv, [-5, 0, 0]), add(pv, [5, 0, 0]), 5, 5, 'plate');
    }
  },
  seatPads: (P, j, B, p, o) => {
    chair(P, j, { top: 48 }); handles(P, j, B); const dy = o.curl ? -8 : 6, dz = o.curl ? -4 : 6; ankleRoller(P, B, dy, dz); kneeArm(P, B, dy, dz);
    if (o.curl) { const k = mid(B.kn[0], B.kn[1]); P(add(k, [-20, 11, -8]), add(k, [20, 11, -8]), 5, 5, 'pad'); }
    for (const s of [-1, 1]) { const k = B.kn[1]; path(P, [[s * 22, k[1], k[2]], [s * 22, k[1] - 6, 14], [s * 22, 30, -22], [s * 22, 2, -38]], 3, 3.4, 'steel', 22); tube(P, [s * 22, k[1] - 4, k[2] - 4], [s * 22, 2, k[2] - 2], 3.4); tube(P, [s * 22, 4, -38], [s * 22, 4, k[2]], 3.2); foot(P, s * 22, -40); foot(P, s * 22, k[2]); P([s * 24, 46, -2], [s * 24, 54, 8], 2, 2, 'grip'); }
    tube(P, [-22, 4, -20], [22, 4, -20], 3); tube(P, [-22, 36, 4], [22, 36, 4], 2.6); hub(P, [-24, B.kn[0][1], B.kn[0][2]], 10); arch(P, 54, 4, { lift: 26 * p }); tube(P, [22, 4, 4], [50, 4, 4], 3);
  },
  lyingBench: (P, j, B, p) => { // two cushions with a ridge under the hips, black frame on wide feet (photos/lyingcurl.jpg)
    box(P, tw(j, [0, -24, 13]), tw(j, [0, 6, 13]), 15, 4, 'pad', [1, 0, 0]); box(P, tw(j, [0, 8, 13]), add(tw(j, [0, 62, 13]), [0, -6, 0]), 14, 4, 'pad', [1, 0, 0]); handles(P, j, B); ankleRoller(P, B, 8, 0); kneeArm(P, B, 8, 0); const k = B.kn[1];
    tube(P, [0, 42, -30], [0, 38, 56], 3.4); for (const z of [k[2], 30]) { for (const s of [-1, 1]) { path(P, [[0, 40, z], [s * 20, 40, z], [s * 24, 2, z]], 3.2, 3.2, 'steel', 10); foot(P, s * 24, z); } } for (const s of [-1, 1]) { tube(P, [s * 24, 4, k[2]], [s * 24, 4, 30], 3); tube(P, [s * 22, 42, k[2]], [s * 24, k[1], k[2]], 3); path(P, [[s * 12, 36, 52], add(B.hd[(s + 1) / 2], [0, -4, 4]), B.hd[(s + 1) / 2]], 1.8, 1.8, 'grip', 6); }
    hub(P, [-24, k[1], k[2]], 9); arch(P, 56, 2, { lift: 26 * p }); tube(P, [24, 4, 2], [52, 4, 2], 3); },
  calfBlock: (P, j, B, p, o) => {
    box(P, [0, 4, 5], [0, 4, 24], 24, 3.5, 'plate', [1, 0, 0]); for (const z of [8, 13, 18]) box(P, [-20, 7.4, z], [20, 7.4, z], .8, .5, 'shell', [0, 0, 1]);
    if (!o.machine) return;
    const y = at(j, 1, [0, 62, 0])[1], z = 38; // photos/calf.jpg: thick shoulder cushions on an arm from a double post, the arch behind it
    for (const s of [-1, 1]) { box(P, at(j, s, [14, 64, -16]), at(j, s, [14, 64, 12]), 6.5, 5.5, 'pad', [1, 0, 0]); path(P, [at(j, s, [14, 69, -8]), at(j, s, [14, 70, 24]), [s * 8, y - 14, z]], 2.8, 3.2, 'steel', 10); tube(P, [s * 8, 0, z], [s * 8, 186, z], 3.2); path(P, [[s * 24, 3, -22], [s * 22, 4, 6], [s * 8, 4, z]], 3, 3, 'steel', 12); foot(P, s * 24, -24); }
    handles(P, j, B); hub(P, [0, y - 14, z], 6); tube(P, [-8, 186, z], [8, 186, z], 3); tube(P, [0, 110, z], [0, 110, z + 18], 3); arch(P, 0, z + 34, { lift: 26 * p });
  },
  frontPulldown: (P, j, B) => {
    chair(P, j, { back: false, lean: 0, fwd: 40 });
    SIDES.forEach((s, i) => { const k = B.kn[i]; P(add(k, [-7 * s, 9, -4]), add(k, [7 * s, 9, -4]), 4.5, 4.5, 'pad'); }); // thigh pads
    const [left, right] = j.hands, gripHalf = 6;
    const bar = [add(left, [gripHalf, 0, 0]), add(left, [15, 2, 0]), add(right, [-15, 2, 0]), add(right, [-gripHalf, 0, 0])];
    for (let k = 1; k < bar.length; k++) P(bar[k - 1], bar[k], 1.25, 1.25, 'bar');
    SIDES.forEach((s, i) => {
      const pv = [s * (FP.grip + gripHalf), FP.y, FP.z], hd = j.hands[i];
      path(P, [pv, add(hd, [s * gripHalf, 0, 0])], 2.6, 2.8, 'steel', 10);
      const grip = P(add(hd, [-gripHalf, 0, 0]), add(hd, [gripHalf, 0, 0]), 1.25, 1.25, 'grip');
      grip.hand = i;
      hub(P, pv, 5.5); tube(P, pv, [s * 27, 152, -34], 3);
      const horn = add(pv, mul(nrm(sub(pv, hd)), 22)); P(pv, horn, 2.2, 2.2, 'steel'); P(add(horn, [-3 * s, 0, 0]), add(horn, [3 * s, 0, 0]), 9, 9, 'plate'); // weight horn behind
    });
    box(P, [-34, 152, -34], [34, 152, -34], 3.4, 4, 'steel', [0, 0, 1]);
    for (const s of [-1, 1]) { path(P, [[s * 27, 152, -34], [s * 30, 90, -42], [s * 42, 2, -56]], 3.2, 3.2, 'steel', 30); path(P, [[s * 27, 152, -34], [s * 32, 80, -24], [s * 34, 2, -14]], 3, 3, 'steel', 30); tube(P, [s * 42, 4, -56], [s * 30, 4, 48], 3.2); horn(P, [s * 36, 70, -46], s); horn(P, [s * 39, 34, -51], s); foot(P, s * 42, -58); foot(P, s * 30, 50); }
    for (const [x, z] of [[42, -56], [32, 48]]) tube(P, [-x, 4, z], [x, 4, z], 3.2); tube(P, [-32, 84, -36], [32, 84, -36], 2.6); path(P, [[0, 4, 46], [0, 92, 44], [0, 96, 30]], 3, 3, 'steel', 10); box(P, [0, 78, 32], [0, 100, 30], 10, 3.6, 'pad', [1, 0, 0]);
  },
  kneePads: (P, j, B, p, o) => {
    chair(P, j, { top: 62 }); handles(P, j, B);
    SIDES.forEach((s, i) => { const k = add(B.kn[i], [s * (o.inward ? -9 : 9), 0, -2]); box(P, add(k, [0, -8, -2]), add(k, [0, 6, -2]), 2.8, 9, 'pad', [1, 0, 0]); tube(P, [s * 7, 32, 12], add(k, [s * (o.inward ? -2 : 2), -9, -2]), 2.4); tube(P, [s * 7, 26, 12], add(B.an[i], [0, -4, -6]), 2); box(P, add(B.an[i], [0, -6, -6]), add(B.an[i], [0, -6, 12]), 6, 1.2, 'plate', [1, 0, 0]); });
    tube(P, [0, 5, 6], [0, 5, 96], 4); hub(P, [0, 26, 14], 7, [0, 1, 0]); shell(P, 0, 104, { ax: 'x', lift: 26 * p });
  },
  ankleCable: (P, j, B, p, o) => { const z = o.cz, x = o.cx || 0; column(P, [x, 0, z], [x, 16, z - Math.sign(z) * 6], [B.an[1]], p); handles(P, j, { hd: B.hd.slice(0, 1), el: B.el }); },
  hipBench: (P, j, B, p, o) => {
    pads(P, [-24, 42, -52], [24, 42, -52], 5.5, [0, 7], [0, 0, 1]); for (const s of [-1, 1]) { path(P, [[s * 18, 37, -48], [s * 20, 2, -40]], 3, 3); path(P, [[s * 18, 37, -48], [s * 20, 2, -62]], 3, 3); foot(P, s * 20, -38); foot(P, s * 20, -64); } tube(P, [-20, 18, -51], [20, 18, -51], 2.6);
    const c = mid(B.hd[0], B.hd[1]);
    if (o.machine) { // Booty Builder: hip cushion on two arms, tilted foot plates in front of the stack
      P(add(c, [-23, 2, 0]), add(c, [23, 2, 0]), 6, 6, 'pad'); handles(P, j, B); SIDES.forEach((s, i) => tube(P, add(c, [s * 27, 2, 0]), B.hd[i], 1.6)); // he holds the grips beside the cushion
      for (const s of [-1, 1]) { tube(P, add(c, [s * 27, 2, 0]), [s * 27, 12, -46], 2.6); tube(P, [s * 27, 3, -66], [s * 27, 3, 74]); box(P, [s * 16, 1, 26], [s * 16, 9, 54], 11, 1.6, 'plate', [1, 0, 0]); }
      tube(P, [-27, 3, 74], [27, 3, 74]); shell(P, 0, 92, { ax: 'x', h: 128, lift: 26 * p }); for (const s of [-1, 1]) box(P, [s * 29, 10, 92], [s * 29, 60, 92], 2, 9, 'orange'); for (const s of [-1, 1]) foot(P, s * 27, -68); }
    else if (o.db) dumbbell(P, add(c, tdir(j, [0, 0, 7])), [1, 0, 0], 8); else barbell(P, add(c, [0, 4, 0]));
  },
  stepBox: (P) => { pads(P, [6, 42, 14], [6, 42, 40], 5, [0, 10, 20]); for (const z of [16, 38]) { post(P, [2, 38, z]); post(P, [26, 38, z]); } },
  backBenchLow: (P) => { pads(P, [-20, 40, -54], [6, 40, -54], 5, [0, 8, 16], [0, 0, 1]); post(P, [-8, 36, -46]); },
});


Object.assign(GEAR, {
  crunchMachine: (P, j, B, p) => { // photos/abcrunch.jpg: side frames, a beam with two cushions behind, curved handles from above, ankle rollers, slim stack tower
    chair(P, j, { back: false }); const X = [1, 0, 0]; box(P, tw({ ...j, bend: null }, [0, 8, -15]), tw({ ...j, bend: null }, [0, 24, -15]), 13, 4, 'pad', X); box(P, at(j, 1, [0, 34, -16]), at(j, 1, [0, 56, -16]), 12, 4, 'pad', X); tube(P, at(j, 1, [0, 45, -20]), [0, 124, -40], 2.8); tube(P, [0, 76, -20], [0, 76, -38], 2.8);
    for (const s of [-1, 1]) { path(P, [[s * 36, 2, 16], [s * 36, 70, 4], [s * 36, 126, -40]], 3, 3, 'steel', 30); path(P, [[s * 36, 126, -40], [s * 36, 2, -44]], 3, 3); tube(P, [s * 36, 4, 16], [s * 36, 4, -44], 3); foot(P, s * 36, 18); foot(P, s * 36, -46); }
    for (const [y, z] of [[124, -40], [76, -41], [5, -42]]) tube(P, [-36, y, z], [36, y, z], 3); SIDES.forEach((s, i) => { const a = [s * 20, 126, -38], h = B.hd[i]; hub(P, a, 4); path(P, [a, [s * 20, 146, mix([-38], [h[2]], .4)[0]], add(h, [0, 8, 0])], 2, 2, 'steel', 14); { const g = mul(neutral(j, B, i), 6); P(add(h, g), sub(h, g), 1.5, 1.5, 'grip'); } });
    ankleRoller(P, B, 8, 4); tube(P, [0, 36, 14], [0, 14, 44], 2.8); box(P, [58, 0, 12], [58, 150, 12], 13, 13, 'shell', X); box(P, [44.6, 12, 12], [44.6, 130, 12], .5, 8, 'plate', X); box(P, [44.2, 12, 12], [44.2, 60 + 24 * p, 12], .6, 6.5, 'shell', X); tube(P, [36, 76, -10], [52, 76, 8], 3); },
  declineBench: (P, j, B) => {
    pads(P, [0, 64, -10], [0, 34, -70], 5.5, [-8, 0, 8]); pads(P, [0, 54, 2], [0, 62, 24], 5.5, [-8, 0, 8]);
    for (const s of [-1, 1]) P([s * 2, 70, 46], [s * 14, 70, 46], 4.5, 4.5, 'pad');
    path(P, [[0, 58, 8], [0, 22, -30], [0, 3, -58]], 3, 3, 'silver', 8); path(P, [[0, 34, -62], [0, 58, 10], [0, 66, 46]], 3, 3, 'silver', 14); path(P, [[0, 52, 4], [0, 24, 32], [0, 4, 44]], 3, 3, 'silver', 14); for (const z of [-58, 46]) { box(P, [-22, 4, z], [22, 4, z], 3, 3, 'silver'); for (const s of [-1, 1]) foot(P, s * 22, z); } P([0, 66, 46], [0, 90, 46], 1.8, 1.8, 'grip');
  },
  captainsChair: (P, j, B) => { // photos/legraise.jpg: two bent posts on long skids, a blue ball behind the back, arm rests with upright grips, a step on each side
    S2(P, [0, 138, -30], 23, 'ball'); P([-4, 138, -54], [4, 138, -54], 16, 16, 'plate');
    for (const s of [-1, 1]) { const e = at(j, s, [23, 42, -8]), h = B.hd[(s + 1) / 2]; path(P, [[s * 27, 4, -24], [s * 27, 70, -22], [s * 27, 118, -38], [s * 27, 166, -50]], 3.4, 4.2, 'steel', 34); box(P, [s * 27, 5, -62], [s * 27, 5, 40], 5, 4.5, 'steel');
      box(P, e, at(j, s, [23, 42, 20]), 5, 2.6, 'pad', [1, 0, 0]); path(P, [[s * 27, 150, -44], sub(e, [0, 5, 0]), [s * 24, e[1] - 5, h[2]], h], 2.4, 2.8, 'steel', 8); P(h, add(h, [0, 13, 0]), 2, 2, 'grip'); path(P, [[s * 27, 8, 20], [s * 27, 30, 20]], 2.6, 2.6); box(P, [s * 22, 31, 14], [s * 22, 31, 30], 10, 1.8, 'plate', [1, 0, 0]); }
    tube(P, [-27, 152, -46], [27, 152, -46], 3); tube(P, [-27, 5, -56], [27, 5, -56], 3.4);
  },
  wall: P => box(P, [0, 0, 64], [0, 176, 64], 44, 2, 'steel', [1, 0, 0]),
  sideWall: P => box(P, [52, 0, -34], [52, 176, -34], 40, 2, 'steel', [0, 0, 1]),
  door: P => { for (const s of [-1, 1]) box(P, [s * 43, 0, 8], [s * 43, 190, 8], 4, 6, 'steel'); box(P, [-47, 193, 8], [47, 193, 8], 4, 6, 'steel'); },
  mat: P => box(P, [0, 1, -100], [0, 1, 100], 34, 1.2, 'mat', [1, 0, 0]),
  // stretching pole: along the spine, or across the upper back (fixed on the floor)
  pole: (P, j, B, p, o) => (o.across ? P([-45, 8.5, -42], [45, 8.5, -42], 7.5, 7.5, 'foam') : P(tw(j, [0, -20, -13]), tw(j, [0, 74, -13]), 7.5, 7.5, 'foam')),
  floorMat: (P) => pads(P, [-30, 1, -40], [30, 1, -40], 1.2, [0, 20, 40, 60, 80], [0, 0, 1]),
  rope: (P, j, B, p, o) => { const from = [0, o.cy, o.cz - 6]; column(P, [0, 0, o.cz], from, [ropeEnds(P, j, B, from)], p); },
  torsoPads: (P, j, B, p) => { const hip = { pel: j.pel, lean: 0, twist: j.twist }, X = tdir(hip, [1, 0, 0]), Z = tdir(hip, [0, 0, 1]), at2 = (x, y, z) => add(add(mul(X, x), mul(Z, z)), [0, y, 0]);
    box(P, at2(0, 46, -14), at2(0, 46, 16), 17, 5, 'pad', X); for (const s of [-1, 1]) { box(P, at2(s * 21, 50, 4), at2(s * 21, 70, 4), 3, 12, 'pad', X); path(P, [at2(0, 38, 4), at2(s * 25, 38, 4), at2(s * 25, 58, 4)], 2.4, 2.4, 'steel', 6); } // the turning seat with a pad beside each thigh
    P([0, 24, 0], [0, 30, 0], 17, 17, 'plate'); P([0, 4, 0], [0, 40, 0], 5, 5, 'steel'); tube(P, [0, 5, -30], [0, 5, 60], 4.2); foot(P, 0, -32); foot(P, 0, 62); tube(P, [-26, 5, 54], [62, 5, 54], 3.6);
    box(P, [0, 2, 56], [0, 172, 56], 5, 5, 'steel'); box(P, [0, 140, 56], [0, 140, 34], 4, 4, 'steel'); box(P, [-22, 140, 34], [22, 140, 34], 3, 3.4, 'steel', [0, 0, 1]);
    SIDES.forEach((s, i) => { const h = B.hd[i]; box(P, [s * 11, 132, 23], [s * 11, 148, 23], 8, 5, 'pad', [1, 0, 0]); tube(P, [s * 11, 140, 34], [s * 11, 140, 26], 2.4); tube(P, [s * 20, 140, 34], add(h, [0, 9, 0]), 2.2); P(add(h, [0, -7, 0]), add(h, [0, 8, 0]), 1.5, 1.5, 'grip'); });
    tube(P, [0, 108, 56], [58, 108, 50], 3.4); shell(P, 62, 30, { lift: 26 * p }); },
  // cardio machines
  treadmill: P => {
    box(P, [0, 4, -82], [0, 4, 62], 27, 2, 'shell', [1, 0, 0]); for (const s of [-1, 1]) { box(P, [s * 33, 5, -84], [s * 33, 5, 58], 6, 5, 'shell', [1, 0, 0]); path(P, [[s * 34, 8, 62], [s * 34, 70, 66], [s * 33, 112, 52]], 4, 8, 'shell', 16); box(P, [s * 33, 114, 60], [s * 33, 114, -18], 4, 4.5, 'shell', [1, 0, 0]); }
    box(P, [0, 4, 56], [0, 4, 88], 38, 12, 'shell', [1, 0, 0]); box(P, [-33, 112, 56], [33, 112, 56], 8, 5, 'shell', [0, 0, 1]); screen(P, [0, 138, 60]); P([-14, 118, 48], [14, 118, 48], 2, 2, 'grip');
  },
  upbike: (P, j, B) => {
    const c = [0, 34, 16]; for (const [y, r] of [[40, 24], [62, 12]]) box(P, [-7, y, y > 50 ? 30 : 24], [7, y, y > 50 ? 30 : 24], r, r * .95, 'shell', [0, 0, 1]); P([-8, 40, 30], [8, 40, 30], 23, 23, 'shell'); hub(P, [0, 34, 16], 7);
    box(P, [0, 30, -2], [0, 60, -12], 5, 6, 'shell'); box(P, [0, 56, -12], [0, 84, -14], 3, 3, 'silver'); box(P, [0, 87, -26], [0, 87, -6], 10, 4, 'pad', [1, 0, 0]); box(P, [0, 87, -8], [0, 86, 6], 4.5, 3.4, 'pad', [1, 0, 0]);
    box(P, [0, 60, 34], [0, 116, 42], 3.6, 3.6, 'silver'); for (const z of [-36, 54]) { box(P, [-25, 5, z], [25, 5, z], 4.5, 4.5, 'frame'); } box(P, [0, 10, -36], [0, 12, 54], 5, 6, 'shell');
    path(P, [[-18, 108, 26], [-18, 108, 42], [18, 108, 42], [18, 108, 26]], 2.2, 2.2, 'grip', 10); for (const s of [-1, 1]) P([s * 14, 110, 42], [s * 16, 126, 50], 2, 2, 'grip'); screen(P, [0, 134, 52]); cranks(P, c, B, 9);
  },
  recumbent: (P, j, B) => {
    const c = [0, 46, 70]; chair(P, j, { top: 52, m: 'shell' }); handles(P, j, B); for (const s of [-1, 1]) path(P, [[s * 18, 38, -4], [s * 24, 48, -2], B.hd[(s + 1) / 2]], 2, 2, 'steel', 6);
    P([-9, 44, 76], [9, 44, 76], 27, 27, 'shell'); box(P, [0, 10, 64], [0, 44, 72], 9, 20, 'shell'); path(P, [[0, 34, -22], [0, 9, -26], [0, 9, 92]], 5, 5, 'shell', 14); for (const z of [-34, 92]) box(P, [-24, 5, z], [24, 5, z], 4.5, 4.5, 'shell');
    path(P, [[0, 66, 82], [0, 108, 74]], 5, 6, 'shell'); screen(P, [0, 130, 70]); cranks(P, c, B, 11);
  },
  ellipticalFrame: (P, j, B) => {
    P([-12, 34, -58], [12, 34, -58], 31, 31, 'shell'); box(P, [0, 20, -82], [0, 16, 20], 12, 13, 'shell', [1, 0, 0]); box(P, [0, 10, 10], [0, 10, 66], 5, 5, 'shell', [1, 0, 0]); for (const z of [-92, 66]) box(P, [-28, 4, z], [28, 4, z], 4.5, 4, 'shell');
    for (const s of [-1, 1]) path(P, [[s * 12, 8, 60], [s * 7, 70, 54], [s * 6, 122, 54]], 3, 3, 'shell', 20); box(P, [-14, 122, 52], [14, 122, 52], 7, 5, 'shell', [0, 0, 1]); screen(P, [0, 146, 56]);
    SIDES.forEach((s, i) => { const a = B.an[i], h = B.hd[i], k = [s * 22, 36, 50 + (h[2] - 30) * -.4]; box(P, add(a, [0, -7, -14]), add(a, [0, -7, 18]), 7, 2, 'pad', [1, 0, 0]); tube(P, add(a, [s * 6, -8, 10]), k, 2.6); tube(P, add(a, [0, -9, -6]), [s * 13, 34 + (a[1] - 24) * 2, -58 + a[2] * .6], 2.6); hub(P, [s * 18, 82, 52], 4); path(P, [k, [s * 20, 82, 52], add(h, [0, -14, 3]), h], 2.2, 2.6, 'steel', 14); const grip = P(add(h, [0, -10, 0]), add(h, [0, 10, 0]), 1.25, 1.25, 'grip'); grip.hand = i; });
  },
  stairs: (P, j, B, p) => {
    for (let i = -2; i < 5; i++) { const n = STEP.at + i - 2 * (p % .5), k = clamp(Math.min(n + 2.1, 1.9 - n) * 3, 0, 1), [y, z] = STEP.pos(n); if (k > .02) { box(P, [-21, y - 2, z], [21, y - 2, z], 11 * k, 2.4 * k, 'plate', [0, 0, 1]); box(P, [-20, y + .6, z - 8 * k], [20, y + .6, z - 8 * k], 1, .5, 'sign', [0, 0, 1]); } }
    for (const s of [-1, 1]) { box(P, [s * 27, 12, -38], [s * 27, 66, 34], 4, 12, 'shell', [1, 0, 0]); box(P, [s * 27, 12, -20], [s * 27, 70, 46], 4, 18, 'shell', [1, 0, 0]); box(P, [s * 27, 10, -44], [s * 27, 10, 62], 5, 8, 'shell', [1, 0, 0]); box(P, [s * 27, 14, 46], [s * 27, 86, 52], 4, 14, 'shell', [1, 0, 0]); path(P, [[s * 30, 4, -48], [s * 30, 66, -40], [s * 29, 124, 18], [s * 27, 128, 46]], 2.4, 2.8, 'frame', 24); tube(P, [s * 29, 124, 18], [s * 26, 127, 17], 2); const grip = P([s * 26, 127, 17], [s * 26, 127, 35], 1.25, 1.25, 'grip'); grip.hand = (s + 1) / 2; }
    box(P, [0, 8, 62], [0, 88, 58], 27, 6, 'shell', [1, 0, 0]); box(P, [0, 84, 54], [0, 138, 50], 4.5, 4.5, 'silver'); box(P, [-30, 130, 48], [30, 130, 48], 6, 3, 'shell', [0, 0, 1]); screen(P, [0, 154, 50]);
  },
});
// console screen facing the rider
function screen(P, c) { const u = [0, .94, .34], n = [0, .34, -.94], a = sub(c, mul(u, 11)), b = add(c, mul(u, 11)); box(P, a, b, 19, 2, 'plate', [1, 0, 0]); box(P, add(a, add(mul(n, 1.9), mul(u, 2.5))), add(b, add(mul(n, 1.9), mul(u, -2))), 16.5, .5, 'screen', [1, 0, 0]); box(P, sub(a, mul(u, 12)), a, 4, 3, 'shell', [1, 0, 0]); }
// crank arms with pedals, one per foot
function cranks(P, c, B, w) { SIDES.forEach((s, i) => { const a = B.an[i], k = [s * (w + 1), c[1], c[2]], q = [s * (w + 1), a[1] - 3, a[2]]; P(k, add(k, [s * 1.5, 0, 0]), 6, 6, 'silver'); box(P, k, q, 1.2, 2, 'bar', [1, 0, 0]); box(P, add(a, [0, -7, -2]), add(a, [0, -7, 9]), 5.5, 1.6, 'plate', [1, 0, 0]); }); }

// ---- which move + equipment each exercise uses ----
const E = (move, gear, o = {}) => ({ move, gear, o });
const DB_LIE = (o = {}) => ({ pos: 'lie', ...o });
// ---- stretches: held ones start relaxed, move in, hold for a few breaths and come back; swept ones go 0→1→0 ----
// p: 0 relaxed, IN = in the stretch, 1 = the deepest point of a breath out
const IN = .85, BREATHS = 2, HOLD = { go: 2.4, stay: 5, total: 9.8 };
const mixJ = (a, b, t) => { const j = { ...b }; // one posture on its way to another
  for (const k of ['lean', 'side', 'twist', 'roll', 'shrug']) if (a[k] || b[k]) j[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t;
  j.pel = add(mix(a.pel, b.pel, t), [0, (a.up || 0) * Math.sin(Math.PI * t), 0]); for (const k of ['feet', 'knees', 'elbows']) j[k] = SIDES.map((_, i) => mix(a[k][i], b[k][i], t));
  const ds = SIDES.map(s => [s, -4, 12]); if (a.toes || b.toes) j.toes = SIDES.map((_, i) => { const u = (a.toes || ds)[i], v = (b.toes || ds)[i]; return add(mix(u, v, t), [0, dot(u, v) < 0 ? -10 * Math.sin(Math.PI * t) : 0, 0]); }); // a foot turning right round goes through pointing down
  const z = [0, 0, 0]; if (a.bend || b.bend) j.bend = mix(a.bend || z, b.bend || z, t); if (a.head || b.head) { const h = mix([...(a.head || [0, 0]), 0], [...(b.head || [0, 0]), 0], t); j.head = h.slice(0, 2); }
  const w = Math.sin(Math.PI * t), arc = a.arc || z; j.hands = SIDES.map((s, i) => add(mix(a.hands[i], b.hands[i], t), [s * arc[0] * w, arc[1] * w, arc[2] * w])); // round the body, not through it
  if (b.palms && !a.palms) j.palms = b.palms.map(q => q && { ...q, k: t });
  return j; };
// joints(p) draws the stretch itself (0 to 1 = one breath); start(j) turns that posture into the relaxed one before it
const hmv = (label, yaw, pitch, joints, start) => ({ hold: true, sweep: !start, labels: [label, label], view: { yaw, pitch },
  joints: !start ? joints : (p, o) => { if (p >= IN) return joints((p - IN) / (1 - IN), o); const j = joints(0, o); return mixJ(start({ ...j, palms: undefined, head: undefined, bend: undefined }, j), j, p / IN); } });
const UP = -Math.PI / 2; // lying face up, head toward -z
const KNEES_UP = { feet: [[-17, 6, 38], [17, 6, 38]], knees: [[-.2, 1, .2], [.2, 1, .2]] };
const onPole = () => ({ pel: [0, 21, 0], lean: UP, ...KNEES_UP });
const arms = (j, hs, poles) => { j.hands = hs; j.elbows = poles; return j; };
const hang = j => arms(Object.assign(j, { pel: [0, 86, 0], lean: 0, side: 0, twist: 0, arc: [12, 0, 14] }), SIDES.map(s => [s * 26, 82, 3]), SIDES.map(s => [s * .4, 0, -1])); // standing, arms down
const lying = j => arms(Object.assign(j, { pel: [0, 18, 0], roll: 0 }, KNEES_UP), SIDES.map(s => [s * 32, 6, -4]), SIDES.map(s => [s, .3, 0]));
const tall = (j, hs) => arms(Object.assign(j, { lean: 0, twist: 0 }), SIDES.map(s => [s * hs[0], hs[1], hs[2]]), SIDES.map(s => [s * .6, 0, -1])); // sitting or kneeling upright
Object.assign(MOVES, {
  poleChest: hmv('HOLD · BREATHE', 1.0, 0.5, p => { const j = onPole(); return arms(j, SIDES.map(s => [s * 60, 13 - 6 * p, -46]), SIDES.map(s => [0, .5, 1])); },
    j => arms(j, SIDES.map(s => [s * 9, 80, -46]), SIDES.map(s => [s * .2, 0, 1]))),
  poleAngels: hmv('SWEEP ARMS ↕', 1.0, 0.9, p => { const j = onPole(), a = .35 + 2.1 * p; return arms(j, SIDES.map(s => [s * (20 + 46 * Math.sin(a)), 7, -51 + 46 * Math.cos(a)]), SIDES.map(s => [s * Math.cos(a) + s * .2, .3, Math.sin(a)])); }),
  poleRock: hmv('ROCK SIDE TO SIDE', 0.5, 0.6, p => {
    const j = onPole(), r = (p - 0.5) * 2; j.pel = [r * 6, 21 - Math.abs(r), 0]; j.roll = r * .22;
    j.knees = SIDES.map(s => [s * .2 + r * .8, 1, .2]); j.feet = SIDES.map(s => [s * 17, 6, 38]);
    return arms(j, SIDES.map(s => [s * 36, 6, -30]), SIDES.map(s => [s, .2, 0]));
  }),
  poleUpperBack: hmv('ARCH OVER THE POLE', 1.3, 0.25, p => {
    const j = { pel: [0, 14, 0], lean: -1.0 - .1 * p, bend: [.25 - .95 * p, 0, 0], ...KNEES_UP };
    return arms(j, SIDES.map(s => at(j, s, [8, 74, -8])), SIDES.map(s => dirAt(j, s, [1, .3, .4 - .3 * p])));
  }),
  neckSide: hmv('HOLD · BREATHE', 0.35, 0.1, p => {
    const j = STAND({}); j.bend = [0, -.04, 0]; j.head = [.05, -0.5 - 0.12 * p]; j.palms = [null, { d: tdir(j, [-.9, -.4, 0]), n: tdir(j, [.4, -.9, 0]) }];
    return arms(j, [[-27, 80, 4], tw(j, [10, 82 - 2 * p, 1])], [[-.3, 0, -1], dirAt(j, 1, [1, .5, .1])]);
  }, j => Object.assign(hang(j), { arc: [26, 0, 20] })),
  crossBody: hmv('HOLD · BREATHE', 0.4, 0.1, p => {
    const j = STAND({}); j.bend = [0, 0, .12 + .06 * p];
    j.palms = [null, { d: [-.6, .8, 0], n: [0, 0, -1] }];
    return arms(j, [[28 + 4 * p, 133, 18], [6 + 2 * p, 128, 25]], [[-1, -.6, .6], [.6, -1, .2]]);
  }, j => Object.assign(hang(j), { arc: [10, 0, 26] })),
  overheadTri: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({}); j.bend = [-.06, .05 + .05 * p, 0];
    j.palms = [{ d: [.95, -.2, .1], n: [-.1, -1, 0] }, { d: [-.35, -1, 0], n: [0, 0, 1] }]; j.head = [.2, 0];
    return arms(j, [[8 - 3 * p, 166, -10], [5 - 2 * p, 146 - 5 * p, -15]], [[-1, .5, -.3], [.35, 1, 0]]);
  }, j => Object.assign(hang(j), { arc: [60, 10, 10] })),
  latReach: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 33 - 2 * p, -8 - 3 * p], lean: 1.15, bend: [.3, .14 + .12 * p, 0], feet: [[-10, 5, -22], [10, 5, -22]], knees: [[-.1, -.5, 1], [.1, -.5, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, [[-24, 4, 65], [1, 4, 64]], [[-.3, 1, 0], [.3, 1, 0]]);
  }, j => arms(Object.assign(j, { pel: [0, 47, 11], lean: 1.52 }), [[-24, 4, 65], [1, 4, 64]], [[-.3, 1, 0], [.3, 1, 0]])),
  spineTwist: hmv('HOLD · BREATHE', 0.9, 0.9, p => {
    const r = .95 + .15 * p, j = { pel: [2, 20, 0], lean: UP, roll: -r, bend: [0, 0, r], feet: [[-22 - 4 * p, 8, 28], [-14 - 4 * p, 20, 32]], knees: [[-1, -.15 - .1 * p, -.5], [-1, .05 - .1 * p, -.5]] };
    j.head = [0, 0]; return arms(j, SIDES.map(s => [s * 60, 6, -46]), SIDES.map(s => [s * .3, 1, 0]));
  }, j => Object.assign(lying(j), { feet: [[-7, 6, 32], [7, 6, 32]], hands: SIDES.map(s => [s * 60, 6, -46]), elbows: SIDES.map(s => [s * .3, 1, 0]) })),
  hipFlexor: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 41 - 3 * p, 10 + 6 * p], lean: -0.04, bend: [-.12 - .12 * p, 0, 0], feet: [[-10, 5, -46], [10, 6, 44]], knees: [[-.1, -1, -.1], [.1, .2, 1]], toes: [[0, -1, -11], [1, -4, 12]] };
    return arms(j, SIDES.map(s => at(j, s, [17, 2, 9])), SIDES.map(s => dirAt(j, s, [1, 0, -.6])));
  }, j => { j.pel = [0, 47, -8]; j.lean = .06; return arms(j, SIDES.map(s => at(j, s, [17, 2, 9])), SIDES.map(s => dirAt(j, s, [1, 0, -.6]))); }),
  figure4: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[6, 56, -10 - 6 * p], [14, 44, 22 - 9 * p]], knees: [[-1, .3, 0], [0, 1, -1]] };
    return arms(j, [[4, 46, -16 - 5 * p], [14, 46, -18 - 5 * p]], [[-1, -.3, 0], [1, -.3, 0]]);
  }, lying),
  hamstring: hmv('HOLD · BREATHE', 1.3, 0.25, p => {
    const j = { pel: [0, 12, 0], lean: 0.35 + 0.08 * p, bend: [.5 + .16 * p, 0, 0], head: [-.15, 0], feet: [[-10, 6, 83], [10, 6, 83]], knees: [[-.05, 1, 0], [.05, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    return arms(j, SIDES.map(s => [s * 10, 15, 62 + 8 * p]), SIDES.map(s => [s * .6, -.1, -.4]));
  }, j => tall(j, [13, 20, 28])),
  quadStand: hmv('HOLD · BREATHE', -1.25, 0.1, p => {
    const j = STAND({}); j.feet = [[-8, 6, 2], [10, 96 + 3 * p, -23 + 2 * p]]; j.knees = [[-.1, 0, 1], [0, -1, .3 - .25 * p]]; j.toes = [[-1, -4, 12], [0, 4, -11]];
    return arms(j, [at(j, -1, [19, 6, 10]), [13, 97 + 3 * p, -23 + 2 * p]], [dirAt(j, -1, [.8, 0, -1]), [.3, 0, -1]]);
  }, j => Object.assign(hang(j), { arc: [0, 0, -6], feet: [[-8, 6, 2], [10, 6, 2]], knees: [[-.1, 0, 1], [0, -.3, 1]], toes: [[-1, -4, 12], [1, -4, 12]] })),
  calfWall: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 80, 2 + 5 * p], lean: 0.2 + .04 * p, feet: [[-10, 6, 20], [10, 6, -34]], knees: [[-.1, 0, 1], [.1, 0, 1]] };
    j.palms = SIDES.map(() => ({ d: [0, 1, .1], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 16, 124, 59]), SIDES.map(s => [s, -.5, 0]));
  }, (j, e) => Object.assign(j, { pel: [0, 79, -5], lean: .28, palms: e.palms })),
  catCow: hmv('ROUND ↔ ARCH', 1.3, 0.2, p => {
    const b = .95 - 1.6 * p, j = { pel: [0, 48, -4], lean: 1.42 - b / 2, bend: [b, 0, 0], head: [.55 - 1.15 * p, 0], feet: [[-10, 5, -42], [10, 5, -42]], knees: [[-.1, -1, .2], [.1, -1, .2]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 20, 4, 46]), SIDES.map(s => [s * .2, 0, -1]));
  }),
  butterfly: hmv('HOLD · BREATHE', 0.35, 0.4, p => {
    const j = { pel: [0, 12, 0], lean: 0.12 + .06 * p, bend: [.3 + .22 * p, 0, 0], feet: [[-5, 6, 30], [5, 6, 30]], knees: [[-1, .35 - .2 * p, 0], [1, .35 - .2 * p, 0]], toes: [[3, -4, 11], [-3, -4, 11]] };
    return arms(j, SIDES.map(s => [s * 7, 12, 34]), SIDES.map(s => [s, -.1, -.2]));
  }, j => Object.assign(tall(j, [7, 12, 34]), { knees: [[-1, 1.3, 0], [1, 1.3, 0]] })),
  // more stretches to choose from
  childPose: hmv('SINK BACK · BREATHE', 1.3, 0.3, p => {
    const j = { pel: [0, 30 - 2 * p, -14 - 3 * p], lean: 1.3 + .06 * p, bend: [.5, 0, 0], feet: [[-10, 5, -26], [10, 5, -26]], knees: [[-.35, -.3, 1], [.35, -.3, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 15, 5, 68]), SIDES.map(s => [s, .3, 0]));
  }, j => arms(Object.assign(j, { pel: [0, 47, 13], lean: 1.4, up: 3 }), SIDES.map(s => [s * 15, 5, 68]), SIDES.map(s => [s * .3, 0, -1]))),
  cobra: hmv('PRESS UP · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 15, 0], lean: 1.4 - .05 * p, bend: [-.8 - .2 * p, 0, 0], head: [-.3 - .12 * p, 0], feet: [[-10, 5, -86], [10, 5, -86]], knees: [[0, 1, 0], [0, 1, 0]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 20, 4, 36]), SIDES.map(s => [s * .4, 0, -1]));
  }, (j, e) => Object.assign(j, { pel: [0, 14, 0], lean: 1.52, head: [-.2, 0], elbows: SIDES.map(s => [s * .5, 1, -.6]) })),
  sideBend: hmv('HOLD · BREATHE', 0.15, 0.1, p => {
    const j = STAND({}); j.pel = [3 + 2 * p, 86, 0]; j.side = .05; j.bend = [0, .5 + .14 * p, 0];
    return arms(j, SIDES.map(s => at(j, s, [3, 104, 2])), SIDES.map(s => dirAt(j, s, [1, .3, 0])));
  }, j => { Object.assign(j, { pel: [0, 86, 0], side: 0 }); return arms(j, SIDES.map(s => at(j, s, [3, 104, 2])), SIDES.map(s => [s, .3, 0])); }),
  forwardFold: hmv('HANG · BREATHE', 1.35, 0.1, p => {
    const j = STAND({ lean: 1.25 + .08 * p }); j.pel = [0, 85, -9]; j.bend = [.85 + .15 * p, 0, 0]; j.head = [.2, 0];
    return arms(j, SIDES.map(s => [s * 12, 18 - 6 * p, 12]), SIDES.map(s => [s, 0, -.3]));
  }, j => Object.assign(hang(j), { arc: [0, 0, 34] })),
  kneesChest: hmv('HUG · BREATHE', 1.2, 0.35, p => {
    const j = { pel: [0, 18 + 2 * p, 0], lean: UP - .06 * p, feet: [[-8, 34, 12 - 8 * p], [8, 34, 12 - 8 * p]], knees: [[-.2, .6, -1], [.2, .6, -1]] };
    return arms(j, SIDES.map(s => [s * 10, 42 - 2 * p, -6 - 6 * p]), SIDES.map(s => [s, 0, 0]));
  }, lying),
  straddle: hmv('REACH · BREATHE', 0.5, 0.45, p => {
    const j = { pel: [0, 12, 0], lean: 0.35 + 0.1 * p, bend: [.5 + .15 * p, 0, 0], feet: [[-48, 6, 62], [48, 6, 62]], knees: [[-.3, 1, 0], [.3, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    return arms(j, SIDES.map(s => [s * 14, 5, 58 + 8 * p]), SIDES.map(s => [s * .6, 0, -.4]));
  }, j => tall(j, [15, 8, 30])),
  doorway: hmv('LEAN IN · BREATHE', 0.6, 0.1, p => {
    const j = STAND({ lean: .07 }); j.pel = [0, 85, 9 + 5 * p]; j.bend = [-.08 - .06 * p, 0, 0]; j.feet = [[-11, 6, 22], [11, 6, -14]]; j.palms = SIDES.map(() => ({ d: [0, 1, 0], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 43, 162, -2]), SIDES.map(s => [s, -.4, -.2]));
  }, (j, e) => Object.assign(j, { pel: [0, 83, -8], lean: 0, palms: e.palms })),
  bicepsWall: hmv('HOLD · BREATHE', 2.3, 0.1, p => {
    const j = STAND({}); j.pel = [5, 86, -5];
    j.twist = -.1; j.bend = [0, 0, -.15 - .2 * p]; j.palms = [null, { d: [0, .1, -1], n: [1, 0, 0] }];
    return arms(j, [at(j, -1, [20, 6, 10]), [46, 132, -42]], [dirAt(j, -1, [.6, 0, -1]), [0, -1, 0]]);
  }, (j, e) => Object.assign(j, { twist: .15, bend: [0, 0, .35], palms: e.palms })),
  // glutes: sit tall, one leg long, the other foot crossed over it; hug the knee and turn toward it
  seatTwist: hmv('TURN · BREATHE', 1.2, 0.3, p => {
    const j = { pel: [0, 12, 0], lean: 0.02, twist: .08, bend: [0, 0, .75 + .25 * p], feet: [[-10, 6, 83], [-22, 6, 36]], knees: [[-.05, 1, 0], [0, 1, .4]], toes: [[0, 12, 2], [0, -4, 12]] };
    return arms(j, [[4, 38, 26], [24, 6, -26]], [[-.4, -.3, 1], [1, 0, -.4]]);
  }, j => arms(Object.assign(j, { twist: 0, arc: [0, 0, 6] }), [[-6, 34, 30], [26, 12, 6]], [[-1, -.3, .3], [1, 0, -.6]])),
  // glutes: front shin across the body, back leg long behind; fold forward over the front leg
  pigeon: hmv('SINK · BREATHE', 1.0, 0.3, p => {
    const j = { pel: [0, 16, 0], lean: 0.5 + 0.15 * p, bend: [.45 + .2 * p, 0, 0], feet: [[-10, 5, -80], [-18, 5, 26]], knees: [[0, -1, 0], [1, 0, .4]], toes: [[0, -1, -11], [-11, -2, 2]] };
    return arms(j, SIDES.map(s => [s * 16, 4, 62 + 10 * p]), SIDES.map(s => [s, 0, -.3]));
  }, j => tall(j, [20, 10, 30])),
  // glutes: on your back, pull one knee across toward the other shoulder
  kneeShoulder: hmv('PULL ACROSS · BREATHE', 0.35, 0.9, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[-10, 6, 82], [-18 - 5 * p, 22, 8 - 4 * p]], knees: [[-.05, 1, 0], [-.1 - .2 * p, .65, -.75]], toes: [[0, 12, 2], [-11, -2, 2]] };
    return arms(j, [[-8 - 5 * p, 48, -18], [-2 - 5 * p, 46, -26]], [[-1, .3, 0], [1, .3, 0]]);
  }, j => Object.assign(lying(j), { feet: [[-10, 6, 82], [12, 6, 36]], knees: [[-.05, 1, 0], [.1, 1, .2]], toes: [[0, 12, 2], [1, -4, 12]] })),
  // glutes: front leg bent 90° in front, back leg bent 90° to the side; lean over the front shin
  ninety: hmv('LEAN · BREATHE', 0.9, 0.5, p => {
    const j = { pel: [0, 14, 0], lean: 0.4 + 0.15 * p, bend: [.3 + .15 * p, 0, 0], feet: [[-40, 5, -34], [-14, 5, 42]], knees: [[-1, 0, .3], [1, 0, .5]], toes: [[-2, -1, -11], [-11, -2, 2]] };
    return arms(j, SIDES.map(s => [s * 14, 4, 52 + 8 * p]), SIDES.map(s => [s, 0, -.3]));
  }, j => tall(j, [22, 12, 28])),
  // ankles: kneel and sit back on your heels, tops of the feet flat; lean back a little
  ankleSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 27 - 1.5 * p, -22], lean: 0.02 - 0.1 * p, feet: [[-10, 5, -31], [10, 5, -31]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 12, 28, 2]), SIDES.map(s => [s, 0, -.3]));
  }, j => Object.assign(tall(j, [20, 44, 14]), { pel: [0, 45, 7], up: 4 })),
  // feet: kneel with the toes tucked under, sit back on your heels
  plantarSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 33 - 2 * p, -22], lean: 0.05, feet: [[-10, 11, -34], [10, 11, -34]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -9, 7], [0, -9, 7]] };
    return arms(j, SIDES.map(s => [s * 12, 33, 8]), SIDES.map(s => [s, 0, -.3]));
  }, j => Object.assign(tall(j, [20, 46, 12]), { pel: [0, 47, 5], up: 2 })),
  // hips + hamstrings: from a low lunge, rock back onto the back knee and straighten the front leg; 8 reps
  hipHam: hmv('ROCK BACK ↔ FORWARD', 1.4, 0.2, p => {
    const j = { pel: mix([0, 44, 5], [0, 45, -22], p), lean: 1.39 + .12 * p, bend: [.12 + .15 * p, 0, 0], feet: [[-10, 10, -51], [10, 6, 44]], knees: [[-.1, -1, -.1], mix([.1, .2, 1], [.1, 1, 0], p)], toes: [[0, -1, -11], mix([1, -4, 12], [1, 10, 4], p)] };
    return arms(j, SIDES.map(s => [s * 23, 5, 42]), SIDES.map(s => [s, 0, -.2]));
  }),
  // the world's greatest stretch: deep lunge, back-leg hand on the floor, the other arm turns up to the sky; 8 reps
  worldGreatest: hmv('TURN · REACH UP', 0.9, 0.3, p => {
    const j = { pel: [0, 45, -6], lean: 1.37, bend: [.15, 0, 1.15 * p], feet: [[-10, 8, -52], [12, 6, 38]], knees: [[-.1, -1, -.2], [.1, .2, 1]], toes: [[0, -6, 9], [0, -4, 12]] }, a = Math.PI * .95 * p;
    return arms(j, [[-13, 4, 43], [22 + 34 * Math.sin(a), 62 - 56 * Math.cos(a), 34]], [[-1, 0, 0], [1, .4, -1]]);
  }),
  backHug: hmv('HUG · BREATHE', 0.7, 0.15, p => {
    const j = STAND({ lean: 0.04 }); j.bend = [.35 + .16 * p, 0, 0];
    j.head = [.3, 0]; j.palms = SIDES.map(s => ({ d: dirAt(j, s, [-.9, .3, -.45]), n: dirAt(j, s, [.45, 0, -.9]) }));
    return arms(j, SIDES.map(s => at(j, s, [-7, s > 0 ? 51 : 45, s > 0 ? 17 : 20])), SIDES.map(s => dirAt(j, s, [.1, -.5, 1])));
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
  'Kneeling lat reach': E('latReach', ['mat'], { support: [1, 2.2] }),
  'Lying spinal twist': E('spineTwist', ['mat'], { support: [1, 0] }),
  'Kneeling hip flexor stretch': E('hipFlexor', ['mat']),
  'Figure-4 glute stretch': E('figure4', ['mat']),
  'Seated hamstring stretch': E('hamstring', ['mat']),
  'Standing quad stretch': E('quadStand', [], { ankleGrip: true }),
  'Wall calf stretch': E('calfWall', ['wall'], { support: [2, 62, -1] }),
  'Cat-cow': E('catCow', ['mat'], { support: [1, 2.2] }),
  'Butterfly stretch': E('butterfly', ['mat']),
  'Wrist and forearm stretch': E('wrist', []),
  "Child's pose": E('childPose', ['mat'], { support: [1, 2.2] }),
  'Cobra': E('cobra', ['mat'], { support: [1, 2.2] }),
  'Standing side bend': E('sideBend', []),
  'Standing forward fold': E('forwardFold', []),
  'Knees to chest': E('kneesChest', ['mat']),
  'Seated straddle': E('straddle', ['mat']),
  'Doorway chest stretch': E('doorway', ['door'], { support: [2, 2, -1] }),
  'Biceps wall stretch': E('bicepsWall', ['sideWall'], { support: [0, 50, -1, 1] }),
  'Upper-back hug': E('backHug', []),
  'Seated twist': E('seatTwist', ['mat']),
  'Pigeon pose': E('pigeon', ['mat']),
  'Knee to opposite shoulder': E('kneeShoulder', ['mat']),
  '90/90 hip stretch': E('ninety', ['mat']),
  'Ankle sits': E('ankleSit', ['mat']),
  'Plantar stretch sits': E('plantarSit', ['mat']),
  'Dynamic hip/hamstring stretch': E('hipHam', ['mat'], { support: [1, 2.2] }),
  "World's greatest stretch": E('worldGreatest', ['mat'], { support: [1, 2.2, 1, 0] }),
  // push: chest
  'Assisted dip': E('dip', ['dipFrame'], { yaw: 1.15 }),
  'Chest press': E('press', ['chestPress'], { pos: 'seat', lean: -0.12, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Decline chest press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.3, w: 33, frame: { z0: -66, z1: 0, top: 178, pv: [30, 168, -32] }, labels: ['PUSH ↘', 'SLOW BACK'] }),
  'Horizontal bench press': E('press', ['plateLoaded'], { pos: 'lie', angle: 0, frame: { z0: -128, z1: -84, top: 122, pv: [32, 112, -104], horns: [40] } }),
  'Dual axis chest press': E('press', ['dualPress'], { pos: 'seat', lean: -0.12, w: 32, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Iso-lateral incline press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.45, frame: { z0: -84, z1: -18, top: 182, pv: [30, 150, -66] }, labels: ['PUSH ↗', 'SLOW BACK'] }),
  'Pec fly': E('fly', ['flyArms'], { pos: 'seat', lean: -0.06, from: [56, 48, 2], to: [6, 48, 46] }),
  'Barbell bench press': E('press', ['bench', 'barbell', 'rack'], { pos: 'lie', angle: 0, w: 35, rackZ: -62, rackH: 125, hookY: 116 }),
  'Smith incline press': E('press', ['bench', 'smith'], { pos: 'lie', angle: 0.6, w: 35 }),
  'Dumbbell bench press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 38, in: 24 })),
  'Dumbbell incline press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, w: 38, in: 24 })),
  'Dumbbell squeeze press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 9, dbAxis: 'y' })),
  'Dumbbell fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0, dbAxis: 'y' })),
  'Dumbbell incline fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, dbAxis: 'y' })),
  'Dumbbell pullover': E('pullover', ['bench', 'dumbbellOne'], { both: true }),
  'Dumbbell close-grip press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 11, dbAxis: 'f' })),
  'Cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [62, 48, -4], to: [7, 44, 46], cy: 120 }),
  'High-to-low cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [58, 80, -2], to: [8, 22, 42], cy: 190 }),
  'Low-to-high cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.1, from: [54, 8, 0], to: [8, 62, 42], cy: 18 }),
  'Standing cable chest press': E('press', ['cables'], { grip: [1, 0, 0], pos: 'stand', lean: 0.22, w: 36, in: 24, cy: 120, labels: ['PUSH →', 'SLOW BACK ←'] }),
  // push: shoulders
  'Shoulder press': E('overhead', ['overPress']),
  'Iso-lateral shoulder press': E('overhead', ['plateLoaded'], { lean: -0.12, frame: { z0: -70, z1: -4, top: 196, pv: [32, 150, -50] } }),
  'Lateral raise (machine)': E('raise', ['elbowPads'], { yaw: 2.45, pos: 'seat', lean: -0.02, from: [17, 14, 12], to: [64, 58, 14], pole: [.2, -.4, -1] }),
  'Barbell overhead press': E('overhead', ['barbell', 'rack'], { pos: 'stand', w: 32, rackZ: -14, rackH: 160, hookY: 140 }),
  'Dumbbell shoulder press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, w: 38, in: 22 }),
  'Arnold press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, arnold: true, dbAxis: 'f' }),
  'Dumbbell lateral raise': E('raise', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell front raise': E('raise', ['dumbbells'], { from: [19, -2, 13], to: [17, 56, 54], pole: [1, 0, -.4], yaw: 1.15 }),
  'Cable lateral raise': E('raise', ['cableOne'], { grip: [0, 0, 1], one: true, cx: -46, cz: 6, cy: 16, rest: [20, 12, 14] }),
  'Cable front raise': E('raise', ['cableOne'], { to: [15, 56, 54], pole: [1, 0, -.4], cz: -40, cy: 16, bar: true, from: [15, -2, 14], yaw: 1.15 }),
  'Cable Y-raise': E('raise', ['cables'], { grip: [0, 0, 1], to: [50, 98, 26], from: [14, 2, 18], pole: [1, .5, -.5], cx: 70, cz: 26, cy: 16 }),
  'Cable upright row': E('uprow', ['cableOne'], { cz: 46, cy: 14, bar: true, yaw: 1.15 }),
  // push: triceps
  'Bench dip': E('dip', ['dipBench'], { bench: true, support: [1, 44.4] }),
  'Dumbbell overhead triceps extension': E('overext', ['bench', 'dumbbellOne'], { both: true }),
  'Dumbbell skull crusher': E('skull', ['bench', 'dumbbells'], { dbAxis: 'f' }),
  'Dumbbell triceps kickback': E('kickback', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Cable triceps pushdown (bar)': E('pushdown', ['cableOne'], { bar: true }),
  'Cable rope pushdown': E('pushdown', ['cableOne'], { rope: true, w: 5 }),
  'Overhead cable triceps extension': E('overext', ['cableOne'], { pos: 'stand', lean: 0.35, cz: -50, cy: 150, bar: true }),
  'Single-arm cable pushdown': E('pushdown', ['cableOne'], { grip: [1, 0, 0], one: true, cx: 10, rest: [18, 4, 12] }),

  // pull: back
  'Low row (pulley)': E('row', ['seatRow'], { pos: 'seat', w: 9 }),
  'Front lat pulldown': E('frontpull', ['frontPulldown']),
  'Iso-lateral row': E('row', ['chestPad', 'isoRow'], { pos: 'pad' }),
  'Seated row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad', w: 10 }),
  'Assisted chin-up': E('pullup', ['pullbar'], { knees: true, chin: true, w: 16, yaw: 2.6 }),
  'T-bar row': E('row', ['tbar'], { w: 6 }),
  'Iso-lateral D.Y. row': E('row', ['chestPad', 'plateRow'], { pos: 'pad', w: 16, frame: { z0: 108, z1: 48, top: 192, pv: [28, 180, 72] } }),
  'Back extension': E('backext', ['backBench']),
  'Rear delt fly (machine)': E('reardelt', ['rearFly'], { yaw: 2.55 }),
  'Barbell row': E('row', ['barbell']),
  'Deadlift': E('deadlift', ['barbell', 'platform']),
  'One-arm dumbbell row': E('row', ['bench', 'dumbbells'], { one: true, dbAxis: 'f', restW: [-18, 52, 36], yaw: 1.0 }),
  'Chest-supported dumbbell row': E('row', ['bench', 'dumbbells'], { pos: 'prone', dbAxis: 'x' }),
  'Dumbbell rear delt fly': E('reardelt', ['dumbbells'], { pos: 'bent', dbAxis: 'f' }),
  'Dumbbell shrug': E('shrug', ['dumbbells'], { dbAxis: 'f', yaw: 2.75 }),
  'Dumbbell curl': E('curl', ['dumbbells']),
  'Dumbbell hammer curl': E('curl', ['dumbbells'], { dbAxis: 'f' }),
  'Incline dumbbell curl': E('inclineCurl', ['bench', 'dumbbells']),
  'Concentration curl': E('concentration', ['bench', 'dumbbells'], { one: true }),
  'Zottman curl': E('curl', ['dumbbells']),
  'Dumbbell wrist curl': E('wristcurl', ['bench', 'dumbbells']),
  'Biceps curl (machine)': E('preacher', ['preacherPad'], { machine: true }),
  'Seated arm curl (EZ bar)': E('preacher', ['preacherPad'], { w: 12 }),
  // pull: cables
  'Cable face pull': E('facepull', ['cableOne'], { cz: 96, cy: 166 }),
  'Cable rear delt fly': E('reardelt', ['cables'], { pos: 'stand', from: [-12, 48, 48], cz: 40, cy: 140 }),
  'Cable biceps curl (bar)': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Cable rope hammer curl': E('curl', ['cableOne'], { cz: 44, cy: 14, w: 10 }),
  'Bayesian cable curl': E('bayesian', ['cableOne'], { grip: [1, 0, 0], one: true, cz: -56, cy: 30, cx: 20 }),
  'Cable high curl': E('highcurl', ['cables'], { grip: [0, 0, 1], level: true, cx: 96, cz: 4, cy: 140 }),
  'Cable reverse curl': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Single-arm cable pulldown': E('onepulldown', ['cableOne'], { yaw: 3.7, grip: [0, 0, 1], one: true, cx: 30, cz: 34, cy: 215 }),
  'Straight-arm cable pulldown': E('straightarm', ['cableOne'], { cz: 82, cy: 205, bar: true }),
  'Single-arm cable row': E('row', ['seatRow'], { pos: 'seat', one: true, cx: 8, rest: [18, 10, 16] }),
  'Pull-up': E('pullup', ['pullbar']),
  'Chin-up': E('pullup', ['pullbar'], { chin: true, w: 16 }),
  'Cable shrug': E('shrug', ['cableOne'], { yaw: 2.5, cz: 40, cy: 14, bar: true, w: 18 }),

  // legs and glutes
  'Arc leg press': E('legpress', ['sled'], { stack: true }),
  'Linear leg press': E('legpress', ['sled']),
  'Hip abduction': E('abduct', ['kneePads']),
  'Hip adduction': E('abduct', ['kneePads'], { inward: true, labels: ['KNEES IN ↔', 'SLOW OPEN'] }),
  'Pendulum squat': E('squat', ['squatPad'], { machine: true, hold: 'handles', swing: true }),
  'Hip thrust (Booty Builder)': E('thrust', ['hipBench'], { w: 33, machine: true }),
  'Leg extension': E('legext', ['seatPads']),
  'Seated leg curl': E('legcurl', ['seatPads'], { curl: true }),
  'Lying leg curl': E('legcurl', ['lyingBench'], { lying: true }),
  'V squat': E('squat', ['squatPad'], { machine: true, hold: 'handles' }),
  'Standing calf raise': E('calf', ['calfBlock'], { machine: true }),
  'Hack squat': E('squat', ['squatPad'], { machine: true, hack: true }),
  'Barbell back squat': E('squat', ['barbell', 'rack'], { rackZ: -26, hookY: 140, rackH: 170 }),
  'Barbell front squat': E('squat', ['barbell', 'rack'], { hold: 'front', rackZ: -26, hookY: 140, rackH: 170 }),
  'Smith machine squat': E('squat', ['smith']),
  'Smith split squat': E('lunge', ['smith'], { bar: true }),
  'Romanian deadlift': E('hinge', ['barbell', 'platform']),
  'Barbell hip thrust': E('thrust', ['hipBench']),
  'Goblet squat': E('squat', ['dumbbellOne'], { hold: 'goblet', both: true }),
  'Dumbbell Bulgarian split squat': E('lunge', ['dumbbells', 'backBenchLow'], { bulgarian: true, dbAxis: 'f' }),
  'Dumbbell walking lunge': E('lunge', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell reverse lunge': E('lunge', ['dumbbells'], { dbAxis: 'f', labels: ['STEP UP ↑', 'STEP BACK ↓'] }),
  'Dumbbell step-up': E('lunge', ['dumbbells', 'stepBox'], { step: true, dbAxis: 'f', labels: ['STEP UP ↑', 'SLOW DOWN ↓'] }),
  'Dumbbell sumo squat': E('squat', ['dumbbellOne'], { sumo: true, hold: 'hang', both: true }),
  'Dumbbell Romanian deadlift': E('hinge', ['dumbbells'], { dbAxis: 'x' }),
  'Single-leg dumbbell RDL': E('hinge', ['dumbbells'], { single: true, one: true, dbAxis: 'x' }),
  'Dumbbell hip thrust': E('thrust', ['hipBench'], { db: true, w: 10 }),
  'Dumbbell calf raise': E('calf', ['dumbbells', 'calfBlock'], { dbAxis: 'f' }),
  'Cable pull-through': E('hinge', ['cableOne'], { through: true, cz: -70, cy: 16 }),
  'Cable glute kickback': E('gluteKick', ['ankleCable'], { cz: 52 }),
  'Standing cable hip abduction': E('sideLeg', ['ankleCable'], { cz: 6, cx: -50 }),
  'Cable Romanian deadlift': E('hinge', ['cableOne'], { cz: 68, cy: 14, bar: true }),

  // core
  'Ab crunch (MTS)': E('crunchMachine', ['crunchMachine']),
  'Torso rotation': E('torso', ['torsoPads']),
  'Decline sit-up': E('situp', ['declineBench']),
  'Leg raise': E('legraise', ['captainsChair']),
  'Dumbbell side bend': E('sidebend', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Dumbbell Russian twist': E('twist', ['dumbbellOne', 'floorMat'], { both: true }),
  'Cable crunch': E('cableCrunch', ['rope'], { cz: 84, cy: 205 }),
  'Cable woodchopper': E('chop', ['cableOne'], { cx: -70, cz: 20, cy: 190, bar: true, clasp: [0, 0, 1] }),
  'Pallof press': E('pallof', ['cableOne'], { cx: -80, cz: 20, cy: 110, bar: true, clasp: [0, 1, 0] }),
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
    for (const g of ex.gear) GEAR[g](P, j, B, p, o);
    if (o.support) { // axis and plane coordinate, outward normal sign, optional single hand
      const [axis, plane, sign = 1, hand] = o.support;
      const normal = [0, 0, 0]; normal[axis] = sign;
      B.palms.forEach((palm, i) => {
        if (hand != null && i !== hand) return;
        const point = [...j.hands[i]]; point[axis] = plane;
        const fingers = nrm(j.palms?.[i]?.d || (ex.move === 'spineTwist' ? [SIDES[i], 0, 0] : [0, 0, 1]));
        palm.support = { point, normal, fingers: perp(fingers, normal, [0, 0, 1]) };
      });
    }
    if (o.ankleGrip && p > .65) {
      // Close around the lifted ankle as the reaching hand arrives, then follow the ankle.
      const palm = B.palms[1], weight = ease(clamp((p - .65) / (IN - .65), 0, 1));
      const normal = [1, 0, 0], ankle = add(B.an[1], [3.5, 1, 0]);
      palm.support = { point: ankle, normal,
        fingers: [0, 0, -1], curl: .65 * weight, weight };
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
      if (move.cardio) return { p: (t % move.cycle) / move.cycle, label: 'STEADY', color: '#ff3b30', act: { ...f } };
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
  if (p) p.under = /curl|chin-up|reverse-grip|D\.Y\./i.test(name) && !/hammer|reverse curl|leg curl/i.test(name); // palms up: the 3D hands need to know
  // the grip: thumb beside the first finger on pulling machines and cable bars; a full grip, thumb closed over the fingers, for everything else (a bar above the body must not slip)
  if (p) p.hook = name !== 'Front lat pulldown' && /lat pulldown|cable pulldown|low row|seated row|iso-lateral .*row|cable row|pushdown \(bar\)/i.test(name);
  return p || null;
}

globalThis.Poses = { POSES, EX, MOVES, GEAR, body, poseFor, caps, boxAxes };
})();
