export const JUMP_SPEED = 5.2;
export const JUMP_GRAVITY = 13;
export const HOP_MARGIN = 0.06;
export const TAP_WALK_DISTANCE = 0.9;
export const TAP_GESTURE_SLOP = 12;

// Walk mode intentionally ignores furniture so a visitor cannot get trapped
// in a dense layout. The room perimeter remains solid.
export function constrainToRoom(position, room, radius) {
  position.x = Math.max(radius, Math.min(room.L - radius, position.x));
  position.z = Math.max(radius, Math.min(room.W - radius, position.z));
  return position;
}

// A touch that stays within this small radius is a walk command. Larger
// gestures remain camera-look drags.
export function isTapGesture(start, end, slop = TAP_GESTURE_SLOP) {
  return Math.hypot(end.x - start.x, end.y - start.y) <= slop;
}

export function getTapWalkTarget(position, queuedTarget, yaw, distance = TAP_WALK_DISTANCE) {
  const origin = queuedTarget ?? position;
  return {
    x: origin.x + Math.cos(yaw) * distance,
    z: origin.z - Math.sin(yaw) * distance,
  };
}

// Mutates the position so this can work with either a Three.js Vector3 or a
// lightweight test object. Returns true once the target has been reached.
export function stepTowardWalkTarget(position, target, distance) {
  const dx = target.x - position.x;
  const dz = target.z - position.z;
  const remaining = Math.hypot(dx, dz);
  if (remaining <= distance) {
    position.x = target.x;
    position.z = target.z;
    return true;
  }
  position.x += dx / remaining * distance;
  position.z += dz / remaining * distance;
  return false;
}

export function createJumpState() {
  return { height: 0, velocity: 0, grounded: true, queued: false };
}

export function queueJump(jump) {
  if (jump.grounded) jump.queued = true;
}

export function resetJump(jump) {
  jump.height = 0;
  jump.velocity = 0;
  jump.grounded = true;
  jump.queued = false;
}

export function stepJump(jump, dt) {
  if (jump.queued && jump.grounded) {
    jump.velocity = JUMP_SPEED;
    jump.grounded = false;
  }
  jump.queued = false;

  if (!jump.grounded) {
    jump.velocity -= JUMP_GRAVITY * dt;
    jump.height += jump.velocity * dt;
    if (jump.height <= 0) resetJump(jump);
  }
  return jump.height;
}
