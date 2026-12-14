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
  const prims = [];
  const P = (a, b, ra, rb, m, mus) => prims.push({ a, b, ra, rb, m, mus });
  const S = (c, r, m, mus) => P(c, c, r, r, m, mus);
  const lean = p * g.lean, T = v => rotX(v, lean);

  // torso, leaned back around the hips
  for (const s of [-1, 1]) {
    P(T([s * 6, 12, -1]), T([s * 7, 42, 0]), 11.5, 13.5, 'skin');           // rib cage halves
    P(T([s * 3, 45, 8]), T([s * 14, 46, 6.5]), 7.5, 7.5, 'skin', 'chest');  // pecs
    P(T([s * 16, 45, -4]), T([s * 10, 20, -3]), 7.5, 4, 'skin', 'lat');     // lats
    P(T([s * 5, 58, -2]), T([s * 16, 54, -2]), 6, 5.5, 'skin', 'trap');     // traps
    S(T([s * 21, 51, -1]), 7.5, 'skin', 'delt');                            // shoulders
    for (const y of [21, 28, 35]) S(T([s * 4.3, y, 9.6]), 3.9, 'skin', 'core'); // abs
    S(T([s * 9.5, 71, 0]), 2.4, 'skin');                                    // ears
  }
  P(T([0, 2, 1]), T([0, 16, 1]), 12.5, 12.5, 'skin');                       // belly
  P(T([0, 52, -1]), T([0, 63, 0]), 5.5, 5, 'skin');                         // neck
  S(T([0, 72, 1]), 10, 'skin'); S(T([0, 66, 3.5]), 7, 'skin');              // head, jaw
  S(T([0, 74.5, -1.5]), 10, 'hair'); S(T([0, 70.5, 10.4]), 1.8, 'skin');    // hair, nose
  P([-9, 0, 0], [9, 0, 0], 13, 13, 'shorts');                               // hips

  for (const s of [-1, 1]) {  // legs
    const hip = [s * 9.5, 0, 3], knee = [s * 11, 3, 42], ankle = [s * 12, -40, 45], toe = [s * 13, -45, 57];
    P(hip, mix(hip, knee, .55), 11, 9, 'shorts');
    P(mix(hip, knee, .45), knee, 8.6, 6.2, 'skin', 'quad');
    S(knee, 6, 'skin');
    P(knee, ankle, 5.6, 3.6, 'skin');
    P(mix(knee, ankle, .15), mix(knee, ankle, .5), 6.2, 5, 'skin');
    P(add(ankle, [0, -1, -3]), toe, 4.3, 3.8, 'shoe');
  }

  // arms: hands ride the bar, elbows solved by IK
  const barY = 103 - (103 - g.end[0]) * p, barZ = 5 + (g.end[1] - 5) * p, half = g.half[0] + (g.half[1] - g.half[0]) * p;
  for (const s of [-1, 1]) {
    const sh = T([s * 20, 51, 0]);
    const [el, wr] = ik(sh, [s * half, barY, barZ], 29, 28, g.pole(s));
    const u = sub(el, sh), f = sub(wr, el);
    let bend = sub(f, mul(nrm(u), dot(f, nrm(u)))); bend = len(bend) > 0.5 ? nrm(bend) : [0, 0, 1];
    P(sh, el, 5.6, 4.4, 'skin');
    P(add(mix(sh, el, .3), mul(bend, 2.4)), add(mix(sh, el, .75), mul(bend, 2.2)), 5, 4.2, 'skin', 'bicep');
    P(add(mix(sh, el, .2), mul(bend, -2.4)), add(mix(sh, el, .7), mul(bend, -2.2)), 4.6, 4, 'skin', 'tri');
    P(el, wr, 4.6, 3.1, 'skin');
    P(el, mix(el, wr, .45), 5.2, 4.4, 'skin', 'fore');
    S(add(wr, mul(nrm(f), 2.5)), 4, 'skin');
  }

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
  S([0, top, barZ], 4.5, 'steel');
  P([0, top + 3, barZ], [0, top + 3, fz], 2.6, 2.6, 'steel');
  P([-48, top + 3, fz], [66, top + 3, fz], 3, 3, 'steel');
  for (const s of [-1, 1]) P([s * 48, -60, fz], [s * 48, top + 3, fz], 2.2, 2.2, 'steel');
  P([-48, -60, fz], [66, -60, fz], 3, 3, 'steel');
  for (const z of [-4, 6, 16, 24]) P([-17, -10, z], [17, -10, z], 6, 6, 'pad');
  P([0, -16, 10], [0, -60, 10], 3, 3, 'steel');
  P([-22, 16, 41], [22, 16, 41], 5.5, 5.5, 'pad');
  P([0, 12, 41], [0, -60, 41], 2.2, 2.2, 'steel');
  const lift = 46 * p * 0.75;
  P([57, -60, fz], [57, top, fz], 0.9, 0.9, 'steel'); P([73, -60, fz], [73, top, fz], 0.9, 0.9, 'steel');
  for (let i = 0; i < 11; i++) P([56, -55 + i * 5.4 + (i >= 5 ? lift : 0), fz], [74, -55 + i * 5.4 + (i >= 5 ? lift : 0), fz], 2.5, 2.5, 'plate');
  P([65, -55 + 10 * 5.4 + lift + 3, fz], [65, top + 3, fz], 1.1, 1.1, 'cable');
  return prims;
}

