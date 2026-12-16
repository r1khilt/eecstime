import { describe, it, expect } from 'vitest';
import {
  BED, CHAIR, CLOSET, CURTAIN, DESK, DOOR, DRESSER, FRIDGE, LAYOUT, RADIATOR, ROOM, WINDOW,
} from '../unit-triple/spec.js';

const near = (a, b, tolerance = 1e-9) => Math.abs(a - b) <= tolerance;

describe('unit triple entry wall and closet run', () => {
  // Entry wall: the first closet partition continues directly from the hinge
  // jamb. A later layout edit must not reintroduce the visible dead strip.
  it('begins the closet at the door hinge jamb', () => {
    expect(CLOSET.z0).toBe(DOOR.hingeZ);
  });

  it('finishes the closet run flush at the far wall', () => {
    const closetEnd = CLOSET.z0 + CLOSET.bays * CLOSET.bayW
      + (CLOSET.bays + 1) * CLOSET.partT;
    expect(near(closetEnd, ROOM.W)).toBe(true);
  });

  it('puts storage dressers in both closet bays', () => {
    expect(CLOSET.dresserBays).toEqual([0, 1]);
  });

  it('does not mount outlets in the entry door opening', () => {
    expect(LAYOUT.outlets.some((o) => o.wall === 'entry'
      && o.z > DOOR.z0 && o.z < DOOR.z0 + DOOR.w)).toBe(false);
  });

  it('fits two compact dressers side-by-side in one closet bay', () => {
    expect(DRESSER.w * 2 + 0.05).toBeLessThanOrEqual(CLOSET.bayW);
  });
});

describe('unit triple curtains', () => {
  it('begins the curtains inside the window jamb', () => {
    expect(CURTAIN.z0).toBe(WINDOW.z0);
  });

  it('ends the curtains inside the window jamb', () => {
    expect(CURTAIN.z1).toBe(WINDOW.z0 + WINDOW.w);
  });

  it('keeps the curtain hem clear of the top of the window sill', () => {
    expect(CURTAIN.trackY - CURTAIN.drop).toBeGreaterThan(WINDOW.y0);
  });
});

describe('unit triple bed walls', () => {
  // Official top-down render: loft/under-loft desks on z=0, bunk opposite.
  it('places the loft on the upper wall', () => {
    expect(LAYOUT.loft.z).toBeLessThan(0.05);
  });

  it('places the bunk on the opposite wall', () => {
    expect(LAYOUT.bunk.z).toBeGreaterThan(ROOM.W - 0.05);
  });

  it('aligns the opposing bed runs', () => {
    expect(LAYOUT.loft.x).toBe(LAYOUT.bunk.x);
  });

  it('keeps the beds close to the window/curtains', () => {
    expect(near(ROOM.L - (LAYOUT.loft.x + BED.L), 0.12)).toBe(true);
  });
});

describe('unit triple freestanding dresser and MicroChill', () => {
  // The remaining freestanding dresser sits at the bunk foot. The loft-side
  // storage dresser moved into the second closet bay, freeing the entry wall.
  it('keeps the bunk dresser left of the bunk', () => {
    expect(LAYOUT.dresserBunk.x + DRESSER.w).toBeLessThanOrEqual(LAYOUT.bunk.x);
  });

  it('keeps the MicroChill clear of the doorway and open-door ingress path', () => {
    expect(LAYOUT.fridge.x).toBeGreaterThan(DOOR.w + 0.2);
  });

  it('tucks the MicroChill beside the loft foot', () => {
    expect(LAYOUT.fridge.x + FRIDGE.w).toBeLessThanOrEqual(LAYOUT.loft.x);
  });
});

// Both chairs face the loft wall with room for the right-hand drawers.
it('uses the measured 41-inch standalone desk width', () => {
  expect(DESK.w).toBeCloseTo(41 * 0.0254, 10);
});

describe.each([
  ['A', LAYOUT.deskA, LAYOUT.chairA],
  ['B', LAYOUT.deskB, LAYOUT.chairB],
])('unit triple under-loft desk %s', (label, desk, chair) => {
  it('backs the under-loft desk to z=0', () => {
    expect(near(desk.z, 0.02 + DESK.d / 2)).toBe(true);
  });

  it('faces the under-loft chair toward its desk', () => {
    expect(Math.cos(chair.rotY)).toBeLessThan(-0.99);
  });

  it('sits the under-loft chair in front of its desk', () => {
    expect(chair.z).toBeGreaterThan(desk.z);
  });

  it('aligns the seat with the opening between the end panel and drawer stack', () => {
    const left = desk.cx - DESK.w / 2 + DESK.endT;
    const right = desk.cx + DESK.w / 2 - DESK.pedW;
    expect(chair.x).toBeCloseTo((left + right) / 2, 6);
    expect(chair.x - CHAIR.seatW / 2).toBeGreaterThan(left);
    expect(chair.x + CHAIR.seatW / 2).toBeLessThan(right);
  });
});

it('fits both desks between the loft posts without overlapping', () => {
  const left = LAYOUT.loft.x + BED.postW;
  const right = LAYOUT.loft.x + BED.L - BED.postW;
  expect(LAYOUT.deskA.cx - DESK.w / 2).toBeGreaterThan(left);
  expect(LAYOUT.deskB.cx + DESK.w / 2).toBeLessThan(right);
  expect(LAYOUT.deskB.cx - LAYOUT.deskA.cx).toBeCloseTo(DESK.w, 8);
});

it('keeps the window desk and its chair clear of the radiator and bed runs', () => {
  const { desk3, chair3, loft, bunk } = LAYOUT;
  expect(desk3.cx + DESK.d / 2).toBeLessThan(ROOM.L - RADIATOR.d);
  expect(desk3.cz - DESK.w / 2).toBeGreaterThan(loft.z + BED.W);
  expect(desk3.cz + DESK.w / 2).toBeLessThan(bunk.z - BED.W);
  expect(chair3.z).toBeCloseTo(desk3.cz - (DESK.pedW - DESK.endT) / 2, 6);
  expect(chair3.x).toBeLessThan(desk3.cx - DESK.d / 2);
  expect(chair3.rotY).toBe(Math.PI / 2);
});
