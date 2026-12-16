import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import * as H from '../helpers.js';
import * as spec from '../unit-triple/spec.js';
import { batchFurniture } from '../unit-triple/batching.js';
import { createMaterials } from '../unit-triple/materials.js';
import { buildWindow, buildDoor } from '../unit-triple/modules/doorwin.js';
import { buildBed } from '../unit-triple/modules/bed.js';
import { buildChair, buildDesk } from '../unit-triple/modules/desk.js';
import { buildClosetRun } from '../unit-triple/modules/closet.js';
import { buildWallDecor } from '../unit-triple/modules/wall-decor.js';
import { buildHall } from '../unit-triple/modules/hall.js';

const ctx = { THREE, H, spec, mats: createMaterials(THREE, { procedural: false }) };
const { BED, CLOSET, DOOR, LAYOUT, ROOM, WINDOW } = spec;
const bounds = object => new THREE.Box3().setFromObject(object, true);

describe('Unit 1 sliding window assembly', () => {
  const window = buildWindow(ctx);
  batchFurniture(window);
  const { setNight, setShade } = window.userData.api;
  const near = window.getObjectByName('loft-curtain');
  const far = window.getObjectByName('bunk-curtain');
  const view = window.getObjectByName('window-integrated-view');

  it('keeps glazing and the two external braces inside the opening in plan view', () => {
    const glass = bounds(view);
    expect(glass.max.x).toBeLessThan(ROOM.L + ROOM.wallT);
    expect(glass.min.y).toBeCloseTo(WINDOW.y0 + WINDOW.frameT);
    expect(glass.max.y).toBeCloseTo(WINDOW.y0 + WINDOW.h - WINDOW.frameT);
    expect(glass.min.z).toBeCloseTo(WINDOW.z0 + WINDOW.frameT);
    expect(glass.max.z).toBeCloseTo(WINDOW.z0 + WINDOW.w - WINDOW.frameT);
    expect(view.isReflector).toBe(true);
    expect(view.customDepthMaterial.uniforms.section.value).toEqual(view.material.uniforms.section.value);
    expect(WINDOW.transomY).toBeUndefined();
  });

  it('draws both hems above the sill and clear of the bed frames without leaving a center gap', () => {
    let previous = 0;
    for (const draw of [0, 0.25, 0.5, 0.75, 1]) {
      setShade(draw);
      const left = bounds(near), right = bounds(far);
      for (const panel of [left, right]) {
        expect(panel.min.x).toBeGreaterThan(LAYOUT.loft.x + BED.L);
        expect(panel.max.x).toBeLessThan(ROOM.L);
        expect(panel.min.y).toBeGreaterThan(WINDOW.y0);
        expect(panel.max.y).toBeLessThan(WINDOW.y0 + WINDOW.h);
      }
      expect(left.max.z).toBeGreaterThan(previous);
      expect(left.min.z).toBeCloseTo(WINDOW.z0);
      expect(right.max.z).toBeCloseTo(WINDOW.z0 + WINDOW.w);
      if (draw === 0) expect(right.min.z - left.max.z).toBeGreaterThan(2.75);
      if (draw === 1) expect(right.min.z).toBeLessThanOrEqual(left.max.z);
      previous = left.max.z;
    }
    setShade(0);
    expect(bounds(near).max.z).toBeLessThan(0.60);
  });

  it('can independently toggle night reflections and curtains', () => {
    setShade(0.42);
    const before = bounds(near);
    setNight(1);
    expect(view.material.uniforms.night.value).toBe(1);
    setNight(0);
    expect(view.material.uniforms.night.value).toBe(0);
    expect(bounds(near)).toEqual(before);
  });
});

it('keeps the leaf, handles and attached closer on the door side of the partition through the swing', () => {
  const door = buildDoor(ctx);
  const leaf = door.getObjectByName('door-leaf');
  for (let step = 0; step <= 16; step++) {
    door.userData.api.setOpen(step / 16);
    expect(bounds(leaf).max.z).toBeLessThan(CLOSET.z0);
    expect(bounds(leaf).max.x).toBeLessThan(LAYOUT.fridge.x);
  }
  const hall = bounds(buildHall(ctx));
  expect(hall.max.x).toBeLessThan(-ROOM.wallT);
  expect(hall.min.z).toBeCloseTo(DOOR.z0);
  expect(hall.max.z).toBeCloseTo(DOOR.hingeZ);
});

it('preserves the three sleep surfaces and the removable furnishings after batching', () => {
  const group = new THREE.Group();
  group.add(buildBed(ctx, { variant: 'bunk' }), buildBed(ctx, { variant: 'loft' }),
    buildClosetRun(ctx), buildWallDecor(ctx), buildChair(ctx));
  for (const variant of ['A', 'B', 'window']) group.add(buildDesk(ctx, { variant }));
  batchFurniture(group);
  const moveIn = [], furnished = [], lights = [];
  group.traverse(o => {
    if (o.userData.furnishedOnly) furnished.push(o);
    if (o.userData.moveinOnly) moveIn.push(o);
    if (o.userData.lampPower) lights.push(o);
  });
  expect(moveIn).toHaveLength(3);
  expect(furnished.length).toBeGreaterThanOrEqual(8);
  expect(lights).toHaveLength(3);
  furnished.forEach(o => { o.visible = false; });
  const visible = [];
  group.traverseVisible(o => visible.push(o));
  expect(lights.every(lamp => !visible.includes(lamp))).toBe(true);
  for (const mattress of moveIn) expect(visible).toContain(mattress);
});