const pulldown = (g, arms) => ({
  view: { yaw: Math.PI - 0.5, pitch: 0.14, box: { x0: -66, x1: 82, y0: -64, y1: 158 } },
  cycle: 3.6,
  frame(t) {
    let p, label, color;
    if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
    else if (t < 1.4) { p = ease((t - .4) / 1); label = 'PULL ↓'; color = '#ffffff'; }
    else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ffffff'; }
    else { p = 1 - ease((t - 1.9) / 1.7); label = 'SLOW UP ↑'; color = '#a8a8a8'; }
    const squeeze = t > 1.4 && t < 1.9 ? 0.15 * Math.sin((t - 1.4) * Math.PI / .5) : 0;
    return { p, label, color, act: { lat: clamp(p + squeeze, 0, 1), bicep: p * arms, delt: p * .35, fore: p * .3, trap: p * .25 } };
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
  const P = (a, b, ra, rb, m, mus) => prims.push({ a, b, ra, rb, m, mus });
  return { P, S: (c, r, m, mus) => P(c, c, r, r, m, mus) };
};

// j = {pel, lean, side?, twist?, hands:[L,R], elbows:[pole,pole], feet:[L,R], knees:[pole,pole], toes?:[dir,dir], nod?}
// returns joint positions the equipment can hold on to
function body(prims, j) {
  const { P, S } = pen(prims), T = v => tw(j, v), out = { sh: [], el: [], hd: [], hip: [], kn: [], an: [] };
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
    for (const y of [21, 28, 35]) S(T([s * 4.3, y, 9.6]), 3.9, 'skin', 'abs');          // abs
    S(T([s * 9.5, 71, 0]), 2.4, 'skin');                                                // ears
    S(T([s * 7, -2, -8]), 9.5, 'shorts', 'gluteal');                                    // glutes
  }
  P(T([0, 2, 1]), T([0, 16, 1]), 12.5, 12.5, 'skin');                                   // belly
  P(T([0, 52, -1]), T([0, 63, 0]), 5.5, 5, 'skin', 'neck');                             // neck
  S(T([0, 72, 1]), 10, 'skin'); S(T([0, 66, 3.5]), 7, 'skin');                          // head, jaw
  S(T([0, 74.5, -1.5]), 10, 'hair'); S(T([0, 70.5, 10.4]), 1.8, 'skin');                // hair, nose
  P(T([-9, 0, 0]), T([9, 0, 0]), 13, 13, 'shorts');                                     // hips

  SIDES.forEach((s, i) => {
    // arm: elbow from IK; biceps away from the elbow point, triceps on it
    const sh = T([s * 20, 51 + (j.shrug || 0) * 7, 0]), [el, wr] = ik(sh, j.hands[i], 29, 28, j.elbows[i]);
    const back = perp(j.elbows[i], sub(el, sh), tdir(j, [0, 0, -1])), f = sub(wr, el);
    P(sh, el, 5.6, 4.4, 'skin');
    P(add(mix(sh, el, .3), mul(back, -2.4)), add(mix(sh, el, .75), mul(back, -2.2)), 5, 4.2, 'skin', 'biceps');
    P(add(mix(sh, el, .2), mul(back, 2.4)), add(mix(sh, el, .7), mul(back, 2.2)), 4.6, 4, 'skin', 'triceps');
    P(el, wr, 4.6, 3.1, 'skin');
    P(el, mix(el, wr, .45), 5.2, 4.4, 'skin', 'forearm');
    const hd = add(wr, mul(nrm(f), 2.5)); S(hd, 4, 'skin');
    out.sh.push(sh); out.el.push(el); out.hd.push(hd);

    // leg: quads on the knee side, hamstrings and calves behind, adductors inside
    const hip = T([s * 9.5, 0, 3]), [kn, an] = ik(hip, j.feet[i], 39, 43, j.knees[i]);
    const fr = perp(j.knees[i], sub(kn, hip), [0, 0, 1]), fr2 = perp(j.knees[i], sub(an, kn), [0, 0, 1]);
    const inner = perp([-s, 0, 0], sub(kn, hip), [-s, 0, 0]);
    P(hip, mix(hip, kn, .55), 11, 9, 'shorts');
    P(add(mix(hip, kn, .42), mul(fr, 2.2)), add(kn, mul(fr, 1)), 8.4, 6, 'skin', 'quadriceps');
    P(add(mix(hip, kn, .5), mul(fr, -3)), add(mix(hip, kn, .92), mul(fr, -2)), 7, 5.2, 'skin', 'hamstring');
    P(add(mix(hip, kn, .45), mul(inner, 3)), add(mix(hip, kn, .8), mul(inner, 2.5)), 6, 4.4, 'skin', 'adductors');
    S(kn, 6, 'skin');
    P(kn, an, 5.6, 3.6, 'skin');
    P(add(mix(kn, an, .12), mul(fr2, -2.4)), add(mix(kn, an, .5), mul(fr2, -1.8)), 6.2, 4.6, 'skin', 'calves');
    const toe = (j.toes && j.toes[i]) || [s * 1, -4, 12];
    P(sub(an, mul(nrm(toe), 3)), add(an, toe), 4.3, 3.8, 'shoe');
    out.hip.push(hip); out.kn.push(kn); out.an.push(an);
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
    return hands(j, o, p, [6, 60, -18], [7, 112, 8], [.25, 1, .35]);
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
    const j = { pel: [0, 55, 0], lean: 0.62, feet: [[-24, 6, 40], [24, 6, 40]], knees: [[-.6, 0, 1], [.6, 0, 1]] };
    j.hands = [at(j, -1, [14, 6, 22]), mix([7, 30, 46], [6, 78, 38], p)];
    j.elbows = [dirAt(j, -1, [.3, 0, -1]), [.5, -.3, .8]];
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
    const j = { pel: [0, 78, 0], lean: 1.95 - 1.15 * p, feet: [[-10, 30, -48], [10, 30, -48]], knees: [[-.1, -1, .2], [.1, -1, .2]], toes: [[0, 8, -10], [0, 8, -10]] };
    return hands(j, o, p, [-6, 44, 15], [-6, 44, 15], [.3, -.5, -1]);
  }),
  straightarm: mv(['PUSH DOWN ↓', 'SLOW UP ↑'], 1.15, 0.15, (p, o) => hands(STAND({ lean: 0.35 }), o, p, [14, 96, 38], [14, 8, 18], [.3, .2, -1])),
  onepulldown: mv(['PULL ↓', 'SLOW UP ↑'], 0.4, 0.15, (p, o) => hands(STAND({ lean: 0.05 }), { ...o, one: true }, p, [22, 108, 14], [23, 40, 2], [.6, -.6, -.3])),
});


