// closet.js — Units 1–3 triple: ONE run of two OPEN closet bays on the ENTRY
// wall (x = 0), right of the door. No doors (ref 9.29.56: open fronts, white
// floor-to-ceiling partitions, chrome rod, clothes shelf, top shelf behind a
// white soffit/lip band, open storage above to the ceiling). The movable
// honey-maple dressers are placed separately by main.js so every one can be
// selected and edited; the closet carcass itself remains fixed millwork.
//
// Built in ROOM coordinates — main.js places the group at the origin.
// Run spans z = CLOSET.z0 .. z0 + 2*bayW + 3*partT (1.03 .. 4.01). The
// carcass embeds 15 mm into the x=0 wall so lighting/rounding can never create
// a visible gap; its open front remains exactly x=0.62, facing +x.
// The return facing the door (-z) carries the full-length mirror.
import { cotton } from './bedding.js';

export function buildClosetRun(ctx) {
  const { THREE, mats, spec, H } = ctx;
  const { CLOSET, ROOM } = spec;

  const bw = CLOSET.bayW, pt = CLOSET.partT, D = CLOSET.depth;
  const wallEmbed = 0.015;
  const xMid = (D - wallEmbed) / 2;       // partitions span -0.015..0.62
  const carcassD = D + wallEmbed;
  const linerT = 0.012;                   // white back liner over the plaster
  const xBack = linerT;                   // 0.012 usable interior back plane
  const rodX = 0.30;                      // rod 0.30 off the wall (hanger swing)

  const g = new THREE.Group();
  g.name = 'closetRun';

  // bay/partition z geometry: [P0][bay][P1][bay][P2]
  const partZ = [];                       // partition centerlines
  const bayCZ = [];                       // bay centerlines
  for (let i = 0; i <= CLOSET.bays; i++) partZ.push(CLOSET.z0 + pt / 2 + i * (bw + pt));
  for (let i = 0; i < CLOSET.bays; i++) bayCZ.push(CLOSET.z0 + pt + bw / 2 + i * (bw + pt));

  // The painted returns have a narrow eased edge strip and a continuation
  // of the black vinyl base from the room. Keep them inside the plan depth.
  for (const pz of partZ) {
    g.add(H.box(THREE, mats.partition, carcassD - 0.01, ROOM.H, pt,
      { x: xMid - 0.005, y: ROOM.H / 2, z: pz }));
    g.add(H.box(THREE, mats.trim, 0.01, ROOM.H - ROOM.baseH, pt - 0.001,
      { x: D - 0.005, y: (ROOM.H + ROOM.baseH) / 2, z: pz, r: 0.002 }));
    g.add(H.box(THREE, mats.cove, 0.01, ROOM.baseH, pt,
      { x: D - 0.005, y: ROOM.baseH / 2, z: pz, r: 0.001 }));
  }
  g.add(H.box(THREE, mats.cove, D, ROOM.baseH, 0.006,
    { x: D / 2, y: ROOM.baseH / 2, z: CLOSET.z0 - 0.003, r: 0.001 }));

  // ---- per-bay fit-out ------------------------------------------------------
  for (let i = 0; i < CLOSET.bays; i++) {
    const cz = bayCZ[i];

    const back = makeLiner(ctx);
    back.position.set(xBack, ROOM.H / 2, cz);
    g.add(back);

    // chrome rod at rodY with end flanges against the partitions
    g.add(H.cyl(THREE, mats.chrome, 0.014, 0.014, bw - 0.006,
      { x: rodX, y: CLOSET.rodY, z: cz, rx: Math.PI / 2 }));
    for (const s of [-1, 1]) {
      g.add(H.cyl(THREE, mats.brushed, 0.030, 0.030, 0.006,
        { x: rodX, y: CLOSET.rodY, z: cz + s * (bw / 2 - 0.003), rx: Math.PI / 2 }));
      g.add(H.cyl(THREE, mats.brushed, 0.018, 0.018, 0.021,
        { x: rodX, y: CLOSET.rodY, z: cz + s * (bw / 2 - 0.016), rx: Math.PI / 2 }));
    }

    // clothes shelf at shelfY (top surface): shallow slab over the rod zone,
    // on end cleats + a back cleat (ref: folded clothes slot under top shelf)
    const shATop = CLOSET.shelfY, shAT = 0.02, shAD = 0.38;
    const shAX = xBack + shAD / 2;
    g.add(H.box(THREE, mats.partition, shAD, shAT, bw - 0.006,
      { x: shAX, y: shATop - shAT / 2, z: cz, r: 0.003 }));
    for (const s of [-1, 1]) {
      g.add(H.box(THREE, mats.partition, shAD - 0.04, 0.035, 0.018,
        { x: shAX, y: shATop - shAT - 0.0175, z: cz + s * (bw / 2 - 0.012) }));
    }
    g.add(H.box(THREE, mats.partition, 0.018, 0.035, bw - 0.05,
      { x: xBack + 0.009, y: shATop - shAT - 0.0175, z: cz }));

    // top shelf: top surface at headerY, nearly full depth, on end cleats
    const shBTop = CLOSET.headerY, shBT = 0.025, shBD = 0.55;
    const shBX = xBack + shBD / 2;
    const shBFront = xBack + shBD;        // 0.562 front edge
    g.add(H.box(THREE, mats.partition, shBD, shBT, bw - 0.006,
      { x: shBX, y: shBTop - shBT / 2, z: cz }));
    for (const s of [-1, 1]) {
      g.add(H.box(THREE, mats.partition, shBD - 0.05, 0.035, 0.018,
        { x: shBX, y: shBTop - shBT - 0.0175, z: cz + s * (bw / 2 - 0.012) }));
    }

    // soffit band / usable lip: partition-to-partition fascia covering the
    // top-shelf edge, underside at ~headerY, rising 0.15 above the shelf so
    // stored boxes sit behind it and peek over (ref 9.29.56)
    g.add(H.box(THREE, mats.partition, 0.022, 0.18, bw - 0.003,
      { x: shBFront + 0.011, y: shBTop - shBT + 0.09 - 0.005, z: cz, r: 0.002 }));
    g.add(H.box(THREE, mats.trim, 0.03, 0.01, bw - 0.002,
      { x: shBFront + 0.011, y: shBTop + 0.155, z: cz, r: 0.002 }));
  }

  // ---- full-length mirror on the door-facing face of the z0 end panel ------
  // The thin silver channel and spring clips stand just proud of the glass.
  const mw = CLOSET.mirror.w, mh = CLOSET.mirror.h;
  const mcy = CLOSET.mirror.y0 + mh / 2;
  const faceZ = CLOSET.z0;                // end-panel face seen from the door
  const fr = H.frame(THREE, mats.brushed, mw + 0.012, mh + 0.012, 0.006, 0.008);
  fr.position.set(xMid, mcy, faceZ - 0.004);
  g.add(fr);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      g.add(H.box(THREE, mats.chrome, 0.020, 0.019, 0.003, {
        x: xMid + sx * mw * 0.31, y: mcy + sy * mh / 2, z: faceZ - 0.009, r: 0.001,
      }));
    }
  }
  const mir = H.makeMirror(THREE, mw, mh, { res: 512, color: 0xb5bab9 });
  mir.rotation.y = Math.PI;               // reflective face toward -z
  mir.position.set(xMid, mcy, faceZ - 0.006);
  H.noShadow(mir);
  g.add(mir);

  const fu = new THREE.Group();
  fu.userData.furnishedOnly = true;
  fu.name = 'closetContents';
  g.add(fu);

  // Offset along the rail, yaw, dye, hem drop, sleeve length, trim colour.
  // Leave a few hangers bare between groups of shirts. All hems must
  // clear the independently movable chests below.
  const rails = [
    [
      [-0.49, 0.16],
      [-0.31, 0.10, 0x3c566f, 0.82, 0.72],
      [-0.20, 0.09, 0xe2dbc9, 0.74, 0.34],
      [-0.09, 0.06, 0x95a8b6, 0.78, 0.38, 0x425064],
      [0.04, 0.03, 0x6b705a, 0.79, 0.73],
      [0.38, -0.18],
    ],
    [
      [-0.45, -0.15, 0x323e51, 0.81, 0.71, 0xe6d6a6],
      [-0.33, -0.12, 0x914c41, 0.75, 0.34],
      [-0.21, -0.08, 0xd5b585, 0.77, 0.38],
      [0.22, 0.18, 0xe8e6df, 0.74, 0.35],
      [0.34, 0.13, 0x545963, 0.82, 0.74],
      [0.48, 0.07],
    ],
  ];
  const hookPath = new THREE.CatmullRomCurve3([
    [0, -0.09], [0, -0.043], [-0.021, -0.022], [-0.020, 0.005],
    [0, 0.016], [0.018, 0.009], [0.023, -0.008],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const hook = new THREE.TubeGeometry(hookPath, 18, 0.002, 6);
  const cloth = cotton(THREE);
  for (const [i, cz] of bayCZ.entries()) {
    for (const [dz, yaw, dye, drop, sleeve, trim] of rails[i]) {
      const hanger = new THREE.Mesh(hook, mats.chrome);
      hanger.position.set(rodX, CLOSET.rodY, cz + dz);
      hanger.rotation.y = yaw;
      hanger.receiveShadow = true;
      hanger.updateMatrix();
      fu.add(hanger);
      // All static pieces share a parent so the room can batch like materials.
      const hang = mesh => {
        mesh.applyMatrix4(hanger.matrix);
        fu.add(mesh);
      };
      if (dye) {
        hang(makeGarment(THREE, cloth, dye, drop, sleeve, 23 * dz + i, trim));
      } else {
        for (const s of [-1, 1]) {
          hang(H.box(THREE, mats.wood, 0.22, 0.018, 0.012, {
            x: 0.10 * s, y: -0.12, rz: -0.34 * s, r: 0.005,
          }));
        }
        hang(H.cyl(THREE, mats.wood, 0.005, 0.005, 0.4,
          { y: -0.158, rz: Math.PI / 2, seg: 10 }));
      }
    }
  }

  // Lidded linen bins with bound edges and finger grommets. Tuck these behind
  // the upper lip and below the ceiling ribs crossing the open storage area.
  for (const [i, dz, dye] of [[0, 0.32, 0xb6a791], [1, -0.25, 0x777d7f]]) {
    const bin = new THREE.Group();
    bin.position.set(0.29, CLOSET.headerY, bayCZ[i] + dz);
    bin.rotation.y = i === 0 ? -0.045 : 0.025;
    const linen = cloth.clone();
    linen.vertexColors = false;
    linen.side = THREE.FrontSide;
    linen.color.setHex(dye);
    bin.add(H.box(THREE, linen, 0.45, 0.32, 0.36, { y: 0.16, r: 0.012 }));
    bin.add(H.box(THREE, linen, 0.466, 0.04, 0.376, { y: 0.337, r: 0.006 }));
    bin.add(H.cyl(THREE, mats.brushed, 0.027, 0.027, 0.005,
      { x: 0.226, y: 0.245, rz: Math.PI / 2 }));
    bin.add(H.cyl(THREE, mats.chairBlack, 0.021, 0.021, 0.001,
      { x: 0.229, y: 0.245, rz: Math.PI / 2 }));
    fu.add(bin);
  }
  for (const [i, mat] of [mats.blanket, mats.sheet, mats.pillow, mats.sheet].entries()) {
    const towel = H.box(THREE, mat, 0.41 - i * 0.012, 0.086, 0.36 - i * 0.01, {
      x: 0.30 + Math.sin(i * 2) * 0.014, y: CLOSET.headerY + 0.04 + i * 0.08,
      z: bayCZ[0] - 0.23 + 0.011 * Math.cos(i), ry: 0.07 * Math.sin(i), r: 0.037,
    });
    fu.add(towel);
  }
  return g;
}

// Static shadow falloff inside each recess. The liner only meets fixed
// geometry, so moving a dresser never leaves a painted silhouette behind.
function makeLiner({ THREE, mats, spec: { CLOSET, ROOM } }) {
  const material = mats.partition.clone();
  material.vertexColors = true;
  const plane = new THREE.PlaneGeometry(CLOSET.bayW, ROOM.H, 16, 36);
  const positions = plane.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const edge = CLOSET.bayW / 2 - Math.abs(positions.getX(i));
    const y = positions.getY(i) + ROOM.H / 2;
    const vertical = Math.min(y, ROOM.H - y, Math.abs(y - CLOSET.shelfY),
      Math.abs(y - CLOSET.headerY));
    const shade = 0.84 - 0.15 * Math.exp(-edge * 13) - 0.24 * Math.exp(-vertical * 8);
    colors.push(shade, shade, shade);
  }
  plane.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const back = new THREE.Mesh(plane, material);
  back.rotation.y = Math.PI / 2;
  back.receiveShadow = true;
  return back;
}

