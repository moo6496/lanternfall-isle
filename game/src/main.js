// Lanternfall Isle — boot, day-night cycle, interactions and the render loop.
// One dog, one glider, 7 beacons to light before dawn.

import { buildWorld, groundHeight, DOCK } from './world.js';
import { buildDog, buildVillager, VILLAGERS } from './characters.js';
import { Player } from './player.js';
import { QuestLog, drawMap } from './quests.js';
import { initAudio, chime, bark, splash, toggleMute } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe8a878, 130, 640);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1600);

const sun = new THREE.DirectionalLight(0xffd9a0, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbdd3ff, 0x6a7a52, 0.75);
scene.add(hemi);

const world = buildWorld(scene);
const dog = buildDog(); scene.add(dog.group);
const villagers = VILLAGERS.map(v => { const vil = buildVillager(v); scene.add(vil.group); return vil; });
const player = new Player(dog);
const quests = new QuestLog(world.beacons);

// route marker: a soft pillar of light over the current objective
const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.5, 60, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(marker);

// ---- day-night cycle: starts at golden dusk, night, dawn, day, dusk again
const DAY_LEN = 300;                       // seconds per full cycle
let dayT = 0.487;                           // 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
const clockEl = document.getElementById('clock');
const cDayTop = new THREE.Color(0x3a6fc4), cDuskTop = new THREE.Color(0x35477e),
  cNightTop = new THREE.Color(0x0b1638), cDayHor = new THREE.Color(0xbfe0f2),
  cDuskHor = new THREE.Color(0xff9e5e), cNightHor = new THREE.Color(0x1c2c52);
function updateSky(dt) {
  dayT = (dayT + dt / DAY_LEN) % 1;
  const ang = dayT * Math.PI * 2;             // sun elevation angle
  const elev = Math.sin(ang), azim = Math.cos(ang);
  const sunDir = new THREE.Vector3(azim * 0.75, elev, -0.62).normalize();
  const duskiness = Math.max(0, 1 - Math.abs(elev) * 3.2);
  const nightness = THREE.MathUtils.clamp(-elev * 2.6, 0, 1);
  const skyU = world.sky.material.uniforms;
  skyU.uSunDir.value.copy(sunDir);
  skyU.uTop.value.copy(cDayTop).lerp(cDuskTop, duskiness).lerp(cNightTop, nightness);
  skyU.uHorizon.value.copy(cDayHor).lerp(cDuskHor, duskiness).lerp(cNightHor, nightness);
  skyU.uSunCol.value.set(0xffd9a0).lerp(new THREE.Color(0xff8a4e), duskiness);
  scene.fog.color.copy(skyU.uHorizon.value).lerp(skyU.uTop.value, 0.35);
  sun.position.copy(player.pos).addScaledVector(sunDir, 240);
  sun.target.position.copy(player.pos);
  sun.intensity = 2.5 * THREE.MathUtils.clamp(elev * 2.4 + 0.35, 0.04, 1);
  sun.color.set(0xfff2dc).lerp(new THREE.Color(0xff9a52), duskiness);
  hemi.intensity = 0.95 - nightness * 0.32;
  world.sea.material.uniforms.uSun.value.copy(sunDir);
  world.sea.material.uniforms.uGlow.value.set(0xffb36b).multiplyScalar(0.25 + duskiness);
  world.stars.material.opacity = nightness * 0.95;
  world.fireflies.material.opacity = Math.max(duskiness, nightness) * 0.9;
  world.skyLanterns.material.opacity = Math.max(duskiness, nightness) * 0.85;
  dog.lampLight.intensity = 0.7 + nightness * 1.5;
  const label = elev > 0.45 ? 'midday' : elev > 0.08 ? 'afternoon'
    : elev > -0.12 ? (azim > 0 ? 'dawn' : 'dusk') : elev > -0.5 ? 'nightfall' : 'deep night';
  clockEl.textContent = `${label} · ${quests.litCount}/7 lit`;
  return { elev, nightness };
}

// ---- interactions
const promptEl = document.getElementById('prompt');
let nearAction = null;
function nearestInteractable() {
  const p = player.pos;
  if (player.sailing) {
    const shore = groundHeight(p.x, p.z);
    return shore > -1.6 ? { kind: 'land', label: 'E — step ashore' } : null;
  }
  for (const b of world.beacons)
    if (!b.lit && Math.hypot(p.x - b.x, p.z - b.z) < 6.5)
      return { kind: 'beacon', beacon: b, label: `E — light the ${b.name}` };
  for (const v of villagers)
    if (Math.hypot(p.x - v.group.position.x, p.z - v.group.position.z) < 4.6)
      return { kind: 'talk', villager: v, label: `E — talk to ${v.name}` };
  const boat = world.boat.position;
  if (Math.hypot(p.x - boat.x, p.z - boat.z) < 7)
    return { kind: 'sail', label: 'E — sail the little boat (WASD steers)' };
  return null;
}
function doInteract() {
  initAudio();
  if (!nearAction) { bark(); return; }
  const a = nearAction;
  if (a.kind === 'beacon') { if (quests.lightBeacon(a.beacon)) chime(); }
  else if (a.kind === 'talk') {
    const v = a.villager;
    quests.say(v.name, v.lines);
    bark();
    if (v.name === 'Elder Maro' && quests.step === 0) quests.advance(1);
    v.talked = true;
  } else if (a.kind === 'sail') {
    player.sailing = true; player.boatSpeed = 0;
    player.boatHeading = Math.PI;
    quests.toast('⛵ Under sail', 'W/S throttle · A/D steer · E near shore to land');
    splash();
  } else if (a.kind === 'land') {
    player.sailing = false;
    player.pos.y = Math.max(groundHeight(player.pos.x, player.pos.z), 0.2);
    player.vel.set(0, 0, 0);
    splash();
  }
}
addEventListener('keydown', e => {
  if (e.code === 'KeyE') doInteract();
  if (e.code === 'KeyN') quests.toast(toggleMute() ? 'sound off' : 'sound on', '');
  if (e.code === 'KeyM') toggleMap();
});
document.getElementById('btnUse').addEventListener('pointerdown', doInteract);
addEventListener('pointerdown', initAudio, { once: true });

