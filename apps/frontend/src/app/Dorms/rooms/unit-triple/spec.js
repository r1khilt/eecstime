// Units 1–3 standard triple, in meters. See SPEC-UNIT-TRIPLE.md for sources
// and estimates. +x runs from the entry/closets to the window, +z from
// loft to bunk, +y from floor to ceiling. The renderer centers this room.
export const ROOM = {
  L: 4.19,     // 13'9": closet wall -> window wall
  W: 4.01,     // 13'2": upper loft wall -> opposite bunk wall
  H: 2.72,     // floor -> slab underside (between ribs)
  wallT: 0.15, // visual wall thickness (walls are boxes, seen from inside)
  baseH: 0.10, // dark vinyl cove base
  baseT: 0.010,
};

export const COLORS = {
  wall: 0xefe9dd,          // warm off-white painted plaster
  trim: 0xf6f4ee,          // white door casings / sills
  ceiling: 0xf1ede4,       // cream-painted concrete slab + ribs
  carpet: 0x3e4f6a,        // blue loop pile
  carpetDark: 0x5d685f,
  lino: 0xcdc6b4,          // beige entry linoleum patch
  cove: 0x4c4f52,          // dark vinyl cove base
  wood: 0xc0925a,          // honey maple (beds, desks, dressers, ladder)
  woodDark: 0x9e7443,      // end grain / drawer sides
  doorLeaf: 0x8a5f38,      // wood-veneer room door
  metalDark: 0x3a3a3d,
  chrome: 0xd9dbde,
  brushed: 0xb7babd,
  alu: 0x35312c,           // dark anodized window frame
  glass: 0xcfe0ea,
  mattress: 0x2b4570,      // navy vinyl dorm mattress
  duvet: 0xf0ede6, blanket: 0x9aa1aa, pillow: 0xfaf8f2,
  sheet: 0xe9e6df,
  chairBlack: 0x232527,    // task-chair mesh/fabric
  chairBase: 0x1b1c1e,
  fridge: 0x36383b,        // MicroChill black (shared w/ Blackwell module)
  curtain: 0x4376a4,       // Unit 1 blue drapes
  curtainDim: 0xab9573,
  partition: 0xf4f2ec,     // closet-bay white
  cork: 0xc09a63,          // pinboard under the loft
  radiator: 0xe9e6de,      // fin-tube convector cover
  brace: 0xd7d9da,         // exterior seismic brace, painted steel
  neighbor: 0xcfc8bb,      // neighboring tower precast panels
  lightLens: 0xf5f2e8,     // ceiling fixture acrylic
};

// --- architecture ---------------------------------------------------------
// Door module and room now use the same axes: the door is built in x=0,
// spanning z=0.12..1.03, and is placed at the room origin with no rotation.
// The hinge is at z=1.03; the leaf opens into +x, exactly as the official plan.
export const DOOR = {
  z0: 0.12, w: 0.91, h: 2.03, leafT: 0.045,
  hingeZ: 1.03,
  maxOpenDeg: 84, compactCloser: true,
  casingW: 0.075, casingT: 0.018,
  leverY: 1.00,
  peepY: 1.50,
};

export const WINDOW = {
  z0: 0.20, w: 3.61, y0: 0.78, h: 1.64,    // opening on window wall (x=ROOM.L)
  frameT: 0.036, frameD: 0.11,              // dark anodized aluminum
  // Unit 1 photo: two stationary sidelights, overlapping full-height sliders.
  mullions: [0.60, 3.01],
  sliders: [0.87, 1.59, 2.02, 2.74],
  sillD: 0.14, sillT: 0.03,                // white interior stool
};

export const CURTAIN = {
  trackY: 2.405, drop: 1.556,                // hem clears the sill instead of clipping it
  z0: WINDOW.z0, z1: WINDOW.z0 + WINDOW.w, // contained by the window jambs
  panelT: 0.035, foldN: 12,                // shallow folds stay inside the reveal
};

// Estimated from the Unit 1 window elevation. The two steel members
// converge above the head of the window, outside the room.
export const BRACE = {
  w: 0.22, t: 0.18, angleDeg: 55, standoff: 0.48, apexY: 3.06,
};

export const CEIL = {
  ribW: 0.14, ribD: 0.20,                  // one-way ribs, run along +x
  ribZ: [0.48, 1.24, 2.00, 2.76, 3.52],    // rib centerlines across W
  beamD: 0.30, beamW: 0.28,                // header beam along window wall
};

export const ENTRY = { x1: 1.16, z1: 1.08 }; // lino patch inside the left-wall entry

// --- furniture ------------------------------------------------------------
// Wood loft/bunk system (solid maple, ladder-rung end frames, pinned rails).
export const BED = {
  L: 2.22, W: 1.01,          // frame footprint incl posts
  mattL: 2.03, mattW: 0.91, mattH: 0.18,   // Twin XL
  postW: 0.060, postD: 0.078,              // substantial square maple posts in refs
  railH: 0.085,                             // side rail depth
  rungN: 6,                                // horizontal rungs per end frame
  bunk:  { deckLo: 0.40, deckHi: 1.50, postH: 1.88, guardH: 0.37 },
  loft:  { deck: 1.50, postH: 1.88, guardH: 0.37 },
};

