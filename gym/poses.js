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
function pulldownBuild(p, g = GRIPS.wide) {
  const prims = [], { P, S } = pen(prims);
  const barY = 103 - (103 - g.end[0]) * p, barZ = 5 + (g.end[1] - 5) * p, half = g.half[0] + (g.half[1] - g.half[0]) * p;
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
  // like photos/latpd.jpg: stack tower (kept to the right so the back stays in view), top arm out to the pulley,
  // cushion seat on one post, round knee roller, floor rails
  S([0, top, barZ], 4.5, 'steel');
  const lift = 46 * p * 0.75;
  tower(P, 65, fz, top + 58, 11, 6, lift, -55);
  box(P, [79, top + 3, fz], [-5, top + 3, fz], 4, 4, 'steel'); box(P, [0, top + 3, fz], [0, top + 3, barZ + 5], 4, 4, 'steel');
  pads(P, [0, -16, -10], [0, -16, 22], 6, [-12, 12]);
  box(P, [0, -20, 8], [0, -55, 8], 3.5, 3.5, 'steel');
  P([-24, kn[1] + 12, kn[2] - 6], [24, kn[1] + 12, kn[2] - 6], 5.5, 5.5, 'pad'); // roller holds the thighs down
  box(P, [0, kn[1] + 10, kn[2] - 6], [0, -55, kn[2] - 6], 3, 3, 'steel');
  box(P, [0, -53, 48], [0, -53, fz], 3.5, 2, 'steel'); box(P, [-24, -53, 28], [24, -53, 28], 3.5, 2, 'steel', [0, 0, 1]);
  P([65, -55 + 6 + 10 * 4.4 + lift + 3.8, fz], [65, top + 3, fz], 1.1, 1.1, 'cable');
  return prims;
}

const pulldown = (g, arms) => ({
  view: { yaw: Math.PI - 0.5, pitch: 0.14, box: { x0: -66, x1: 82, y0: -64, y1: 158 } },
  cycle: 3.6,
  frame(t) {
    let p, label, color;
    if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
    else if (t < 1.4) { p = ease((t - .4) / 1); label = 'PULL ↓'; color = '#ff3b30'; }
    else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ff3b30'; }
    else { p = 1 - ease((t - 1.9) / 1.7); label = 'SLOW UP ↑'; color = '#555555'; }
    const squeeze = t > 1.4 && t < 1.9 ? 0.15 * Math.sin((t - 1.4) * Math.PI / .5) : 0;
    return { p, label, color, act: { 'upper-back': clamp(p + squeeze, 0, 1), biceps: p * arms, deltoids: p * .35, forearm: p * .3, trapezius: p * .25 } };
  },
  build: p => pulldownBuild(p, g),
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
const tdir = (j, v) => rotY(rotX(rotZ(v, j.side || 0), -(j.lean || 0)), j.twist || 0);
const tw = (j, v) => add(j.pel, tdir(j, v));
const perp = (v, axis, fb) => { const a = nrm(axis), q = sub(v, mul(a, dot(v, a))); return len(q) > 1e-3 ? nrm(q) : fb; };
const pen = prims => {
  const P = (a, b, ra, rb, m, mus) => { const o = { a, b, ra, rb, m, mus }; if (m === 'steel' && len(sub(b, a)) > 10) o.bx = [ra, rb]; prims.push(o); return o; }; // long steel = square tube
  return { P, S: (c, r, m, mus) => P(c, c, r, r, m, mus) };
};

// j = {pel, lean, side?, twist?, hands:[L,R], elbows:[pole,pole], feet:[L,R], knees:[pole,pole], toes?:[dir,dir], nod?}
// returns joint positions the equipment can hold on to
function body(prims, j) {
  const { P, S } = pen(prims), T = v => tw(j, v), out = { sh: [], el: [], hd: [], hip: [], kn: [], an: [] };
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
  P(T([-9, 0, 0]), T([9, 0, 0]), 13, 13, 'shorts');                                     // hips

  tag('T');
  SIDES.forEach((s, i) => {
    // arm: elbow from IK; biceps away from the elbow point, triceps on it
    const sh = T([s * 20, 51 + (j.shrug || 0) * 7, 0]), [el, wr] = ik(sh, j.hands[i], 27, 30, j.elbows[i]);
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
    if (flat) fd = nrm(flat.d); else if (fd[1] < dip) { const fl = tdir(j, [0, .3, 1]), h = nrm([fl[0], 0, fl[2]]), y = clamp(dip, -1, 0); fd = add(mul(h, Math.sqrt(1 - y * y)), [0, y, 0]); }
    const hd = add(wr, mul(fd, 2.5)), thumb = perp(tdir(j, [0, 0, 1]), f, [0, 0, 1]);
    const palm = P(wr, add(wr, mul(fd, 5)), 3, 3.5, 'skin'); if (flat) palm.palm = nrm(flat.n); P(add(hd, mul(fd, 2)), add(hd, mul(fd, 5)), 3.2, 2.4, 'skin'); // palm, closed fingers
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
const mv = (labels, yaw, pitch, joints) => ({ labels, view: { yaw, pitch }, joints });
const w = (o, d) => (o.w == null ? d : o.w);

const FP = { y: 91.5, z: -15, r: 53 }; // front pulldown lever pivot, torso-local (see frontpull)
const MOVES = {
  // presses: flat / incline / decline / seated machine / standing cable (o.pos + o.angle)
  press: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.75, 0.32, (p, o) => {
    const j = POS[o.pos || 'lie'](o);
    return hands(j, o, p, [w(o, 25), 45, 17], [w(o, 25) - 3, 50, 60], [1, -.45, -.5]);
  }),
  overhead: mv(['PRESS ↑', 'SLOW DOWN ↓'], 0.6, 0.18, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: -0.04, ...o });
    if (o.arnold) return hands(j, o, p, [10, 56, 15], [14, 110, 3], [.1, -1, .6], [1, -.4, -.1]);
    return hands(j, o, p, [w(o, 25), 55, 9], [15, 110, 3], [.6, -1, .1], [1, -.3, -.1]);
  }),
  fly: mv(['SQUEEZE IN', 'SLOW OPEN'], 0.5, 0.5, (p, o) => {
    const j = POS[o.pos || 'lie'](o), f = o.from || [58, 46, 12], t = o.to || [7, 48, 50];
    return hands(j, o, p, f, t, [.4, -.7, -.7]);
  }),
  raise: mv(['RAISE ↑', 'SLOW DOWN ↓'], 0.35, 0.12, (p, o) => {
    const j = POS[o.pos || 'stand']({ lean: 0.06, ...o });
    return hands(j, o, p, o.from || [15, 6, 9], o.to || [72, 52, 8], o.pole || [.3, .3, -1]);
  }),
  pushdown: mv(['PUSH ↓', 'SLOW UP ↑'], 1.1, 0.15, (p, o) => {
    const j = STAND({ lean: 0.18 });
    return hands(j, o, p, [w(o, 9), 30, 27], [w(o, 9) + (o.rope ? 6 : 0), 0, 14], [.15, 0, -1]);
  }),
  // straighten the elbows overhead (o.lean > 0 faces away from a cable)
  overext: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.2, 0.15, (p, o) => {
    const j = POS[o.pos || 'seat']({ lean: o.lean || 0 });
    return hands(j, o, p, [4, 60, -18], [4, 112, 8], [.25, 1, .35]);
  }),
  skull: mv(['EXTEND ↑', 'SLOW DOWN ↓'], 1.25, 0.3, (p, o) => {
    const j = LIE({ angle: 0 });
    // the elbow stays at one point above the shoulder; the forearm swings from beside the head to straight up
    const E = [14.5, 55, 28.3], u = [-0.19, 0.14, 0.97], w = [0, 0.99, -0.14], a = 2.0 * (1 - p);
    const hand = add(E, mul(add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), 28));
    j.hands = SIDES.map(s => at(j, s, hand)); j.elbows = SIDES.map(s => dirAt(j, s, [-.2, .5, 1]));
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
      const j = { pel: [0, 30 + 24 * p, -6], lean: -0.04, feet: [[-12, 6, 62], [12, 6, 62]], knees: [[-.2, 1, .3], [.2, 1, .3]] };
      j.hands = SIDES.map(s => [s * 19, 46, -22]); j.elbows = SIDES.map(s => [s * .1, .2, -1]);
      return j;
    }
    const y = 94 + 30 * p;
    const j = { pel: [0, y, 0], lean: 0.08, feet: [[-11, y - 58, -34], [11, y - 58, -34]], knees: [[-.1, 0, 1], [.1, 0, 1]], toes: [[0, -4, -11], [0, -4, -11]] };
    j.hands = SIDES.map(s => [s * 25, 124, 6]); j.elbows = SIDES.map(s => [s * .2, 0, -1]);
    return j;
  }),
  pullover: mv(['PULL OVER ↑', 'SLOW BACK'], 1.3, 0.3, (p, o) => {
    const j = LIE({ angle: 0 });
    return hands(j, o, p, [5, 104, 12], [5, 52, 57], [.3, 1, .2]);
  }),
};
MOVES.uprow = mv(['PULL UP ↑', 'SLOW DOWN ↓'], 0.4, 0.12, (p, o) => {
  const j = STAND({ lean: 0.04 });
  return hands(j, o, p, [7, 4, 13], [10, 50, 14], [1, .6, -.3]);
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
  // plate-loaded front pulldown: sit facing the machine, knees under pads; each handle swings down
  // in an arc around a pivot above and behind the shoulder, from high in front to beside the chest
  frontpull: mv(['PULL ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 55, 0], lean: -0.1 * p, feet: [[-15, 6, 36], [15, 6, 36]], knees: [[-.2, 0, 1], [.2, 0, 1]] };
    const a = -0.03 - 0.87 * p, x = 24 - 2 * p; // angle around the pivot: level in front, down to the chest
    j.hands = SIDES.map(s => at(j, s, [x, FP.y + FP.r * Math.sin(a), FP.z + FP.r * Math.cos(a)]));
    j.elbows = SIDES.map(s => dirAt(j, s, lerp3([.5, -.2, -1], [.6, -1, -.6], p)));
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
    return hands(j, o, p, o.from || [8, 48, 52], [62, 48, 6], [.3, -.4, -1]);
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
    return hands(j, o, p, [w(o, 15), 8, 64], [w(o, 15) - 2, 62, 34], [.1, -1, .5]);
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
    const j = { pel: [0, 78, 0], lean: 1.95 - 1.15 * p, feet: [[-10, 22, -54], [10, 22, -54]], knees: [[-.1, -1, .6], [.1, -1, .6]], toes: [[0, -8, 9], [0, -8, 9]] };
    return crossArms(hands(j, o, p, [-3, 42, 19], [-3, 42, 19], [.5, -.8, -.2]));
  }),
  straightarm: mv(['PUSH DOWN ↓', 'SLOW UP ↑'], 1.15, 0.15, (p, o) => hands(STAND({ lean: 0.35 }), o, p, [14, 96, 38], [14, 8, 18], [.3, .2, -1])),
  onepulldown: mv(['PULL ↓', 'SLOW UP ↑'], 0.4, 0.15, (p, o) => hands(STAND({ lean: 0.05 }), { ...o, one: true }, p, [22, 108, 14], [23, 40, 2], [.6, -.6, -.3])),
});


