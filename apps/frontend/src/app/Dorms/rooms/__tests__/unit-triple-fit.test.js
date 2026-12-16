import { Group } from 'three';
import { expect, it } from 'vitest';
import { tripleBuiltins } from '../unit-triple/fit.js';
import { BED, DESK, LAYOUT } from '../unit-triple/spec.js';

function furniture(id, x, z, yaw = 0) {
  const object = new Group();
  object.position.set(x, 0, z);
  object.rotation.y = yaw;
  const [{ center, fitBoxes }] = tripleBuiltins([{ id, object }]);
  const group = new Group();
  group.position.copy(center);
  object.position.sub(center);
  group.add(object);
  return { group, boxes: () => fitBoxes(group) };
}

function overlaps(a, b) {
  return a.boxes().some(p => b.boxes().some(q =>
    p.x0 < q.x1 && p.x1 > q.x0 && p.z0 < q.z1 && p.z1 > q.z0 &&
    p.y0 < q.y1 && p.y1 > q.y0));
}

it.each(['a', 'b', 'c'])('allows chair %s under its desktop but blocks the drawer bank', suffix => {
  const key = suffix === 'c' ? '3' : suffix.toUpperCase();
  const desk = LAYOUT['desk' + key], chair = LAYOUT['chair' + key];
  const table = furniture('desk-' + suffix, desk.cx, desk.cz ?? desk.z,
    suffix === 'c' ? Math.PI / 2 : Math.PI);
  const seat = furniture('chair-' + suffix, chair.x, chair.z, chair.rotY);
  expect(overlaps(table, seat)).toBe(false);
  seat.group.position[suffix === 'c' ? 'z' : 'x'] += DESK.pedW / 2;
  expect(overlaps(table, seat)).toBe(true);
});

it('keeps the under-loft desks between the end frames, including after a layout edit', () => {
  const { loft, deskA, deskB } = LAYOUT;
  const bed = furniture('loft', loft.x, loft.z);
  const a = furniture('desk-a', deskA.cx, deskA.z, Math.PI);
  const b = furniture('desk-b', deskB.cx, deskB.z, Math.PI);
  expect(overlaps(bed, a)).toBe(false);
  expect(overlaps(bed, b)).toBe(false);
  b.group.position.x += BED.postW;
  expect(overlaps(bed, b)).toBe(true);
  a.group.position.y += BED.loft.deck - DESK.h;
  expect(overlaps(bed, a)).toBe(true);
});

it('rotates the ladder around the bunk frame center', () => {
  const { bunk } = LAYOUT;
  const bed = furniture('bunk', bunk.x + BED.L, bunk.z, Math.PI);
  expect(bed.group.position.z).toBeCloseTo(bunk.z - BED.W / 2);
  const ladderEdge = Math.min(...bed.boxes().map(b => b.z0));
  expect(ladderEdge).toBeLessThan(bunk.z - BED.W);
  bed.group.rotation.y = Math.PI / 2;
  const rotatedEdge = Math.min(...bed.boxes().map(b => b.x0));
  expect(rotatedEdge - bed.group.position.x).toBeCloseTo(ladderEdge - bed.group.position.z);
});
