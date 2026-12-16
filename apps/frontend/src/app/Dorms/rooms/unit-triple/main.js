// Units 1–3 Triple — interactive 3D reconstruction. App shell.
// Adapted from the Blackwell shell (src/main.js); room-specific throughout.
// Exports createUnitTripleRoom({ container, onNavigateRooms }) -> { dispose }.
// All DOM lives inside `container`; dispose() tears down listeners, the render
// loop, and GPU resources so the room can mount/unmount inside the SPA.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { enhanceMaterials, finishSurfaces } from './finishes.js';
import { contactLight } from './contact-light.js';
import { createLighting } from './lighting.js';
import { buildWallDecor } from './modules/wall-decor.js';
import { tripleBuiltins } from './fit.js';
import { batchFurniture } from './batching.js';
import { createMaterials } from './materials.js';
import * as H from '../helpers.js';
import * as spec from './spec.js';
import { buildHall } from './modules/hall.js';
import { buildShell } from './modules/shell.js';
import { buildDoor, buildWindow } from './modules/doorwin.js';
import { buildBed } from './modules/bed.js';
import { buildClosetRun, buildDresser } from './modules/closet.js';
import { buildDesk, buildChair } from './modules/desk.js';
import { buildFixtures } from './modules/fixtures.js';
import { buildMicroChill } from '../modules/microchill.js';
import { createPlanner } from '../planner.js';
import { constrainToRoom, createJumpState, getTapWalkTarget, isTapGesture, queueJump, resetJump, stepJump, stepTowardWalkTarget } from '../walk-physics.js';

const { ROOM, LAYOUT, BED, CLOSET, DRESSER, DESK, CHAIR, FRIDGE, MICROWAVE, EYE } = spec;

// Settings cog (feather "settings" glyph); inherits currentColor.
const COG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

// ---------------------------------------------------------------- css
// Scoped under .dorm-room-host — the app supplies the theme tokens
// (--foreground-color, --heading-color, …) globally via body[data-theme].
const CSS = `
.dorm-room-host { --sans:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; --mono:ui-monospace,SFMono-Regular,Menlo,monospace;
  position:absolute; inset:0; overflow:hidden; background:#14161a; font-family:var(--sans); }
.dorm-room-host *{margin:0;padding:0;box-sizing:border-box}.dorm-room-host canvas.gl{display:block}.dorm-room-host .hud{position:absolute;user-select:none;-webkit-user-select:none}
.dorm-room-host #settingsToggle{z-index:9;top:12px;right:12px;width:36px;height:36px;display:grid;place-items:center;border:1px solid var(--border-color);background:var(--foreground-color);color:var(--paragraph-color);border-radius:4px;cursor:pointer;box-shadow:0 2px 8px rgb(0 0 0 / 10%)}.dorm-room-host #settingsToggle:hover{background:var(--button-hover-color);color:var(--heading-color)}.dorm-room-host #settingsToggle.on{background:var(--blue-500);border-color:var(--blue-500);color:#fff}.dorm-room-host #settingsToggle svg{width:18px;height:18px}
.dorm-room-host #mobileWalkToggle{display:none;z-index:9;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);height:40px;min-width:104px;align-items:center;justify-content:center;border:1px solid var(--border-color);background:var(--foreground-color);color:var(--heading-color);border-radius:999px;padding:0 16px;font:600 13px/1 var(--sans);cursor:pointer;box-shadow:0 2px 10px rgb(0 0 0 / 18%);touch-action:manipulation}.dorm-room-host #mobileWalkToggle.on{background:var(--blue-500);border-color:var(--blue-500);color:#fff}
.dorm-room-host #panel{display:none;z-index:8;top:56px;right:12px;width:276px;background:var(--foreground-color);color:var(--heading-color);border:1px solid var(--border-color);border-radius:6px;padding:12px;box-shadow:0 8px 28px rgb(0 0 0 / 15%);font-size:12px;max-height:calc(100% - 68px);overflow:auto}.dorm-room-host #panel.open{display:block}.dorm-room-host .panel-head{margin-bottom:2px}.dorm-room-host .panel-title{font-size:15px;font-weight:600;letter-spacing:-.01em;color:var(--heading-color)}.dorm-room-host .panel-meta{font-size:12px;color:var(--label-color);margin-top:2px}.dorm-room-host #panel h3{font-size:12px;font-weight:600;color:var(--heading-color);margin:12px 0 7px}.dorm-room-host .row{display:flex;gap:4px;flex-wrap:wrap}.dorm-room-host .btn{flex:1 1 auto;min-width:56px;height:30px;border:1px solid var(--border-color);background:transparent;color:var(--paragraph-color);border-radius:4px;padding:0 7px;font-size:11px;cursor:pointer;text-align:center;display:grid;place-items:center}.dorm-room-host .btn:hover{background:var(--button-hover-color);color:var(--heading-color)}.dorm-room-host .btn.on{background:var(--blue-500);border-color:var(--blue-500);color:white;font-weight:500}.dorm-room-host .slider{width:100%;accent-color:var(--blue-500);margin:2px 0 4px}.dorm-room-host label.sl{display:block;font-size:11px;color:var(--paragraph-color);margin:9px 0 5px}
.dorm-room-host #err{z-index:7;top:56px;left:12px;max-width:420px;font:11px/1.5 var(--mono);color:#ef4444;white-space:pre-wrap}.dorm-room-host #splash{inset:0;background:#14161a;color:white;display:flex;align-items:center;justify-content:center;z-index:10;transition:opacity .35s;font-size:18px;font-weight:600}
@media(max-width:720px){.dorm-room-host #mobileWalkToggle{display:flex}}
@media (prefers-reduced-motion: reduce){ .dorm-room-host *{ transition:none !important; } }
`;

