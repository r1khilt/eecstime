// In desk space the sitter looks towards +z. These are illustrative personal
// setups for furnished mode, inspired by the Unit 1 and 2 room photographs.
export function buildStudyProps({ THREE, H, mats }, variant) {
  const props = new THREE.Group();
  const material = (color, roughness = 0.6, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const paper = material(0xf1e7d2, 0.91);
  const dark = material(0x1c222b, 0.48);
  const glaze = material(0xf0ede2, 0.22);
  const aluminum = material(0xb8bdc6, 0.31, 0.63);
  const contact = H.contactShadow(THREE, 1, 1, { opacity: 0.47 });

  function item(x, z, angle, w, d) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = angle;
    const shadow = contact.clone();
    shadow.scale.set(w, 0.2, d);
    g.add(shadow);
    props.add(g);
    return g;
  }

  function mesh(g, geometry, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  }

  function lathe(g, mat, profile) {
    const shape = profile.map(([r, y]) => new THREE.Vector2(r, y));
    return mesh(g, new THREE.LatheGeometry(shape, 28), mat);
  }

  function tube(g, mat, radius, points) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(g, new THREE.TubeGeometry(curve, 18, radius, 8), mat);
  }

  function artwork(draw, height = 400) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = height;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  function laptop(x, z, open) {
    const g = item(x, z, open ? 0.065 : -0.11, 0.41, 0.287);
    const metal = open ? aluminum : material(0x555e66, 0.3, 0.55);
    g.add(H.box(THREE, metal, 0.328, 0.013, 0.224, { y: 0.0065, r: 0.005 }));
    g.add(H.cyl(THREE, dark, 0.004, 0.004, 0.25,
      { y: 0.012, z: 0.108, rz: Math.PI / 2, seg: 12 }));
    for (const slot of [0.055, 0.079]) {
      g.add(H.box(THREE, dark, 0.001, 0.003, 0.009, { x: 0.164, y: 0.007, z: slot }));
    }
    if (!open) {
      g.add(H.box(THREE, dark, 0.322, 0.001, 0.219, { y: 0.0135 }));
      g.add(H.box(THREE, metal, 0.328, 0.006, 0.224, { y: 0.017, r: 0.003 }));
      mesh(g, new THREE.RingGeometry(0.014, 0.017, 32), mats.chrome, 0, 0.0202)
        .rotation.x = -Math.PI / 2;
      return;
    }

    // Real keycaps, staggered rows and a recessed trackpad outline.
    g.add(H.box(THREE, dark, 0.277, 0.0006, 0.104, { y: 0.0132, z: 0.041 }));
    const key = material(0xffffff, 0.6);
    const legends = ['              ', ' 1234567890-= ', ' QWERTYUIOP[] ', ' ASDFGHJKL;   ',
      ' ZXCVBNM,./   ', '      ◀ ▲▶'];
    key.map = artwork(c => {
      c.fillStyle = '#1f2328';
      c.fillRect(0, 0, 640, 256);
      c.fillStyle = '#d0d3da';
      c.textAlign = 'center';
      c.font = '14px Arial';
      legends.forEach((row, r) => [...row].forEach((s, i) =>
        c.fillText(s, (i + 0.5) * 640 / 14, (r + 0.61) * 256 / 6)));
    }, 256);
    if (!key.map) key.color.setHex(0x1f2328);
    for (let row = 0; row < 6; row++) {
      const widths = row === 5 ? [1, 1, 1, 1, 6, 1, 1, 1, 1, 1]
        : [1 + row * 0.24, ...Array(12).fill(1), 2 - row * 0.24];
      let left = 0.135;
      for (const [col, units] of widths.entries()) {
        const w = 0.018 * units;
        const cap = H.box(THREE, key, w - 0.0016, 0.0011, 0.0148,
          { x: left - w / 2, y: 0.014, z: 0.083 - row * 0.017 });
        const uv = cap.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (col + 1 - uv.getX(i)) / 14, 1 - (row + uv.getY(i)) / 6);
        }
        g.add(cap);
        left -= w;
      }
    }
    g.add(H.box(THREE, dark, 0.136, 0.0003, 0.078, { y: 0.0131, z: -0.06 }));
    g.add(H.box(THREE, aluminum, 0.134, 0.0004, 0.076, { y: 0.0132, z: -0.06 }));
    const lid = new THREE.Group();
    lid.position.set(0, 0.012, 0.108);
    lid.rotation.x = 0.26;
    g.add(lid);
    lid.add(H.box(THREE, aluminum, 0.328, 0.219, 0.006, { y: 0.11, r: 0.003 }));
    lid.add(H.box(THREE, mats.blackGloss, 0.325, 0.214, 0.001, { y: 0.11, z: -0.0035 }));
    const map = artwork(drawLandscape);
    const screen = new THREE.MeshStandardMaterial({
      color: 0x1c1e25, roughness: 0.22, emissive: map ? 0xffffff : 0x355b74,
      emissiveMap: map, emissiveIntensity: 0.76,
    });
    mesh(lid, new THREE.PlaneGeometry(0.316, 0.1975), screen, 0, 0.113, -0.0043)
      .rotation.y = Math.PI;
  }

  function books(x, z, colors, titles) {
    const g = item(x, z, variant === 'B' ? 0.23 : -0.07, 0.39, 0.293);
    // One local texture holds the top cover and the spines of the stack.
    const print = material(0xffffff, 0.78);
    print.map = artwork(c => drawBooks(c, colors, titles), 576);
    function label(book, w, h, top, bottom) {
      const plane = new THREE.PlaneGeometry(w, h);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, 1 - (bottom + uv.getY(i) * (top - bottom)) / 576);
      }
      return mesh(book, plane, print);
    }
    let y = 0;
    colors.forEach((color, i) => {
      const cover = material(color);
      const w = 0.248 - i * 0.016, d = 0.185 - i * 0.012;
      const h = [0.041, 0.026, 0.016][i];
      const book = new THREE.Group();
      book.position.set(i * 0.007, y + h / 2, 0);
      book.rotation.y = [0, 0.14, -0.06][i];
      book.add(H.box(THREE, paper, w - 0.006, h - 0.004, d - 0.006));
      for (const s of [-1, 1]) {
        book.add(H.box(THREE, cover, w, 0.002, d, { y: s * (h / 2 - 0.001) }));
      }
      book.add(H.box(THREE, cover, w, h, 0.004, { z: -d / 2 + 0.001 }));
      if (print.map) {
        const spine = label(book, w, h, 400 + 58 * i, 458 + 58 * i);
        spine.rotation.y = Math.PI;
        spine.position.z = -d / 2 - 0.0013;
        if (i === colors.length - 1) {
          const face = label(book, w, d, 0, 400);
          face.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ');
          face.position.y = h / 2 + 0.0003;
        }
      }
      g.add(book);
      y += h;
    });
  }

  function notes() {
    const g = item(0.127, -0.093, 0.085, 0.383, 0.268);
    g.add(H.box(THREE, material(0x294567), 0.333, 0.003, 0.221, { y: 0.0015 }));
    g.add(H.box(THREE, paper, 0.327, 0.008, 0.215, { y: 0.007 }));
    const pages = new THREE.PlaneGeometry(0.329, 0.217, 32, 2);
    const pos = pages.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = Math.abs(pos.getX(i));
      pos.setZ(i, 0.012 + 0.009 * Math.sin(Math.PI * Math.sqrt(x / 0.165)));
    }
    pages.computeVertexNormals();
    const stationery = material(0xfffcf5, 0.95);
    stationery.map = artwork(drawNotebook);
    const page = mesh(g, pages, stationery);
    page.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ');
    const pen = item(-0.084, -0.11, 0.24, 0.02, 0.17);
    pen.add(H.cyl(THREE, dark, 0.0045, 0.0045, 0.134, { rx: Math.PI / 2, y: 0.0045, seg: 10 }));
    pen.add(H.cyl(THREE, mats.chrome, 0.0006, 0.0045, 0.012,
      { rx: Math.PI / 2, y: 0.0045, z: 0.073, seg: 10 }));
    pen.add(H.box(THREE, mats.chrome, 0.003, 0.002, 0.037, { y: 0.01, z: -0.047 }));
  }

  function penCup(x, z) {
    const g = item(x, z, 0, 0.124, 0.124);
    lathe(g, glaze, [[0, 0], [0.036, 0], [0.04, 0.005], [0.04, 0.091],
      [0.039, 0.094], [0.036, 0.094], [0.035, 0.091], [0.035, 0.008], [0, 0.008]]);
    const pens = [dark, material(0xd88a35), material(0x467097), dark, material(0x9a5040), aluminum];
    pens.forEach((mat, i) => {
      const a = i * 2.39, h = 0.152 + 0.014 * Math.sin(i * 4);
      const body = H.cyl(THREE, mat, 0.005, 0.005, h, {
        x: Math.cos(a) * 0.022, y: 0.008 + h / 2, z: Math.sin(a) * 0.022,
        rx: Math.sin(a) * 0.23, rz: -Math.cos(a) * 0.23, seg: 8,
      });
      body.add(H.cyl(THREE, glaze, 0.005, 0.005, 0.005, { y: h / 2 + 0.002, seg: 8 }));
      g.add(body);
    });
  }

  function mug() {
    const g = item(-0.254, -0.127, -0.46, 0.135, 0.135);
    const blue = material(0x3e6879, 0.24);
    lathe(g, blue, [[0, 0], [0.032, 0], [0.039, 0.006], [0.044, 0.073],
      [0.043, 0.095], [0.041, 0.098], [0.038, 0.095], [0.037, 0.006], [0, 0.006]]);
    tube(g, blue, 0.006, [[-0.041, 0.08, 0], [-0.068, 0.077, 0],
      [-0.072, 0.048, 0], [-0.04, 0.022, 0]]);
    g.add(H.cyl(THREE, material(0x4d2819, 0.18), 0.038, 0.037, 0.003, { y: 0.082 }));
  }

  function litGlass(g, radius, height, isGlobe = false) {
    const glass = glaze.clone();
    glass.emissive.setHex(0xffc789);
    glass.emissiveIntensity = 0;
    const bulb = mesh(g, new THREE.SphereGeometry(radius, 24, 16), glass, 0, height);
    bulb.castShadow = false;
    bulb.userData.taskLamp = true;
    const light = new THREE.PointLight(0xffc183, 0, isGlobe ? 0.89 : 0.72, 1.65);
    light.position.set(0, height - (isGlobe ? 0 : 0.084), 0);
    light.userData.lampPower = isGlobe ? 0.13 : 0.09;
    g.add(light);
  }

  function lamp(x, z, side) {
    const g = item(x, z, 0, 0.197, 0.197);
    const enamel = side === 1 ? glaze : material(0x39434b, 0.37, 0.29);
    lathe(g, enamel, [[0, 0], [0.073, 0], [0.076, 0.003], [0.075, 0.012],
      [0.071, 0.017], [0.013, 0.021], [0.011, 0.027], [0, 0.027]]);
    g.add(H.cyl(THREE, aluminum, 0.009, 0.009, 0.004, { y: 0.019, z: -0.048 }));
    tube(g, enamel, 0.007, [[0, 0.024, 0], [0, 0.25, 0], [0.02 * side, 0.325, -0.02],
      [0.093 * side, 0.347, -0.05], [0.126 * side, 0.327, -0.069]]);
    g.add(H.cyl(THREE, dark, 0.019, 0.019, 0.002, { x: 0.126 * side, y: 0.001, z: 0.105 }));
    tube(g, enamel, 0.002, [[0, 0.006, 0.073], [0.026 * side, 0.0027, 0.089],
      [0.088 * side, 0.0027, 0.081], [0.119 * side, 0.0045, 0.098],
      [0.126 * side, 0.002, 0.105]]);
    const head = new THREE.Group();
    head.position.set(0.126 * side, 0.327, -0.069);
    head.rotation.set(0.37, 0, 0.42 * side);
    lathe(head, enamel, [[0, 0.01], [0.016, 0.01], [0.017, 0], [0.029, -0.003],
      [0.036, -0.009], [0.063, -0.116], [0.062, -0.119], [0.06, -0.118],
      [0.033, -0.011], [0, -0.01]].reverse());
    litGlass(head, 0.029, -0.079);
    head.add(H.cyl(THREE, aluminum, 0.018, 0.018, 0.05, { y: -0.032 }));
    g.add(head);
  }

  function plant(x, z, scale) {
    const g = item(x, z, 0, 0.167, 0.167);
    g.scale.setScalar(scale);
    const clay = material(0xb26847, 0.85);
    lathe(g, clay, [[0, 0], [0.063, 0], [0.067, 0.012], [0.052, 0.013],
      [0.048, 0.006], [0.059, 0.088], [0.064, 0.089], [0.064, 0.108],
      [0.055, 0.108], [0.054, 0.089], [0, 0.086]]);
    g.add(H.cyl(THREE, material(0x38251b), 0.055, 0.053, 0.009, { y: 0.094 }));
    // Arch the leaves out from a tight rosette, curving both sides away
    // from a lighter midrib. A shared vertex-colored material keeps one draw.
    const leaf = new THREE.MeshStandardMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: 0.58,
    });
    for (let i = 0; i < 24; i++) {
      const blade = new THREE.PlaneGeometry(1, 1, 4, 10);
      const pos = blade.attributes.position;
      const colors = [];
      const ring = i / 24, angle = i * 2.4;
      const reach = 0.132 - ring * 0.104 + Math.sin(i) * 0.008;
      const rise = 0.092 + ring * 0.083 + Math.sin(i * 5) * 0.019;
      const base = new THREE.Color([0x467038, 0x5c893e, 0x325737, 0x809c45][i % 4]);
      for (let j = 0; j < pos.count; j++) {
        const t = pos.getY(j) + 0.5, u = pos.getX(j) * 2;
        const width = Math.pow(Math.sin(Math.PI * t), 0.77) * 0.019 + 0.0004;
        const y = rise * Math.sin(t * (2.53 - ring * 1.18)) + width * u * u * 0.46;
        pos.setXYZ(j, reach * (0.12 + t * 0.88), y, u * width + Math.sin(i + t * 3) * 0.009);
        base.clone().multiplyScalar((0.5 + t * 0.62) * (u === 0 ? 1.35 : 1))
          .toArray(colors, j * 3);
      }
      blade.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      blade.computeVertexNormals();
      mesh(g, blade, leaf, 0, 0.096).rotation.y = angle;
    }
  }

  if (variant === 'window') {
    laptop(0.111, -0.095, true);
    plant(0.378, 0.157, 0.91);
    lamp(-0.374, 0.162, 1);
    penCup(-0.139, 0.154);
    books(-0.264, -0.107, [0x22405b, 0xcc8a38, 0x537874],
      ['Probability', 'Geometry', 'Linear Algebra']);
  } else if (variant === 'B') {
    laptop(0.115, -0.058, false);
    books(-0.265, -0.068, [0x794343, 0x284863], ['Algorithms', 'Graph Theory']);
    plant(-0.32, 0.156, 0.81);
    const globe = item(0.362, 0.158, 0, 0.16, 0.16);
    lathe(globe, mats.wood, [[0, 0], [0.054, 0], [0.054, 0.035],
      [0.052, 0.038], [0, 0.038]]);
    litGlass(globe, 0.082, 0.104, true);
  } else {
    notes();
    lamp(0.366, 0.159, -1);
    penCup(0.052, 0.166);
    books(-0.264, 0.115, [0x304b48, 0x90383f, 0x293752], ['Physics', 'Circuits', 'Signals']);
    mug();
  }

  // All accessories move as a unit. Keep the mesh transforms but put them
  // at the same level for batchFurniture's sibling-only material merging.
  const parts = [];
  props.traverse(o => { if (o.isMesh || o.isLight) parts.push(o); });
  for (const part of parts) props.attach(part);
  for (const group of props.children.filter(o => o.isGroup)) props.remove(group);
  return props;
}

