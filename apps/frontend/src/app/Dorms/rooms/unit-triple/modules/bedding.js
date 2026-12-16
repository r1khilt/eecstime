// Twin XL bedding is made in bed-local coordinates, from head to foot (+x)
// and wall to aisle (+z). Keep all fabric on the bed when it is rearranged.
const textiles = {
  loft:  { cover: 0xeee7d6, sham: 0xb9ac96, throw: 0x89978a, phase: 0.6 },
  upper: { cover: 0x357389, sham: 0x6a8e98, throw: 0xe4dac7, phase: 3.1 },
  lower: { cover: 0xb76e54, phase: 5.3 },
};

const { sin, cos, PI } = Math;
const TILE_METERS = 0.22;
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// An unbleached weave at close range. The same small, seamless tile doubles as
// a height field. Mipmapping lets its fine threads disappear at room scale.
export function cotton(THREE, { pattern, start = 0, end = 1 } = {}) {
  // Use a full-width repeat on the blue quilt to leave its turned sheet
  // and contrasting folded throw plain.
  const n = pattern === 'diamond' ? 256 : 128;
  const width = pattern === 'jacquard' ? 8 * n : n;
  const data = new Uint8Array(width * n * 4);
  let seed = 101;
  for (let i = 0; i < width * n; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const x = i % width, y = Math.floor(i / width);
    const u = (x % n) / n - 0.5, v = y / n - 0.5;
    const noise = 19 * (seed / 4294967296);
    let fiber = 228 + noise + 7 * cos((x + y) * PI / 2);
    if (pattern === 'jacquard' && x > width * start && x < width * end) {
      // Tonal jacquard medallions, like the Unit 2 tour's teal coverlet.
      const angle = Math.atan2(u, v);
      const r = Math.hypot(u, v);
      const petals = cos(8 * angle);
      const border = 0.21 + 0.064 * petals + 0.018 * sin(32 * angle);
      if (r < border && (r < 0.05 || r > 0.09)) {
        fiber *= 0.52 + 0.22 * sin(50 * r + 2 * petals);
      } else if (Math.abs(r - border - 0.035) < 0.009) fiber *= 0.6;
    } else if (pattern === 'diamond') {
      // Puckering along the stitched diamonds in the pale matelassé.
      const seam = Math.max(cos(4 * PI * (u + v)), cos(4 * PI * (u - v)));
      fiber *= 1 - 0.2 * smooth((seam - 0.84) / 0.16);
    }
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = fiber;
    data[i * 4 + 3] = 255;
  }
  const map = new THREE.DataTexture(data, width, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 0.14, vertexColors: true,
    side: THREE.DoubleSide, roughness: 0.94,
  });
}

// Deform an indexed cloth grid, storing tension and seam shading per vertex.
// A common metric UV scale keeps the weave consistent from shams to duvet.
function fabric(THREE, mat, cols, rows, width, depth, sample) {
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const { position, uv } = geo.attributes;
  const rgb = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const u = (i % (cols + 1)) / cols, v = Math.floor(i / (cols + 1)) / rows;
    const { x, y, z, color, shade } = sample(u, v);
    position.setXYZ(i, x, y, z);
    uv.setXY(i, u * width / TILE_METERS, v * depth / TILE_METERS);
    rgb.setXYZ(i, color.r * shade, color.g * shade, color.b * shade);
  }
  geo.setAttribute('color', rgb);
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, mat);
  cloth.castShadow = cloth.receiveShadow = true;
  return cloth;
}

function piping(THREE, mat, points, radius) {
  const path = new THREE.CatmullRomCurve3(points, true);
  const seam = new THREE.Mesh(new THREE.TubeGeometry(path, 80, radius, 5, true), mat);
  seam.receiveShadow = true;
  return seam;
}