// ---- legs moves ----
const sideHands = (j, o, w0 = 21) => { j.hands = SIDES.map(s => at(j, s, [w0, 0, 7])); j.elbows = SIDES.map(s => dirAt(j, s, [.2, 0, -1])); return j; };
const holdHands = (j, local, pole = [.2, -.5, -1]) => { j.hands = SIDES.map(s => at(j, s, local)); j.elbows = SIDES.map(s => dirAt(j, s, pole)); return j; };
Object.assign(MOVES, {
  legpress: mv(['PUSH ↗', 'SLOW BACK'], 1.3, 0.2, (p, o) => {
    const j = { pel: [0, 50, 0], lean: -0.75, feet: SIDES.map(s => mix([s * 15, 80, 30], [s * 16, 104, 64], p)), knees: SIDES.map(s => [s * .25, 1, .1]), toes: SIDES.map(s => [s, 9, 8]) };
    return holdHands(j, [24, 4, 8]);
  }),
  squat: mv(['STAND UP ↑', 'SLOW DOWN ↓'], 1.0, 0.15, (p, o) => {
    const wide = o.sumo ? 26 : 16, deep = o.machine ? 0.18 : 0.55;
    const j = { pel: mix([0, 48, -20], [0, 86, 0], p), lean: deep * (1 - p) + 0.03 * p, feet: SIDES.map(s => [s * wide, 6, 8]),
      knees: SIDES.map(s => [s * (o.sumo ? .8 : .3), 0, 1]), toes: SIDES.map(s => [s * (o.sumo ? 6 : 2), -4, 11]) };
    if (o.hold === 'front') return holdHands(j, [13, 54, 18], [.2, -1, 1.2]);
    if (o.hold === 'goblet') return holdHands(j, [4, 38, 24], [.4, -1, .3]);
    if (o.hold === 'hang') return sideHands(j, o, o.sumo ? 6 : 21);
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
    if (o.single) { j.feet[0] = mix([-10, 64, -64], [-10, 6, -6], p); j.knees[0] = [-.1, -1, .2]; j.toes = [[0, -8, -6], [1, -4, 12]]; }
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
    return holdHands(j, [26, 40, 10]);
  }),
  gluteKick: mv(['KICK BACK ↖', 'SLOW FORWARD'], 1.3, 0.15, (p, o) => {
    const j = STAND({ lean: 0.4 }); j.pel = [0, 84, 0];
    j.feet = [[-12, 6, 6], mix([12, 8, 6], [12, 46, -50], p)]; j.knees = [[-.15, 0, 1], [.1, -.3, 1]]; j.toes = [[-1, -4, 12], [1, -6, 6]];
    return holdHands(j, [14, 42, 40], [.3, -.4, -1]);
  }),
  thrust: mv(['HIPS UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const j = { pel: mix([0, 22, -6], [0, 52, 0], p), lean: -(0.98 + (Math.PI / 2 - 0.98) * p), feet: [[-16, 6, 36], [16, 6, 36]],
      knees: [[-.25, 1, .3], [.25, 1, .3]] };
    return holdHands(j, [w(o, 24), -2, 17], [.2, 1, .2]);
  }),
});

// ---- core moves ----
const SEATED = (lean) => ({ pel: [0, 55, 0], lean, feet: [[-15, 6, 38], [15, 6, 38]], knees: [[-.2, 0, 1], [.2, 0, 1]] });
Object.assign(MOVES, {
  crunchMachine: mv(['CRUNCH ↓', 'SLOW UP ↑'], 1.25, 0.15, (p, o) => holdHands(SEATED(-0.1 + 0.7 * p), [14, 60, 10], [.3, -1, .4])),
  situp: mv(['SIT UP ↑', 'SLOW DOWN ↓'], 1.3, 0.15, (p, o) => {
    const j = { pel: [0, 60, 0], lean: -1.45 + 1.25 * p, feet: [[-10, 78, 42], [10, 78, 42]], knees: [[-.1, 1, .2], [.1, 1, .2]], toes: [[0, 6, 11], [0, 6, 11]] };
    return holdHands(j, [-6, 44, 14], [.3, -.5, -1]);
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
    const j = STAND({ lean: 0.06 }); j.twist = 0.55 - 1.1 * p; j.feet = [[-20, 6, 2], [20, 6, 2]];
    const h = mix([-44, 92, 26], [34, 4, 30], p);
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
    j.feet = SIDES.map((s, i) => { const u = 0.5 + 0.5 * Math.sin(a + i * Math.PI); return [s * 12, 30 + 26 * u, 6 + 14 * u]; });
    j.hands = SIDES.map(s => [s * 26, 126, 26]); j.elbows = SIDES.map(s => [s * .5, -.6, -.4]);
    return j;
  }),
});