export function createUnitTripleRoom({ container, initialLayout = null, onLayoutChange = () => {} }) {
  const Q = new URLSearchParams(location.search);
  const STILL = Q.get('still') === '1';

  // ---------------------------------------------------------------- dom
  container.classList.add('dorm-room-host');
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  container.innerHTML = `
    <button class="hud" id="settingsToggle" aria-label="Settings" title="Settings">${COG}</button>
    <button class="hud" id="mobileWalkToggle" type="button" aria-label="Tap-to-walk" aria-pressed="true">Walk: On</button>
    <div class="hud" id="panel"></div>
    <div class="hud" id="err"></div>
    <div class="hud" id="splash">Roomplan</div>
  `;

  const cleanupDom = () => {
    style.remove();
    container.classList.remove('dorm-room-host');
    container.innerHTML = '';
  };

  const $ = id => container.querySelector('#' + id);
  const errBox = $('err');
  function reportErr(where, e) {
    console.error(where, e);
    errBox.textContent += `[${where}] ${e.message || e}\n`;
  }

  // ---------------------------------------------------------------- renderer
  const width = () => container.clientWidth || 1;
  const height = () => container.clientHeight || 1;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    cleanupDom();
    throw e;
  }
  const pixelRatio = () => Math.min(devicePixelRatio, 1.75, Math.sqrt(2600000 / (width() * height())));
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(width(), height());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = 'gl';
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', '3D room view');
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14161a);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const environment = pmrem.fromScene(studio, 0.04);
  studio.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.4;

  const camera = new THREE.PerspectiveCamera(60, width() / height(), 0.02, 60);

  // ---------------------------------------------------------------- build room
  const mats = createMaterials(THREE, { procedural: false });
  enhanceMaterials(THREE, mats);
  mats.fridge.roughness = 0.235;
  mats.blackGloss.color.setHex(0x24262a);
  const ctx = { THREE, mats, spec, H };
  const root = new THREE.Group();
  root.position.set(-ROOM.L / 2, 0, -ROOM.W / 2); // center the room on origin
  scene.add(root);

  const apis = {};                    // name -> userData.api
  function place(name, builder, args, x = 0, y = 0, z = 0, rotY = 0) {
    try {
      const g = args !== undefined ? builder(ctx, args) : builder(ctx);
      g.position.set(x, y, z);
      if (rotY) g.rotation.y = rotY;
      root.add(g);
      if (g.userData?.api) apis[name] = g.userData.api;
      return g;
    } catch (e) { reportErr(name, e); return null; }
  }

  place('shell', buildShell);
  // Door module already builds in the correct x=0 plane. The official plan's
  // opening is in the LEFT wall, so it mounts at the room origin with no spin.
  place('door', buildDoor);
  place('hall', buildHall);
  const windowG = place('window', buildWindow);
  // Both heads face the window. The MicroChill sits at the loft foot,
  // with a freestanding dresser at the bunk foot and one in each closet.
  const loftG = place('loft', buildBed, { variant: 'loft' }, LAYOUT.loft.x, 0, LAYOUT.loft.z);
  const bunkG = place('bunk', buildBed, { variant: 'bunk' }, LAYOUT.bunk.x + spec.BED.L,
    0, LAYOUT.bunk.z, Math.PI);
  const closetG = place('closets', buildClosetRun);
  const closetDresserGs = CLOSET.dresserBays.map((bayIndex) => {
    const bayCenter = CLOSET.z0 + CLOSET.partT + CLOSET.bayW / 2
      + bayIndex * (CLOSET.bayW + CLOSET.partT);
    return place(`dresserCloset${bayIndex + 1}`, buildDresser, undefined,
      0.012, 0, bayCenter + DRESSER.w / 2, Math.PI / 2);
  });
  const dresserBunkG = place('dresserBunk', buildDresser, undefined,
    LAYOUT.dresserBunk.x + spec.DRESSER.w, 0, LAYOUT.dresserBunk.z, Math.PI);
  const deskAG = place('deskA', buildDesk, { variant: 'A' },
    LAYOUT.deskA.cx, 0, LAYOUT.deskA.z, Math.PI);
  const deskBG = place('deskB', buildDesk, { variant: 'B' },
    LAYOUT.deskB.cx, 0, LAYOUT.deskB.z, Math.PI);
  const desk3G = place('desk3', buildDesk, { variant: 'window' }, LAYOUT.desk3.cx, 0, LAYOUT.desk3.cz, Math.PI / 2);
  const chairAG = place('chairA', buildChair, undefined, LAYOUT.chairA.x, 0, LAYOUT.chairA.z, LAYOUT.chairA.rotY);
  const chairBG = place('chairB', buildChair, undefined, LAYOUT.chairB.x, 0, LAYOUT.chairB.z, LAYOUT.chairB.rotY);
  const chair3G = place('chair3', buildChair, undefined, LAYOUT.chair3.x, 0, LAYOUT.chair3.z, LAYOUT.chair3.rotY);
  const microchillG = place('microchill', buildMicroChill, undefined,
    LAYOUT.fridge.x, 0, LAYOUT.fridge.z, LAYOUT.fridge.rotY);
  const fixtures = place('fixtures', buildFixtures);
  const decor = place('wall-decor', buildWallDecor);
  finishSurfaces(THREE, root, mats);
  for (const piece of [loftG, bunkG, ...closetDresserGs, dresserBunkG,
    deskAG, deskBG, desk3G, chairAG, chairBG, chair3G, microchillG, fixtures, decor, closetG, windowG]) {
    if (piece) batchFurniture(piece);
  }

  // furnished / move-in registries
  const furnishedObjs = [], moveinObjs = [], deskLights = [];
  root.traverse(o => {
    if (o.userData.taskLamp || o.userData.lampPower) deskLights.push(o);
    if (o.userData.furnishedOnly) furnishedObjs.push(o);
    if (o.userData.moveinOnly) moveinObjs.push(o);
  });

  // ceiling meshes for plan view (shell tags slab/ribs/beam; fixtures may tag
  // ceiling-mounted bits) — collect across the whole room
  const ceilingMeshes = [];
  root.traverse(o => { if (o.userData.isCeiling) ceilingMeshes.push(o); });
  let lightboxG = null;
  root.traverse(o => { if (o.userData.isLightbox) lightboxG = o; });

  // ---------------------------------------------------------------- lights
  const updateLighting = createLighting(scene, renderer);
  const post = contactLight(renderer, camera, [
    ...[loftG, bunkG].map(object => ({
      object, w: BED.L, d: BED.W, opacity: 0.38,
      center: [BED.L / 2, object === loftG ? BED.loft.deck : BED.bunk.deckHi, BED.W / 2],
    })),
    ...[deskAG, deskBG, desk3G].map(object => ({
      object, w: DESK.w, d: DESK.d, opacity: 0.48, center: [0, DESK.h, 0],
    })),
  ]);

  // ---------------------------------------------------------------- state + tweens
  // Guard 0..1 params from shared links against NaN (see main.js parse01).
  const parse01 = (v, dflt) => {
    const n = parseFloat(v ?? '');
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : dflt;
  };
  const state = {
    mode: Q.has('cam') ? 'orbit' : 'walk',
    touchWalk: !Q.has('cam'),
    night: Q.get('tod') === 'night',
    furnished: Q.get('furnished') !== '0',
    door: parse01(Q.get('door'), 0),
    shade: parse01(Q.get('shade'), 0.065),   // curtain draw
    light: Q.has('light') ? Q.get('light') === '1' : Q.get('tod') === 'night',
  };
  const tw = { door: state.door, shade: state.shade, night: state.night ? 1 : 0 };
  const twTarget = { ...tw };

  function applyFurnished() {
    furnishedObjs.forEach(o => o.visible = state.furnished);
    moveinObjs.forEach(o => o.visible = !state.furnished);
  }
  function applyNight(t) {
    updateLighting(t, tw.shade, state.light);
    apis.fixtures?.setLight?.(state.light);
    for (const lamp of deskLights) {
      if (lamp.isLight) lamp.intensity = t * lamp.userData.lampPower;
      else lamp.material.emissiveIntensity = t * 3.5;
    }
    apis.window?.setNight?.(t);
  }
  applyFurnished();

  // ---------------------------------------------------------------- cameras
  const CAMS = {
    door:    { p: [0.77, 1.58, 0.86], t: [4.00, 1.01, 2.53] },
    window:  { p: [0.87, 1.44, 2.00], t: [4.19, 1.04, 2.00] },
    beds:    { p: [1.20, 1.43, 0.65], t: [2.79, 1.14, 3.40] },
    desks:   { p: [2.60, 1.20, 2.43], t: [2.91, 0.85, 0.10] },
    closets: { p: [3.28, 1.46, 2.27], t: [0.05, 1.26, 2.00] },
    fridge:  { p: [0.86, 1.38, 1.56], t: [1.68, 0.76, 0.28] },
    corner:  { p: [1.05, 1.53, 3.19], t: [3.05, 1.16, 0.76] },
    plan:    { p: [2.095, 7.40, 2.005], t: [2.095, 0.00, 2.005] },
  };
  const toWorld = (a) => new THREE.Vector3(a[0] - ROOM.L / 2, a[1], a[2] - ROOM.W / 2);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.maxDistance = 8.5;
  orbit.minDistance = 0.15;

  let inPlan = false;
  function frameView() {
    const aspect = width() / height();
    camera.aspect = aspect;
    // Frame all four walls in portrait plans without moving the orbit target.
    // On narrow screens open up the normal lens far enough to see both beds.
    const planFov = 2 * Math.atan(Math.max(ROOM.W, ROOM.L / aspect) * 0.57 /
      (CAMS.plan.p[1] - ROOM.H));
    camera.fov = inPlan ? THREE.MathUtils.radToDeg(planFov)
      : THREE.MathUtils.clamp(65 + 32 * (1.13 - aspect), 62, 88);
    camera.updateProjectionMatrix();
  }

  function setCam(name) {
    inPlan = name === 'plan';
    frameView();
    const c = Object.hasOwn(CAMS, name) ? CAMS[name] : CAMS.door;
    camera.position.copy(toWorld(c.p));
    orbit.target.copy(toWorld(c.t));
    orbit.update();
    const showCeil = name !== 'plan';
    ceilingMeshes.forEach(m => m.visible = showCeil);
    if (lightboxG) lightboxG.visible = showCeil;
  }
  setCam(Q.get('cam') || 'window');

  // walk mode ---------------------------------------------------------------
  const walk = { yaw: 0, pitch: -0.155, pos: new THREE.Vector3(0.85, EYE, 1.60), keys: {}, dragging: false, lx: 0, ly: 0, touch: null, target: null, jump: createJumpState() };
  const COLLIDERS = [
    ...Array.from({ length: CLOSET.bays + 1 }, (_, i) => {
      const z = CLOSET.z0 + i * (CLOSET.bayW + CLOSET.partT);
      return [0, z, CLOSET.depth, z + CLOSET.partT, ROOM.H];
    }),
    [0, CLOSET.z0, CLOSET.depth, ROOM.W, ROOM.H, CLOSET.rodY],
    [ROOM.L - spec.RADIATOR.d, LAYOUT.radiator.cz - spec.RADIATOR.w / 2,
      ROOM.L, LAYOUT.radiator.cz + spec.RADIATOR.w / 2, spec.RADIATOR.y0 + spec.RADIATOR.h, spec.RADIATOR.y0], // radiator sliver
  ];
  const RADIUS = 0.22;
  function collide(p) { constrainToRoom(p, ROOM, RADIUS); }
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', e => {
    if (state.mode !== 'walk') return;
    walk.dragging = true;
    walk.lx = e.clientX;
    walk.ly = e.clientY;
    walk.touch = e.pointerType === 'touch' && e.isPrimary
      ? { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
      : null;
    dom.setPointerCapture(e.pointerId);
    // While tap-to-walk is enabled, navigation owns mobile taps even when
    // they land on furniture. Turning it off lets the planner receive them.
    if (walk.touch && state.touchWalk) e.stopImmediatePropagation();
  }, true);
  dom.addEventListener('pointermove', e => {
    if (state.mode === 'walk' && walk.dragging) {
      walk.yaw -= (e.clientX - walk.lx) * 0.0042;
      walk.pitch = THREE.MathUtils.clamp(walk.pitch - (e.clientY - walk.ly) * 0.0032, -1.2, 1.2);
      walk.lx = e.clientX; walk.ly = e.clientY;
    }
  });
  function finishWalkPointer(e) {
    const touch = walk.touch;
    if (
      e.type === 'pointerup' &&
      state.mode === 'walk' &&
      state.touchWalk &&
      touch?.pointerId === e.pointerId &&
      isTapGesture(touch, { x: e.clientX, y: e.clientY })
    ) {
      const target = getTapWalkTarget(walk.pos, walk.target, walk.yaw);
      walk.target = new THREE.Vector3(target.x, EYE, target.z);
      collide(walk.target);
    }
    walk.dragging = false;
    walk.touch = null;
  }
  dom.addEventListener('pointerup', finishWalkPointer);
  dom.addEventListener('pointercancel', finishWalkPointer);
  const CAM_ORDER = ['door', 'window', 'beds', 'desks', 'closets', 'fridge', 'corner', 'plan'];
  const WALK_KEYS = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);
  const onKeyDown = e => {
    const target = e.target;
    const editing = target?.matches?.('input, textarea, select, [contenteditable="true"]');
    if (editing) { walk.keys[e.code] = false; return; }
    walk.keys[e.code] = true;
    if (state.mode === 'walk' && WALK_KEYS.has(e.code)) {
      e.preventDefault();
      if (e.code === 'Space' && !e.repeat) queueJump(walk.jump);
    }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= CAM_ORDER.length) { setMode('orbit'); setCam(CAM_ORDER[n - 1]); }
  };
  const onKeyUp = e => walk.keys[e.code] = false;
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);

  function setMode(m) {
    state.mode = m;
    state.touchWalk = m === 'walk';
    orbit.enabled = m === 'orbit';
    resetJump(walk.jump);
    walk.target = null;
    walk.touch = null;
    if (m === 'walk') {
      if (inPlan) {
        inPlan = false;
        frameView();
      }
      const forward = camera.getWorldDirection(new THREE.Vector3());
      if (Math.abs(forward.y) < 0.99) {
        walk.yaw = Math.atan2(-forward.z, forward.x);
        walk.pitch = THREE.MathUtils.clamp(Math.asin(forward.y), -1.2, 1.2);
      }
      ceilingMeshes.forEach(m => m.visible = true);
      if (lightboxG) lightboxG.visible = true;
      const wp = camera.position.clone();
      walk.pos.set(THREE.MathUtils.clamp(wp.x + ROOM.L / 2, 0.3, ROOM.L - 0.3), EYE, THREE.MathUtils.clamp(wp.z + ROOM.W / 2, 0.3, ROOM.W - 0.3));
      collide(walk.pos);
    }
    syncUI();
  }

  function toggleTouchWalk() {
    const enabling = state.mode !== 'walk' || !state.touchWalk;
    if (enabling && state.mode !== 'walk') {
      setMode('walk');
      return;
    }
    state.touchWalk = enabling;
    walk.target = null;
    syncUI();
  }

  // ---------------------------------------------------------------- UI panel
  const panel = $('panel');
  panel.innerHTML = `
    <div class="panel-head"><div class="panel-title">Units 1–3 Triple</div><div class="panel-meta">13′9″ × 13′2″</div></div>
    <h3>Navigation</h3>
    <div class="row">
      <button class="btn" type="button" data-mode="orbit">Orbit</button>
      <button class="btn" type="button" data-mode="walk">Walk</button>
    </div>
    <h3>Scene</h3>
    <div class="row">
      <div class="btn" id="bDay">Day</div>
      <div class="btn" id="bNight">Night</div>
    </div>
    <div class="row" style="margin-top:6px">
      <div class="btn" id="bFurn">Furnished</div>
      <div class="btn" id="bMove">Move-in</div>
    </div>
    <h3>Room</h3>
    <div class="row">
      <div class="btn" id="bDoor">Door</div>
      <div class="btn" id="bLamp">Light</div>
    </div>
    <label class="sl">Curtains</label>
    <input type="range" class="slider" id="sShade" min="0" max="1" step="0.01">
    <h3>Layout</h3>
    <div class="row"><div class="btn" id="bResetLayout">Reset items</div></div>
  `;
  function syncUI() {
    const walking = state.mode === 'walk' && state.touchWalk;
    const mobileWalkToggle = $('mobileWalkToggle');
    panel.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode));
    mobileWalkToggle.classList.toggle('on', walking);
    mobileWalkToggle.setAttribute('aria-pressed', String(walking));
    mobileWalkToggle.textContent = walking ? 'Walk: On' : 'Walk: Off';
    mobileWalkToggle.title = walking ? 'Turn off walking to select furniture' : 'Turn on tap-to-walk';
    $('bDay').classList.toggle('on', !state.night);
    $('bNight').classList.toggle('on', state.night);
    $('bFurn').classList.toggle('on', state.furnished);
    $('bMove').classList.toggle('on', !state.furnished);
    $('bDoor').classList.toggle('on', twTarget.door > 0.5);
    $('bLamp').classList.toggle('on', state.light);
    $('sShade').value = twTarget.shade;
  }
  $('bDay').onclick = () => { state.night = false; state.light = false; twTarget.night = 0; applyNight(tw.night); syncUI(); };
  $('bNight').onclick = () => { state.night = true; state.light = true; twTarget.night = 1; applyNight(tw.night); syncUI(); };
  $('bFurn').onclick = () => { state.furnished = true; applyFurnished(); syncUI(); };
  $('bMove').onclick = () => { state.furnished = false; applyFurnished(); syncUI(); };
  $('bDoor').onclick = () => { twTarget.door = twTarget.door > 0.5 ? 0 : 1; syncUI(); };
  $('bLamp').onclick = () => { state.light = !state.light; applyNight(tw.night); syncUI(); };
  $('sShade').oninput = e => { twTarget.shade = parseFloat(e.target.value); };
  syncUI();

  const planner=createPlanner({
    THREE,root,camera,renderer,orbit,room:ROOM,fixedColliders:COLLIDERS,container,
    setPlanView:()=>{setMode('orbit');setCam('plan')},
    builtins: tripleBuiltins([
      {id:'bunk',name:'Bunk bed',object:bunkG,y:0,dimensions:{w:BED.L,h:BED.bunk.postH,d:BED.W}},
      {id:'loft',name:'Loft bed',object:loftG,y:0,dimensions:{w:BED.L,h:BED.loft.postH,d:BED.W}},
      {id:'dresser-bunk',name:'Dresser A',object:dresserBunkG,y:0,dimensions:{w:DRESSER.w,h:DRESSER.h,d:DRESSER.d}},
      ...closetDresserGs.map((object, index) => ({
        id:`dresser-closet-${index + 1}`,
        name:`Closet dresser ${index + 1}`,
        object,
        y:0,
        dimensions:{w:DRESSER.d,h:DRESSER.h,d:DRESSER.w},
      })),
      {id:'desk-a',name:'Desk A',object:deskAG,y:0,dimensions:{w:DESK.w,h:DESK.h,d:DESK.d}},
      {id:'desk-b',name:'Desk B',object:deskBG,y:0,dimensions:{w:DESK.w,h:DESK.h,d:DESK.d}},
      {id:'desk-c',name:'Desk C',object:desk3G,y:0,dimensions:{w:DESK.d,h:DESK.h,d:DESK.w}},
      {id:'chair-a',name:'Chair A',object:chairAG,y:0,dimensions:{w:CHAIR.baseR*2,h:CHAIR.seatH+CHAIR.backH,d:CHAIR.baseR*2}},
      {id:'chair-b',name:'Chair B',object:chairBG,y:0,dimensions:{w:CHAIR.baseR*2,h:CHAIR.seatH+CHAIR.backH,d:CHAIR.baseR*2}},
      {id:'chair-c',name:'Chair C',object:chair3G,y:0,dimensions:{w:CHAIR.baseR*2,h:CHAIR.seatH+CHAIR.backH,d:CHAIR.baseR*2}},
      {id:'microchill',name:'MicroChill',object:microchillG,y:0,dimensions:{w:FRIDGE.w,h:FRIDGE.h+MICROWAVE.h,d:FRIDGE.d}},
    ]),
    onInteractionStart:()=>{walk.dragging=false;walk.target=null;orbit.enabled=false},
    onInteractionEnd:()=>{walk.dragging=false;orbit.enabled=state.mode==='orbit'},
    initialLayout,
    onLayoutChange,
  });
  $('bResetLayout').onclick=()=>planner.clearLayout();
  panel.querySelectorAll('[data-mode]').forEach(button=>{button.onclick=()=>setMode(button.dataset.mode)});$('mobileWalkToggle').onclick=toggleTouchWalk;$('settingsToggle').onclick=()=>{const open=panel.classList.toggle('open');$('settingsToggle').classList.toggle('on',open)};
  setMode(state.mode);
  if (state.mode === 'walk') {
    walk.pos.z = 1.79;
    walk.yaw = -0.103;
    walk.pitch = -0.176;
  }

  // ---------------------------------------------------------------- loop
  // Keep input responsive without continually re-rendering the two real
  // reflections, shadow map and HDR passes when the room is stationary.
  const clock = new THREE.Clock();
  let invalidate = true;
  let nextRefresh = 0;
  const previous = new THREE.Matrix4();
  const requestRender = () => { invalidate = true; };
  const inputEvents = ['pointerdown', 'pointermove', 'pointerup', 'input', 'click'];
  for (const event of inputEvents) container.addEventListener(event, requestRender, true);
  addEventListener('keydown', requestRender);
  applyNight(tw.night);
  apis.door?.setOpen?.(tw.door);
  apis.window?.setShade?.(tw.shade);

  let disposed = false;
  let rafId = 0;
  let splashDone = false;
  let splashTimer = 0;
  function frame() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!splashDone) {
      splashDone = true;
      const sp = $('splash');
      requestAnimationFrame(() => { if (!sp || disposed) return; sp.style.opacity = '0'; splashTimer = setTimeout(() => sp.remove(), 550); });
    }
    // tweens
    let nightChanged = false;
    for (const k of Object.keys(tw)) {
      const d = twTarget[k] - tw[k];
      if (Math.abs(d) > 1e-4) {
        invalidate = true;
        tw[k] += d * Math.min(1, dt * 5.5);
        if (k === 'door') apis.door?.setOpen?.(tw.door);
        if (k === 'shade') apis.window?.setShade?.(tw.shade);
        if (k === 'night' || k === 'shade') nightChanged = true;
      }
    }
    if (nightChanged) applyNight(tw.night);

    if (state.mode === 'walk') {
      const sp = (walk.keys.ShiftLeft ? 2.6 : 1.5) * dt;
      const jumpHeight = stepJump(walk.jump, dt);
      const f = new THREE.Vector3(Math.cos(walk.yaw), 0, -Math.sin(walk.yaw));
      const r = new THREE.Vector3(-f.z, 0, f.x);
      const keyboardMoving = walk.keys.KeyW || walk.keys.ArrowUp || walk.keys.KeyS || walk.keys.ArrowDown || walk.keys.KeyA || walk.keys.ArrowLeft || walk.keys.KeyD || walk.keys.ArrowRight;
      if (keyboardMoving) {
        walk.target = null;
        if (walk.keys.KeyW || walk.keys.ArrowUp) walk.pos.addScaledVector(f, sp);
        if (walk.keys.KeyS || walk.keys.ArrowDown) walk.pos.addScaledVector(f, -sp);
        if (walk.keys.KeyA || walk.keys.ArrowLeft) walk.pos.addScaledVector(r, -sp);
        if (walk.keys.KeyD || walk.keys.ArrowRight) walk.pos.addScaledVector(r, sp);
      } else if (walk.target && stepTowardWalkTarget(walk.pos, walk.target, sp)) {
        walk.target = null;
      }
      collide(walk.pos);
      camera.position.set(walk.pos.x - ROOM.L / 2, EYE + jumpHeight, walk.pos.z - ROOM.W / 2);
      const look = new THREE.Vector3(
        camera.position.x + Math.cos(walk.yaw) * Math.cos(walk.pitch),
        camera.position.y + Math.sin(walk.pitch),
        camera.position.z - Math.sin(walk.yaw) * Math.cos(walk.pitch)
      );
      camera.lookAt(look);
    } else {
      orbit.update();
    }

    camera.updateMatrixWorld();
    // Periodic refresh handles async texture loads and imported layouts.
    if (invalidate || !previous.equals(camera.matrixWorld) || clock.elapsedTime >= nextRefresh) {
      post.render(scene);
      planner.update();
      previous.copy(camera.matrixWorld);
      invalidate = false;
      nextRefresh = clock.elapsedTime + (clock.elapsedTime < 1.5 ? 0.12 : 0.8);
    }
    if (!STILL || clock.elapsedTime < 1.5) rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  const onResize = () => {
    requestRender();
    frameView();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(width(), height());
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  // ---------------------------------------------------------------- teardown
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    clearTimeout(splashTimer);
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    ro.disconnect();
    for (const event of inputEvents) container.removeEventListener(event, requestRender, true);
    removeEventListener('keydown', requestRender);
    planner.dispose();
    orbit.dispose();
    apis.window?.dispose?.();
    scene.traverse(o => {
      if (o.isReflector) o.dispose();
      o.customDepthMaterial?.dispose();
      if (o.geometry) o.geometry.dispose();
      const materials = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of materials) {
        for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
        m.dispose();
      }
    });
    environment.dispose();
    scene.traverse(o => o.shadow?.dispose());
    post.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
    style.remove();
    container.classList.remove('dorm-room-host');
    container.innerHTML = '';
  }

  return { dispose };
}
