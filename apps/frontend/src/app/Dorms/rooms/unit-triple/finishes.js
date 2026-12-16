// The double still uses the shared procedural palette. Only the triple loads
// these local textures, and furniture of every size shares the same GPU maps.
export function enhanceMaterials(THREE, mats) {
  if (typeof document === 'undefined') return;
  const loader = new THREE.TextureLoader();
  function tile(url, meters, colorSpace = THREE.SRGBColorSpace) {
    const map = loader.load(url.href);
    map.colorSpace = colorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.setScalar(1 / meters);
    map.anisotropy = 8;
    return map;
  }

  // Oak Veneer 01, Jenelle van Heerden, CC0 (rotated, warmed and resized).
  // https://polyhaven.com/a/oak_veneer_01 — 1.8 m scan. The open grain has
  // both a little relief and a rougher finish than the clear-coated surface.
  const oak = tile(new URL('./finishes/oak.webp', import.meta.url), 1.8);
  const pore = tile(new URL('./finishes/oak-pore.webp', import.meta.url), 1.8, THREE.NoColorSpace);
  for (const mat of [mats.wood, mats.woodDark, mats.doorLeaf]) {
    mat.map = oak;
    mat.roughnessMap = mat.bumpMap = pore;
    mat.bumpScale = 0.24;
    mat.roughness = 0.84;
  }
  mats.wood.color.setHex(0xffffff);
  mats.woodDark.color.setHex(0x9f8166);
  mats.doorLeaf.color.setHex(0xb9a296);

  // Generated seamless tiles. Loop pile and pressed cork have relief on
  // the scale of individual tufts and chips. Vinyl is nearly flat.
  function surface(mat, map, roughness, bumpScale) {
    mat.color.setHex(0xffffff);
    mat.map = mat.bumpMap = map;
    mat.roughness = roughness;
    mat.bumpScale = bumpScale;
  }
  surface(mats.carpet, tile(new URL('./finishes/pile.webp', import.meta.url), 0.88), 0.99, 1.15);
  surface(mats.cork, tile(new URL('./finishes/cork.webp', import.meta.url), 0.35), 0.94, 0.51);
  surface(mats.lino, tile(new URL('./finishes/vinyl.webp', import.meta.url), 0.62), 0.49, 0.09);
  const paint = tile(new URL('./finishes/paint.webp', import.meta.url), 0.96);
  for (const mat of [mats.wall, mats.ceiling, mats.partition]) {
    mat.map = mat.bumpMap = paint;
    mat.bumpScale = mat === mats.ceiling ? 0.8 : 0.42;
    // The grayscale paint tile averages 0.70 in linear light.
    mat.color.setHex(mat === mats.wall ? 0xeeeae2 : 0xf4f1eb).multiplyScalar(1 / 0.7);
  }
}

// Use local meters, so moving or rotating a desk also moves its wood grain.
// Do this before batching, while the individual boards still have local axes.
export function finishSurfaces(THREE, root, mats) {
  const maps = new Set([mats.wood, mats.wall, mats.carpet, mats.lino, mats.cork].map(m => m.map));
  const mapped = new Set();
  const size = new THREE.Vector3();
  root.traverse(({ geometry, material }) => {
    if (!material?.map || !maps.has(material.map) || mapped.has(geometry)) return;
    const { position, uv } = geometry.attributes;
    if (!uv) return;
    mapped.add(geometry);
    // Offset each cut so adjacent drawers and ladder rungs don't repeat.
    const du = (mapped.size * 0.7263) % 1.8;
    const dv = (mapped.size * 1.1375) % 1.8;
    if (geometry.type === 'PlaneGeometry') {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, position.getX(i) + du, position.getY(i) + dv);
      }
    } else if (geometry.type === 'BoxGeometry') {
      geometry.computeBoundingBox();
      const dims = geometry.boundingBox.getSize(size).toArray();
      // Both BoxGeometry and RoundedBoxGeometry group their vertices by
      // ±X, ±Y and ±Z face, including each face's bevels. Lay the grain
      // along each face's longer edge, with physical scale on the short edge.
      for (const { start, count, materialIndex } of geometry.groups) {
        const face = Math.floor(materialIndex / 2);
        let u = (face + 1) % 3, v = (face + 2) % 3;
        if (dims[u] < dims[v]) [u, v] = [v, u];
        for (let j = start; j < start + count; j++) {
          const i = geometry.index ? geometry.index.getX(j) : j;
          uv.setXY(i, position.getComponent(i, u) + du, position.getComponent(i, v) + dv);
        }
      }
    } else if (geometry.type === 'CylinderGeometry') {
      const { height, radiusTop } = geometry.parameters;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getY(i) * height + du, uv.getX(i) * 2 * Math.PI * radiusTop + dv);
      }
    }
  });
}
