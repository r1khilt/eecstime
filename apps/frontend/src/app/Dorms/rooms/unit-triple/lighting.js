// A broad sky source just beyond the glazing, warm direct sun through the
// sashes and a separate ceiling diffuser. All intensities are linear.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ROOM, WINDOW, LAYOUT, LIGHTBOX } from './spec.js';

export function createLighting(scene, renderer) {
  RectAreaLightUniformsLib.init();
  const sky = new THREE.RectAreaLight(0xe1edff, 4, WINDOW.w, WINDOW.h);
  sky.position.set(ROOM.L / 2 + 0.14, WINDOW.y0 + WINDOW.h / 2, 0);
  sky.lookAt(0, sky.position.y, 0);
  const sun = new THREE.DirectionalLight(0xffe2b5, 3);
  sun.position.set(6, 5.9, -1.08);
  sun.target.position.set(0, 0.69, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3.3, right: 3.3, top: 3.4, bottom: -2.6, near: 0.25, far: 14 });
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.005;
  const ambient = new THREE.HemisphereLight(0xfff5ea, 0xb1a199, 0.75);
  const lamp = new THREE.RectAreaLight(0xffd9aa, 0, LIGHTBOX.w, LIGHTBOX.d);
  lamp.position.set(LAYOUT.lightbox.x - ROOM.L / 2, ROOM.H - LIGHTBOX.h - 0.012, LAYOUT.lightbox.z - ROOM.W / 2);
  lamp.rotation.set(-Math.PI / 2, 0, 0);
  scene.add(sky, sun, sun.target, ambient, lamp);

  const warm = new THREE.Color(0xffe2b5);
  const cool = new THREE.Color(0xa1bcff);
  return (night, shade, light) => {
    const open = 1 - shade;
    const lampLevel = light ? 1 : 0;
    sun.color.copy(warm).lerp(cool, night);
    sun.intensity = THREE.MathUtils.lerp(5.55, 0.04, night) * (0.15 + open * 0.85);
    sky.intensity = THREE.MathUtils.lerp(2.55, 0.17, night) * (0.09 + open * 0.91);
    ambient.intensity = (1 - night) * (0.36 + open * 0.28) + 0.40 * lampLevel + 0.06 * night;
    scene.environmentIntensity = (1 - night) * (0.105 + open * 0.07) + lampLevel * 0.115 + night * 0.028;
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.04, 0.95, night);
    lamp.intensity = lampLevel * 14;
  };
}