export const LADDER = {
  footInset: 0.32, w: 0.40, railT: 0.10, rungT: 0.025, lean: 0.30, // horizontal run at floor
};

export const CLOSET = {                     // one run of TWO open bays on the
  z0: 1.03, bayW: 1.37, partT: 0.08, bays: 2, // fills hinge jamb -> far wall
  depth: 0.62,                              // protrudes +x from the closet wall
  headerY: 2.06,                            // soffit underside / top-shelf top
  shelfY: 1.88, rodY: 1.66,
  dresserBays: [0, 1],                      // one university dresser per bay
  mirror: { w: 0.34, h: 1.42, y0: 0.42 },   // on the door-facing (-z) end panel
};
// run spans z: z0 .. z0 + bays*bayW + (bays+1)*partT = 1.03 .. 4.01
// open fronts face +x at x = CLOSET.depth.
// both closet bays contain dressers; dresser 3 is freestanding at the bunk foot.

// Compact university drawer chest. Two units fit side-by-side in one 1.37 m
// closet bay, matching the supplied Unit 1 closet reference.
export const DRESSER = { w: 0.62, d: 0.52, h: 0.72, drawers: 4 };

export const DESK = {
  w: 1.0414, d: 0.61, topT: 0.035, h: 0.75, // 41 in wide; maple, right 3-drawer pedestal
  pedW: 0.40, endT: 0.024, kneeH: 0.62, modestyT: 0.018,
};

export const CHAIR = {                      // black armless task chair
  seatH: 0.46, seatW: 0.47, seatD: 0.45,
  backH: 0.52, baseR: 0.30,
};

export const FRIDGE = { w: 0.48, d: 0.50, h: 0.87 };     // MicroChill black
export const MICROWAVE = { w: 0.48, d: 0.38, h: 0.28 };  // sits on fridge

export const RADIATOR = {                   // fin-tube convector under window
  w: 2.55, d: 0.105, h: 0.32, y0: 0.145,      // slotted top, front louvers
};

export const LIGHTBOX = {                   // flush rectangular ceiling fixture
  w: 1.22, d: 0.30, h: 0.09,                // long axis along +x, between ribs
};

// --- placement ------------------------------------------------------------
// A pair of 41-inch desktops fits between the end frames with 8.6 mm
// to spare at each post. Center each seat in the open knee space.
const BED_X = ROOM.L - BED.L - 0.12;
const A_X = BED_X + (BED.L - DESK.w) / 2;
const B_X = A_X + DESK.w;
const SEAT_OFFSET = (DESK.pedW - DESK.endT) / 2;
const C_X = ROOM.L - RADIATOR.d - 0.04 - DESK.d / 2;
const C_Z = ROOM.W / 2 + SEAT_OFFSET;
const stopAngle = DOOR.maxOpenDeg * Math.PI / 180;

export const LAYOUT = {
  loft: { x: BED_X, z: 0.03 },
  bunk: { x: BED_X, z: ROOM.W - 0.02 },
  dresserBunk: { x: BED_X - DRESSER.w - 0.02, z: ROOM.W - 0.02 },
  fridge: { x: BED_X - FRIDGE.w - 0.02, z: 0.02, rotY: 0 },
  deskA: { cx: A_X, z: 0.02 + DESK.d / 2 },
  deskB: { cx: B_X, z: 0.02 + DESK.d / 2 },
  chairA: { x: A_X - SEAT_OFFSET, z: 0.72, rotY: Math.PI },
  chairB: { x: B_X - SEAT_OFFSET, z: 0.795, rotY: Math.PI - 0.12 },
  desk3: { cx: C_X, cz: C_Z },
  chair3: { x: C_X - DESK.d / 2 - 0.09, z: C_Z - SEAT_OFFSET, rotY: Math.PI / 2 },
  radiator: { cz: ROOM.W / 2 },

  lightbox: { x: 2.10, z: 2.38 },          // between ribs at 2.00 / 2.76
  switch: { wall: 'loft', along: 0.18, y: 1.15 }, // just around the entry corner
  outlets: [
    { wall: 'loft',   x: 2.12, y: 0.35 },  // under the loft
    { wall: 'loft',   x: 4.02, y: 0.35 },  // beyond the loft head
    { wall: 'loft',   x: BED_X - FRIDGE.w / 2 - 0.02, y: 1.045 },  // behind MicroChill
    { wall: 'loft',   x: 2.47, y: 1.10 },  // above the under-loft desks
    { wall: 'window', z: 0.42, y: 0.35 },  // beyond radiator ends
    { wall: 'window', z: 3.60, y: 0.35 },
  ],
  doorstop: { x: 0.84 * Math.sin(stopAngle), z: DOOR.hingeZ - 0.84 * Math.cos(stopAngle) + 0.012 },
  sprinklers: [{ x: 1.45, z: 2.42 }, { x: 3.08, z: 1.05 }],
  smoke: { x: 0.75, z: 0.85 },              // in the rib gap (0.57..1.13)
  corkboard: { x0: BED_X + 0.08, x1: BED_X + BED.L - 0.08,
    y0: 0.98, y1: 1.42 },                   // z=0 loft wall, under deck
};

export const EYE = 1.60; // walk-mode eye height