// ---- equipment ----
const pads = (P, a, b, r = 5.5, n = [-8, 0, 8], axis = [1, 0, 0]) => { for (const x of n) P(add(a, mul(axis, x)), add(b, mul(axis, x)), r, r, 'pad'); };
const post = (P, top, r = 2.4) => P(top, [top[0], 0, top[2]], r, r, 'steel');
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
function column(P, base, from, to, p, stackOut = 1) {
  const [x, , z] = base;
  P([x - 8, 0, z], [x - 8, 212, z], 2.2, 2.2, 'steel'); P([x + 8, 0, z], [x + 8, 212, z], 2.2, 2.2, 'steel');
  P([x - 10, 212, z], [x + 10, 212, z], 3, 3, 'steel'); P([x - 10, 2, z], [x + 10, 2, z], 3, 3, 'steel');
  for (let i = 0; i < 10; i++) { const y = 8 + i * 5 + (i >= 5 ? 26 * p * stackOut : 0); P([x - 7, y, z], [x + 7, y, z], 2.4, 2.4, 'plate'); }
  S2(P, from, 3.6, 'steel');
  for (const h of to) { P(from, h, .9, .9, 'cable'); S2(P, h, 2.6, 'grip'); }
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
// handles on levers: pivot (torso-local) -> each hand
function levers(P, j, B, pivot, stackAt = [44, 0, -40], p = 0) {
  if (B.hd.length) SIDES.forEach((s, i) => { const pv = at(j, s, pivot); P(pv, B.hd[i], 2.6, 2.6, 'steel'); P(add(B.hd[i], [-4 * s, 0, 0]), add(B.hd[i], [4 * s, 0, 0]), 2.4, 2.4, 'grip'); S2(P, pv, 4, 'steel'); post(P, pv, 2.6); });
  const [x, , z] = stackAt;
  P([x - 9, 0, z], [x - 9, 150, z], 2, 2, 'steel'); P([x + 9, 0, z], [x + 9, 150, z], 2, 2, 'steel'); P([x - 11, 150, z], [x + 11, 150, z], 2.6, 2.6, 'steel');
  for (let i = 0; i < 9; i++) { const y = 8 + i * 5 + (i >= 4 ? 30 * p : 0); P([x - 8, y, z], [x + 8, y, z], 2.5, 2.5, 'plate'); }
}
const mid = (a, b) => mix(a, b, .5);
const GEAR = {
  bench: (P, j, B, p, o) => benchUnder(P, j, { ...o, prone: o.prone || o.pos === 'prone' }),
  barbell: (P, j, B) => barbell(P, mid(B.hd[0], B.hd[1])),
  rack: (P, j, B, p, o) => { for (const s of [-1, 1]) { const z = o.rackZ == null ? -16 : o.rackZ; P([s * 50, 0, z], [s * 50, o.rackH || 150, z], 2.6, 2.6, 'steel'); P([s * 50, (o.hookY || 112), z], [s * 50, (o.hookY || 112), z + 8], 1.8, 1.8, 'steel'); } },
  smith: (P, j, B) => { const c = mid(B.hd[0], B.hd[1]); barbell(P, c, 58); for (const s of [-1, 1]) { P([s * 54, 0, c[2]], [s * 54, 215, c[2]], 2.8, 2.8, 'steel'); } P([-56, 215, c[2]], [56, 215, c[2]], 3, 3, 'steel'); },
  dumbbells: (P, j, B, p, o) => SIDES.forEach((s, i) => { if (!(o.one && s < 0)) dumbbell(P, B.hd[i], o.dbAxis === 'f' ? tdir(j, [0, 0, 1]) : o.dbAxis === 'y' ? tdir(j, [0, 1, 0]) : tdir(j, [1, 0, 0])); }),
  dumbbellOne: (P, j, B, p, o) => { const c = o.both ? mid(B.hd[0], B.hd[1]) : B.hd[1]; dumbbell(P, add(c, [0, 4, 0]), [0, 1, 0], 8); },
  // two pulley columns either side (fly, raise, pushdown pairs) or one in front / behind
  cables: (P, j, B, p, o) => { for (const [s, i] of [[-1, 0], [1, 1]]) { const x = s * (o.cx || 78), z = o.cz || -12; column(P, [x, 0, z], [x - s * 6, o.cy || 160, z + 6], [B.hd[i]], p, 0.5); } },
  cableOne: (P, j, B, p, o) => {
    const z = o.cz == null ? 52 : o.cz, x = o.cx || 0, y = o.cy || 205, from = [x, y, z - Math.sign(z || 1) * 6];
    const hs = o.one ? [B.hd[1]] : o.bar ? [mid(B.hd[0], B.hd[1])] : [B.hd[0], B.hd[1]];
    column(P, [x, 0, z], from, hs, p);
    if (o.bar) P(B.hd[0], B.hd[1], 1.5, 1.5, 'bar');
  },
  machine: (P, j, B, p, o) => { benchUnder(P, j); levers(P, j, B, o.pivot || [36, 70, -6], o.stack || [52, 0, -44], p); },
  elbowPads: (P, j, B, p, o) => { benchUnder(P, j); SIDES.forEach((s, i) => { const pv = at(j, s, [20, 52, -8]); P(pv, B.el[i], 2.6, 2.6, 'steel'); P(add(B.el[i], [0, 4, -4]), add(B.el[i], [0, 4, 6]), 5, 5, 'pad'); }); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -46], p); },
  flyArms: (P, j, B, p, o) => { benchUnder(P, j); SIDES.forEach((s, i) => { const pv = at(j, s, [22, 82, -6]); P(pv, B.hd[i], 2.5, 2.5, 'steel'); P(add(B.hd[i], [0, -5, 0]), add(B.hd[i], [0, 5, 0]), 2.4, 2.4, 'grip'); }); P(at(j, -1, [22, 82, -6]), at(j, 1, [22, 82, -6]), 3, 3, 'steel'); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -46], p); },
  dipFrame: (P, j, B, p) => {
    for (const s of [-1, 1]) { P([s * 25, 124, 14], [s * 25, 124, -6], 2.4, 2.4, 'grip'); P([s * 25, 124, 14], [s * 34, 0, 18], 2.6, 2.6, 'steel'); }
    const kn = mid(B.kn[0], B.kn[1]); pads(P, add(kn, [0, -8, -8]), add(kn, [0, -8, 8]), 5.5, [-9, 0, 9]); P(add(kn, [0, -14, 0]), [0, 0, -26], 2.4, 2.4, 'steel');
    levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -60], 1 - p);
  },
  dipBench: (P) => { pads(P, [0, 40, -40], [0, 40, -12], 5.5, [-14, -5, 5, 14]); post(P, [0, 35, -26]); },
};


