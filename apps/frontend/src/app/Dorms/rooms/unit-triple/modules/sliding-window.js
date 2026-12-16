// Full-height Unit 1 sliders. A single optical surface behind the weather
// seals keeps the view contained within the aperture, including in plan view.
import { buildGlazing } from './glazing.js';

export function buildSlidingWindow(ctx) {
  const { THREE, mats, spec, H } = ctx;
  const { ROOM, WINDOW: win, CURTAIN: curtain } = spec;
  const group = new THREE.Group();
  group.name = 'window';
  const zc = win.z0 + win.w / 2, yc = win.y0 + win.h / 2;
  const head = win.y0 + win.h;
  const face = ROOM.L + ROOM.wallT - win.frameD;
  const metal = new THREE.MeshStandardMaterial({ color: 0x89817b, metalness: 0.64, roughness: 0.38 });
  const seal = new THREE.MeshStandardMaterial({ color: 0x272327, roughness: 0.88 });
  const box = (m, x, y, z, d, h, w, r = 0) =>
    group.add(H.box(THREE, m, d, h, w, { x, y, z, r }));

  // Four-sided frame, recessed two-track channel, weatherstrip and stops.
  const frame = H.frame(THREE, mats.alu, win.w, win.h, win.frameT, win.frameD);
  frame.rotation.y = -Math.PI / 2;
  frame.position.set(face + win.frameD / 2, yc, zc);
  group.add(frame);
  const innerW = win.w - 2 * win.frameT;
  const innerH = win.h - 2 * win.frameT;
  for (const sign of [-1, 1]) {
    const y = yc + sign * (innerH / 2 - 0.009);
    box(metal, face, y, zc, 0.009, 0.025, innerW);
    for (const track of [0.016, 0.044, 0.071]) {
      box(metal, face + track, y, zc, 0.006, 0.018, innerW);
      box(seal, face + track + 0.007, y + sign * 0.006, zc, 0.009, 0.006, innerW);
    }
    const zj = zc + sign * (win.w / 2 - 0.006);
    box(mats.trim, ROOM.L + 0.019, yc, zj, 0.043, win.h, 0.012);
    box(mats.trim, ROOM.L - 0.006, yc, zj + sign * 0.025, 0.012, win.h, 0.05);
  }
  for (const offset of win.mullions) {
    const z = win.z0 + offset;
    box(mats.alu, face + 0.033, yc, z, 0.102, innerH, 0.048, 0.002);
    box(metal, face - 0.019, yc, z, 0.003, innerH, 0.036);
    for (const side of [-1, 1]) {
      box(seal, face + 0.042, yc, z + side * 0.028, 0.022, innerH, 0.009);
    }
  }
  for (const [i, offset] of win.sliders.entries()) {
    const z = win.z0 + offset;
    const inner = i === 1 || i === 2;
    const x = face + (inner ? 0.004 : 0.037);
    const sign = i < 2 ? 1 : -1;
    box(metal, x, yc, z, 0.034, innerH, 0.019, 0.0015);
    box(seal, x + 0.007, yc, z + sign * 0.011, 0.022, innerH, 0.006);
    box(mats.brushed, x - 0.017, yc, z - sign * 0.008, 0.003, innerH, 0.003);
    if (!inner) continue;
    // A stamped pull, a small pivot lock and countersunk fasteners.
    const latchY = win.y0 + 0.45;
    box(mats.alu, x - 0.025, latchY, z, 0.018, 0.135, 0.026, 0.003);
    box(metal, x - 0.042, latchY, z - sign * 0.007, 0.02, 0.092, 0.012, 0.003);
    box(metal, x - 0.042, latchY + 0.029, z + sign * 0.016, 0.017, 0.014, 0.045, 0.004);
    for (const dy of [-0.055, 0.055]) {
      group.add(H.cyl(THREE, mats.brushed, 0.003, 0.003, 0.002,
        { x: x - 0.034, y: latchY + dy, z, rz: Math.PI / 2, seg: 8 }));
    }
  }
  box(mats.trim, ROOM.L - 0.005, win.y0 - win.sillT / 2, zc,
    win.sillD, win.sillT, win.w + 0.09, 0.004);
  box(mats.trim, ROOM.L - 0.01, win.y0 - win.sillT - 0.037, zc, 0.019, 0.074, win.w + 0.04);
  box(mats.trim, ROOM.L - 0.055, head, zc, 0.085, 0.031, win.w + 0.10, 0.003);
  box(metal, ROOM.L - 0.055, curtain.trackY, zc, 0.04, 0.014, win.w + 0.03);
  box(seal, ROOM.L - 0.055, curtain.trackY - 0.008, zc, 0.013, 0.003, win.w);

  const glass = buildGlazing(ctx, innerW, innerH);
  glass.position.set(face + 0.082, yc, zc);
  glass.rotation.y = -Math.PI / 2;
  group.add(glass);
  const panels = [-1, 1].map(sign => drape(ctx, sign));
  group.add(...panels);
  const api = {
    setShade(t) {
      const draw = THREE.MathUtils.clamp(t, 0, 1);
      for (const panel of panels) panel.userData.draw(draw);
    },
    setNight(t) {
      const night = THREE.MathUtils.clamp(t, 0, 1);
      glass.material.uniforms.night.value = night;
      for (const panel of panels) panel.material.emissiveIntensity = 0.24 * (1 - night);
    },
    dispose() { glass.material.uniforms.panorama.value?.dispose(); },
  };
  group.userData.api = api;
  api.setShade(0);
  api.setNight(0);
  return group;
}

