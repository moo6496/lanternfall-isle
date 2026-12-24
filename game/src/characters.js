// Lanternfall Isle — the lantern dog hero and the island villagers.
// The dog: yellow-brown coat, upright ears, cream chest, dark saddle,
// black nose, curled tail, a warm lantern on its collar.

import { groundHeight, glowSprite } from './world.js';

function mat(color, rough = 0.95) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough });
}

export function buildDog() {
  const dog = new THREE.Group();
  const coat = mat(0xc98a4b), cream = mat(0xf6ead2), dark = mat(0x5d4030), black = mat(0x2a2320, 0.6);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), coat);
  body.scale.set(0.92, 0.88, 1.35); body.position.y = 0.78; body.castShadow = true;
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.6, 18, 12), dark);
  saddle.scale.set(0.9, 0.62, 1.18); saddle.position.set(0, 1.02, -0.08);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), cream);
  chest.scale.set(0.82, 0.92, 0.8); chest.position.set(0, 0.72, 0.52);
  dog.add(body, saddle, chest);

  const head = new THREE.Group(); head.position.set(0, 1.32, 0.86);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 14), coat);
  skull.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), cream);
  muzzle.scale.set(0.85, 0.72, 1.15); muzzle.position.set(0, -0.14, 0.38);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), black);
  nose.scale.set(1.15, 0.85, 0.8); nose.position.set(0, -0.05, 0.66);
  head.add(skull, muzzle, nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.52, 8), coat);
    ear.position.set(0.27 * s, 0.48, -0.04); ear.rotation.z = -0.18 * s; ear.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), mat(0xe8b48f));
    inner.position.set(0.27 * s, 0.46, 0.05); inner.rotation.z = -0.18 * s;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), black);
    eye.position.set(0.21 * s, 0.1, 0.4);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mat(0xffffff, 0.3));
    spark.position.set(0.24 * s, 0.15, 0.47);
    head.add(ear, inner, eye, spark);
  }
  dog.add(head);

  const legs = [];
  for (const [lx, lz] of [[-0.3, 0.48], [0.3, 0.48], [-0.3, -0.52], [0.3, -0.52]]) {
    const leg = new THREE.Group(); leg.position.set(lx, 0.62, lz);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.62, 8), coat);
    limb.position.y = -0.31; limb.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), cream);
    paw.scale.set(1, 0.6, 1.25); paw.position.set(0, -0.6, 0.05);
    leg.add(limb, paw); dog.add(leg); legs.push(leg);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.05, -0.78);
  const tailMesh = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 8, 12, Math.PI * 1.25), coat);
  tailMesh.rotation.set(0.4, Math.PI / 2, 2.2); tailMesh.castShadow = true;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), dark);
  tailTip.position.set(0, 0.42, 0.18);
  tail.add(tailMesh, tailTip); dog.add(tail);

  // collar lantern — the hero's light
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 18), mat(0xb8503c));
  collar.position.set(0, 1.14, 0.72); collar.rotation.x = 1.15;
  const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffab4e, emissiveIntensity: 2 }));
  lampBody.position.set(0, 0.72, 0.98);
  const lampGlow = glowSprite(0xffc98a, 2.7); lampGlow.position.copy(lampBody.position);
  const lampLight = new THREE.PointLight(0xffbe78, 1.1, 17, 1.7);
  lampLight.position.set(0, 1, 1);
  dog.add(collar, lampBody, lampGlow, lampLight);

  // cloth glider wings, folded until airborne
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xf2a65a, side: THREE.DoubleSide, roughness: 0.85 });
  const wings = [];
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.5 * s, -0.5),
      new THREE.Vector2(2.1 * s, -1.5), new THREE.Vector2(0, -1.1)]);
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(shape), wingMat);
    wing.rotation.x = -Math.PI / 2; wing.position.set(0.25 * s, 1.28, 0.35);
    wing.castShadow = true; wing.visible = false;
    dog.add(wing); wings.push(wing);
  }
  return { group: dog, head, legs, tail, wings, lampLight };
}

export const VILLAGERS = [
  { name: 'Elder Maro', x: 22, z: 68, color: 0x7d5a8c, hat: 0xf2d492,
    lines: ['Ah, little keeper. Dusk is falling and the beacons are dark.',
      'Light the Village Beacon first — follow the lantern posts north.',
      'When all seven burn, the island can sleep. Off you trot!'] },
  { name: 'Pip the Baker', x: 14, z: 48, color: 0xc46a3a, hat: 0xfff3da,
    lines: ['Fresh buns for the keeper! The Pine Beacon is west, past my oven smoke.',
      'Hold Space off a cliff and your glider opens. Mind the landing!'] },
  { name: 'Sella', x: 34, z: 54, color: 0x4a8a9c, hat: 0xb8503c,
    lines: ['The Cliff Beacon watches the sunrise side. Sprint with Shift, you will make it.',
      'Press M for the atlas — the dashed line is your route.'] },
  { name: 'Old Fen', x: 28, z: 62, color: 0x5d7a4a, hat: 0x8a6238,
    lines: ['My boat is yours, keeper. Step aboard and press E, then steer with WASD.',
      'Three islets, three beacons. The sea is calm at dusk, mostly.'] },
  { name: 'Wren', x: 8, z: 58, color: 0xd98a9c, hat: 0x7d5a8c,
    lines: ['I counted the fireflies again — they gather where the grass is tallest.',
      'At night the lit beacons throw light pillars. You can see them from anywhere!'] },
];

export function buildVillager(v) {
  const g = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 1.7, 10), mat(v.color));
  robe.position.y = 0.85; robe.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(0xf0c8a0));
  head.position.y = 2.05; head.castShadow = true;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.75, 10), mat(v.hat));
  hat.position.y = 2.55; hat.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xe0a878));
  nose.position.set(0, 2, 0.42);
  g.add(robe, head, hat, nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x2a2320, 0.5));
    eye.position.set(0.15 * s, 2.14, 0.38); g.add(eye);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 8), mat(v.color));
    arm.position.set(0.55 * s, 1.25, 0); arm.rotation.z = 0.35 * s; g.add(arm);
  }
  const glow = glowSprite(0xffc98a, 2.6); glow.position.set(0.7, 1.1, 0.3); g.add(glow);
  g.position.set(v.x, groundHeight(v.x, v.z), v.z);
  return { group: g, ...v, homeX: v.x, homeZ: v.z, phase: Math.random() * 9, talked: false };
}
