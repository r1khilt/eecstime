import { buildStudyProps } from './study-props.js';

// Berkeley Housing's Unit 2 virtual-tour photo bhs_056 shows both desk fronts.
// The three drawer fronts are inset into a light oak perimeter. The top fascia
// under the loft runs across the whole desk and carries a small round lock.
export function buildStudyDesk(ctx, { variant = 'A' } = {}) {
  const { THREE, mats, spec, H } = ctx;
  const D = spec.DESK;
  const desk = new THREE.Group();
  desk.name = 'study-desk-' + variant;

  const front = -D.d / 2;
  const left = D.w / 2 - 0.008;       // sitting at -z and looking toward +z
  const right = -left;
  const endT = D.endT;
  const stock = 0.019;
  const kneeLeft = left - endT;
  const kneeRight = right + D.pedW;
  const kneeX = (kneeLeft + kneeRight) / 2;
  const kneeW = kneeLeft - kneeRight;
  const drawerX = right + D.pedW / 2;
  const trayH = variant === 'window' ? 0.064 : 0.048;
  const caseTop = D.h - D.topT - trayH;
  const plinthH = 0.036;
  const recessed = new THREE.MeshStandardMaterial({ color: 0x503824, roughness: 0.85 });

  // All panels share the room's wood materials and grain mapping. The reveal
  // behind the drawer fronts is recessed enough to show from an oblique view.
  const panel = (x, y, z, w, h, d, r = 0.003, mat = mats.wood) => {
    desk.add(H.box(THREE, mat, w, h, d, { x, y, z, r }));
  };
  panel(0, D.h - D.topT / 2, 0, D.w, D.topT, D.d, 0.007);
  panel(0, D.h - D.topT - 0.002, 0, D.w - 0.008, 0.004, D.d - 0.009, 0.001, mats.woodDark);

  // The standalone desk's pull-out writing surface stops at the pedestal.
  // Both under-loft desks have a full-width apron over the drawer bank.
  const apronX = variant === 'window' ? kneeX : 0;
  const apronW = variant === 'window' ? kneeW - 0.005 : 2 * left;
  const apronY = caseTop + trayH / 2;
  panel(apronX, apronY, front + 0.036, apronW, trayH, 0.02, 0, recessed);
  panel(apronX, apronY, front + 0.016, apronW, trayH - 0.008, 0.021);
  panel(kneeX, caseTop + 0.01, 0.018, kneeW, 0.019, D.d - 0.108);
  panel(kneeX, (caseTop + D.kneeH) / 2, D.d / 2 - 0.04,
    kneeW, caseTop - D.kneeH, D.modestyT);
  if (variant === 'window') {
    panel(drawerX, apronY, front + 0.036, D.pedW, trayH - 0.004, 0.022);
    panel(kneeX, caseTop + 0.01, front + 0.009, kneeW - 0.08, 0.009, 0.013);
  }
  const lockX = apronX - apronW / 2 + 0.12;
  desk.add(H.cyl(THREE, mats.brushed, 0.012, 0.012, 0.003,
    { x: lockX, y: apronY, z: front + 0.005, rx: Math.PI / 2 }));
  panel(lockX, apronY, front + 0.003, 0.003, 0.012, 0.002, 0, mats.chairBase);

  const caseH = caseTop - plinthH;
  const caseY = (plinthH + caseTop) / 2;
  const caseD = D.d - 0.055;
  const supportH = D.h - D.topT - 0.004;
  panel(left - endT / 2, (supportH + 0.012) / 2, 0, endT, supportH - 0.012, caseD);
  for (const x of [right + stock / 2, kneeRight - stock / 2]) {
    panel(x, (supportH + plinthH) / 2, 0, stock, supportH - plinthH, caseD);
  }
  const opening = D.pedW - stock * 2;
  panel(drawerX, caseY, D.d / 2 - 0.037, opening, caseH, stock);
  panel(drawerX, plinthH + stock / 2, 0, opening, stock, caseD);
  panel(drawerX, caseY, front + 0.067, opening, caseH, stock, 0, recessed);
  panel(drawerX, plinthH / 2 + 0.005, 0.014, D.pedW - 0.024, plinthH - 0.01,
    caseD - 0.05, 0.002, mats.woodDark);

  // The photo shows a shallow stationery drawer over two larger drawers
  // with a narrow finger lip along the top of each front.
  const heights = [0.19, 0.35, 0.46];
  let top = caseTop;
  for (const fraction of heights) {
    const h = (caseH - stock) * fraction;
    panel(drawerX, top - h / 2 - 0.003, front + 0.042, opening - 0.006, h - 0.011, 0.021, 0.004);
    panel(drawerX, top - 0.015, front + 0.032, opening - 0.009, 0.013, 0.01, 0.004);
    top -= h;
  }

  for (const x of [right + 0.04, kneeRight - 0.04, left - endT / 2]) {
    for (const z of [-1, 1]) {
      desk.add(H.cyl(THREE, mats.chairBase, 0.009, 0.012, 0.012,
        { x, y: 0.006, z: z * (caseD / 2 - 0.054), seg: 12 }));
    }
  }
  desk.add(H.contactShadow(THREE, D.w + 0.14, D.d + 0.16, { opacity: 0.23 }));
  const shadow = H.contactShadow(THREE, D.pedW + 0.11, D.d + 0.11, { opacity: 0.42 });
  shadow.position.x = drawerX;
  desk.add(shadow);
  const panelShadow = H.contactShadow(THREE, 0.16, D.d + 0.19, { opacity: 0.5 });
  panelShadow.position.x = left - endT / 2;
  desk.add(panelShadow);

  const props = buildStudyProps(ctx, variant);
  props.position.y = D.h;
  props.userData.furnishedOnly = true;
  desk.add(props);
  return desk;
}