function pillow(THREE, mat, tint, upright, phase) {
  const group = new THREE.Group();
  const color = new THREE.Color(tint);
  const w = upright ? 0.43 : 0.36;
  const d = upright ? 0.69 : 0.594;
  // The panels meet in a pinched perimeter seam, with fine creases opening out
  // from the edges. Both faces are visible on the propped sham.
  function panel(a, b, side) {
    const fullness = ((1 - a * a) * (1 - b * b)) ** 0.33;
    const pinch = sin(17 * b + 2 * a + phase) ** 6 * a ** 4
      + sin(12 * a - 3 * b) ** 6 * b ** 4;
    const lift = 0.018 * sin(3 * a + phase) * b ** 3 + 0.012 * cos(5 * b) * a ** 3;
    return {
      x: a * (w / 2 - 0.015 * (1 - b * b)),
      y: lift + side * fullness * ((upright ? 0.09 : 0.104) - 0.047 * pinch),
      z: b * (d / 2 - 0.016 * (1 - a * a)),
      color, shade: 0.84 + 0.16 * fullness - pinch * 0.1,
    };
  }
  for (const side of [-1, 1]) {
    group.add(fabric(THREE, mat, 18, 26, w, d,
      (u, v) => panel(side * (2 * u - 1), 2 * v - 1, side)));
  }
  const edge = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([a, b], index) => {
    const [nextA, nextB] = corners[(index + 1) % 4];
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const { x, y, z } = panel(a + t * (nextA - a), b + t * (nextB - b), 1);
      edge.push(new THREE.Vector3(x, y, z));
    }
  });
  const cord = new THREE.MeshStandardMaterial({ color, roughness: 0.86 });
  group.add(piping(THREE, cord, edge, 0.0023));
  group.rotation.set(0, sin(phase) * 0.065, upright ? -1.17 + 0.08 * sin(phase) : -0.15);
  return group;
}

function duvet(ctx, plain, style) {
  const { THREE, spec: { BED, COLORS } } = ctx;
  const { phase } = textiles[style];
  const lower = style === 'lower';
  const base = new THREE.Color(textiles[style].cover);
  const cuff = new THREE.Color(COLORS.sheet);
  const throwColor = new THREE.Color(textiles[style].throw ?? COLORS.blanket);
  const start = lower ? 0.27 : 0.415;
  const span = BED.L - 0.09 - start;
  // One continuous section wraps from the top around the mattress edge,
  // hangs under gravity, then curls in at the hem. Keep the top bunk's foot
  // tucked behind the ladder. The lower quilt is free to fall past the rail.
  const cols = 112;
  const cuffEnd = style === 'loft' ? 12 : 9;
  const throwStart = style === 'loft' ? 84 : 79;
  let mat = plain;
  if (style === 'loft') mat = cotton(THREE, { pattern: 'diamond' });
  if (style === 'upper') {
    mat = cotton(THREE, {
      pattern: 'jacquard', start: (cuffEnd + 1) / cols, end: (throwStart - 1) / cols,
    });
    mat.map.repeat.x = TILE_METERS / span;
  }
  return fabric(THREE, mat, cols, 50, span, BED.W + 0.3, (u, v) => {
    const turn = Math.min(1, Math.max(0, (v - 0.64) / 0.16)) * PI / 2;
    const flap = Math.max(0, (v - 0.8) / 0.2);
    const hem = smooth((v - 0.96) / 0.04);
    const x = start + span * u + 0.065 * sin(5 * v + phase) * (1 - u)
      + 0.021 * sin(5 * v - phase) * u;
    const tuck = style === 'upper' ? smooth((x - BED.L + 0.75) / 0.18) : 0;
    const edge = 1 - smooth(Math.min(u, 1 - u) * 25);
    // Uneven tension forms sharp, short puckers on top of the soft folds.
    // Warp both directions to let each crease drift and fade independently.
    const p = x + 0.052 * sin(4 * x - 5 * v + phase) + 0.022 * cos(16 * v + phase);
    const folds = sin(16 * p + 2 * v) + 0.62 * sin(43 * p - 9 * v + phase);
    const ridge = sin(31 * p - 5 * v) + 0.75 * cos(14 * x + 27 * v);
    const crease = Math.exp(-8 * ridge * ridge) * (0.5 + 0.5 * cos(13 * p + 21 * v));
    const crinkle = sin(92 * p + 9 * sin(6 * x + v)) * cos(27 * v + 12 * x);
    const loft = 0.057 + 0.007 * sin(8 * x - 4 * v + phase)
      + 0.005 * folds - 0.011 * crease + 0.003 * crinkle;
    const bulge = (0.007 * folds - 0.017 * crease + 0.005 * crinkle) * (1 - 0.9 * tuck);
    const radius = 0.126 - 0.063 * tuck;
    const z = 0.027 + (BED.W - 0.113) * Math.min(1, v / 0.64)
      + sin(turn) * (radius + bulge - 0.021 * edge) - 0.018 * hem;

    // Turned sheet and folded throw share the underlying drape. Short steps
    // at the seams catch the light; two woven bands run across the throw.
    const column = Math.round(cols * u);
    const sheet = column <= cuffEnd;
    const throwOn = !lower && column >= throwStart && column <= 108;
    const stripe = throwOn && (column === 87 || column === 90 || column === 104);
    const seam = column === cuffEnd + 1 || (!lower && (column === throwStart - 1 || column === 109));
    const crown = (1 - edge) * smooth(v * 16);
    const top = BED.mattH - 0.005 + crown * (loft + (sheet || throwOn ? 0.022 : 0)
      - (seam ? 0.009 : 0));
    const drop = lower ? -0.139 : -0.023 + 0.087 * tuck;
    const bottom = drop + 0.006 * folds + 0.011 * sin(9 * x)
      + 0.008 * hem - (throwOn ? 0.012 : 0);
    const y = (top - radius * (1 - cos(turn))) * (1 - flap) + bottom * flap;
    return {
      x, y, z,
      color: sheet || stripe ? cuff : throwOn ? throwColor : base,
      shade: 0.97 - 0.18 * crease - 0.15 * edge - 0.18 * Number(seam)
        - 0.12 * flap - 0.17 * hem + 0.042 * folds,
    };
  });
}