// ---- legs moves ----
const sideHands = (j, o, w0 = 21) => { j.hands = SIDES.map(s => at(j, s, [w0, 0, 7])); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1])); return j; };
const crossArms = j => { j.palms = SIDES.map(s => ({ d: dirAt(j, s, [-.85, .5, -.05]), n: tdir(j, [0, 0, -1]) })); return j; }; // hands flat on the chest
const holdHands = (j, local, pole = [.2, -.5, -1]) => { j.hands = SIDES.map(s => at(j, s, local)); j.elbows = SIDES.map(s => dirAt(j, s, pole)); return j; };
Object.assign(MOVES, {
  legpress: mv(['PUSH ↗', 'SLOW BACK'], 1.3, 0.2, (p, o) => {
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
    if (o.hold === 'goblet') return holdHands(j, [4, 38, 24], [.4, -1, .3]);
    if (o.hold === 'hang') { j.hands = SIDES.map(s => add(tw(j, [s * 4, 51, 0]), [0, -51, 19 - 8 * (1 - p)])); j.elbows = SIDES.map(s => [s, 0, -.6]); return j; }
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
  abduct: mv(['KNEES OUT ↔', 'SLOW BACK'], 0.15, 0.5, (p, o) => {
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
  crunchMachine: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => holdHands(SEATED(-0.1 + 0.7 * p), [14, 60, 10], [.3, -1, .4])),
  situp: mv(['SIT UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const j = { pel: [0, 60, 0], lean: -1.45 + 1.25 * p, feet: [[-10, 78, 42], [10, 78, 42]], knees: [[-.1, 1, .2], [.1, 1, .2]], toes: [[0, 6, 11], [0, 6, 11]] };
    return crossArms(holdHands(j, [-3, 42, 19], [.5, -.8, -.2]));
  }),
  legraise: mv(['LEGS UP ↑', 'SLOW DOWN ↓'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 112, 0], lean: -0.06, feet: SIDES.map(s => mix([s * 10, 32, 6], [s * 10, 104, 80], p)), knees: SIDES.map(s => [s * .1, 0, 1]) };
    return holdHands(j, [22, 40, 26], [.2, -1, -.7]);
  }),
  sidebend: mv(['BEND OVER', 'SIT TALL'], 0.15, 0.1, (p, o) => {
    const j = STAND({}); j.side = -0.32 * p + 0.04;
    j.hands = [at(j, -1, [16, 4, 10]), add(tw(j, [20, 51, 0]), [0, -54, 4])]; j.elbows = [dirAt(j, -1, [1, 0, -1]), [.2, 0, -1]];
    return j;
  }),
  twist: mv(['TWIST ↔', 'TWIST ↔'], 0.4, 0.4, (p, o) => {
    const j = { pel: [0, 16, 0], lean: -0.55, twist: -0.6 + 1.2 * p, feet: [[-10, 26, 44], [10, 26, 44]], knees: [[-.2, 1, .2], [.2, 1, .2]] };
    return holdHands(j, [4, 36, 30], [.6, -.6, .2]);
  }),
  cableCrunch: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => {
    const j = { pel: [0, 52, 0], lean: 0.2 + 1.0 * p, feet: [[-10, 6, -36], [10, 6, -36]], knees: [[-.1, -1, .3], [.1, -1, .3]], toes: [[0, -2, -11], [0, -2, -11]] };
    return holdHands(j, [9, 68, 10], [.4, 0, 1]);
  }),
  chop: mv(['CHOP ↘', 'SLOW BACK ↖'], 0.25, 0.15, (p, o) => {
    const j = STAND({ lean: 0.06 }); j.twist = -0.7 + 1.4 * p; j.feet = [[-20, 6, 2], [20, 6, 2]];
    const h = mix([-13, 80, 28], [10, 16, 27], p);
    j.hands = [tw(j, [h[0] - 3, h[1], h[2]]), tw(j, [h[0] + 3, h[1], h[2]])];
    j.elbows = SIDES.map(s => [s * .3, -.5, -1]);
    return j;
  }),
  pallof: mv(['PRESS OUT →', 'SLOW IN'], 0.2, 0.2, (p, o) => {
    const j = STAND({}); j.feet = [[-20, 6, 2], [20, 6, 2]];
    return hands(j, o, p, [3, 44, 16], [3, 46, 56], [.6, -1, 0]);
  }),
  torso: mv(['TURN ↔', 'SLOW BACK'], 0.3, 0.5, (p, o) => { const j = SEATED(-0.05); j.twist = -0.55 + 1.1 * p; return holdHands(j, [14, 46, 20], [.6, -.6, -.4]); }),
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
// Machines are charcoal square tubes and thick black cushions, like the gym photos in photos/.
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
// a cable column: frame, weight stack that rises with p, pulley at `from`, cable to each hand in `to`
// weight-stack tower: two square uprights, top beam, floor foot, chrome guide rods, a stack of plates; the top `lift` plates rise with p
function tower(P, x, z, h, n, lift, rise, y0 = 0) {
  for (const s of [-1, 1]) box(P, [x + s * 11, y0, z], [x + s * 11, y0 + h, z], 3, 3.5, 'steel');
  box(P, [x - 14, y0 + h, z], [x + 14, y0 + h, z], 4.5, 4, 'steel', [0, 0, 1]); box(P, [x - 15, y0 + 2, z], [x + 15, y0 + 2, z], 12, 2, 'steel', [0, 0, 1]);
  box(P, [x, y0 + h - 36, z + 2], [x, y0 + h - 9, z + 2], 8, 1.5, 'plate'); // sign plate
  for (const s of [-1, 1]) P([x + s * 4, y0 + 4, z], [x + s * 4, y0 + h - 4, z], .7, .7, 'bar');
  for (let i = 0; i < n; i++) { const y = y0 + 6 + i * 4.4 + (i >= n - lift ? rise : 0); box(P, [x, y, z], [x, y + 3.8, z], 8, 5.5, 'plate'); }
}
function column(P, base, from, to, p, stackOut = 1) {
  const [x, , z] = base;
  tower(P, x, z, 212, 12, 6, 26 * p * stackOut);
  S2(P, from, 3.6, 'steel');
  for (const h of to) P(from, h, .9, .9, 'cable');
}
// what the hands hold at the end of a cable: a stirrup handle (axis: o.grip, torso-local) or the two ends of a rope
function stirrup(P, j, B, i, from, o) {
  const h = B.hd[i], a = perp(tdir(j, o.grip || [0, 1, 0]), sub(h, B.el[i]), [1, 0, 0]), k = add(h, mul(nrm(sub(from, h)), 10));
  for (const s of [-1, 1]) P(k, add(h, mul(a, s * 6)), .7, .7, 'cable');
  P(add(h, mul(a, -6)), add(h, mul(a, 6)), 1.6, 1.6, 'grip'); return k;
}
function ropeEnds(P, B, from) {
  const m = mid(B.hd[0], B.hd[1]), k = add(m, mul(nrm(sub(from, m)), 16));
  for (const h of B.hd) { const d = nrm(sub(h, k)); P(k, h, 1.3, 1.3, 'grip'); P(sub(h, mul(d, 4)), add(h, mul(d, 6)), 1.5, 2.6, 'grip'); }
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
  if (!flat) { const sy = j.pel[1] - 15; pads(P, [0, sy, j.pel[2] - 12], [0, sy, j.pel[2] + 22]); post(P, [0, sy - 5, j.pel[2] + 5]); }
  post(P, sub(a, [0, 6, 0])); post(P, sub(b, [0, 6, 0]));
  if (o.hook) for (const s of [-1, 1]) P([s * 2, 46, 48], [s * 14, 46, 48], 5, 5, 'pad');
}
const tube = (P, a, b, w = 2.8) => box(P, a, b, w, w, 'steel');
// chrome peg sticking out sideways, with n weight plates on it
function horn(P, c, s, n = 0, r = 14) {
  P(c, add(c, [s * 17, 0, 0]), 1.6, 1.6, 'bar');
  for (let i = 0; i < n; i++) P(add(c, [s * (4 + i * 5), 0, 0]), add(c, [s * (7.5 + i * 5), 0, 0]), r, r, 'plate');
}
// handles on levers: pivot (torso-local, or o.pw in the room) -> each hand; the pivots hang on the stack tower
function levers(P, j, B, pivot, stackAt = [44, 0, -40], p = 0, o = {}) {
  const [x, , z] = stackAt, h = o.h || 165;
  if (B.hd.length) {
    const pv = SIDES.map(s => (o.pw ? [s * o.pw[0], o.pw[1], o.pw[2]] : at(j, s, pivot))), dz = pv[1][2] > j.pel[2] + 10 ? 14 : -20;
    SIDES.forEach((s, i) => { tube(P, pv[i], B.hd[i], 2.4); P(add(B.hd[i], [-5 * s, 0, 0]), add(B.hd[i], [5 * s, 0, 0]), 2.2, 2.2, 'grip'); P(add(pv[i], [-4, 0, 0]), add(pv[i], [4, 0, 0]), 4.5, 4.5, 'plate'); if (pv[i][1] > 30) tube(P, pv[i], add(pv[i], [0, 0, dz])); });
    const k = add(pv[1], [0, 0, pv[1][1] > 30 ? dz : 0]); tube(P, [-k[0], k[1], k[2]], k); if (k[1] > 30) tube(P, k, [x, k[1], z]);
  }
  tower(P, x, z, h, 10, 5, 30 * p);
  tube(P, [0, 3, z], [x - 14, 3, z]); tube(P, [0, 3, z], [0, 3, j.pel[2] + 12 * (z > 0 ? -1 : 1)]); // floor rails to the seat
}
// plate-loaded machine: a leaning square-tube frame at z0..z1, levers with plates from pivot pv to the hands, storage pegs
function plateFrame(P, B, { z0, z1, top, pv, horns = [42, 84] }) {
  for (const s of [-1, 1]) {
    const t0 = [s * 40, top, mix([z0], [z1], .25)[0]], t1 = [s * 40, top, mix([z0], [z1], .6)[0]];
    tube(P, [s * 50, 0, z0], t0); tube(P, [s * 50, 0, z1], t1); tube(P, t0, t1); tube(P, [s * 50, 3, z0], [s * 50, 3, z1]);
    for (const y of horns) horn(P, mix([s * 50, 0, z0], t0, y / top), s);
  }
  const zt = mix([z0], [z1], .25)[0]; tube(P, [-40, top, zt], [40, top, zt]); tube(P, [-50, 3, z0], [50, 3, z0]); tube(P, [0, 3, z0], [0, 3, 8]);
  SIDES.forEach((s, i) => { const a = [s * pv[0], pv[1], pv[2]], h = B.hd[i];
    P(add(a, [-5, 0, 0]), add(a, [5, 0, 0]), 4.5, 4.5, 'plate'); tube(P, a, [s * pv[0], top, zt]); tube(P, a, h, 2.4);
    P(add(h, [-5 * s, 0, 0]), add(h, [5 * s, 0, 0]), 2.2, 2.2, 'grip'); horn(P, mix(a, h, .3), s, 2, 13); });
}
// fly arms from a tower: out along the top, then straight down to an upright handle
function flyTop(P, B, z, p) {
  SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 12, 172, z * .7], e = [h[0] + s * 5, 168, h[2]];
    tube(P, a, e, 2.4); tube(P, e, add(h, [s * 5, 12, 0]), 2.2); tube(P, add(h, [s * 5, 12, 0]), add(h, [0, 8, 0]), 1.8); P(add(h, [0, -8, 0]), add(h, [0, 8, 0]), 2.2, 2.2, 'grip'); });
  tube(P, [-12, 174, z * .7], [12, 174, z * .7], 3.5); tube(P, [0, 174, z * .7], [0, 174, z], 3.5);
  tower(P, 0, z, 186, 10, 5, 30 * p); tube(P, [0, 3, z], [0, 3, 10]);
}
// four-post cage open at the front: posts at z and z-44, storage pegs with plates behind
function cage(P, z, x = 50, h = 215) {
  for (const s of [-1, 1]) {
    for (const k of [z, z - 44]) box(P, [s * x, 0, k], [s * x, h, k], 3.2, 3.2, 'steel');
    tube(P, [s * x, h, z], [s * x, h, z - 44]); tube(P, [s * x, 3, z], [s * x, 3, z - 44]); horn(P, [s * x, 50, z - 44], s, 2, 17); horn(P, [s * x, 95, z - 44], s, 2, 12);
  }
  for (const y of [h, 3]) tube(P, [-x, y, z - 44], [x, y, z - 44]); tube(P, [-x, h, z], [x, h, z]);
}
const mid = (a, b) => mix(a, b, .5);
const GEAR = {
  bench: (P, j, B, p, o) => benchUnder(P, j, { ...o, prone: o.prone || o.pos === 'prone' }),
  barbell: (P, j, B) => barbell(P, mid(B.hd[0], B.hd[1])),
  rack: (P, j, B, p, o) => { const z = o.rackZ == null ? -16 : o.rackZ; cage(P, z); for (const s of [-1, 1]) P([s * 50, (o.hookY || 112), z], [s * 50, (o.hookY || 112), z + 9], 1.8, 1.8, 'steel'); },
  smith: (P, j, B) => { const c = mid(B.hd[0], B.hd[1]); barbell(P, c, 76); cage(P, c[2] - 5, 54); for (const s of [-1, 1]) P([s * 54, 8, c[2]], [s * 54, 210, c[2]], 1.4, 1.4, 'bar'); }, // the bar rides chrome guide rods
  dumbbells: (P, j, B, p, o) => SIDES.forEach((s, i) => { if (!(o.one && s < 0)) dumbbell(P, B.hd[i], o.dbAxis === 'f' ? tdir(j, [0, 0, 1]) : o.dbAxis === 'y' ? tdir(j, [0, 1, 0]) : tdir(j, [1, 0, 0])); }),
  dumbbellOne: (P, j, B, p, o) => { const c = o.both ? mid(B.hd[0], B.hd[1]) : B.hd[1]; dumbbell(P, add(c, [0, 4, 0]), [0, 1, 0], 8); },
  // two pulley columns either side (fly, raise, pushdown pairs) or one in front / behind
  cables: (P, j, B, p, o) => { const z = o.cz || -12, cx = o.cx || 78; for (const [s, i] of [[-1, 0], [1, 1]]) { const from = [s * (cx - 6), o.cy || 160, z + 6]; column(P, [s * cx, 0, z], from, [stirrup(P, j, B, i, from, o)], p, 0.5); } tube(P, [-cx, 212, z], [cx, 212, z], 3.5); },
  cableOne: (P, j, B, p, o) => {
    const z = o.cz == null ? 52 : o.cz, x = o.cx || 0, y = o.cy || 205, from = [x, y, z - Math.sign(z || 1) * 6];
    column(P, [x, 0, z], from, [o.one ? stirrup(P, j, B, 1, from, o) : o.bar ? mid(B.hd[0], B.hd[1]) : ropeEnds(P, B, from)], p);
    if (o.clasp) { const m = mid(B.hd[0], B.hd[1]), a = perp(tdir(j, o.clasp), sub(m, mid(B.el[0], B.el[1])), [0, 1, 0]); P(sub(m, mul(a, 8)), add(m, mul(a, 8)), 1.6, 1.6, 'grip'); } // both hands around one handle
    else if (o.bar) { const e = mul(nrm(sub(B.hd[1], B.hd[0])), 6); P(sub(B.hd[0], e), add(B.hd[1], e), 1.5, 1.5, 'bar'); }
  },
  machine: (P, j, B, p, o) => { benchUnder(P, j); levers(P, j, B, o.pivot || [36, 70, -6], o.stack || [52, 0, -44], p, o); },
  plateLoaded: (P, j, B, p, o) => { benchUnder(P, j); plateFrame(P, B, o.frame); },
  elbowPads: (P, j, B, p, o) => { benchUnder(P, j); SIDES.forEach((s, i) => { const pv = at(j, s, [20, 52, -8]); P(pv, B.el[i], 2.6, 2.6, 'steel'); const u = nrm(sub(B.el[i], B.sh[i])), n = [-u[1] * s, u[0] * s, 0], c = add(add(B.el[i], mul(u, -5)), mul(n, 8)); P(add(c, [0, 0, -7]), add(c, [0, 0, 9]), 5, 5, 'pad'); }); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -46], p); },
  flyArms: (P, j, B, p) => { benchUnder(P, j); flyTop(P, B, -42, p); },
  // assist dip / chin: front posts with chin grips on top and dip grips half way, a knee cushion on the stack's lever
  dipFrame: (P, j, B, p) => {
    for (const s of [-1, 1]) {
      tube(P, [s * 33, 0, 44], [s * 33, 218, 44], 3.2); tube(P, [s * 33, 3, 44], [s * 33, 3, -46]);
      tube(P, [s * 33, 120, 44], [s * 29, 120, 12], 2.6); P([s * 25, 124, 16], [s * 25, 124, -8], 2.3, 2.3, 'grip'); tube(P, [s * 29, 120, 12], [s * 25, 121, 12], 2.2);
      tube(P, [s * 33, 216, 44], [s * 33, 216, 4], 2.6); P([s * 33, 214, 4], [s * 12, 214, 4], 2, 2, 'grip');
      box(P, [s * 22, 24, 26], [s * 22, 24, 38], 9, 1.5, 'plate', [1, 0, 0]); // step
    }
    tube(P, [-33, 218, 44], [33, 218, 44]); tube(P, [-33, 3, 44], [33, 3, 44]); tube(P, [-33, 24, 40], [33, 24, 40], 2.2);
    const kn = mid(B.kn[0], B.kn[1]); pads(P, add(kn, [0, -10, -20]), add(kn, [0, -10, 6]), 5.5, [-11, 0, 11]); tube(P, add(kn, [0, -15, 4]), [0, 60, 44], 2.6);
    tower(P, 56, 46, 205, 10, 5, 30 * (1 - p)); tube(P, [33, 60, 44], [-33, 60, 44], 2.6);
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
  seatRow: (P, j, B, p, o) => {
    pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    for (const s of [-1, 1]) P([s * 14, 18, 66], [s * 14, 40, 64], 4, 4, 'pad');
    P([-20, 4, 66], [20, 4, 66], 2.4, 2.4, 'steel');
  },
  chestPad: (P, j, B) => { pads(P, tw(j, [0, 22, 24]), tw(j, [0, 48, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 34, 29]), [0, 3, 44], 2.8); pads(P, [0, 40, -14], [0, 40, 20]); tube(P, [0, 35, 4], [0, 3, 30], 3); },
  rowLevers: (P, j, B, p, o) => levers(P, j, B, o.pivot, [52, 0, 72], p, o),
  // iso-lateral row: levers rise from the floor frame, a plate peg low on each; wide base, no stack
  isoRow: (P, j, B) => {
    for (const s of [-1, 1]) { tube(P, [s * 44, 3, -18], [s * 44, 3, 88]); }
    tube(P, [-44, 3, 88], [44, 3, 88]); tube(P, [-44, 3, -18], [44, 3, -18]); tube(P, [0, 3, -18], [0, 3, 88]);
    SIDES.forEach((s, i) => { const h = B.hd[i], a = [s * 30, 16, 66], k = add(mix(a, h, .8), [s * 6, 8, 8]); tube(P, [s * 30, 3, 66], a, 4); P(add(a, [-5, 0, 0]), add(a, [5, 0, 0]), 5, 5, 'plate');
      tube(P, a, k, 2.8); tube(P, k, h, 2); P(add(h, [-5 * s, 0, 0]), add(h, [5 * s, 0, 0]), 2.2, 2.2, 'grip'); horn(P, mix(a, k, .28), s, 2, 14); });
  },
  plateRow: (P, j, B, p, o) => plateFrame(P, B, o.frame),
  rearFly: (P, j, B, p) => {
    pads(P, tw(j, [0, 22, 24]), tw(j, [0, 50, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); tube(P, tw(j, [0, 36, 29]), [0, tw(j, [0, 36, 29])[1], 84], 2.8); pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    flyTop(P, B, 84, p);
  },
  preacherPad: (P, j, B, p, o) => {
    pads(P, at(j, 1, [0, 34, 30]), at(j, 1, [0, 16, 50]), 5.5, [-18, -6, 6, 18], tdir(j, [1, 0, 0])); post(P, at(j, 1, [0, 20, 44]), 2.6);
    pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    if (o.machine) levers(P, j, B, [16, 22, 40], [46, 0, 70], p); else { P(add(B.hd[0], [-22, 0, 0]), add(B.hd[1], [22, 0, 0]), 1.6, 1.6, 'bar'); SIDES.forEach((s, i) => P(add(B.hd[i], [s * 12, 0, 0]), add(B.hd[i], [s * 17, 0, 0]), 9, 9, 'plate')); }
  },
  // T-bar: a long floor frame, foot plates, the lever from its far end, plates on the near end
  tbar: (P, j, B) => {
    const c = mid(B.hd[0], B.hd[1]), an = mid(B.an[0], B.an[1]), e = add(c, [0, -5, 0]), far = [0, 12, -96];
    for (const s of [-1, 1]) { tube(P, [s * 9, 3, -98], [s * 9, 3, 62]); box(P, [s * 19, 1, an[2] - 10], [s * 19, 1, an[2] + 20], 9, 1.2, 'plate', [1, 0, 0]); }
    tube(P, [-34, 3, 62], [34, 3, 62]); tube(P, [-34, 3, -98], [34, 3, -98]); tube(P, [0, 3, -96], far, 4);
    tube(P, far, e, 3); P(e, add(e, mul(nrm(sub(e, far)), 30)), 2, 2, 'bar'); const n = nrm(sub(e, far)); for (const k of [9, 14, 19]) P(add(e, mul(n, k)), add(e, mul(n, k + 3.5)), 17, 17, 'plate');
    tube(P, e, c, 2); P(add(B.hd[0], [-6, 0, 0]), add(B.hd[1], [6, 0, 0]), 1.8, 1.8, 'grip');
  },
  platform: (P) => { pads(P, [-60, 1, -30], [60, 1, -30], 1.2, [0, 20, 40, 60], [0, 0, 1]); },
  backBench: (P, j, B) => {
    const h = [0, 58, 4]; pads(P, [0, 52, -3], [0, 64, 9], 6, [-10, 0, 10]); // thigh cushion, fixed, along the legs
    tube(P, [0, 50, 7], [0, 12, -48]); post(P, [0, 50, 8], 3); tube(P, [-22, 3, -60], [22, 3, -60]); tube(P, [0, 3, -60], [0, 3, 22]); tube(P, [-22, 3, 22], [22, 3, 22]);
    box(P, [0, 20, -65], [0, 5, -48], 18, 1.6, 'plate', [1, 0, 0]); tube(P, [0, 10, -56], [0, 3, -60]); // foot plate
    P([-18, 33, -57], [18, 33, -57], 4.5, 4.5, 'pad'); tube(P, [0, 12, -48], [0, 33, -57], 2); // roller behind the ankles
  },
});


const handles = (P, B) => B.hd.forEach(h => P(add(h, [0, 0, -5]), add(h, [0, 0, 5]), 2.4, 2.4, 'grip'));
// the swinging arm from beside the knee to the ankle roller
const kneeArm = (P, B, dy = 0, dz = 0) => SIDES.forEach((s, i) => { const k = [s * 24, B.kn[i][1], B.kn[i][2]], a = [s * 24, B.an[i][1] + dy, B.an[i][2] + dz]; tube(P, k, a, 2.4); P(add(k, [-4, 0, 0]), add(k, [4, 0, 0]), 6, 6, 'plate'); });
const ankleRoller = (P, B, dy = 0, dz = 0) => { const c = mid(B.an[0], B.an[1]); P(add(c, [-21, dy, dz]), add(c, [21, dy, dz]), 5.5, 5.5, 'pad'); return c; };
Object.assign(GEAR, {
  // arc leg press: the foot plate stands on the frame, stack tower beside it. linear: a plate-loaded sled on two chrome rails
  sled: (P, j, B, p, o) => {
    benchUnder(P, j); handles(P, B);
    const c = mid(B.an[0], B.an[1]), f = add(c, [0, 5, 7]);
    box(P, add(f, [0, -18, 5.4]), add(f, [0, 20, -6]), 27, 2, 'plate', [1, 0, 0]);
    if (o.stack) { tube(P, [0, 4, 70], add(f, [0, -6, 6]), 4); for (const s of [-1, 1]) tube(P, [s * 26, 3, -40], [s * 26, 3, 92]); tube(P, [-26, 3, 92], [26, 3, 92]); tube(P, [-26, 3, -40], [26, 3, -40]); tower(P, 48, 66, 165, 10, 5, 30 * p); return; }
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
    handles(P, B);
    if (o.hack) { // hack squat: sled on two chrome rails along the back, tilted foot plate
      const u = tdir(j, [0, 1, 0]), m = tw(j, [0, 0, -24]), t0 = (8 - m[1]) / u[1], on = (s, t) => add([s * 17, m[1], m[2]], mul(u, t)), t1 = t0 + 190, foot = mid(B.an[0], B.an[1]);
      for (const s of [-1, 1]) { const hi = on(s, t1), lo = on(s, t0); tube(P, lo, hi, 3); P(add(lo, [0, 5, 3]), add(hi, [0, 5, 3]), 1.5, 1.5, 'bar'); tube(P, hi, [s * 34, 0, hi[2] - 16], 3); tube(P, [s * 34, 3, hi[2] - 16], [s * 26, 3, 84]); horn(P, mix([s * 34, 0, hi[2] - 16], hi, .35), s); horn(P, at(j, s, [17, 50, -22]), s, 3, 17); tube(P, [s * 22, 0, 74], [s * 22, 26, 60], 2.8); }
      box(P, add(foot, tdir(j, [0, -7, -14])), add(foot, tdir(j, [0, -7, 24])), 27, 2, 'plate', [1, 0, 0]); tube(P, [-34, 3, on(1, t1)[2] - 16], [34, 3, on(1, t1)[2] - 16]);
      return;
    }
    box(P, [0, 1, -12], [0, 1, 30], 27, 1.6, 'plate', [1, 0, 0]); // foot plate
    for (const s of [-1, 1]) tube(P, [s * 22, 3, -92], [s * 22, 3, 34]); tube(P, [-36, 3, -92], [36, 3, -92]);
    if (o.swing) { // pendulum: peaked side frames, the pad swings from the top, plates behind
      for (const s of [-1, 1]) { const q = [[s * 46, 0, -84], [s * 46, 150, -84], [s * 46, 222, -44], [s * 46, 160, 66], [s * 46, 0, 70]]; for (let i = 0; i < 4; i++) tube(P, q[i], q[i + 1], 3); tube(P, [s * 46, 3, -84], [s * 46, 3, 70]);
        tube(P, [s * 12, 216, -48], tw(j, [s * 12, 60, -18]), 2.6); horn(P, [s * 46, 130, -84], s, 2, 17); horn(P, [s * 46, 40, -84], s, 2, 17); }
      tube(P, [-46, 218, -46], [46, 218, -46], 3.4); tube(P, [-46, 3, -84], [46, 3, -84]);
    } else for (const s of [-1, 1]) { // V squat: two arms from a low pivot behind, pegs with plates
      const pv = [s * 20, 48, -86], up = tw(j, [s * 12, 58, -19]), lo = tw(j, [s * 12, 12, -19]); tube(P, [s * 20, 0, -92], pv, 3); tube(P, pv, up, 2.8); tube(P, pv, lo, 2.4); tube(P, up, lo, 2.4); horn(P, mix(pv, up, .3), s, 3, 17); P(add(pv, [-5, 0, 0]), add(pv, [5, 0, 0]), 5, 5, 'plate');
    }
  },
  seatPads: (P, j, B, p, o) => {
    benchUnder(P, j); handles(P, B); const dy = o.curl ? -8 : 6, dz = o.curl ? -4 : 6; ankleRoller(P, B, dy, dz); kneeArm(P, B, dy, dz);
    if (o.curl) { const k = mid(B.kn[0], B.kn[1]); P(add(k, [-20, 11, -8]), add(k, [20, 11, -8]), 5, 5, 'pad'); }
    for (const s of [-1, 1]) { const k = B.kn[1]; tube(P, [s * 24, k[1], k[2]], [s * 24, 36, 6], 2.8); tube(P, [s * 24, 36, 6], [s * 24, 0, 6], 2.8); tube(P, [s * 24, 3, -44], [s * 24, 3, 30]); }
    tube(P, [-24, 36, 6], [24, 36, 6], 2.6); levers(P, j, { hd: [] }, [0, 0, 0], [54, 0, -14], p);
  },
  lyingBench: (P, j, B, p) => { benchUnder(P, j, { prone: true }); handles(P, B); ankleRoller(P, B, 8, 0); kneeArm(P, B, 8, 0); for (const s of [-1, 1]) { const k = B.kn[1]; tube(P, [s * 24, k[1], k[2]], [s * 24, 0, k[2]], 2.8); tube(P, [s * 24, 3, k[2]], [s * 24, 3, 40]); } levers(P, j, { hd: [] }, [0, 0, 0], [54, 0, 6], p); },
  calfBlock: (P, j, B, p, o) => {
    box(P, [0, 4, 5], [0, 4, 24], 24, 3.5, 'plate', [1, 0, 0]);
    if (!o.machine) return;
    const y = at(j, 1, [0, 62, 0])[1]; // standing calf: shoulder cushions on two arms from the post, stack behind
    for (const s of [-1, 1]) { pads(P, at(j, s, [13, 63, -10]), at(j, s, [13, 63, 8]), 5, [-2, 2]); tube(P, at(j, s, [13, 66, -8]), [s * 10, y - 10, -44], 2.8); tube(P, [s * 10, 0, -44], [s * 10, 182, -44], 3); tube(P, [s * 24, 3, 24], [s * 10, 3, -44]); }
    handles(P, B); tube(P, [-10, 182, -44], [10, 182, -44]); levers(P, j, { hd: [] }, [0, 0, 0], [40, 0, -60], p);
  },
  frontPulldown: (P, j, B) => {
    pads(P, [0, 47, -12], [0, 47, 18], 5.5, [-8, 0, 8]); post(P, [0, 42, 2], 3);                  // seat
    SIDES.forEach((s, i) => { const k = B.kn[i]; P(add(k, [-7 * s, 9, -4]), add(k, [7 * s, 9, -4]), 4.5, 4.5, 'pad'); }); // thigh pads
    SIDES.forEach((s, i) => {
      const pv = at(j, s, [28, FP.y, FP.z]), hd = B.hd[i];
      P(pv, hd, 2.6, 2.6, 'steel'); P(add(hd, [0, -4, 0]), add(hd, [0, 4, 0]), 2.4, 2.4, 'grip');  // lever arm, upright handle
      S2(P, pv, 4, 'steel'); P(pv, [s * 27, 150, -30], 2.6, 2.6, 'steel');                           // pivot hub to the frame
      const horn = add(pv, mul(nrm(sub(pv, hd)), 22)); P(pv, horn, 2.2, 2.2, 'steel'); P(add(horn, [-3 * s, 0, 0]), add(horn, [3 * s, 0, 0]), 9, 9, 'plate'); // weight horn behind
    });
    P([-27, 150, -30], [27, 150, -30], 2.8, 2.8, 'steel'); post(P, [-27, 150, -30], 2.8); post(P, [27, 150, -30], 2.8);
  },
  kneePads: (P, j, B, p, o) => {
    benchUnder(P, j); handles(P, B);
    SIDES.forEach((s, i) => { const k = add(B.kn[i], [s * (o.inward ? -9 : 9), 0, -2]); box(P, add(k, [0, -8, -2]), add(k, [0, 6, -2]), 2.8, 9, 'pad', [1, 0, 0]); tube(P, [s * 7, 32, 12], add(k, [s * (o.inward ? -2 : 2), -9, -2]), 2.4); tube(P, [s * 7, 26, 12], add(B.an[i], [0, -4, -6]), 2); box(P, add(B.an[i], [0, -6, -6]), add(B.an[i], [0, -6, 12]), 6, 1.2, 'plate', [1, 0, 0]); });
    levers(P, j, { hd: [] }, [0, 0, 0], [56, 0, -30], p);
  },
  ankleCable: (P, j, B, p, o) => { const z = o.cz, x = o.cx || 0; column(P, [x, 0, z], [x, 16, z - Math.sign(z) * 6], [B.an[1]], p); handles(P, { hd: B.hd.slice(0, 1) }); },
  hipBench: (P, j, B, p, o) => {
    pads(P, [-24, 42, -52], [24, 42, -52], 5.5, [0, 7], [0, 0, 1]); post(P, [-18, 36, -48]); post(P, [18, 36, -48]);
    const c = mid(B.hd[0], B.hd[1]);
    if (o.machine) { // Booty Builder: hip cushion on two arms, tilted foot plates in front of the stack
      P(add(c, [-24, 2, 0]), add(c, [24, 2, 0]), 6, 6, 'pad');
      for (const s of [-1, 1]) { tube(P, add(c, [s * 27, 2, 0]), [s * 27, 12, -46], 2.6); tube(P, [s * 27, 3, -66], [s * 27, 3, 74]); box(P, [s * 16, 1, 26], [s * 16, 9, 54], 11, 1.6, 'plate', [1, 0, 0]); }
      tube(P, [-27, 3, 74], [27, 3, 74]); tower(P, 0, 80, 175, 10, 5, 30 * p); }
    else if (o.db) dumbbell(P, add(c, tdir(j, [0, 0, 7])), [1, 0, 0], 8); else barbell(P, add(c, [0, 4, 0]));
  },
  stepBox: (P) => { pads(P, [6, 42, 14], [6, 42, 40], 5, [0, 10, 20]); for (const z of [16, 38]) { post(P, [2, 38, z]); post(P, [26, 38, z]); } },
  backBenchLow: (P) => { pads(P, [-20, 40, -54], [6, 40, -54], 5, [0, 8, 16], [0, 0, 1]); post(P, [-8, 36, -46]); },
});


Object.assign(GEAR, {
  crunchMachine: (P, j, B, p) => { benchUnder(P, { ...j, lean: -0.1 }); handles(P, B); levers(P, j, B, [18, 76, -12], [50, 0, -46], p); },
  declineBench: (P, j, B) => {
    pads(P, [0, 64, -10], [0, 34, -70], 5.5, [-8, 0, 8]); pads(P, [0, 54, 2], [0, 62, 24], 5.5, [-8, 0, 8]);
    for (const s of [-1, 1]) P([s * 2, 70, 46], [s * 14, 70, 46], 4.5, 4.5, 'pad');
    post(P, [0, 40, -60]); post(P, [0, 58, 20]); post(P, [0, 66, 46]);
  },
  captainsChair: (P, j, B) => {
    pads(P, [0, 104, -16], [0, 170, -16], 5.5, [-8, 0, 8]);
    for (const s of [-1, 1]) { P(at(j, s, [22, 46, -6]), at(j, s, [22, 46, 24]), 5, 5, 'pad'); P([s * 26, 0, -20], [s * 26, 180, -20], 2.6, 2.6, 'steel'); P([s * 26, 160, -20], at(j, s, [24, 46, 22]), 2.4, 2.4, 'steel'); }
    P([-26, 180, -20], [26, 180, -20], 2.8, 2.8, 'steel'); handles(P, B);
  },
  wall: P => box(P, [0, 0, 64], [0, 176, 64], 44, 2, 'steel', [1, 0, 0]),
  sideWall: P => box(P, [52, 0, -34], [52, 176, -34], 40, 2, 'steel', [0, 0, 1]),
  door: P => { for (const s of [-1, 1]) box(P, [s * 43, 0, 8], [s * 43, 190, 8], 4, 6, 'steel'); box(P, [-47, 193, 8], [47, 193, 8], 4, 6, 'steel'); },
  mat: P => box(P, [0, 1, -100], [0, 1, 100], 34, 1.2, 'mat', [1, 0, 0]),
  // stretching pole: along the spine, or across the upper back (fixed on the floor)
  pole: (P, j, B, p, o) => (o.across ? P([-45, 8.5, -42], [45, 8.5, -42], 7.5, 7.5, 'foam') : P(tw(j, [0, -20, -13]), tw(j, [0, 74, -13]), 7.5, 7.5, 'foam')),
  floorMat: (P) => pads(P, [-30, 1, -40], [30, 1, -40], 1.2, [0, 20, 40, 60, 80], [0, 0, 1]),
  rope: (P, j, B, p, o) => { const from = [0, o.cy, o.cz - 6]; column(P, [0, 0, o.cz], from, [ropeEnds(P, B, from)], p); },
  torsoPads: (P, j, B, p) => { benchUnder(P, j); handles(P, B); pads(P, tw(j, [0, 30, 22]), tw(j, [0, 48, 22]), 5, [-8, 8], tdir(j, [1, 0, 0])); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -46], p); },
  // cardio machines
  treadmill: (P) => {
    pads(P, [-24, 3, -60], [24, 3, -60], 3, [0, 15, 30, 45, 60, 75, 90, 105], [0, 0, 1]);
    for (const s of [-1, 1]) { P([s * 28, 4, 46], [s * 28, 120, 54], 2.6, 2.6, 'steel'); P([s * 28, 110, 54], [s * 28, 110, 20], 2.4, 2.4, 'grip'); }
    P([-28, 124, 56], [28, 124, 56], 5, 5, 'steel');
  },
  upbike: (P, j, B, p) => {
    const c = [0, 34, 16];
    P([0, 4, -30], [0, 4, 46], 3, 3, 'steel'); P([0, 4, -10], [0, 82, -12], 3, 3, 'steel'); P([0, 4, 40], [0, 100, 36], 3, 3, 'steel');
    pads(P, [0, 84, -22], [0, 84, -2], 4.5, [-5, 0, 5]); P([-20, 108, 40], [20, 108, 40], 2.6, 2.6, 'grip');
    P(add(c, [0, 0, 10]), add(c, [0, 0, 10]), 14, 14, 'plate');
    SIDES.forEach((s, i) => { P(c, B.an[i], 1.8, 1.8, 'steel'); });
  },
  recumbent: (P, j, B) => {
    benchUnder(P, j); handles(P, B);
    const c = [0, 46, 70]; P([0, 4, -10], [0, 4, 80], 3, 3, 'steel'); post(P, c, 3); S2(P, add(c, [0, -6, 8]), 12, 'plate');
    SIDES.forEach((s, i) => P(c, B.an[i], 1.8, 1.8, 'steel'));
  },
  ellipticalFrame: (P, j, B) => {
    P([0, 4, -50], [0, 4, 60], 3, 3, 'steel'); S2(P, [0, 30, -46], 14, 'plate'); P([0, 4, 56], [0, 120, 52], 3, 3, 'steel');
    SIDES.forEach((s, i) => { P(add(B.an[i], [0, -4, -8]), add(B.an[i], [0, -4, 10]), 3, 3, 'pad'); P(add(B.an[i], [0, -6, 0]), [s * 8, 30, -46], 1.8, 1.8, 'steel'); tube(P, B.hd[i], [s * 20, 34, 52], 2.2); P(add(B.hd[i], [0, -5, 0]), add(B.hd[i], [0, 7, 0]), 2.2, 2.2, 'grip'); });
    tube(P, [-20, 34, 52], [20, 34, 52]);
  },
  stairs: (P, j, B, p) => {
    for (let i = -2; i < 5; i++) { const n = STEP.at + i - 2 * (p % .5), k = clamp(Math.min(n + 2.1, 1.9 - n) * 3, 0, 1), [y, z] = STEP.pos(n); if (k > .02) box(P, [-20, y - 2, z], [20, y - 2, z], 10 * k, 2 * k, 'pad', [0, 0, 1]); }
    box(P, [0, 0, 58], [0, 92, 58], 24, 5, 'steel', [1, 0, 0]); tube(P, [-26, 3, -42], [26, 3, -42]);
    for (const s of [-1, 1]) { tube(P, [s * 26, 3, -42], [s * 26, 3, 58]); P([s * 26, 0, 40], [s * 26, 130, 40], 2.6, 2.6, 'steel'); P([s * 26, 126, 10], [s * 26, 126, 40], 2.4, 2.4, 'grip'); }
  },
});