// Unit 2 photo 20230222_VirtualTourDay2_bhs_056 shows two full-width drawers
// above a split bottom row, thick maple gables and flush finger pulls. The
// shell (including top and front) fits the exact planner footprint. Origin
// is the back left corner, +z faces the room.
export function buildDresser(ctx) {
  const { THREE, mats, spec, H } = ctx;
  const { w, d, h } = spec.DRESSER;
  const g = new THREE.Group();
  g.name = 'dresser';

  const side = 0.021, top = 0.024, plinth = 0.036;
  const reveal = mats.woodDark.clone();
  reveal.color.multiplyScalar(0.32);
  // Recessed toe kick, inset back and carcass. The two thicker uprights
  // extend all the way to the floor like the chests in the room photos.
  g.add(H.box(THREE, mats.woodDark, w - 2 * side, plinth, d - 0.06,
    { x: w / 2, y: plinth / 2, z: d / 2 - 0.018 }));
  g.add(H.box(THREE, mats.wood, w - 2 * side, h - top - plinth, d - 0.034,
    { x: w / 2, y: (h - top + plinth) / 2, z: (d - 0.034) / 2 }));
  g.add(H.box(THREE, reveal, w - 2 * side, h - top - plinth, 0.008,
    { x: w / 2, y: (h - top + plinth) / 2, z: d - 0.03 }));
  for (const x of [side / 2, w - side / 2]) {
    g.add(H.box(THREE, mats.wood, side, h - top, d - 0.002,
      { x, y: (h - top) / 2, z: d / 2 - 0.001, r: 0.002 }));
  }
  g.add(H.box(THREE, mats.wood, w, top, d,
    { x: w / 2, y: h - top / 2, z: d / 2, r: 0.004 }));

  // Full-width eased upper lip sits just proud of a shadowed finger recess.
  const gap = 0.004, faceW = w - 2 * (side + gap);
  const lower = (h - top - plinth) * 0.45, upper = (h - top - plinth - lower) / 2;
  const drawer = (x, bottom, width, height) => {
    const slab = height - 0.018;
    g.add(H.box(THREE, mats.wood, width, slab, 0.021, {
      x, y: bottom + gap + slab / 2, z: d - 0.0155, r: 0.0025,
    }));
    g.add(H.box(THREE, mats.wood, width, 0.016, 0.026, {
      x, y: bottom + height - 0.018, z: d - 0.013, r: 0.003,
    }));
  };
  for (const s of [-1, 1]) {
    drawer(w / 2 + s * (faceW + gap) / 4, plinth, (faceW - gap) / 2, lower);
  }
  for (let i = 0; i < 2; i++) {
    drawer(w / 2, plinth + lower + upper * i, faceW, upper);
  }
  // Keep the shadow symmetric so the planner measures the true centre.
  const shadow = H.contactShadow(THREE, w + 0.1, d, { opacity: 0.43 });
  shadow.position.set(w / 2, 0, d / 2);
  g.add(shadow);
  return g;
}