function drawBooks(c, colors, titles) {
  const hex = value => '#' + value.toString(16).padStart(6, '0');
  titles.forEach((title, i) => {
    c.fillStyle = hex(colors[i]);
    c.fillRect(0, 400 + 58 * i, 640, 58);
    c.fillStyle = '#fff2cd';
    c.fillRect(41, 410 + 58 * i, 32, 38);
    c.font = 'bold 30px Georgia';
    c.fillText(title, 114, 438 + 58 * i);
  });
  c.translate(0, 400);
  c.rotate(-Math.PI / 2);
  c.fillStyle = hex(colors.at(-1));
  c.fillRect(0, 0, 400, 640);
  c.fillStyle = '#fff2cd';
  c.font = 'bold 44px Georgia';
  c.fillText(titles.at(-1), 31, 107, 328);
  c.fillRect(32, 136, 328, 2);
  c.lineWidth = 2;
  c.strokeStyle = '#f4d999';
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    if (titles.at(-1) === 'Signals') {
      for (let x = 0; x < 310; x++) {
        c.lineTo(40 + x, 277 + i * 8 + 54 * Math.cos(x / 30 + i * 0.28));
      }
    } else {
      const narrow = titles.at(-1) === 'Graph Theory';
      c.ellipse(195, 391, 146, narrow ? 9 : 43 + i * 1.32, 0.15 * i, 0, Math.PI * 2);
    }
    c.stroke();
  }
}