// Pleats are pinched at their hooks and loosen towards the hem. Vary their
// depth as the panels gather. Vertex color darkens valleys and doubled seams.
function drape({ THREE, spec, mats }, sign) {
  const { CURTAIN: c, ROOM } = spec;
  const cols = c.foldN * 14, rows = 32;
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = geo.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
  geo.setAttribute('color', colors);
  const fabric = mats.curtain.clone();
  fabric.vertexColors = true;
  fabric.color.setHex(spec.COLORS.curtain);
  fabric.emissive.setHex(0x487ca2);
  // Fine slubs in the woven blackout cloth are only visible close up.
  fabric.bumpMap = mats.wall.bumpMap;
  fabric.bumpScale = 0.48;
  const panel = new THREE.Mesh(geo, fabric);
  panel.name = sign === 1 ? 'loft-curtain' : 'bunk-curtain';
  panel.castShadow = panel.receiveShadow = true;
  panel.position.set(ROOM.L - (sign === 1 ? 0.05 : 0.057), c.trackY - 0.009, sign === 1 ? c.z0 : c.z1);
  const half = (c.z1 - c.z0) / 2;
  const open = sign === 1 ? 0.269 : 0.304;
  const waves = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, a = u * Math.PI * 2 * c.foldN;
      const phase = a + 0.49 * Math.sin(a * 0.26 + sign) +
        v * (1.07 * Math.sin(a * 0.22 + sign) + sign * 0.35) + 0.24 * Math.sin(5 * v + 0.14 * a);
      const fold = Math.sin(phase) * (0.87 + 0.09 * Math.cos(0.4 * a + v));
      const value = (0.69 - fold * 0.29 + 0.055 * Math.sin(0.34 * a + 3 * v)) * ((j < 1 || j === rows || i < 2 || i > cols - 2) ? 0.67 : 1);
      colors.setXYZ(waves.length, value, value, value);
      waves.push([u, v, fold, 0.006 * Math.sin(a * 0.45) + 0.004 * fold]);
      geo.attributes.uv.setXY(waves.length - 1, u * 7, v * 5);
    }
  }
  panel.userData.draw = draw => {
    const width = THREE.MathUtils.lerp(open, half + 0.004, draw);
    waves.forEach(([u, v, fold, hem], i) => {
      const flare = (1 - draw) * 0.065 * v * v;
      pos.setXYZ(i, c.panelT * fold * (1 - 0.43 * draw) - v * v * 0.008,
        -c.drop * v + hem * v * v, sign * (width + flare) * u);
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
  };
  return panel;
}
