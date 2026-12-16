import { Box3, Matrix4, Vector3 } from 'three';
import { BED, CHAIR, DESK, DRESSER, FRIDGE, LADDER } from './spec.js';

// Room builders use different local origins, including a corner for a bed
// and the gas lift for a chair. Ignore shadows, ladder overhang and removable
// props when choosing a pivot for rotations and shared layout coordinates.
function pivot(id) {
  if (id === 'loft' || id === 'bunk') return new Vector3(BED.L / 2, 0, BED.W / 2);
  if (id.startsWith('dresser-')) return new Vector3(DRESSER.w / 2, 0, DRESSER.d / 2);
  if (id === 'microchill') return new Vector3(FRIDGE.w / 2, 0, FRIDGE.d / 2);
  return new Vector3();
}

// Boxes are in the builder's local axes, relative to the pivot. Leave space
// for both desks under the loft, each chair under its desktop, and storage
// below the lower bunk. The posts and drawer banks still block placements.
function volumes(id) {
  const box = (x0, x1, y0, y1, z0, z1) =>
    new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));

  if (id === 'loft' || id === 'bunk') {
    const x = BED.L / 2, z = BED.W / 2, h = BED[id].postH;
    const deck = id === 'loft' ? BED.loft.deck : BED.bunk.deckLo;
    const parts = [
      box(-x, x, deck - BED.railH, h, -z, z),
      box(-x, -x + BED.postW, 0, h, -z, z),
      box(x - BED.postW, x, 0, h, -z, z),
    ];
    if (id === 'bunk') {
      const cx = x - LADDER.footInset;
      parts.push(box(cx - LADDER.w / 2, cx + LADDER.w / 2, 0, BED.bunk.deckHi,
        z, z + LADDER.lean + LADDER.railT));
    }
    return parts;
  }
  if (id.startsWith('desk-')) {
    const x = DESK.w / 2, z = DESK.d / 2;
    return [
      box(-x, x, DESK.kneeH, DESK.h, -z, z),
      box(-x, -x + DESK.pedW, 0, DESK.kneeH, -z, z),
      box(x - DESK.endT, x, 0, DESK.kneeH, -z, z),
    ];
  }
  if (id.startsWith('chair-')) {
    const r = CHAIR.baseR, x = CHAIR.seatW / 2;
    return [
      box(-r, r, 0, CHAIR.seatH, -r, r),
      box(-x, x, CHAIR.seatH, CHAIR.seatH + CHAIR.backH, -r, -0.08),
    ];
  }
}

export function tripleBuiltins(definitions) {
  return definitions.map(def => {
    const { id, object } = def;
    if (!object) return def;
    const center = pivot(id).applyQuaternion(object.quaternion).add(object.position);
    const parts = volumes(id);
    const local = new Matrix4().makeRotationFromQuaternion(object.quaternion);
    // The planner group wraps a pre-rotated visual. Preserve both rotations,
    // including the slight chair swivel, without inflating the round base.
    const fitBoxes = parts && (group => {
      group.updateMatrix();
      const transform = group.matrix.clone().multiply(local);
      return parts.map((part, i) => {
        const b = part.clone();
        if (id.startsWith('chair-') && i === 0) {
          b.translate(group.position);
        } else {
          b.applyMatrix4(transform);
        }
        return { x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z0: b.min.z, z1: b.max.z };
      });
    });
    return { ...def, center, fitBoxes, pickVisibleMeshes: true };
  });
}