function drawLandscape(c) {
  const sky = c.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, '#355574');
  sky.addColorStop(0.45, '#ebb294');
  sky.addColorStop(0.63, '#f7c694');
  sky.addColorStop(1, '#6385a0');
  c.fillStyle = sky;
  c.fillRect(0, 0, 640, 400);
  c.fillStyle = '#fff3d7';
  c.beginPath();
  c.arc(428, 191, 31, 0, 2 * Math.PI);
  c.fill();
  ['#b7796a', '#735568', '#40455b', '#172c46'].forEach((color, i) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 400);
    for (let x = 0; x <= 640; x++) {
      const hills = Math.sin(x * 0.014 + i * 3) * 26 + Math.cos(x * 0.037 + i) * 9;
      c.lineTo(x, 243 + i * 32 + hills + Math.sin(x * 0.17) * 2);
    }
    c.lineTo(640, 400);
    c.fill();
  });
}

function drawNotebook(c) {
  c.fillStyle = '#fffdfa';
  c.fillRect(0, 0, 640, 400);
  c.fillStyle = '#9db8ce';
  for (let y = 42; y < 400; y += 15) c.fillRect(0, y, 640, 1);
  const fold = c.createLinearGradient(302, 0, 338, 0);
  fold.addColorStop(0, 'transparent');
  fold.addColorStop(0.5, '#48372188');
  fold.addColorStop(1, 'transparent');
  c.fillStyle = fold;
  c.fillRect(302, 0, 36, 400);
  c.font = 'italic 18px Georgia, serif';
  c.fillStyle = '#2a455c';
  c.fillText('Linear systems', 21, 37);
  c.fillText('Impulse response', 350, 37);
  c.font = 'italic 13px Georgia, serif';
  c.fillText('y(t) = ∫ x(τ) h(t − τ) dτ', 30, 85);
  c.fillText('h(t) = e⁻ᵗ sin(ωt) u(t)', 360, 85);
  for (const offset of [23, 351]) {
    c.fillRect(offset, 220, 260, 1.5);
    c.fillRect(offset + 12, 129, 1.5, 175);
    c.strokeStyle = '#435e80';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x < 245; x++) {
      const decay = offset === 23 ? 1 : Math.exp(-x / 120);
      c.lineTo(offset + 12 + x, 220 - decay * Math.sin(x / 13) * 66);
    }
    c.stroke();
  }
}