Object.assign(GEAR, {
  pullbar: (P, j, B, p, o) => {
    P([-70, 214, 4], [70, 214, 4], 2.2, 2.2, 'bar');
    for (const s of [-1, 1]) { P([s * 70, 0, -6], [s * 70, 222, -6], 2.8, 2.8, 'steel'); P([s * 70, 214, 4], [s * 70, 214, -6], 2.4, 2.4, 'steel'); }
    if (o.knees) { const kn = mid(B.kn[0], B.kn[1]); pads(P, add(kn, [0, -8, -8]), add(kn, [0, -8, 8]), 5.5, [-9, 0, 9]); P(add(kn, [0, -14, 0]), [0, 0, -40], 2.4, 2.4, 'steel'); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -70], 1 - p); }
  },
  seatRow: (P, j, B, p, o) => {
    pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    for (const s of [-1, 1]) P([s * 14, 18, 66], [s * 14, 40, 64], 4, 4, 'pad');
    P([-20, 4, 66], [20, 4, 66], 2.4, 2.4, 'steel');
  },
  chestPad: (P, j, B) => { pads(P, tw(j, [0, 22, 24]), tw(j, [0, 48, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); post(P, tw(j, [0, 30, 30]), 2.6); pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]); },
  rowLevers: (P, j, B, p, o) => levers(P, j, B, o.pivot || [30, 110, 64], [56, 0, 70], p),
  rearFly: (P, j, B, p) => {
    pads(P, tw(j, [0, 22, 24]), tw(j, [0, 50, 24]), 5.5, [-9, 0, 9], tdir(j, [1, 0, 0])); pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    SIDES.forEach((s, i) => { const pv = at(j, s, [12, 84, 50]); P(pv, B.hd[i], 2.5, 2.5, 'steel'); P(add(B.hd[i], [0, -5, 0]), add(B.hd[i], [0, 5, 0]), 2.4, 2.4, 'grip'); post(P, pv); });
    levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, 80], p);
  },
  preacherPad: (P, j, B, p, o) => {
    pads(P, at(j, 1, [0, 34, 30]), at(j, 1, [0, 16, 50]), 5.5, [-18, -6, 6, 18], tdir(j, [1, 0, 0])); post(P, at(j, 1, [0, 20, 44]), 2.6);
    pads(P, [0, 40, -14], [0, 40, 20]); post(P, [0, 35, 4]);
    if (o.machine) levers(P, j, B, [16, 22, 40], [46, 0, 70], p); else P(add(B.hd[0], [-6, 0, 0]), add(B.hd[1], [6, 0, 0]), 1.6, 1.6, 'bar');
  },
  tbar: (P, j, B) => { const c = mid(B.hd[0], B.hd[1]); P([0, 6, -96], add(c, [0, 0, 10]), 1.8, 1.8, 'bar'); P(add(c, [0, 2, 6]), add(c, [0, 2, 14]), 16, 16, 'plate'); P(B.hd[0], B.hd[1], 1.8, 1.8, 'grip'); S2(P, [0, 6, -96], 4, 'steel'); },
  platform: (P) => { pads(P, [-60, 1, -30], [60, 1, -30], 1.2, [0, 20, 40, 60], [0, 0, 1]); },
  backBench: (P, j, B) => {
    const h = tw(j, [0, -4, 14]); pads(P, add(h, [0, -2, -4]), add(h, [0, 8, 6]), 6, [-10, 0, 10]);
    P(add(h, [0, -6, 0]), [0, 30, -52], 3, 3, 'steel'); post(P, [0, 30, -52], 3); post(P, add(h, [0, -6, 0]), 3);
    for (const s of [-1, 1]) P([s * 4, 22, -54], [s * 16, 22, -54], 4.5, 4.5, 'pad');
  },
});


