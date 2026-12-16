import { describe, expect, it } from 'vitest';

import {
  getTapWalkTarget,
  isTapGesture,
  stepTowardWalkTarget,
} from '../walk-physics.js';

describe('touch walk controls', () => {
  it('treats a stationary touch as a tap but preserves look drags', () => {
    expect(isTapGesture({ x: 20, y: 30 }, { x: 28, y: 38 })).toBe(true);
    expect(isTapGesture({ x: 20, y: 30 }, { x: 33, y: 30 })).toBe(false);
  });

  it('queues each tap forward from the current queued destination', () => {
    const first = getTapWalkTarget({ x: 1, z: 2 }, null, 0);
    const second = getTapWalkTarget({ x: 1, z: 2 }, first, 0);

    expect(first).toEqual({ x: 1.9, z: 2 });
    expect(second).toEqual({ x: 2.8, z: 2 });
  });

  it('moves to a tap destination without overshooting it', () => {
    const position = { x: 0, z: 0 };
    const target = { x: 1, z: 0 };

    expect(stepTowardWalkTarget(position, target, 0.4)).toBe(false);
    expect(position).toEqual({ x: 0.4, z: 0 });
    expect(stepTowardWalkTarget(position, target, 1)).toBe(true);
    expect(position).toEqual(target);
  });
});