// Flexing polypropylene back seen from behind in Berkeley's Unit 1 photo.
// Make the staggered vents real openings so the background, grazing-angle
// highlights, and cast shadows respond as the viewer walks past the desks.
function chairBack(THREE, C) {
  const geometry = new THREE.BufferGeometry();
  const positions = [], uv = [], indices = [];
  const columns = 13, rows = 13;
  const columnPitch = C.seatW / columns;
  const shellHeight = C.backH - 0.046;
  const vertex = (x, y) => {
    const u = x * 2 / columns - 1;
    const v = y / rows;
    // The lower wings wrap around the seat cushion. Above the lumbar bend
    // the sides taper inward, then flare slightly at the curved top edge.
    const wing = 1 - THREE.MathUtils.smoothstep(v, 0.32, 0.5);
    const radius = C.seatW / 2 * (0.92 + 0.15 * wing + 0.085 * v ** 5);
    const corner = Math.abs(u) ** 12 * (v ** 28 - (1 - v) ** 28);
    const px = u * (radius - 0.011 * Math.abs(corner));
    const py = C.seatH + 0.046 + shellHeight * v
      + (u * u - 1) * (0.004 + 0.011 * v) - 0.011 * corner;
    const pz = -C.seatD / 2 - 0.046 * v + 0.046 * Math.sin(Math.PI * v)
      + 0.047 * u * u + wing * 0.048 * u ** 6;
    // Adjacent indices address the front and rear of this point on the shell.
    positions.push(px, py, pz + 0.005, px, py, pz - 0.005);
    uv.push(x / columns, v, x / columns, v);
    return positions.length / 3 - 2;
  };
  const grid = Array.from({ length: rows * 2 + 1 }, (_, y) =>
    Array.from({ length: columns * 2 + 1 }, (_, x) => vertex(x / 2, y / 2)));
  const face = (a, b, c) => indices.push(a, b, c, c + 1, b + 1, a + 1);
  // Split edge normals so a rim doesn't make the entire shell look dented.
  const edgePoint = index => {
    positions.push(...positions.slice(index * 3, index * 3 + 6));
    uv.push(...uv.slice(index * 2, index * 2 + 4));
    return positions.length / 3 - 2;
  };
  const wall = (from, to) => {
    const a = edgePoint(from), b = edgePoint(to);
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  };

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const r = y * 2, c = x * 2;
      const outer = [grid[r][c], grid[r][c+1], grid[r][c+2], grid[r+1][c+2],
        grid[r+2][c+2], grid[r+2][c+1], grid[r+2][c], grid[r+1][c]];
      const vent = y >= 5 && y < rows - 1 && x >= 1 && x < columns - 1
        && !(y % 2 === 1 && x === 6);
      const ring = vent && outer.map((_, i) => {
        const a = (i - 3) * Math.PI / 4;
        const center = x + 0.5 + (y % 2 ? 0.22 * Math.sign(6 - x) : 0);
        return vertex(center + (0.0054 / columnPitch) * Math.cos(a), y + 0.5 + 0.15 * Math.sin(a));
      });
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        if (ring) {
          face(outer[i], outer[j], ring[j]);
          face(ring[j], ring[i], outer[i]);
          wall(ring[j], ring[i]);
        } else {
          face(outer[i], outer[j], grid[r+1][c+1]);
        }
        if ((y === 0 && i < 2) || (x === columns - 1 && (i === 2 || i === 3))
          || (y === rows - 1 && (i === 4 || i === 5)) || (x === 0 && i > 5)) {
          wall(outer[i], outer[j]);
        }
      }
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Rounded, dished upholstered seat with an integral waterfall edge.
function cushion(THREE, C) {
  const geometry = new THREE.SphereGeometry(1, 36, 18);
  const { position } = geometry.attributes;
  const soften = n => Math.sign(n) * Math.abs(n) ** 0.48;
  for (let i = 0; i < position.count; i++) {
    const x = soften(position.getX(i));
    const y = soften(position.getY(i));
    const z = soften(position.getZ(i));
    const px = x * C.seatW / 2 * (0.967 + 0.033 * z);
    const py = C.seatH - 0.037 + y * 0.037 + 0.014 * x * x - 0.023 * Math.max(0, z) ** 6;
    position.setXYZ(i, px, py, z * C.seatD / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function buildTaskChair({ THREE, mats, spec, H }) {
  const C = spec.CHAIR;
  const chair = new THREE.Group();
  chair.name = 'task-chair';
  const nylon = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.45 });
  const shell = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.43 });
  const seat = new THREE.MeshStandardMaterial({ color: 0x303942, roughness: 0.63 });
  const spin = new THREE.Group();
  spin.name = 'chair-swivel';
  const addMesh = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    spin.add(mesh);
  };
  chair.add(spin);
  addMesh(chairBack(THREE, C), shell);
  const pad = cushion(THREE, C);
  addMesh(pad, seat);
  // Follow the cushion's equator with the vinyl seam.
  const { widthSegments, heightSegments } = pad.parameters;
  const equator = (heightSegments / 2) * (widthSegments + 1);
  const rim = Array.from({ length: widthSegments }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(pad.attributes.position, equator + i));
  addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 64, 0.0016, 5, true), nylon);

  // Bent silver tube loops connecting the shell's lower wings to the tilt
  // mechanism, visible on either side of the seat from the room entrance.
  for (const side of [-1, 1]) {
    const path = [
      [0.047, -0.12, -0.071], [0.063, -0.124, -0.16], [0.098, -0.13, -0.205],
      [0.138, -0.12, -0.204], [0.219, -0.074, -0.172], [0.241, -0.049, -0.15],
      [0.244, 0.004, -0.142], [0.243, 0.075, -0.132],
    ].map(([x, y, z]) => new THREE.Vector3(side * x, C.seatH + y, z));
    addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 28, 0.011, 10), mats.brushed);
    spin.add(H.cyl(THREE, shell, 0.015, 0.014, 0.154,
      { x: side * 0.243, y: C.seatH + 0.121, z: -0.125, rx: 0.144, seg: 14 }));
  }

  spin.add(H.box(THREE, nylon, 0.354, 0.02, 0.35, { y: C.seatH - 0.079, r: 0.01 }));
  spin.add(H.box(THREE, nylon, 0.159, 0.063, 0.214, { y: C.seatH - 0.114, z: -0.02, r: 0.015 }));
  spin.add(H.cyl(THREE, nylon, 0.006, 0.006, 0.145,
    { x: -0.134, y: C.seatH - 0.113, rz: Math.PI / 2, seg: 10 }));
  spin.add(H.box(THREE, nylon, 0.063, 0.017, 0.055,
    { x: -0.218, y: C.seatH - 0.113, r: 0.008 }));
  spin.add(H.cyl(THREE, mats.chrome, 0.015, 0.015, 0.088, { y: C.seatH - 0.18 }));
  chair.add(H.cyl(THREE, nylon, 0.025, 0.032, 0.176, { y: 0.183 }));
  chair.add(H.cyl(THREE, nylon, 0.045, 0.054, 0.072, { y: 0.093 }));

  const casterShadow = H.contactShadow(THREE, 0.121, 0.109, { opacity: 0.52 });
  for (let i = 0; i < 5; i++) {
    const leg = new THREE.Group();
    leg.rotation.y = Math.PI / 2 + i * 2 * Math.PI / 5;
    const reach = C.baseR - 0.044;
    const spoke = H.box(THREE, nylon, reach, 0.038, 0.057,
      { x: reach / 2 + 0.008, y: 0.084, rz: -0.13, r: 0.012 });
    const positions = spoke.geometry.attributes.position;
    for (let j = 0; j < positions.count; j++) {
      const t = positions.getX(j) / reach + 0.5;
      positions.setZ(j, positions.getZ(j) * (1.2 - t * 0.62));
      positions.setY(j, positions.getY(j) + 0.008 * Math.sin(Math.PI * t));
    }
    leg.add(spoke);
    leg.add(H.cyl(THREE, nylon, 0.014, 0.015, 0.035, { x: reach, y: 0.046, seg: 12 }));
    for (const sign of [-1, 1]) {
      leg.add(H.cyl(THREE, mats.chairBlack, 0.025, 0.025, 0.014,
        { x: reach + 0.016, y: 0.025, z: sign * 0.012, rx: Math.PI / 2, seg: 16 }));
      leg.add(H.cyl(THREE, nylon, 0.016, 0.016, 0.002,
        { x: reach + 0.016, y: 0.025, z: sign * 0.019, rx: Math.PI / 2, seg: 12 }));
    }
    const contact = casterShadow.clone();
    contact.position.x = reach + 0.016;
    leg.add(contact);
    // The caster assemblies are fixed to the base. Keep their meshes at
    // the same level so the room's static batching can combine all five.
    leg.updateMatrix();
    for (const part of [...leg.children]) {
      part.applyMatrix4(leg.matrix);
      chair.add(part);
    }
  }
  chair.add(H.contactShadow(THREE, C.baseR * 2.38, C.baseR * 2.38, { opacity: 0.38 }));
  chair.userData.api = { setSpin(rad) { spin.rotation.y = rad; } };
  return chair;
}