const handles = (P, B) => B.hd.forEach(h => P(add(h, [0, 0, -5]), add(h, [0, 0, 5]), 2.4, 2.4, 'grip'));
const ankleRoller = (P, B, dy = 0, dz = 0) => { const c = mid(B.an[0], B.an[1]); P(add(c, [-18, dy, dz]), add(c, [18, dy, dz]), 5, 5, 'pad'); return c; };
Object.assign(GEAR, {
  sled: (P, j, B, p) => {
    benchUnder(P, j); handles(P, B);
    const c = mid(B.an[0], B.an[1]), n = nrm([0, 0.6, 0.8]);
    pads(P, add(c, [-24, -14, 6]), add(c, [24, -14, 6]), 3.5, [-8, 0, 8, 16], [0, .8, -.6]);
    for (const s of [-1, 1]) { P([s * 30, 0, 10], add(c, [s * 30, -6, 10]), 2.6, 2.6, 'steel'); P([s * 30, 0, 10], [s * 30, 120, 120], 2.4, 2.4, 'steel'); }
    for (let i = 0; i < 3; i++) P(add(c, [-38, -6 + i * 5, 14]), add(c, [-31, -6 + i * 5, 14]), 13, 13, 'plate');
  },
  squatPad: (P, j, B, p, o) => {
    pads(P, tw(j, [0, 6, -13]), tw(j, [0, 62, -13]), 5.5, [-8, 0, 8], tdir(j, [1, 0, 0]));
    for (const s of [-1, 1]) P(at(j, s, [6, 64, -2]), at(j, s, [16, 62, 6]), 4.5, 4.5, 'pad');
    handles(P, B);
    pads(P, [-24, 3, -6], [24, 3, -6], 2.5, [0, 10, 20], [0, 0, 1]);
    for (const s of [-1, 1]) { const top = tw(j, [s * 18, 70, -20]); P([s * 18, 0, -50], top, 2.6, 2.6, 'steel'); }
    if (o.swing) { const pv = [0, 190, -70]; P(pv, tw(j, [0, 62, -16]), 3, 3, 'steel'); S2(P, pv, 5, 'steel'); post(P, pv, 3); }
  },
  seatPads: (P, j, B, p, o) => {
    benchUnder(P, j); handles(P, B);
    if (o.curl) { const k = mid(B.kn[0], B.kn[1]); P(add(k, [-18, 8, -6]), add(k, [18, 8, -6]), 5, 5, 'pad'); ankleRoller(P, B, 0, -6); }
    else ankleRoller(P, B, 0, 6);
    levers(P, j, { hd: [] }, [0, 0, 0], [52, 0, -40], p);
  },
  lyingBench: (P, j, B, p) => { benchUnder(P, j, { prone: true }); handles(P, B); ankleRoller(P, B, 6, 0); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, 60], p); },
  calfBlock: (P, j, B, p, o) => {
    pads(P, [-22, 4, 14], [22, 4, 14], 4, [0], [1, 0, 0]); P([-22, 4, 8], [22, 4, 8], 4, 4, 'steel');
    if (o.machine) { for (const s of [-1, 1]) P(at(j, s, [6, 60, -2]), at(j, s, [18, 58, 6]), 4.5, 4.5, 'pad'); P(at(j, -1, [18, 58, -6]), [0, 0, -40], 3, 3, 'steel'); handles(P, B); levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -50], p); }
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
    SIDES.forEach((s, i) => { const k = add(B.kn[i], [s * (o.inward ? -8 : 8), 0, -2]); P(add(k, [0, -6, -6]), add(k, [0, -6, 8]), 5, 5, 'pad'); });
    levers(P, j, { hd: [] }, [0, 0, 0], [0, 0, -46], p);
  },
  ankleCable: (P, j, B, p, o) => { const z = o.cz, x = o.cx || 0; column(P, [x, 0, z], [x, 16, z - Math.sign(z) * 6], [B.an[1]], p); handles(P, { hd: B.hd.slice(0, 1) }); },
  hipBench: (P, j, B, p, o) => {
    pads(P, [-24, 42, -52], [24, 42, -52], 5.5, [0, 7], [0, 0, 1]); post(P, [-18, 36, -48]); post(P, [18, 36, -48]);
    const c = mid(B.hd[0], B.hd[1]);
    if (o.machine) { P(add(c, [-22, 2, 0]), add(c, [22, 2, 0]), 6, 6, 'pad'); P(add(c, [0, 2, 0]), [0, 4, -60], 2.8, 2.8, 'steel'); levers(P, j, { hd: [] }, [0, 0, 0], [60, 0, -40], p); }
    else if (o.db) dumbbell(P, add(c, [0, 6, 0]), [1, 0, 0], 8); else barbell(P, add(c, [0, 4, 0]));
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
  wall: P => { for (let y = 10; y <= 170; y += 20) P([-40, y, 62], [40, y, 62], 2.5, 2.5, 'steel'); },
  mat: P => { for (let z = -100; z <= 100; z += 20) P([-34, 1, z], [34, 1, z], 1.2, 1.2, 'pad'); },
  // stretching pole: along the spine, or across the upper back (fixed on the floor)
  pole: (P, j, B, p, o) => (o.across ? P([-45, 8.5, -42], [45, 8.5, -42], 7.5, 7.5, 'foam') : P(tw(j, [0, -20, -13]), tw(j, [0, 74, -13]), 7.5, 7.5, 'foam')),
  floorMat: (P) => pads(P, [-30, 1, -40], [30, 1, -40], 1.2, [0, 20, 40, 60, 80], [0, 0, 1]),
  rope: (P, j, B, p, o) => column(P, [0, 0, o.cz], [0, o.cy, o.cz - 6], [mid(B.hd[0], B.hd[1])], p),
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
    SIDES.forEach((s, i) => { P(add(B.an[i], [0, -4, -8]), add(B.an[i], [0, -4, 10]), 3, 3, 'pad'); P(add(B.an[i], [0, -6, 0]), [s * 8, 30, -46], 1.8, 1.8, 'steel'); P(B.hd[i], [s * 16, 60, 46], 2.2, 2.2, 'steel'); });
  },
  stairs: (P, j, B, p) => {
    for (let i = 0; i < 6; i++) { const y = 4 + i * 16, z = 40 - i * 14; pads(P, [-20, y, z], [20, y, z], 3, [0, 6], [0, 0, -1]); }
    for (const s of [-1, 1]) { P([s * 26, 0, 30], [s * 26, 130, 30], 2.6, 2.6, 'steel'); P([s * 26, 126, 10], [s * 26, 126, 40], 2.4, 2.4, 'grip'); }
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
    const j = STAND({}); j.side = -0.1 - 0.06 * p;
    return arms(j, [add(tw(j, [-20, 51, 0]), [-6, -54, 4]), at(j, -1, [11, 77, 2])], [[-.3, 0, -1], dirAt(j, 1, [.6, .8, .2])]);
  }),
  crossBody: hmv('HOLD · BREATHE', 0.4, 0.1, p => {
    const j = STAND({});
    return arms(j, [at(j, 1, [-30 - 4 * p, 47, 15]), at(j, 1, [-2, 45, 20])], [dirAt(j, -1, [-1, -1, .2]), dirAt(j, 1, [0, -1, 0])]);
  }),
  overheadTri: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    return arms(j, [at(j, 1, [10, 79, 0]), at(j, 1, [-2, 60 - 4 * p, -12])], [dirAt(j, -1, [-1, .6, 0]), dirAt(j, 1, [0, 1, .1])]);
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
  quadStand: hmv('HOLD · BREATHE', 1.1, 0.1, p => {
    const j = STAND({}); j.feet = [[-8, 6, 2], [10, 78 + 3 * p, -24]]; j.knees = [[-.1, 0, 1], [0, -1, .3]]; j.toes = [[-1, -4, 12], [0, 4, -11]];
    return arms(j, [at(j, -1, [44, 40, 10]), [14, 84 + 3 * p, -25]], [dirAt(j, -1, [0, -1, 0]), [.3, 0, -1]]);
  }),
  calfWall: hmv('HOLD · BREATHE', 1.3, 0.15, p => {
    const j = { pel: [0, 80, 4 * p], lean: 0.2, feet: [[-10, 6, 20], [10, 6, -34]], knees: [[-.1, 0, 1], [.1, 0, 1]] };
    return arms(j, SIDES.map(s => [s * 16, 130, 56]), SIDES.map(s => [s, -.5, 0]));
  }),
  catCow: hmv('ROUND ↔ ARCH', 1.3, 0.2, p => {
    const j = { pel: [0, 50, -4], lean: 1.4 + 0.3 * p, feet: [[-10, 5, -42], [10, 5, -42]], knees: [[-.1, -1, .2], [.1, -1, .2]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 20, 4, 48]), SIDES.map(s => [s * .2, 0, -1]));
  }, true),
  butterfly: hmv('HOLD · BREATHE', 0.25, 0.5, p => {
    const j = { pel: [0, 12, 0], lean: 0.1 + 0.15 * p, feet: [[-5, 6, 30], [5, 6, 30]], knees: [[-1, .4, 0], [1, .4, 0]], toes: [[3, -4, 11], [-3, -4, 11]] };
    return arms(j, SIDES.map(s => [s * 7, 12, 34]), SIDES.map(s => [s, -.3, 0]));
  }),
  // more stretches to choose from
  childPose: hmv('SINK BACK · BREATHE', 1.3, 0.3, p => {
    const j = { pel: [0, 28, -16], lean: 1.4 + 0.05 * p, feet: [[-10, 5, -30], [10, 5, -30]], knees: [[-.1, 1, .6], [.1, 1, .6]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 14, 9, 70 + 3 * p]), SIDES.map(s => [s * .3, 1, 0]));
  }),
  cobra: hmv('PRESS UP · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 17, 0], lean: 1.15 - 0.15 * p, feet: [[-10, 5, -86], [10, 5, -86]], knees: [[0, 1, 0], [0, 1, 0]], toes: [[0, -1, -11], [0, -1, -11]] };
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
    const j = STAND({}); j.pel = [0, 86, 3 * p];
    return arms(j, SIDES.map(s => at(j, s, [40, 74, -10])), SIDES.map(s => dirAt(j, s, [1, -.3, 0])));
  }),
  bicepsWall: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    return arms(j, [at(j, -1, [16, 4, 10]), at(j, 1, [34, 56, -36 - 3 * p])], [dirAt(j, -1, [1, 0, -.4]), dirAt(j, 1, [0, -1, 0])]);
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
    const j = { pel: [0, 37, -14], lean: 0.05 - 0.1 * p, feet: [[-10, 5, -36], [10, 5, -36]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -1, -11], [0, -1, -11]] };
    return arms(j, SIDES.map(s => [s * 12, 24, 10]), SIDES.map(s => [s, 0, -.3]));
  }),
  // feet: kneel with the toes tucked under, sit back on your heels
  plantarSit: hmv('SIT BACK · BREATHE', 1.35, 0.2, p => {
    const j = { pel: [0, 36 - 2 * p, -20], lean: 0.05, feet: [[-10, 11, -34], [10, 11, -34]], knees: [[-.1, -.3, 1], [.1, -.3, 1]], toes: [[0, -9, 7], [0, -9, 7]] };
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
    return arms(j, SIDES.map(s => at(j, s, [-22, 58, 10])), SIDES.map(s => dirAt(j, s, [0, -.3, 1])));
  }),
  wrist: hmv('HOLD · BREATHE', 0.9, 0.1, p => {
    const j = STAND({});
    return arms(j, [at(j, 1, [4, 50, 52]), at(j, 1, [4, 46, 54])], [dirAt(j, -1, [-1, -1, 0]), dirAt(j, 1, [0, -1, 0])]);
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
  'Doorway chest stretch': E('doorway', []),
  'Biceps wall stretch': E('bicepsWall', []),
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
  'Assisted dip': E('dip', ['dipFrame']),
  'Chest press': E('press', ['machine'], { pos: 'seat', lean: -0.12, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Decline chest press': E('press', ['machine'], { pos: 'seat', lean: -0.3, w: 22, labels: ['PUSH ↘', 'SLOW BACK'] }),
  'Horizontal bench press': E('press', ['machine'], { pos: 'lie', angle: 0, pivot: [36, 30, 30], stack: [52, 0, -50] }),
  'Dual axis chest press': E('press', ['machine'], { pos: 'seat', lean: -0.12, w: 20, labels: ['PUSH →', 'SLOW BACK ←'] }),
  'Iso-lateral incline press': E('press', ['machine'], { pos: 'seat', lean: -0.45, pivot: [36, 20, -20], labels: ['PUSH ↗', 'SLOW BACK'] }),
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
  'Standing cable chest press': E('press', ['cables'], { pos: 'stand', lean: 0.22, w: 22, cy: 120, labels: ['PUSH →', 'SLOW BACK ←'] }),
  // push: shoulders
  'Shoulder press': E('overhead', ['machine'], { pivot: [30, 70, -18] }),
  'Iso-lateral shoulder press': E('overhead', ['machine'], { pivot: [34, 66, -22] }),
  'Lateral raise (machine)': E('raise', ['elbowPads'], { pos: 'seat', lean: -0.02, from: [17, 14, 12], to: [64, 58, 14], pole: [.2, -.4, -1] }),
  'Barbell overhead press': E('overhead', ['barbell', 'rack'], { pos: 'stand', w: 26, rackZ: -14, rackH: 160, hookY: 140 }),
  'Dumbbell shoulder press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1 }),
  'Arnold press': E('overhead', ['bench', 'dumbbells'], { lean: -0.1, arnold: true, dbAxis: 'f' }),
  'Dumbbell lateral raise': E('raise', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell front raise': E('raise', ['dumbbells'], { to: [14, 56, 54], pole: [1, 0, -.4], yaw: 1.15 }),
  'Cable lateral raise': E('raise', ['cableOne'], { one: true, cx: -46, cz: 6, cy: 16, rest: [20, 12, 14] }),
  'Cable front raise': E('raise', ['cableOne'], { to: [10, 56, 54], pole: [1, 0, -.4], cz: -40, cy: 16, bar: true, from: [10, 6, 12], yaw: 1.15 }),
  'Cable Y-raise': E('raise', ['cables'], { to: [50, 98, 26], from: [-6, 10, 18], cx: 70, cz: 26, cy: 16 }),
  'Cable upright row': E('uprow', ['cableOne'], { cz: 46, cy: 14, bar: true }),
  // push: triceps
  'Bench dip': E('dip', ['dipBench'], { bench: true }),
  'Dumbbell overhead triceps extension': E('overext', ['bench', 'dumbbellOne'], { both: true }),
  'Dumbbell skull crusher': E('skull', ['bench', 'dumbbells'], { dbAxis: 'f' }),
  'Dumbbell triceps kickback': E('kickback', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Cable triceps pushdown (bar)': E('pushdown', ['cableOne'], { bar: true }),
  'Cable rope pushdown': E('pushdown', ['cableOne'], { rope: true, w: 5 }),
  'Overhead cable triceps extension': E('overext', ['cableOne'], { pos: 'stand', lean: 0.35, cz: -50, cy: 150, bar: true }),
  'Single-arm cable pushdown': E('pushdown', ['cableOne'], { one: true, cx: 10, rest: [18, 4, 12] }),

  // pull: back
  'Low row (pulley)': E('row', ['seatRow', 'cableOne'], { pos: 'seat', cz: 98, cy: 30, bar: true, w: 9 }),
  'Front lat pulldown': E('frontpull', ['frontPulldown']),
  'Iso-lateral row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad' }),
  'Seated row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad', w: 10, pivot: [28, 30, 70] }),
  'Assisted chin-up': E('pullup', ['pullbar'], { knees: true, chin: true, w: 16 }),
  'T-bar row': E('row', ['tbar'], { w: 6 }),
  'Iso-lateral D.Y. row': E('row', ['chestPad', 'rowLevers'], { pos: 'pad', w: 16, pivot: [34, 120, 50] }),
  'Back extension': E('backext', ['backBench']),
  'Rear delt fly (machine)': E('reardelt', ['rearFly']),
  'Barbell row': E('row', ['barbell']),
  'Deadlift': E('deadlift', ['barbell', 'platform']),
  'One-arm dumbbell row': E('row', ['bench', 'dumbbells'], { one: true, dbAxis: 'f', restW: [-18, 52, 36], yaw: 1.0 }),
  'Chest-supported dumbbell row': E('row', ['bench', 'dumbbells'], { pos: 'prone', dbAxis: 'x' }),
  'Dumbbell rear delt fly': E('reardelt', ['dumbbells'], { pos: 'bent', dbAxis: 'f' }),
  'Dumbbell shrug': E('shrug', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell curl': E('curl', ['dumbbells']),
  'Dumbbell hammer curl': E('curl', ['dumbbells'], { dbAxis: 'f' }),
  'Incline dumbbell curl': E('inclineCurl', ['bench', 'dumbbells']),
  'Concentration curl': E('concentration', ['bench', 'dumbbells'], { one: true }),
  'Zottman curl': E('curl', ['dumbbells'], { dbAxis: 'f' }),
  'Dumbbell wrist curl': E('wristcurl', ['bench', 'dumbbells']),
  'Biceps curl (machine)': E('preacher', ['preacherPad'], { machine: true }),
  'Seated arm curl (EZ bar)': E('preacher', ['preacherPad'], { w: 12 }),
  // pull: cables
  'Cable face pull': E('facepull', ['cableOne'], { cz: 64, cy: 166 }),
  'Cable rear delt fly': E('reardelt', ['cables'], { pos: 'stand', from: [-12, 48, 48], cz: 40, cy: 140 }),
  'Cable biceps curl (bar)': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Cable rope hammer curl': E('curl', ['cableOne'], { cz: 44, cy: 14, w: 10 }),
  'Bayesian cable curl': E('bayesian', ['cableOne'], { one: true, cz: -56, cy: 30, cx: 20 }),
  'Cable high curl': E('highcurl', ['cables'], { cx: 96, cz: 4, cy: 140 }),
  'Cable reverse curl': E('curl', ['cableOne'], { cz: 44, cy: 14, bar: true, w: 15 }),
  'Single-arm cable pulldown': E('onepulldown', ['cableOne'], { one: true, cx: 30, cz: 34, cy: 215 }),
  'Straight-arm cable pulldown': E('straightarm', ['cableOne'], { cz: 64, cy: 205, bar: true }),
  'Single-arm cable row': E('row', ['seatRow', 'cableOne'], { pos: 'seat', one: true, cz: 98, cy: 30, cx: 8, rest: [18, 10, 16] }),
  'Pull-up': E('pullup', ['pullbar']),
  'Chin-up': E('pullup', ['pullbar'], { chin: true, w: 16 }),
  'Cable shrug': E('shrug', ['cableOne'], { cz: 40, cy: 14, bar: true, w: 18 }),

  // legs and glutes
  'Arc leg press': E('legpress', ['sled']),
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
  'Hack squat': E('squat', ['squatPad'], { machine: true, hold: 'handles' }),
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
  'Cable Romanian deadlift': E('hinge', ['cableOne'], { cz: 56, cy: 14, bar: true }),

  // core
  'Ab crunch (MTS)': E('crunchMachine', ['crunchMachine']),
  'Torso rotation': E('torso', ['torsoPads']),
  'Decline sit-up': E('situp', ['declineBench']),
  'Leg raise': E('legraise', ['captainsChair']),
  'Dumbbell side bend': E('sidebend', ['dumbbells'], { one: true, dbAxis: 'f' }),
  'Dumbbell Russian twist': E('twist', ['dumbbellOne', 'floorMat'], { both: true }),
  'Cable crunch': E('cableCrunch', ['rope'], { cz: 48, cy: 205 }),
  'Cable woodchopper': E('chop', ['cableOne'], { cx: -70, cz: 20, cy: 190, bar: true }),
  'Pallof press': E('pallof', ['cableOne'], { cx: -80, cz: 20, cy: 110, bar: true }),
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
  let x0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  const BODY = { skin: 1, shorts: 1, hair: 1, shoe: 1 };
  for (const p of [0, .25, .5, .75, 1]) for (const pr of raw(p)) if (BODY[pr.m]) for (const v of [pr.a, pr.b]) {
    x0 = Math.min(x0, v[0] - pr.ra); x1 = Math.max(x1, v[0] + pr.ra); y1 = Math.max(y1, v[1] + pr.ra);
    z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2]);
  }
  const zc = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) / 2 + 14, xc = (x0 + x1) / 2;
  const shift = pr => ({ ...pr, a: [pr.a[0], pr.a[1], pr.a[2] - zc], b: [pr.b[0], pr.b[1], pr.b[2] - zc] });
  return {
    view: { yaw: o.yaw != null ? o.yaw : lying ? 1.3 : move.view.yaw, pitch: move.view.pitch, box: { x0: xc - half, x1: xc + half, y0: -4, y1: y1 + 10 } },
    cycle: move.cardio ? move.cycle : move.hold ? 4 : 3.6,
    frame(t) {
      if (move.cardio) return { p: (t % move.cycle) / move.cycle, label: 'STEADY', color: '#ffffff', act: { ...f } };
      if (move.hold) { const b = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / 4); return { p: move.sweep ? b : 0.8 + 0.2 * b, label: labels[0], color: '#ffffff', act: { ...f } }; }
      let p, label, color;
      if (t < .4) { p = 0; label = 'READY'; color = '#7a7a7a'; }
      else if (t < 1.4) { p = ease((t - .4) / 1); label = labels[0]; color = '#ffffff'; }
      else if (t < 1.9) { p = 1; label = 'SQUEEZE'; color = '#ffffff'; }
      else { p = 1 - ease((t - 1.9) / 1.7); label = labels[1]; color = '#a8a8a8'; }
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
  if (POSES[name] || POSES[BORROW[name]]) return POSES[name] || POSES[BORROW[name]];
  if (!EX[name]) return null;
  return made[name] || (made[name] = makePose(name, EX[name]));
}

globalThis.Poses = { POSES, EX, MOVES, GEAR, body, poseFor };
})();