export function addBedding(ctx, frame, deck, style) {
  const { THREE, spec: { BED, COLORS }, H, mats } = ctx;
  const { L, W, mattL, mattW, mattH } = BED;
  const bare = new THREE.Group();
  const dressed = new THREE.Group();
  bare.userData.moveinOnly = true;
  dressed.userData.furnishedOnly = true;
  bare.position.y = dressed.position.y = deck;
  frame.add(bare, dressed);

  const center = { x: L / 2, y: mattH / 2, z: W / 2, r: 0.033 };
  bare.add(H.box(THREE, mats.mattress, mattL, mattH, mattW, center));
  const welt = new THREE.MeshStandardMaterial({
    color: new THREE.Color(COLORS.mattress).multiplyScalar(1.4), roughness: 0.42,
  });
  for (const y of [0.012, mattH - 0.012]) {
    const points = [];
    for (let i = 0; i < 4; i++) {
      const x = L / 2 + (i === 0 || i === 3 ? 1 : -1) * (mattL / 2 - 0.046);
      const z = W / 2 + (i < 2 ? 1 : -1) * (mattW / 2 - 0.046);
      for (let j = 0; j <= 4; j++) {
        const a = (i + j / 4) * PI / 2;
        points.push(new THREE.Vector3(x + 0.041 * cos(a), y, z + 0.041 * sin(a)));
      }
    }
    bare.add(piping(THREE, welt, points, 0.0045));
  }
  dressed.add(H.box(THREE, mats.sheet, mattL, mattH, mattW, center));
  const mat = cotton(THREE);
  dressed.add(duvet(ctx, mat, style));
  const { phase, sham } = textiles[style];
  const back = pillow(THREE, mat, style === 'loft' ? sham : COLORS.pillow, true, phase);
  back.position.set(0.178, mattH + 0.187, W / 2 + 0.035 * sin(phase));
  dressed.add(back);
  const front = pillow(THREE, mat, style === 'upper' ? sham : COLORS.pillow, false, phase + 1);
  front.position.set(0.422, mattH + 0.144, W / 2 + 0.117 * cos(phase));
  dressed.add(front);
}
