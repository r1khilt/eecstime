// Personal pieces from the furnished Unit 1/2 rooms. All prints are original
// canvas drawings, including the skyline on the upper bunk wall.
function pennant(c, w, h) {
  c.fillStyle = '#112950';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffbd31';
  c.fillRect(0, 0, 36, h);
  c.fillRect(43, 0, 5, h);
  c.strokeStyle = '#ffd771';
  c.setLineDash([5, 4]);
  c.lineWidth = 2;
  c.strokeRect(9, 9, w - 18, h - 18);
  c.font = 'bold italic 223px Georgia, serif';
  c.fillText('California', 70, 211, w * 0.72);
  c.beginPath();
  c.moveTo(89, 241);
  c.quadraticCurveTo(325, 202, 716, 239);
  c.quadraticCurveTo(325, 222, 84, 258);
  c.fill();
}

// Layered block prints, from the Berkeley hills out to the Pacific.
function landscape(c, w, h, scene) {
  const tower = scene === 'campus';
  const coast = scene === 'coast';
  const ink = tower ? '#172f40' : '#1f4044';
  const colors = tower ? ['#f3ba7d', '#cf7450', '#944d48', '#57435a']
    : coast ? ['#9bb9bd', '#768f9a', '#426f78', '#37625b']
      : ['#ebdcc1', '#acae81', '#698772', '#41665a'];
  c.fillStyle = '#fff5dc';
  c.fillRect(0, 0, w, h);
  const edge = h * 0.048;
  c.translate(edge, edge);
  c.scale((w - 2 * edge) / 1000, (h - 2 * edge) / 380);
  c.beginPath();
  c.rect(0, 0, 1000, 380);
  c.clip();
  c.fillStyle = colors[0];
  c.fillRect(0, 0, 1000, 380);
  c.fillStyle = coast ? '#ffdfa1' : '#fff0ba';
  c.beginPath();
  const aspect = (w - 2 * edge) / (h - 2 * edge);
  c.ellipse(tower ? 685 : 245, 132, 83 * (1000 / 380) / aspect, 83, 0, 0, 2 * Math.PI);
  c.fill();
  for (let i = 1; i <= 3; i++) {
    c.fillStyle = colors[i];
    c.beginPath();
    c.moveTo(0, 380);
    for (let x = 0; x <= 1000; x += 4) {
      const t = x * 0.007 + i * 7.8;
      const rise = (Math.sin(t) + 0.4 * Math.sin(2.8 * t) + 0.13 * Math.cos(9 * t));
      c.lineTo(x, 121 + i * 57 + 33 * rise + 4 * Math.cos(214 * t));
    }
    c.lineTo(1000, 380);
    c.fill();
  }
  if (tower) {
    // Sather Tower with open belfry and clock face.
    c.fillStyle = ink;
    c.fillRect(574, 144, 52, 216);
    c.fillRect(568, 136, 64, 8);
    c.fillRect(568, 94, 64, 8);
    for (let i = 0; i < 5; i++) c.fillRect(573 + i * 12, 101, 6, 36);
    c.beginPath();
    c.moveTo(573, 94);
    c.lineTo(600, 28);
    c.lineTo(627, 94);
    c.fill();
    c.fillStyle = '#ffdfa1';
    c.beginPath();
    c.arc(600, 172, 17, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(592, 168);
    c.lineTo(600, 172);
    c.lineTo(608, 163);
    c.stroke();
  }
  if (coast) {
    c.fillStyle = '#80aca9';
    c.fillRect(0, 234, 1000, 146);
    c.fillStyle = '#fff4c5';
    for (let y = 235; y < 380; y += 12) c.fillRect(172 + 60 * Math.sin(y), y, 140, 4);
  }
  c.fillStyle = ink;
  for (let x = 0; x <= 1000; x += 7) {
    const y = 315 + Math.sin(x * 0.01) * 23 + 9 * Math.sin(x);
    const height = coast ? 0.3 * x - 170 : tower ? 27 : x * 0.18 + 8;
    if (height < 0) continue;
    const tip = y - height * (1 + 0.39 * Math.cos(x * 5));
    c.beginPath();
    c.moveTo(x - 16, 380);
    for (let side = -1; side <= 1; side += 2) {
      for (let branch = 0; branch <= 9; branch++) {
        const k = side < 0 ? 9 - branch : branch;
        c.lineTo(x + side * k * (k % 2 ? 1.8 : 1), tip + k * (380 - tip) / 10);
      }
    }
    c.lineTo(x + 16, 380);
    c.fill();
  }
}

function ticket(c, w, h) {
  c.fillStyle = '#ffe0a6';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ac4025';
  c.fillRect(0, 0, 15, h);
  c.fillRect(197, 0, 2, h);
  c.font = 'bold 29px Georgia, serif';
  c.fillText('The Greek', 27, 58);
  c.font = 'bold 14px monospace';
  c.fillText('BERKELEY   •   GA', 29, 83);
  for (let i = 10; i < h - 10; i += 4) c.fillRect(208, i, 38, i % 3 + 1);
}

// Fleck the inks and add a faint rib to the pennant's felt at close range.
function texture(c, w, h, felt) {
  const pixels = c.getImageData(0, 0, w, h);
  let seed = w * h;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const speckle = (seed / 4294967296 - 0.5) * (felt ? 22 : 12);
    const rib = felt && Math.floor(i / (4 * w)) % 3 === 1 ? -4 : 0;
    for (let k = 0; k < 3; k++) pixels.data[i + k] += speckle + rib;
  }
  c.putImageData(pixels, 0, 0);
}