// ---- atlas map
const mapWrap = document.getElementById('mapwrap');
let mapOpen = false;
function toggleMap(force) {
  mapOpen = force !== undefined ? force : !mapOpen;
  mapWrap.style.display = mapOpen ? 'grid' : 'none';
  if (mapOpen) drawMap(document.getElementById('map'),
    { x: player.pos.x, z: player.pos.z, heading: player.heading }, world.beacons, quests.target);
}
mapWrap.addEventListener('pointerdown', () => toggleMap(false));

// ---- screenshot poses (deterministic, used for the entry screenshots)
function applyShot(name) {
  const set = (x, z, heading, camYaw, pitch, dist, t) => {
    player.pos.set(x, groundHeight(x, z), z);
    player.heading = heading; player.camYaw = camYaw;
    player.camPitch = pitch; player.camDist = dist; dayT = t;
    camera.position.set(x - Math.sin(camYaw) * dist, player.pos.y + 6, z - Math.cos(camYaw) * dist);
  };
  if (name === 'cover') {          // hero vista: gliding over the sea toward the lit isles
    quests.advance(3);
    for (const i of [0, 1]) quests.lightBeacon(world.beacons[i]);
    player.pos.set(66, 34, 18); player.heading = 2.5;
    player.vel.set(Math.sin(2.5) * 15, -2.4, Math.cos(2.5) * 15);
    player.grounded = false; player.keys.Space = true;
    player.camYaw = 2.5 + 0.55; player.camPitch = 0.16; player.camDist = 10; dayT = 0.492;
    camera.position.set(80, 38, 34);
  } else if (name === 'sail') {    // action shot: sailing toward Ember Islet at dusk
    quests.advance(3);
    for (const i of [0, 1]) quests.lightBeacon(world.beacons[i]);
    player.sailing = true; player.boatHeading = -0.7; player.boatSpeed = 6;
    world.boat.position.set(88, 0, 30); player.pos.set(88, 1.15, 30); player.heading = -0.7;
    player.camYaw = -0.7 + 0.5; player.camPitch = 0.22; player.camDist = 11; dayT = 0.492;
    camera.position.set(60, 8, 60);
  } else if (name === 'glide') {   // lantern village at dusk, dog on the path
    quests.advance(3);
    for (const i of [0, 1]) quests.lightBeacon(world.beacons[i]);
    set(18, 62, Math.PI - 0.4, Math.PI - 0.5, 0.3, 15, 0.49);
  } else if (name === 'night') {   // lantern village at night, beams burning
    for (const i of [0, 1, 2]) quests.lightBeacon(world.beacons[i]);
    quests.advance(4);
    set(30, 66, Math.PI + 0.5, Math.PI + 0.62, 0.26, 17, 0.71);
  }
  document.getElementById('hint').style.display = name === 'cover' ? '' : 'none';
  if (name !== 'cover') document.getElementById('quest').style.display = 'none';
}
if (shot) applyShot(shot);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// adaptive quality: drop pixel ratio if frames run long
let frameAvg = 16, qualityDropped = false;
const clock = new THREE.Clock();
let elapsed = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  frameAvg = frameAvg * 0.95 + dt * 1000 * 0.05;
  if (!qualityDropped && elapsed > 4 && frameAvg > 26) {
    qualityDropped = true;
    renderer.setPixelRatio(1);
    sun.shadow.mapSize.set(1024, 1024);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  updateSky(shot ? 0 : dt);
  world.sea.material.uniforms.uTime.value = elapsed;
  world.fireflies.position.y = Math.sin(elapsed * 0.7) * 0.5;
  world.skyLanterns.position.y = Math.sin(elapsed * 0.22) * 1.6;
  world.skyLanterns.rotation.y = elapsed * 0.004;
  if (!mapOpen) player.update(dt, world.boat);
  player.updateCamera(camera, dt);
  // villagers amble around home and face the dog when close
  for (const v of villagers) {
    const t = elapsed * 0.14 + v.phase;
    const nx = v.homeX + Math.sin(t) * 3.4, nz = v.homeZ + Math.cos(t * 0.8) * 2.6;
    v.group.position.set(nx, groundHeight(nx, nz) + Math.abs(Math.sin(elapsed * 2.4 + v.phase)) * 0.05, nz);
    const d = Math.hypot(player.pos.x - nx, player.pos.z - nz);
    v.group.rotation.y = d < 6
      ? Math.atan2(player.pos.x - nx, player.pos.z - nz)
      : Math.atan2(Math.cos(t), -Math.sin(t * 0.8));
  }
  nearAction = nearestInteractable();
  promptEl.style.display = nearAction ? 'block' : 'none';
  if (nearAction) promptEl.textContent = nearAction.label;
  const target = quests.target;
  marker.position.set(target.x, groundHeight(target.x, target.z) + 30, target.z);
  marker.material.opacity = 0.12 + Math.sin(elapsed * 2.2) * 0.05;
  marker.visible = quests.step < 8;
  quests.update(dt);
  if (mapOpen && !shot) drawMap(document.getElementById('map'),
    { x: player.pos.x, z: player.pos.z, heading: player.heading }, world.beacons, quests.target);
  renderer.render(scene, camera);
}
loop();
window.__lanternfall = { player, quests, world, THREE };