// ---- which move + equipment each exercise uses ----
const E = (move, gear, o = {}) => ({ move, gear, o });
const DB_LIE = (o = {}) => ({ pos: 'lie', ...o });
// ---- stretches: held (a slow breathing motion) or swept (p goes 0→1→0 every 4 s) ----
const hmv = (label, yaw, pitch, joints, sweep = false) => ({ hold: true, sweep, labels: [label, label], view: { yaw, pitch }, joints });
const UP = -Math.PI / 2; // lying face up, head toward -z
const KNEES_UP = { feet: [[-17, 6, 38], [17, 6, 38]], knees: [[-.2, 1, .2], [.2, 1, .2]] };
const onPole = () => ({ pel: [0, 21, 0], lean: UP, ...KNEES_UP });
const arms = (j, hs, poles) => { j.hands = hs; j.elbows = poles; return j; };
Object.assign(MOVES, {
  poleChest: hmv('HOLD · BREATHE', 1.3, 0.35, p => { const j = onPole(); return arms(j, SIDES.map(s => [s * 62, 7 + 6 * (1 - p), -44]), SIDES.map(s => [s * .3, 1, 0])); }),
  poleAngels: hmv('SWEEP ARMS ↕', 1.0, 0.9, p => { const j = onPole(); return arms(j, SIDES.map(s => mix([s * 30, 7, -8], [s * 44, 7, -94], p)), SIDES.map(s => [s, .3, 0])); }, true),
  poleRock: hmv('ROCK SIDE TO SIDE', 0.5, 0.6, p => {
    const j = onPole(), r = (p - 0.5) * 2; j.pel = [r * 4, 21, 0];
    j.knees = SIDES.map(s => [s * .2 + r * .8, 1, .2]); j.feet = SIDES.map(s => [s * 17 + r * 6, 6, 38]);
    return arms(j, SIDES.map(s => [s * 34, 6, -30]), SIDES.map(s => [s, .2, 0]));
  }, true),
  poleUpperBack: hmv('ARCH OVER THE POLE', 1.3, 0.25, p => {
    const j = { pel: [0, 15, 0], lean: -1.2 - 0.25 * p, ...KNEES_UP };
    return arms(j, SIDES.map(s => at(j, s, [8, 74, -6])), SIDES.map(s => dirAt(j, s, [1, .3, .2])));
  }, true),
  neckSide: hmv('HOLD · BREATHE', 0.35, 0.1, p => {
    const j = STAND({}); j.side = -0.05; j.head = [0, -0.4 - 0.12 * p]; j.palms = [null, { d: tdir(j, [-.9, -.4, 0]), n: tdir(j, [.4, -.9, 0]) }];
    return arms(j, [add(tw(j, [-20, 51, 0]), [-6, -54, 4]), tw(j, [12, 82 - p, 1])], [[-.3, 0, -1], dirAt(j, 1, [1, .5, .1])]);
  }),
  crossBody: hmv('HOLD · BREATHE', 0.4, 0.1, p => {
    const j = STAND({});
    j.palms = [null, { d: [-.6, .8, 0], n: [0, 0, -1] }];
    return arms(j, [[28 + 2 * p, 133, 18], [6, 128, 25]], [[-1, -.6, .6], [.6, -1, .2]]);
  }),
  overheadTri: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    j.palms = [{ d: [.95, -.2, .1], n: [-.1, -1, 0] }, { d: [-.35, -1, 0], n: [0, 0, 1] }]; j.head = [.2, 0];
    return arms(j, [[8, 166, -10], [6, 146 - 3 * p, -15]], [[-1, .5, -.3], [.35, 1, 0]]);
  }),
  latReach: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 33, -8], lean: 1.32, side: 0.12 + 0.06 * p, feet: [[-10, 5, -22], [10, 5, -22]], knees: [[-.1, -.5, 1], [.1, -.5, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, [[-30, 4, 84], [-8, 4, 88]], [[-.3, 1, 0], [.3, 1, 0]]);
  }),
  spineTwist: hmv('HOLD · BREATHE', 0.9, 0.9, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[-14 - 3 * p, 8, 30], [-6 - 3 * p, 18, 32]], knees: [[-1, -.25, .3], [-1, -.1, .3]] };
    return arms(j, SIDES.map(s => [s * 62, 6, -44]), SIDES.map(s => [s * .3, 1, 0]));
  }),
  hipFlexor: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 46, 4 + 4 * p], lean: -0.06, feet: [[-10, 5, -46], [10, 6, 44]], knees: [[-.1, -1, -.1], [.1, .2, 1]], toes: [[0, -1, -11], [1, -4, 12]] };
    return arms(j, SIDES.map(s => at(j, s, [16, 4, 10])), SIDES.map(s => dirAt(j, s, [1, 0, -.4])));
  }),
  figure4: hmv('HOLD · BREATHE', 1.0, 0.45, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[6, 56, -10 + 4 * p], [14, 44, 22 - 4 * p]], knees: [[-1, .3, 0], [0, 1, -1]] };
    return arms(j, [[4, 46, -16], [14, 46, -18 + 3 * p]], [[-1, -.3, 0], [1, -.3, 0]]);
  }),
  hamstring: hmv('HOLD · BREATHE', 1.3, 0.25, p => {
    const j = { pel: [0, 12, 0], lean: 0.55 + 0.15 * p, feet: [[-10, 6, 83], [10, 6, 83]], knees: [[-.05, 1, 0], [.05, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    return arms(j, SIDES.map(s => [s * 9, 14, 58 + 6 * p]), SIDES.map(s => [s * .5, -.4, 0]));
  }),
  quadStand: hmv('HOLD · BREATHE', -1.25, 0.1, p => {
    const j = STAND({}); j.feet = [[-8, 6, 2], [10, 78 + 3 * p, -24]]; j.knees = [[-.1, 0, 1], [0, -1, .3]]; j.toes = [[-1, -4, 12], [0, 4, -11]];
    return arms(j, [at(j, -1, [18, 8, 12]), [13, 84 + 3 * p, -28]], [dirAt(j, -1, [.3, 0, -1]), [.3, 0, -1]]);
  }),
  calfWall: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 80, 4 * p], lean: 0.2, feet: [[-10, 6, 20], [10, 6, -34]], knees: [[-.1, 0, 1], [.1, 0, 1]] };
    j.palms = SIDES.map(() => ({ d: [0, 1, .1], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 16, 124, 59]), SIDES.map(s => [s, -.5, 0]));
  }),
  catCow: hmv('ROUND ↔ ARCH', 1.3, 0.2, p => {
    const j = { pel: [0, 50, -4], lean: 1.4 + 0.3 * p, head: [-.5 + 1.0 * p, 0], feet: [[-10, 5, -42], [10, 5, -42]], knees: [[-.1, -1, .2], [.1, -1, .2]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 20, 4, 48]), SIDES.map(s => [s * .2, 0, -1]));
  }, true),
  butterfly: hmv('HOLD · BREATHE', 0.25, 0.5, p => {
    const j = { pel: [0, 12, 0], lean: 0.1 + 0.15 * p, feet: [[-5, 6, 30], [5, 6, 30]], knees: [[-1, .4, 0], [1, .4, 0]], toes: [[3, -4, 11], [-3, -4, 11]] };
    return arms(j, SIDES.map(s => [s * 7, 12, 34]), SIDES.map(s => [s, -.3, 0]));
  }),
  // more stretches to choose from
  childPose: hmv('SINK BACK · BREATHE', 1.3, 0.3, p => {
    const j = { pel: [0, 30 - 2 * p, -16], lean: 1.62 + 0.06 * p, feet: [[-10, 5, -26], [10, 5, -26]], knees: [[-.35, -.3, 1], [.35, -.3, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 15, 5, 80 + 4 * p]), SIDES.map(s => [s, .3, 0]));
  }),
  cobra: hmv('PRESS UP · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 17, 0], lean: 1.1 - 0.2 * p, head: [-.75 - .15 * p, 0], feet: [[-10, 5, -86], [10, 5, -86]], knees: [[0, 1, 0], [0, 1, 0]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 18, 4, 38]), SIDES.map(s => [s * .3, 0, -1]));
  }),
  sideBend: hmv('HOLD · BREATHE', 0.15, 0.1, p => {
    const j = STAND({}); j.side = 0.22 + 0.1 * p;
    return arms(j, SIDES.map(s => at(j, s, [3, 100, 2])), SIDES.map(s => dirAt(j, s, [1, .3, 0])));
  }),
  forwardFold: hmv('HANG · BREATHE', 1.35, 0.1, p => {
    const j = STAND({ lean: 1.3 + 0.15 * p });
    return arms(j, SIDES.map(s => [s * 10, 12, 10]), SIDES.map(s => [s, 0, 0]));
  }),
  kneesChest: hmv('HUG · BREATHE', 1.2, 0.35, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[-8, 32, 14 - 3 * p], [8, 32, 14 - 3 * p]], knees: [[-.2, .6, -1], [.2, .6, -1]] };
    return arms(j, SIDES.map(s => [s * 10, 42, -6]), SIDES.map(s => [s, 0, 0]));
  }),
  straddle: hmv('REACH · BREATHE', 0.5, 0.45, p => {
    const j = { pel: [0, 12, 0], lean: 0.4 + 0.2 * p, feet: [[-48, 6, 62], [48, 6, 62]], knees: [[-.3, 1, 0], [.3, 1, 0]], toes: [[0, 12, 2], [0, 12, 2]] };
    return arms(j, SIDES.map(s => [s * 14, 10, 44 + 6 * p]), SIDES.map(s => [s * .5, -.4, 0]));
  }),
  doorway: hmv('LEAN IN · BREATHE', 0.6, 0.1, p => {
    const j = STAND({ lean: .06 }); j.pel = [0, 86, 8 + 5 * p]; j.feet = [[-11, 6, 22], [11, 6, -14]]; j.palms = SIDES.map(() => ({ d: [0, 1, 0], n: [0, 0, 1] }));
    return arms(j, SIDES.map(s => [s * 43, 162, -2]), SIDES.map(s => [s, -.4, -.2]));
  }),
  bicepsWall: hmv('HOLD · BREATHE', 2.3, 0.1, p => {
    const j = STAND({});
    j.twist = -.1 - .1 * p; j.palms = [null, { d: [0, .1, -1], n: [1, 0, 0] }];
    return arms(j, [at(j, -1, [18, 8, 12]), [46, 132, -42]], [dirAt(j, -1, [.3, 0, -1]), [0, -1, 0]]);
  }),
  // glutes: sit tall, one leg long, the other foot crossed over it; hug the knee and turn toward it
  seatTwist: hmv('TURN · BREATHE', 1.2, 0.3, p => {
    const j = { pel: [0, 12, 0], lean: 0.05, twist: 0.55 + 0.15 * p, feet: [[-10, 6, 83], [-22, 6, 36]], knees: [[-.05, 1, 0], [0, 1, .4]], toes: [[0, 12, 2], [0, -4, 12]] };
    return arms(j, [[4, 36, 28], [26, 4, -24]], [[-.4, -.3, 1], [1, 0, -.4]]);
  }),
  // glutes: front shin across the body, back leg long behind; fold forward over the front leg
  pigeon: hmv('SINK · BREATHE', 1.0, 0.3, p => {
    const j = { pel: [0, 16, 0], lean: 0.25 + 0.45 * p, feet: [[-10, 5, -80], [-18, 5, 26]], knees: [[0, -1, 0], [1, 0, .4]], toes: [[0, -1, -11], [-11, -2, 2]] };
    return arms(j, SIDES.map(s => [s * 16, 4, 44 + 10 * p]), SIDES.map(s => [s, 0, -.3]));
  }),
  // glutes: on your back, pull one knee across toward the other shoulder
  kneeShoulder: hmv('PULL ACROSS · BREATHE', 0.35, 0.9, p => {
    const j = { pel: [0, 18, 0], lean: UP, feet: [[-10, 6, 82], [-18 - 3 * p, 20, 10]], knees: [[-.05, 1, 0], [-.1, .65, -.75]], toes: [[0, 12, 2], [-11, -2, 2]] };
    return arms(j, [[-8 - 3 * p, 48, -18], [-2 - 3 * p, 46, -26]], [[-1, .3, 0], [1, .3, 0]]);
  }),
  // glutes: front leg bent 90° in front, back leg bent 90° to the side; lean over the front shin
  ninety: hmv('LEAN · BREATHE', 0.9, 0.5, p => {
    const j = { pel: [0, 14, 0], lean: 0.2 + 0.35 * p, feet: [[-40, 5, -34], [-14, 5, 42]], knees: [[-1, 0, .3], [1, 0, .5]], toes: [[-2, -1, -11], [-11, -2, 2]] };
    return arms(j, SIDES.map(s => [s * 14, 4, 46 + 6 * p]), SIDES.map(s => [s, 0, -.3]));
  }),
  // ankles: kneel and sit back on your heels, tops of the feet flat; lean back a little
  ankleSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 26, -23], lean: 0.05 - 0.1 * p, feet: [[-10, 5, -31], [10, 5, -31]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 12, 27, 2]), SIDES.map(s => [s, 0, -.3]));
  }),
  // feet: kneel with the toes tucked under, sit back on your heels
  plantarSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 33 - 2 * p, -22], lean: 0.05, feet: [[-10, 11, -34], [10, 11, -34]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -9, 7], [0, -9, 7]] };
    return arms(j, SIDES.map(s => [s * 12, 33, 12]), SIDES.map(s => [s, 0, 0]));
  }),
  // hips + hamstrings: from a low lunge, rock back onto the back knee and straighten the front leg; 8 reps
  hipHam: hmv('ROCK BACK ↔ FORWARD', 1.4, 0.2, p => {
    const j = { pel: mix([0, 46, 4], [0, 45, -20], p), lean: 0.55 + 0.35 * p, feet: [[-10, 5, -46], [10, 6, 44]], knees: [[-.1, -1, -.1], mix([.1, .2, 1], [.1, 1, 0], p)], toes: [[0, -1, -11], mix([1, -4, 12], [1, 10, 4], p)] };
    return arms(j, SIDES.map(s => [s * 20, 4, 30 - 12 * p]), SIDES.map(s => [s, 0, 0]));
  }, true),
  // the world's greatest stretch: deep lunge, back-leg hand on the floor, the other arm turns up to the sky; 8 reps
  worldGreatest: hmv('TURN · REACH UP', 0.9, 0.3, p => {
    const j = { pel: [0, 46, -4], lean: 0.95, twist: -0.9 * p, feet: [[-10, 8, -52], [12, 6, 38]], knees: [[-.1, -1, -.2], [.1, .2, 1]], toes: [[0, -6, 9], [0, -4, 12]] };
    return arms(j, [[-4, 4, 34], mix([18, 4, 32], [24, 120, 26], p)], [[-1, 0, 0], mix([1, 0, 0], [1, 0, -.4], p)]);
  }, true),
  backHug: hmv('HUG · BREATHE', 0.7, 0.15, p => {
    const j = STAND({ lean: 0.15 + 0.05 * p });
    j.head = [.3, 0]; j.palms = SIDES.map(s => ({ d: dirAt(j, s, [-.9, .3, -.45]), n: dirAt(j, s, [.45, 0, -.9]) }));
    return arms(j, SIDES.map(s => at(j, s, [-7, s > 0 ? 51 : 45, s > 0 ? 17 : 20])), SIDES.map(s => dirAt(j, s, [.1, -.5, 1])));
  }),
  wrist: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    j.palms = [{ d: [0, 1, -.25 - .15 * p], n: [0, .2, 1] }, { d: [-.95, .3, 0], n: [0, 0, -1] }];
    return arms(j, [[-4, 134, 50], [8, 143, 54 - 2 * p]], [[-1, -1, 0], [1, -.8, 0]]);
  }),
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
  'Standing quad stretch': E('quadStand', []),
  'Wall calf stretch': E('calfWall', ['wall']),
  'Cat-cow': E('catCow', ['mat']),
  'Butterfly stretch': E('butterfly', ['mat']),
  'Wrist and forearm stretch': E('wrist', []),
  "Child's pose": E('childPose', ['mat']),
  'Cobra': E('cobra', ['mat']),
  'Standing side bend': E('sideBend', []),
  'Standing forward fold': E('forwardFold', []),
  'Knees to chest': E('kneesChest', ['mat']),
  'Seated straddle': E('straddle', ['mat']),
  'Doorway chest stretch': E('doorway', ['door']),
  'Biceps wall stretch': E('bicepsWall', ['sideWall']),
  'Upper-back hug': E('backHug', []),
  'Seated twist': E('seatTwist', ['mat']),
  'Pigeon pose': E('pigeon', ['mat']),
  'Knee to opposite shoulder': E('kneeShoulder', ['mat']),
  '90/90 hip stretch': E('ninety', ['mat']),
  'Ankle sits': E('ankleSit', ['mat']),
  'Plantar stretch sits': E('plantarSit', ['mat']),
  'Dynamic hip/hamstring stretch': E('hipHam', ['mat']),
  "World's greatest stretch": E('worldGreatest', ['mat']),
  // push: chest
  'Assisted dip': E('dip', ['dipFrame'], { yaw: 1.15 }),
  'Chest press': E('press', ['machine'], { pos: 'seat', lean: -0.12, pw: [42, 9, 22], labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Decline chest press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.3, w: 22, frame: { z0: -66, z1: 0, top: 178, pv: [30, 168, -32] }, labels: ['PUSH ↘', 'SLOW BACK'] }),
  'Horizontal bench press': E('press', ['plateLoaded'], { pos: 'lie', angle: 0, frame: { z0: -128, z1: -84, top: 122, pv: [32, 112, -104], horns: [40] } }),
  'Dual axis chest press': E('press', ['machine'], { pos: 'seat', lean: -0.12, w: 20, pw: [30, 172, 4], h: 180, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Iso-lateral incline press': E('press', ['plateLoaded'], { pos: 'seat', lean: -0.45, frame: { z0: -84, z1: -18, top: 182, pv: [30, 150, -66] }, labels: ['PUSH ↗', 'SLOW BACK'] }),
  'Pec fly': E('fly', ['flyArms'], { pos: 'seat', lean: -0.06, from: [56, 48, 2], to: [6, 48, 46] }),
  'Barbell bench press': E('press', ['bench', 'barbell', 'rack'], { pos: 'lie', angle: 0, w: 28, rackZ: -62, rackH: 125, hookY: 116 }),
  'Smith incline press': E('press', ['bench', 'smith'], { pos: 'lie', angle: 0.6, w: 27 }),
  'Dumbbell bench press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 30 })),
  'Dumbbell incline press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, w: 30 })),
  'Dumbbell squeeze press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 9, dbAxis: 'y' })),
  'Dumbbell fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0, dbAxis: 'y' })),
  'Dumbbell incline fly': E('fly', ['bench', 'dumbbells'], DB_LIE({ angle: 0.6, dbAxis: 'y' })),
  'Dumbbell pullover': E('pullover', ['bench', 'dumbbellOne'], { both: true }),
  'Dumbbell close-grip press': E('press', ['bench', 'dumbbells'], DB_LIE({ angle: 0, w: 11, dbAxis: 'f' })),
  'Cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [62, 48, -4], to: [7, 44, 46], cy: 120 }),
  'High-to-low cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.2, from: [58, 80, -2], to: [8, 22, 42], cy: 190 }),
  'Low-to-high cable fly': E('fly', ['cables'], { pos: 'stand', lean: 0.1, from: [54, 8, 0], to: [8, 62, 42], cy: 18 }),
  'Standing cable chest press': E('press', ['cables'], { grip: [1, 0, 0], pos: 'stand', lean: 0.22, w: 22, cy: 120, labels: ['PUSH →', 'SLOW BACK ←'] }),
  // push: shoulders
  'Shoulder press': E('overhead', ['machine'], { pivot: [30, 70, -18] }),
  'Iso-lateral shoulder press': E('overhead', ['plateLoaded'], { lean: -0.12, frame: { z0: -70, z1: -4, top: 196, pv: [32, 150, -50] } }),
  'Lateral raise (machine)': E('raise', ['elbowPads'], { pos: 'seat', lean: -0.02, from: [17, 14, 12], to: [64, 58, 14], pole: [.2, -.4, -1] }),
  'Barbell overhead press': E('overhead', ['barbell', 'rack'], { pos: 'stand', w: 26, rackZ: -14, rackH: 160, hookY: 140 }),
  'Dumbbell shoulder press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1 }),
  'Arnold press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, arnold: true, dbAxis: 'f' }),
  'Dumbbell lateral raise': E('raise', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell front raise': E('raise', ['dumbbells'], { to: [14, 56, 54], pole: [1, 0, -.4], yaw: 1.15 }),
  'Cable lateral raise': E('raise', ['cableOne'], { grip: [0, 0, 1], one: true, cx: -46, cz: 6, cy: 16, rest: [20, 12, 14] }),
  'Cable front raise': E('raise', ['cableOne'], { to: [10, 56, 54], pole: [1, 0, -.4], cz: -40, cy: 16, bar: true, from: [10, 6, 12], yaw: 1.15 }),
  'Cable Y-raise': E('raise', ['cables'], { grip: [0, 0, 1], to: [50, 98, 26], from: [-6, 10, 18], cx: 70, cz: 26, cy: 16 }),
  'Cable upright row': E('uprow', ['cableOne'], { cz: 46, cy: 14, bar: true, yaw: 1.15 }),
  // push: triceps
  'Bench dip': E('dip', ['dipBench'], { bench: true }),
  'Dumbbell overhead triceps extension': E('overext', ['bench', 'dumbbellOne'], { both: true }),
  'Dumbbell skull crusher': E('skull', ['bench', 'dumbbells'], { dbAxis: 'f' }),
  'Dumbbell triceps kickback': E('kickback', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Cable triceps pushdown (bar)': E('pushdown', ['cableOne'], { bar: true }),
  'Cable rope pushdown': E('pushdown', ['cableOne'], { rope: true, w: 5 }),
  'Overhead cable triceps extension': E('overext', ['cableOne'], { pos: 'stand', lean: 0.35, cz: -50, cy: 150, bar: true }),
  'Single-arm cable pushdown': E('pushdown', ['cableOne'], { grip: [1, 0, 0], one: true, cx: 10, rest: [18, 4, 12] }),

  // pull: back
  'Low row (pulley)': E('row', ['seatRow', 'cableOne'], { pos: 'seat', cz: 98, cy: 30, bar: true, w: 9 }),
  'Front lat pulldown': E('frontpull', ['frontPulldown']),
  'Iso-lateral row': E('row', ['chestPad', 'isoRow'], { pos: 'pad' }),
  'Seated row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad', w: 10, pw: [24, 168, 50], h: 186 }),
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
  'Zottman curl': E('curl', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell wrist curl': E('wristcurl', ['bench', 'dumbbells']),
  'Biceps curl (machine)': E('preacher', ['preacherPad'], { machine: true }),
  'Seated arm curl (EZ bar)': E('preacher', ['preacherPad'], { w: 12 }),
  // pull: cables
  'Cable face pull': E('facepull', ['cableOne'], { cz: 96, cy: 166 }),
  'Cable rear delt fly': E('reardelt', ['cables'], { pos: 'stand', from: [-12, 48, 48], cz: 40, cy: 140 }),
  'Cable biceps curl (bar)': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Cable rope hammer curl': E('curl', ['cableOne'], { cz: 44, cy: 14, w: 10 }),
  'Bayesian cable curl': E('bayesian', ['cableOne'], { grip: [1, 0, 0], one: true, cz: -56, cy: 30, cx: 20 }),
  'Cable high curl': E('highcurl', ['cables'], { grip: [0, 0, 1], cx: 96, cz: 4, cy: 140 }),
  'Cable reverse curl': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Single-arm cable pulldown': E('onepulldown', ['cableOne'], { yaw: 3.7, grip: [0, 0, 1], one: true, cx: 30, cz: 34, cy: 215 }),
  'Straight-arm cable pulldown': E('straightarm', ['cableOne'], { cz: 82, cy: 205, bar: true }),
  'Single-arm cable row': E('row', ['seatRow', 'cableOne'], { pos: 'seat', one: true, cz: 98, cy: 30, cx: 8, rest: [18, 10, 16] }),
  'Pull-up': E('pullup', ['pullbar']),
  'Chin-up': E('pullup', ['pullbar'], { chin: true, w: 16 }),
  'Cable shrug': E('shrug', ['cableOne'], { yaw: 2.5, cz: 40, cy: 14, bar: true, w: 18 }),

  // legs and glutes
  'Arc leg press': E('legpress', ['sled'], { stack: true }),
  'Linear leg press': E('legpress', ['sled']),
  'Hip abduction': E('abduct', ['kneePads']),
  'Hip adduction': E('abduct', ['kneePads'], { inward: true, labels: ['KNEES IN ↔', 'SLOW OPEN'] }),
  'Pendulum squat': E('squat', ['squatPad'], { machine: true, hold: 'handles', swing: true }),
  'Hip thrust (Booty Builder)': E('thrust', ['hipBench'], { machine: true }),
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
  'Stair climber': E('climb', ['stairs']),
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
  // all of the man, and the machine up to a quarter of his size past him, so he never gets small
  const past = Math.max(man[1] - man[0], man[3] - man[2]) / 4, [l, r, d, t] = man.map((v, i) => (i % 2 ? Math.min(all[i], v + past) : Math.max(all[i], v - past)));
  const half = (r - l) / 2 + 4, tall = (t - d) / 2 + 4, c = add(mul(rt, (l + r) / 2), mul(up, (d + t) / 2)), yc = 80 + c[1], off = [c[0], 0, c[2]];
  const shift = pr => ({ ...pr, a: sub(pr.a, off), b: sub(pr.b, off) });
  return {
    view: { yaw, pitch, box: { x0: -half, x1: half, y0: yc - tall, y1: yc + tall } },
    cycle: move.cardio ? move.cycle : move.hold ? 4 : 3.6,
    frame(t) {
      if (move.cardio) return { p: (t % move.cycle) / move.cycle, label: 'STEADY', color: '#ff3b30', act: { ...f } };
      if (move.hold) { const b = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 4); return { p: move.sweep ? b : 0.8 + 0.2 * b, label: labels[0], color: '#ff3b30', act: { ...f } }; }
      let p, label, color;
      if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
      else if (t < 1.4) { p = ease((t - .4) / 1); label = labels[0]; color = '#ff3b30'; }
      else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ff3b30'; }
      else { p = 1 - ease((t - 1.9) / 1.7); label = labels[1]; color = '#555555'; }
      const act = {}; for (const [k, v] of Object.entries(f)) act[k] = v * (0.3 + 0.7 * p);
      return { p, label, color, act };
    },
    build: p => raw(p).map(shift),
  };
}

const POSES = { 'Lat pulldown': PULLDOWN,
  'Close-grip lat pulldown': pulldown(GRIPS.close, 0.75), 'Reverse-grip lat pulldown': pulldown(GRIPS.reverse, 0.85) };
// same movement on another machine or grip: borrow the figure until it has its own
const BORROW = {
  'Lat pulldown (pulley)': 'Lat pulldown',
};
const made = {};
function poseFor(name) {
  const p = POSES[name] || POSES[BORROW[name]] || made[name] || (EX[name] && (made[name] = makePose(name, EX[name])));
  if (p) p.under = /curl|chin-up|reverse-grip/i.test(name) && !/hammer|reverse curl|leg curl/i.test(name); // palms up: the 3D hands need to know
  return p || null;
}

globalThis.Poses = { POSES, EX, MOVES, GEAR, body, poseFor, caps, boxAxes };
})();