export function buildWallDecor({ THREE, spec }) {
  const { ROOM, LAYOUT, BED } = spec;
  const root = new THREE.Group();
  root.name = 'wall-decor';
  root.userData.furnishedOnly = true;
  const pin = new THREE.SphereGeometry(0.0048, 10, 7);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc6995d, metalness: 0.6, roughness: 0.4 });

  // All positions are local to the wall as viewed from the aisle.
  const loft = new THREE.Group(), bunk = new THREE.Group(), board = new THREE.Group();
  loft.position.x = LAYOUT.loft.x + BED.L / 2;
  bunk.position.set(LAYOUT.bunk.x + BED.L / 2, 0, ROOM.W);
  bunk.rotation.y = Math.PI;
  const cb = LAYOUT.corkboard;
  board.position.set((cb.x0 + cb.x1) / 2, (cb.y0 + cb.y1) / 2, 0.030);
  root.add(loft, bunk, board);

  function mount(wall, x, y, width, height, angle, draw) {
    const felt = draw === pennant;
    const large = width > 0.6;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.93, side: THREE.DoubleSide });
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = large ? 1024 : 256;
      canvas.height = Math.round(canvas.width * height / width);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      draw(context, canvas.width, canvas.height);
      texture(context, canvas.width, canvas.height, felt);
      mat.map = new THREE.CanvasTexture(canvas);
      mat.map.colorSpace = THREE.SRGBColorSpace;
      mat.map.anisotropy = 4;
    }
    const geo = new THREE.PlaneGeometry(width, height, large ? 40 : 6, large ? 12 : 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = geo.attributes.uv.getX(i), v = geo.attributes.uv.getY(i);
      const sag = Math.sin(Math.PI * u);
      if (felt) {
        p.setY(i, p.getY(i) * (1 - 0.99 * u) - sag * 0.014);
        p.setZ(i, 0.006 * sag * (1 + Math.sin(24 * u + 1.8 * v)));
      } else {
        // Pinned along the top with a slight curl at the bottom corners.
        p.setZ(i, (large ? 0.008 : 0.004) * (1 - v) ** 3 * (1 - sag));
      }
    }
    geo.computeVertexNormals();
    const art = new THREE.Mesh(geo, mat);
    art.position.set(x, y, 0.001);
    art.rotation.z = angle;
    art.castShadow = art.receiveShadow = true;
    wall.add(art);
    const pins = felt ? [[-0.48, 0.42], [-0.48, -0.42], [0.434, -0.008]]
      : large ? [[-0.48, 0.46], [0.48, 0.46]] : [[0, 0.42]];
    for (const [px, py] of pins) {
      const tack = new THREE.Mesh(pin, brass);
      tack.scale.z = 0.5;
      tack.position.set(px * width, py * height, 0.002);
      art.add(tack);
    }
  }

  const print = scene => (c, w, h) => landscape(c, w, h, scene);
  const note = (color, first, second) => (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#273952';
    c.font = 'italic 42px "Bradley Hand", cursive';
    c.translate(18, 105);
    c.rotate(-0.067);
    c.fillText(first, 0, 0, w - 36);
    c.fillText(second, 8, 62, w - 44);
  };
  mount(loft, -0.12, 2.236, 0.92, 0.32, -0.026, pennant);
  mount(bunk, 0.09, 2.229, 0.98, 0.36, 0.009, print('campus'));
  mount(bunk, -0.35, 1.092, 0.355, 0.20, -0.025, print('coast'));
  mount(board, -0.78, 0.033, 0.17, 0.113, 0.057, print('hills'));
  mount(board, -0.59, 0.009, 0.085, 0.085, 0.031, note('#ffe48a', 'study group', 'Doe 4pm'));
  mount(board, 0.24, -0.006, 0.09, 0.09, -0.101, note('#c2e2cd', 'call home', 'Sunday!'));
  mount(board, 0.47, 0.05, 0.172, 0.083, -0.056, ticket);
  return root;
}
