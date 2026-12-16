// Unit triples use the ladder-ended maple frames in Berkeley Housing's Unit 1
// and Unit 2 tours. Both heads face the window. Build head-at-x=0, then mirror
// the loft so its climbable end is next to the fridge, clear of both desks.
import { addBedding } from './bedding.js';

const RAIL_LIP = 0.016; // rail top above the mattress support panel

export function buildBed(ctx, { variant = 'bunk' } = {}) {
  const { THREE, mats, spec, H } = ctx;
  const { BED } = spec;
  const { L, W, postW, postD, railH, rungN } = BED;
  const { postH, guardH } = BED[variant];
  const bunk = variant === 'bunk';
  const decks = bunk ? [BED.bunk.deckLo, BED.bunk.deckHi] : [BED.loft.deck];
  const high = decks[decks.length - 1];
  const bed = new THREE.Group();
  bed.name = 'bed-' + variant;
  const frame = new THREE.Group();
  bed.add(frame);
  if (!bunk) {
    frame.scale.x = -1;
    frame.position.x = L;
  }

  const plank = (w, h, d, x, y, z) =>
    frame.add(H.box(THREE, mats.wood, w, h, d, { x, y, z, r: 0.003 }));

  // On the exposed face the dark slotted rail standards occupy only part of
  // each post. The two halves of the frame stack at a fine horizontal joint.
  const joint = postH / 2;
  const rungH = 0.078;
  const rungStep = (postH - 0.08) / rungN;
  for (const x of [postW / 2, L - postW / 2]) {
    for (const z of [postD / 2, W - postD / 2]) {
      plank(postW, joint - 0.006, postD, x, joint / 2 + 0.003, z);
      plank(postW, postH - joint, postD, x, (joint + postH) / 2, z);
      frame.add(H.box(THREE, mats.chairBase, postW - 0.006, 0.008, postD - 0.006,
        { x, y: 0.004, z, r: 0.002 }));
      const contact = H.contactShadow(THREE, 0.21, 0.21, { opacity: 0.55 });
      contact.position.set(x, 0, z);
      frame.add(contact);
    }
    for (const y of [joint / 2, joint * 1.5]) {
      frame.add(H.box(THREE, mats.metalDark, 0.012, joint - 0.19, 0.002,
        { x, y, z: W, cast: false }));
      frame.add(H.box(THREE, mats.chairBase, 0.006, joint - 0.2, 0.002,
        { x, y, z: W + 0.0015, cast: false }));
    }
    for (let i = 1; i <= rungN; i++) {
      const y = i * rungStep;
      plank(0.025, rungH, W - 2 * postD, x, y, W / 2);
      // Recessed pins on the outer end grain.
      for (const z of [postD / 2, W - postD / 2]) {
        frame.add(H.cyl(THREE, mats.woodDark, 0.006, 0.006, 0.0025, {
          x: x < L / 2 ? 0 : L, y, z, rz: Math.PI / 2, seg: 10, cast: false,
        }));
      }
    }
  }

  // The long guard joins the two end frames directly, leaving the folded
  // duvet visible in the opening above the load-bearing rail.
  const span = L - 2 * postW;
  const railT = 0.032, setback = 0.009;
  const railZ = setback + railT / 2;
  plank(span, rungH, railT, L / 2, high + guardH - rungH / 2, W - railZ);
  for (const d of decks) {
    for (const z of [railZ, W - railZ]) {
      plank(span, railH, railT, L / 2, d + RAIL_LIP - railH / 2, z);
    }
    // Pale panel and cross braces are particularly visible over the desks.
    const width = W - 2 * (setback + railT);
    frame.add(H.box(THREE, mats.partition, span, 0.017, width,
      { x: L / 2, y: d - 0.0085, z: W / 2 }));
    for (let i = 1; i <= 3; i++) {
      frame.add(H.box(THREE, mats.metalDark, 0.024, 0.024, width,
        { x: postW + i * span / 4, y: d - 0.029, z: W / 2 }));
    }
    addBedding(ctx, frame, d, !bunk ? 'loft' : d === high ? 'upper' : 'lower');
  }

  // The Unit 1 photo shows a separate leaning ladder on the bunk only.
  // A second ladder in front of the loft would block the aisle-side chair.
  if (bunk) {
    const ladder = buildLadder(ctx, { topY: high + RAIL_LIP });
    ladder.position.set(L - spec.LADDER.footInset, 0, W - setback);
    frame.add(ladder);
    const shade = H.contactShadow(THREE, L + 0.1, W + 0.16, { opacity: 0.38 });
    shade.position.set(L / 2, 0, W / 2);
    frame.add(shade);
  }
  return bed;
}

// Local z=0 is the outer face of the deck rail. Treads stay level while the
// broad side faces lean. Recessed dark plugs sit on the sides of the ladder.
export function buildLadder(ctx, { topY } = {}) {
  const { THREE, mats, spec, H } = ctx;
  const { LADDER, BED } = spec;
  const { w, railT, rungT, lean } = LADDER;
  const yTop = topY ?? BED.bunk.deckHi + RAIL_LIP;
  const angle = Math.atan2(lean, yTop);
  const cos = Math.cos(angle);
  const stringer = 0.028;
  const ladder = new THREE.Group();
  ladder.name = 'ladder';
  const zAt = y => railT / (2 * cos) + lean * (1 - y / yTop);
  for (const side of [-1, 1]) {
    const x = side * (w - stringer) / 2;
    const height = yTop + 0.08;
    ladder.add(H.box(THREE, mats.wood, stringer, (height - 0.01) / cos, railT,
      { x, y: height / 2 + 0.005, z: zAt(height / 2 + 0.005), rx: -angle, r: 0.004 }));
    ladder.add(H.box(THREE, mats.chairBase, stringer + 0.004, 0.021, railT + 0.004,
      { x, y: 0.0105, z: zAt(0.01), r: 0.003 }));
    // Folded steel saddle drops over the top of the side rail.
    ladder.add(H.box(THREE, mats.brushed, 0.023, 0.005, 0.052,
      { x, y: yTop + 0.003, z: -0.012 }));
    ladder.add(H.box(THREE, mats.brushed, 0.023, 0.035, 0.005,
      { x, y: yTop - 0.015, z: -0.036 }));
  }

  for (let i = 1; i <= 5; i++) {
    const y = i * yTop / 6;
    const z = zAt(y);
    ladder.add(H.box(THREE, mats.wood, w - 2 * stringer, rungT, railT - 0.009,
      { y, z, r: 0.003 }));
    for (const side of [-1, 1]) {
      ladder.add(H.cyl(THREE, mats.metalDark, 0.01, 0.01, 0.003,
        { x: side * w / 2, y, z, rz: Math.PI / 2, seg: 12 }));
    }
  }
  const shade = H.contactShadow(THREE, w + 0.2, 0.3, { opacity: 0.25 });
  shade.position.set(0, 0, zAt(0));
  ladder.add(shade);
  return ladder;
}