// A collapsed knit hangs quite differently from a shirt on a mannequin.
// Use thin, rippled cross sections for the open neck, torso and sleeves.
// One indexed mesh per garment, including the darker ribbing at each hem.
function makeGarment(THREE, material, dye, drop, sleeve, phase, trim) {
  const positions = [], colors = [], uvs = [], indices = [];
  const tint = new THREE.Color(dye);
  const stripe = trim && new THREE.Color(trim);
  const { cos, sin, PI } = Math;
  // Each profile runs from the hook down, in metres. Profiles give the
  // drop, centre offset from the hanger, half-width, thickness and dye.
  function drape(profile, side, steps) {
    const start = positions.length / 3;
    for (const [row, [y, offset, width, depth, tone = 1, color = tint]] of profile.entries()) {
      const fall = Math.min(1, y / 0.38);
      for (let j = 0; j < steps; j++) {
        const angle = j * PI * 2 / steps;
        const pleat = sin((side ? 4 : 6) * angle + phase + y * 4 + side) +
          0.42 * cos((side ? 6 : 9) * angle + y * 7 - phase);
        const x = side * offset + width * cos(angle) + fall * 0.006 * sin(phase + 8 * y);
        const sag = 0.006 * sin(3 * angle + phase + 2 * y) + 0.009 * cos(angle) * sin(phase);
        const z = sin(angle) * depth + 0.008 * fall * pleat + 0.005 * sin(y * 10 + phase);
        positions.push(x, -y + fall * sag, z);
        uvs.push((x + z) / 0.22, y / 0.22);
        const shade = tone * (0.91 + 0.07 * pleat * sin(angle));
        colors.push(color.r * shade, color.g * shade, color.b * shade);
        if (row > 0) {
          const a = start + (row - 1) * steps + j;
          const b = start + (row - 1) * steps + (j + 1) % steps;
          indices.push(a, b, a + steps, b, b + steps, a + steps);
        }
      }
    }
  }

  const long = sleeve > 0.5;
  drape([
    [0.077, 0, 0.058, 0.014, 0.57], [0.074, 0, 0.060, 0.017],
    [0.087, 0, 0.064, 0.019], [0.089, 0, 0.065, 0.018, 0.75],
    [0.099, 0, 0.123, 0.023], [0.133, 0, 0.198, 0.028],
    [0.176, 0, 0.207, 0.029], [0.245, 0, 0.195, 0.028],
    [0.312, 0, 0.186, 0.025], [0.398, 0, 0.183, 0.024],
    [0.480, 0, 0.185, 0.021], [0.590, 0, 0.189, 0.022],
    [drop - 0.065, 0, 0.196, 0.025], [drop - 0.029, 0, 0.193, 0.021],
    [drop - 0.018, 0, 0.183, 0.019, 0.68], [drop, 0, 0.182, 0.019, 0.92],
  ], 0, 32);

  for (const side of [-1, 1]) {
    const cuff = long ? 0.031 : 0.044;
    const bands = stripe ? [
      [0.275, 0.214, 0.043, 0.029], [0.277, 0.214, 0.043, 0.029, 1, stripe],
      [0.295, 0.216, 0.043, 0.028, 1, stripe], [0.297, 0.216, 0.043, 0.028],
    ] : [];
    const folds = long ? [
      [0.394, 0.219, 0.044, 0.030], [0.475, 0.228, 0.039, 0.030],
      [0.575, 0.219, 0.047, 0.025], [0.635, 0.217, 0.042, 0.030],
    ] : [];
    drape([
      [0.123, 0.161, 0.012, 0.010], [0.133, 0.181, 0.032, 0.023],
      [0.154, 0.197, 0.037, 0.032], [0.211, 0.203, 0.043, 0.034],
      [0.264, 0.212, 0.043, 0.029], ...bands, ...folds,
      [sleeve - 0.049, 0.22, 0.042, 0.026], [sleeve - 0.035, 0.222, cuff, 0.022, 0.68],
      [sleeve - 0.031, 0.222, cuff, 0.023], [sleeve, 0.222, cuff, 0.022, 0.87],
    ], side, 24);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const garment = new THREE.Mesh(geometry, material);
  garment.castShadow = garment.receiveShadow = true;
  return garment;
}
